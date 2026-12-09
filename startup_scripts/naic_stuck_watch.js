// naic_stuck_watch.js — 卡住的表（naic 命名空间）
// 目标：Minecraft 26.1.2 / KubeCurios 1.3.2 / AnvilCraft 1.6.0
// 26.1.2 拿不到 Level#getGameTime（Rhino 报 Cannot find function），所有计时改用 Date.now()。
(function () {

const $SwDamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
const $SwRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $SwIdentifier = Java.loadClass('net.minecraft.resources.Identifier')
const $SwRegRarity = Java.loadClass('net.minecraft.world.item.Rarity')
const $SwDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const $SwComponent = Java.loadClass('net.minecraft.network.chat.Component')
const $SwMobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
const $SwCuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
const $SwSoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
const $SwSoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')

const INVUL_ID = 'anvilcraft:invulnerable'
const HASTE_ID = 'minecraft:haste'


const SAVE_MS      = 251000   // 挡灾冷却 4:11
const SKILL_MS     = 251000   // 技能持续 4:11
const SKILL_CD_MS  = 251000   // 结束后冷却 4:11
const STOP_MS      = 3000     // 时停 3 秒

const POS_HISTORY = new Map()
// 每人当前处在哪个相位：0 无敌/隐身，1 发光，-1 不在窗口内

const W = {}

// 26.1.2 拿不到游戏时间，用现实时间当统一时钟
function nowMs() { return Date.now() }

// 身上是否戴着某件 naic 饰品
function hasCurio(p, id) {
  try {
    var inv = $SwCuriosApi.getCuriosInventory(p)
    if (!inv.isPresent()) return false
    var eq = inv.get().getEquippedCurios()
    var i
    var st
    for (i = 0; i < eq.getSlots(); i++) {
      st = eq.getStackInSlot(i)
      if (st && !st.isEmpty() && String(st.getId()) === id) return true
    }
  } catch (e) {}
  return false
}

// 优先级：双生挡灾 > 手册假死 > 怀表借时
// 双生/手册能接这一下就让路，别两个一起触发
function higherPriorityTakes(p) {
  var key = String(p.uuid)
  if (hasCurio(p, 'naic:yunjuxian')) {
    try {
      var cd = global.naicSaveCd ? global.naicSaveCd[key] : undefined
      if (cd !== undefined && cd <= 0) return true
    } catch (e) {}
  }
  if (hasCurio(p, 'naic:dead_tome')) {
    try {
      var fcd = global.naicFeignCd ? global.naicFeignCd[key] : undefined
      if (fcd !== undefined && fcd <= 0) return true
    } catch (e) {}
  }
  // 虹光龙鳞（prismwing 三级）的复活：取消死亡 + 回满血，同样让路
  if (hasCurio(p, 'prismwing:prismwing_radiant_scale')) {
    try {
      var persisted = p.getPersistentData().getCompoundOrEmpty('PlayerPersisted')
      var deadline = persisted.getLongOr('prismwing:radiant_rewrite_ready', 0)
      var tickNow = p.level.getServer().overworld().getLevelData().getGameTime()
      if (tickNow >= deadline) return true
    } catch (e) {}
  }
  return false
}

// 技能窗口里的无敌相位：每 10 秒前 4.95 秒
function inInvulnPhase(p) {
  var ready = p.persistentData.getLong('stuckWatchSkillReady').orElse(0)
  if (!(ready > 0)) return false
  var start = ready - SKILL_MS - SKILL_CD_MS
  var now = nowMs()
  if (now < start || now >= start + SKILL_MS) return false
  return ((now - start) % 10000) < 4950
}

// 借时间那一刻：一句话 + 一声滴答
function sayDoom(p) {
  try {
    p.sendOverlayMessage($SwComponent.literal('钟表的倒数在耳边回荡').withColor(0xffd678))
  } catch (e) {}
  try {
    p.level.playSound(null, p.x, p.y, p.z, $SwSoundEvents.NOTE_BLOCK_HAT.value(), $SwSoundSource.PLAYERS, 0.8, 1.7)
  } catch (e2) {}
}

// 手册用游戏时间写 naicFeignUntil，拿不到；退回到它的伴随状态：失明 + 血量 ≤ 1.5
function isFeigning(p) {
  var mark = p.persistentData.getLong('naicFeignUntil').orElse(0)
  if (mark > 0 && mark > nowMs()) return true
  try {
    return p.hasEffect($SwMobEffects.BLINDNESS) && p.getHealth() <= 1.5
  } catch (e) {
    return false
  }
}

StartupEvents.registry('item', event => {
  event.create('naic:stuck_watch', 'kubecurios:curio')
    .slot('necklace')
    .attribute('minecraft:movement_speed', 0.4, 'add_multiplied_total')
    .hideAttribute()
    .texture('naic:item/stuck_watch')
    .component($SwDataComponents.RARITY, $SwRegRarity.EPIC)
    .tooltip('按下按钮后指针总会回跳到4:11，没有人知道为什么，它仍可以正常使用。')
    .tooltip('我耳边总能响起钟表的嘀嗒声。')
    .holdTooltip('shift', '饰品效果',
      $SwComponent.literal('【被动】').withColor(0x80e3df)
        .append($SwComponent.literal('移速 +40%，常驻急迫 II。').withColor(0xe5e9f2)),
      $SwComponent.literal('【被动】').withColor(0x80e3df)
        .append($SwComponent.literal('三分之一立即结算，三分之二在 3 秒内扣完，延迟部分不吃无敌帧。').withColor(0xe5e9f2)),
      $SwComponent.literal('【挡灾】').withColor(0xffd678)
        .append($SwComponent.literal('承受致命伤害时，回溯到 3 秒前的位置，向钟表借 4:11。').withColor(0xe5e9f2)),
      $SwComponent.literal('【借来的 4:11】').withColor(0xff9c91)
        .append($SwComponent.literal('到点必死，重登也不清。挡灾冷却 4:11 秒。').withColor(0xe5e9f2)),
      $SwComponent.literal('【主动·V】').withColor(0xd8a9ff)
        .append($SwComponent.literal('世界时间停止 3 秒，其他玩家缓慢，自身照常行动；同样借 4:11，到期必死。期间每 10 秒的前 5 秒无敌并隐身，其余时间发光。死亡重置冷却与债务。').withColor(0xe5e9f2)))
    .activeSkillCooldown(20)
    .script('naic:stuck_watch')

  console.info('[naic] 卡住的表注册完成：naic:stuck_watch')
})

CurioScripts.define('naic:stuck_watch', {

  modifyIncomingDamage(ctx) {
    W.d_p = ctx.entity()

    if (ctx.damageSource().is($SwDamageTypeTags.BYPASSES_INVULNERABILITY)) return

    // 技能窗口的无敌相位：不依赖 anvilcraft:invulnerable，自己拦
    if (inInvulnPhase(W.d_p)) return CurioEffects.multiplyDamage(0)

    if (isFeigning(W.d_p)) {
      W.d_p.persistentData.putFloat('stuckWatchPool', 0)
      return
    }

    W.d_amount = ctx.damage()
    W.d_hp     = W.d_p.getHealth() + W.d_p.getAbsorptionAmount()
    W.d_lethal = W.d_amount >= W.d_hp

    if (W.d_lethal) {
      // 读不到的键返回 undefined，用 >= 会永远为 false，第一次挡灾就不会触发
      W.d_ready = W.d_p.persistentData.getLong('stuckWatchSaveReady').orElse(0)
      if (!(W.d_ready > 0)) W.d_ready = 0
      // 优先级：双生挡灾 > 手册假死 > 虹光龙鳞复活 > 怀表借时
      if (higherPriorityTakes(W.d_p)) return
      if (!(nowMs() < W.d_ready)) {
        W.d_p.persistentData.putLong('stuckWatchSaveReady', nowMs() + SAVE_MS)
        W.d_hist = POS_HISTORY.get(String(W.d_p.uuid))
        if (W.d_hist && W.d_hist.length >= 3) {
          W.d_old = W.d_hist[0]
          ctx.commandSucceeds('tp @s ' + W.d_old.x.toFixed(2) + ' ' + W.d_old.y.toFixed(2) + ' ' + W.d_old.z.toFixed(2))
        }
        W.d_p.invulnerableTime = 10
        W.d_p.persistentData.putFloat('stuckWatchPool', 0)
        // 借来的 4:11：到点必死，时间戳进 persistentData，重登也跑不掉
        // 已经欠着时间时不再叠加，先借的算数
        W.d_doom = W.d_p.persistentData.getLong('stuckWatchDoomAt').orElse(0)
        if (!(W.d_doom > nowMs())) {
          W.d_p.persistentData.putLong('stuckWatchDoomAt', nowMs() + SAVE_MS)
          sayDoom(W.d_p)
        }
        return CurioEffects.multiplyDamage(0)
      }
      return
    }

    W.d_pool = W.d_p.persistentData.getFloat('stuckWatchPool').orElse(0)
    if (!(W.d_pool > 0)) W.d_pool = 0
    W.d_p.persistentData.putFloat('stuckWatchPool', W.d_pool + W.d_amount * 0.66)
    W.d_p.persistentData.putInt('stuckWatchPoolStep', 3)
    W.d_p.persistentData.putLong('stuckWatchPoolAt', nowMs())
    return CurioEffects.multiplyDamage(0.34)
  },

  onTick(ctx) {
    W.t_p  = ctx.entity()
    W.t_id = String(W.t_p.uuid)

    W.t_hist = POS_HISTORY.get(W.t_id)
    if (!W.t_hist) { W.t_hist = []; POS_HISTORY.set(W.t_id, W.t_hist) }
    W.t_hist.push({ x: W.t_p.x, y: W.t_p.y, z: W.t_p.z })
    if (W.t_hist.length > 3) W.t_hist.shift()

    ctx.commandSucceeds('effect give @s ' + HASTE_ID + ' 2 1 true')

  },

  onActivate(ctx) {
    W.a_p = ctx.entity()
    W.a_ready = W.a_p.persistentData.getLong('stuckWatchSkillReady').orElse(0)
    if (!(W.a_ready > 0)) W.a_ready = 0
    W.a_now = nowMs()

    if (W.a_now < W.a_ready) {
      W.a_left = Math.ceil((W.a_ready - W.a_now) / 1000)
      try {
        W.a_p.sendOverlayMessage($SwComponent.literal('还没到 4:11（' + W.a_left + ' 秒）'))
      } catch (e) {}
      return
    }

    // 技能持续 4:11，结束后再 4:11 冷却
    W.a_p.persistentData.putLong('stuckWatchSkillReady', W.a_now + SKILL_MS + SKILL_CD_MS)
    W.a_p.persistentData.putLong('naicStopAt', W.a_now + STOP_MS)

    // 主动技能同样是「借 4:11」：到期必死，先借的算数
    W.a_doom = W.a_p.persistentData.getLong('stuckWatchDoomAt').orElse(0)
    if (!(W.a_doom > W.a_now)) {
      W.a_p.persistentData.putLong('stuckWatchDoomAt', W.a_now + SKILL_MS)
      sayDoom(W.a_p)
    }

    ctx.commandSucceeds('effect give @s ' + INVUL_ID + ' 2 0 true')
  }

})

})()

