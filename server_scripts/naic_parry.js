// naic_parry.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 防御（服务端）
// 巨剪：按住右键举盾。原版格挡组件（BLOCKS_ATTACKS）这条路试过，挂到物品上会炸，
//       改成脚本自己判：正面 ±90°（前半圈）内免伤，背后照常吃伤害。
//       举着的时候移速压到约 30%、不能交互/挖方块，挥攻击自动撤盾。
// 镰刀：右键「招架」，0.2 秒完美（免伤）+ 0.6 秒内减伤 50%，挡一下即消耗，冷却 1.6 秒。
//
// 状态在 Map 里（uuid 索引），时钟用 player.tickCount，不跨脚本读写 persistentData。
// 「还按着」靠右键包心跳：客户端按住右键每 4 tick 重发一次使用包，超过 10 tick 没新包算松手。

const $GuardComponent = Java.loadClass('net.minecraft.network.chat.Component')
const $GuardPlayer = Java.loadClass('net.minecraft.world.entity.player.Player')
const $GuardIdentifier = Java.loadClass('net.minecraft.resources.Identifier')
const $GuardRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $GuardModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $GuardOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const $GuardVec3 = Java.loadClass('net.minecraft.world.phys.Vec3')

const GUARD_JIAN = 'naic:jujian'
const GUARD_LIAN = 'naic:shouqi'
const GUARD_JIAN_W = 'naic:jujian_wanman'
const GUARD_LIAN_W = 'naic:shouqi_wanman'
const GUARD_HOLD_TIMEOUT = 10         // 10 tick 没有新的右键包 = 松手
const GUARD_PRESS_GAP = 10            // 隔着这么久才算「新的一次按下」
const GUARD_HALF_ANGLE = Math.PI / 2  // 正面判定：视线与伤害来源的水平夹角 ≤ 90°
const GUARD_HALF_ANGLE_W = Math.PI * 2 / 3  // 圆满巨剪：±120°
const GUARD_SLOW_VALUE_W = -0.75       // 圆满明态 +15%，合计约 0.4 倍
const GUARD_PARRY_PERFECT_TICKS = 4   // 招架瞬间 0.2 秒
const GUARD_PARRY_TICKS = 12          // 招架窗口 0.6 秒
const GUARD_PARRY_COOLDOWN = 32       // 招架冷却 1.6 秒
const GUARD_SLOW_VALUE = -0.80        // 明态本身 +10%，合起来约 0.3 倍
const GUARD_SLOW_ID = $GuardIdentifier.parse('naic:guard_slow')
const GUARD_SLOW_ON = new $GuardModifier(GUARD_SLOW_ID, GUARD_SLOW_VALUE, $GuardOperation.ADD_MULTIPLIED_TOTAL)
// 不用 removeModifier 摘：AttributeInstance 同时有 removeModifier(Identifier) 和
// removeModifier(AttributeModifier)，Rhino 分不清，会抛 "choice of Java method ... is ambiguous"，
// 表现出来就是减速永远摘不掉。改成把同一个 ID 的修饰符更新成 0，效果等于取消。
const GUARD_SLOW_OFF = new $GuardModifier(GUARD_SLOW_ID, 0.0, $GuardOperation.ADD_MULTIPLIED_TOTAL)

const GUARD_STATE = new Map()
const G = {}
let guardUpCount = 0
let guardTicks = 0
let guardSlowWarned = false
let guardDamageWarned = false

function guardPeek(player) {
  G.gp_s = GUARD_STATE.get(String(player.uuid))
  return G.gp_s === undefined ? null : G.gp_s
}

function guardOf(player) {
  G.go_key = String(player.uuid)
  G.go_s = GUARD_STATE.get(G.go_key)
  if (!G.go_s) {
    G.go_s = { up: false, lastClick: 0, parryPerfect: 0, parryUntil: 0, parryCd: 0 }
    GUARD_STATE.set(G.go_key, G.go_s)
  }
  return G.go_s
}

function guardSay(player, text, color) {
  try { player.sendOverlayMessage($GuardComponent.literal(text).withColor(color)) } catch (e) {}
}

function guardHeld(player) {
  try { return String(CuriosUtils.itemId(player.mainHandItem)) } catch (e) { return '' }
}

function guardIsJian(id) {
  return id === GUARD_JIAN || id === GUARD_JIAN_W
}

function guardIsLian(id) {
  return id === GUARD_LIAN || id === GUARD_LIAN_W
}

function guardSpeed(player) {
  G.gsp_attr = $GuardRegistries.ATTRIBUTE.getValue($GuardIdentifier.parse('minecraft:movement_speed'))
  if (G.gsp_attr === null) return null
  return player.getAttribute($GuardRegistries.ATTRIBUTE.wrapAsHolder(G.gsp_attr))
}

function guardSlow(player, on, id) {
  try {
    G.gsl_inst = guardSpeed(player)
    if (G.gsl_inst === null) return
    G.gsl_cur = G.gsl_inst.getModifier(GUARD_SLOW_ID)
    G.gsl_now = G.gsl_cur === null ? null : Number(G.gsl_cur.amount())
    if (on) {
      G.gsl_val = id === GUARD_JIAN_W ? GUARD_SLOW_VALUE_W : GUARD_SLOW_VALUE
      if (G.gsl_now !== null && G.gsl_now === G.gsl_val) return
      G.gsl_inst.addOrUpdateTransientModifier(new $GuardModifier(GUARD_SLOW_ID, G.gsl_val, $GuardOperation.ADD_MULTIPLIED_TOTAL))
    } else {
      if (G.gsl_now === null || G.gsl_now === 0.0) return
      G.gsl_inst.addOrUpdateTransientModifier(GUARD_SLOW_OFF)
    }
  } catch (e) {
    if (!guardSlowWarned) {
      guardSlowWarned = true
      console.warn('[naic] 举盾移速修饰符失败：' + e)
    }
  }
}

function guardToggle(player, up) {
  G.gt_s = guardOf(player)
  if (G.gt_s.up === up) return
  G.gt_s.up = up
  if (up) guardUpCount = guardUpCount + 1
  else if (guardUpCount > 0) guardUpCount = guardUpCount - 1
  guardSlow(player, up, guardHeld(player))
  guardSay(player, up ? '举盾' : '收盾', 0x55CCFF)
}

// 死亡、下线：静默收尾，把状态整个删掉
function guardDrop(player) {
  G.gd_s = guardPeek(player)
  if (G.gd_s !== null && G.gd_s.up && guardUpCount > 0) guardUpCount = guardUpCount - 1
  guardSlow(player, false)
  GUARD_STATE.delete(String(player.uuid))
}

// 正面判定：照原版 applyItemBlocking 的做法，用伤害来源位置和视线算水平夹角
function guardFromFront(player, source, halfAngle) {
  if (source === null) return false
  try {
    G.gf_pos = source.getSourcePosition()
    if (G.gf_pos === null) return false
    G.gf_view = player.getViewVector(1.0)
    G.gf_delta = G.gf_pos.subtract(player.position())
    G.gf_flat = new $GuardVec3(G.gf_delta.x, 0.0, G.gf_delta.z)
    if (G.gf_flat.lengthSqr() < 1.0E-4) return true
    G.gf_flat = G.gf_flat.normalize()
    G.gf_flatView = new $GuardVec3(G.gf_view.x, 0.0, G.gf_view.z)
    if (G.gf_flatView.lengthSqr() < 1.0E-4) return false
    G.gf_flatView = G.gf_flatView.normalize()
    return Math.acos(Math.max(-1.0, Math.min(1.0, G.gf_flatView.dot(G.gf_flat)))) <= (halfAngle === undefined ? GUARD_HALF_ANGLE : halfAngle)
  } catch (e) {
    return false
  }
}

function guardDamage(event) {
  try { return Number(event.getDamage()) } catch (e) {}
  try { return Number(event.damage) } catch (e) {}
  if (!guardDamageWarned) {
    guardDamageWarned = true
    console.warn('[naic] 读不到受伤事件的数值，格挡判定被跳过')
  }
  return null
}

function guardSetDamage(event, value) {
  try { event.setDamage(value) } catch (e) {}
}

// 镰刀：每一次右键包刷新时间戳；返回 true 表示这是新的一次按压
function guardPress(player) {
  G.pr_s = guardOf(player)
  G.pr_t = player.tickCount
  G.pr_prev = G.pr_s.lastClick
  G.pr_s.lastClick = G.pr_t
  return !(G.pr_t >= G.pr_prev && G.pr_t - G.pr_prev <= GUARD_PRESS_GAP)
}

ItemEvents.rightClicked(event => {
  G.rc_p = event.player
  G.rc_id = guardHeld(G.rc_p)
  G.rc_s = guardOf(G.rc_p)
  G.rc_t = G.rc_p.tickCount

  if (guardIsJian(G.rc_id)) {
    // 按住右键时客户端每 4 tick 重发一次；重发包只续命，不算新的按下
    G.rc_new = guardPress(G.rc_p)
    G.rc_s.lastClick = G.rc_t
    if (G.rc_new && !G.rc_s.up) guardToggle(G.rc_p, true)
    return
  }

  if (G.rc_id === GUARD_LIAN) {
    if (!guardPress(G.rc_p)) return
    if (G.rc_t < G.rc_s.parryCd) {
      guardSay(G.rc_p, '还招架不了', 0xAAAAAA)
      return
    }
    G.rc_s.parryPerfect = G.rc_t + GUARD_PARRY_PERFECT_TICKS
    G.rc_s.parryUntil = G.rc_t + GUARD_PARRY_TICKS
    G.rc_s.parryCd = G.rc_t + GUARD_PARRY_COOLDOWN
    guardSay(G.rc_p, '招架', 0xFFAA00)
  }

  if (G.rc_id === GUARD_LIAN_W) {
    if (!guardPress(G.rc_p)) return
    if (G.rc_t < G.rc_s.parryCd) {
      guardSay(G.rc_p, '还招架不了', 0xAAAAAA)
      return
    }
    G.rc_s.parryPerfect = G.rc_t + 6   // 0.3 秒
    G.rc_s.parryUntil = G.rc_t + 16     // 0.8 秒
    G.rc_s.parryCd = G.rc_t + 26       // 1.3 秒
    guardSay(G.rc_p, '招架', 0xFFAA00)
  }
})

// 对着生物/方块按住右键时发的不是 use 包，这里也续一下心跳
ItemEvents.entityInteracted(event => {
  try {
    G.ei_s = guardPeek(event.player)
    if (G.ei_s !== null && G.ei_s.up) G.ei_s.lastClick = event.player.tickCount
  } catch (e) {}
})

EntityEvents.beforeHurt(event => {
  G.bh_src = null
  try { G.bh_src = event.source } catch (e) {}

  // 举着盾还挥攻击：先撤盾，再结算这次伤害（必须放在「受击者是玩家」判断之前）
  if (guardUpCount > 0 && G.bh_src !== null) {
    G.bh_atk = null
    try { G.bh_atk = G.bh_src.getEntity() } catch (e) {}
    if (G.bh_atk instanceof $GuardPlayer) {
      G.bh_as = guardPeek(G.bh_atk)
      if (G.bh_as !== null && G.bh_as.up) guardToggle(G.bh_atk, false)
    }
  }

  G.bh_p = event.entity
  if (!(G.bh_p instanceof $GuardPlayer)) return

  G.bh_s = guardPeek(G.bh_p)
  if (G.bh_s === null) return
  G.bh_t = G.bh_p.tickCount
  G.bh_dmg = guardDamage(event)
  if (G.bh_dmg === null) return

  // 巨剪：举着、手里还是巨剪、伤害来自正面 → 免伤；背后照吃
  if (G.bh_s.up) {
    G.bh_held = guardHeld(G.bh_p)
    if (G.bh_held === GUARD_JIAN || G.bh_held === GUARD_JIAN_W) {
      G.bh_angle = G.bh_held === GUARD_JIAN_W ? GUARD_HALF_ANGLE_W : GUARD_HALF_ANGLE
      if (guardFromFront(G.bh_p, G.bh_src, G.bh_angle)) {
        guardSetDamage(event, 0)
        console.info('[naic] 格挡 dmg=' + G.bh_dmg)
        guardSay(G.bh_p, '格挡住了', 0x55CCFF)
        if (G.bh_held === GUARD_JIAN_W) {
          try {
            G.bh_atk2 = G.bh_src.getEntity()
            G.bh_cutApi = null
            if (typeof global !== 'undefined' && global) {
              if (global.naicWanmanCutApi) G.bh_cutApi = global.naicWanmanCutApi
              else if (typeof global.get === 'function') G.bh_cutApi = global.get('naicWanmanCutApi')
            }
            if (G.bh_atk2 && G.bh_cutApi && G.bh_cutApi.add) G.bh_cutApi.add(G.bh_atk2, 2)
          } catch (eCut) {}
        }
      }
      return
    }
  }

  // 镰刀招架
  if (G.bh_s.parryUntil > 0 && G.bh_t <= G.bh_s.parryUntil) {
    G.bh_s.parryUntil = 0
    if (G.bh_t <= G.bh_s.parryPerfect) {
      G.bh_s.parryPerfect = 0
      guardSetDamage(event, 0)
      console.info('[naic] 完美招架 dmg=' + G.bh_dmg)
      guardSay(G.bh_p, '完美招架', 0x55CCFF)
    } else {
      guardSetDamage(event, G.bh_dmg * 0.5)
      console.info('[naic] 招架 dmg=' + G.bh_dmg)
      guardSay(G.bh_p, '招架住了', 0xFFAA00)
    }
  }
})

// 每 tick：手里没有巨剪、或者右键心跳断了，就收盾；顺手清残留减速
ServerEvents.tick(event => {
  guardTicks = guardTicks + 1
  if (guardUpCount === 0 && guardTicks % 20 !== 0) return
  G.tk_srv = event.server
  G.tk_list = G.tk_srv.getPlayerList().getPlayers()
  for (G.tk_i = 0; G.tk_i < G.tk_list.size(); G.tk_i++) {
    G.tk_p = G.tk_list.get(G.tk_i)
    G.tk_s = guardPeek(G.tk_p)
    if (G.tk_s !== null && G.tk_s.up) {
      if (!guardIsJian(guardHeld(G.tk_p))) {
        guardToggle(G.tk_p, false)
        continue
      }
      if (G.tk_p.tickCount - G.tk_s.lastClick > GUARD_HOLD_TIMEOUT) guardToggle(G.tk_p, false)
      continue
    }
    if (guardTicks % 20 === 0) guardSlow(G.tk_p, false)
  }
})

EntityEvents.death(event => {
  if (event.entity instanceof $GuardPlayer) guardDrop(event.entity)
})

PlayerEvents.loggedIn(event => {
  guardDrop(event.player)
})

PlayerEvents.loggedOut(event => {
  guardDrop(event.player)
})

// 举盾期间不能和方块交互
BlockEvents.rightClicked(event => {
  G.br_s = guardPeek(event.player)
  if (G.br_s !== null && G.br_s.up) event.cancel()
})

// 举盾期间也不能破坏方块
BlockEvents.leftClicked(event => {
  G.bl_s = guardPeek(event.player)
  if (G.bl_s !== null && G.bl_s.up) event.cancel()
})

})()
