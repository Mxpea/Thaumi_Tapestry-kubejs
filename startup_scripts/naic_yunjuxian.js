// naic_yunjuxian.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 命名效果
// 写法约定：函数里不用 var/const/let 声明局部变量，一律写进全局草稿对象 W。
// 原因：KubeJS 8 的 Rhino 对函数内声明有怪癖，重复声明会抛 "redeclaration of var X"，
// 而且是在调用时才炸，表现成「功能突然没了」。属性赋值没有这个问题。

const $FnDamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
const $FnComponent = Java.loadClass('net.minecraft.network.chat.Component')
const $FnParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
const $FnSoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
const $FnSoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
const $FnLivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
const $FnPlayer = Java.loadClass('net.minecraft.world.entity.player.Player')
const $FnVillager = Java.loadClass('net.minecraft.world.entity.npc.villager.Villager')
const $FnTamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
const $FnOwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
const $FnInteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
var $FnFTBChunksAPI = null
var $FnFTBProtection = null
try {
  $FnFTBChunksAPI = Java.loadClass('dev.ftb.mods.ftbchunks.api.FTBChunksAPI')
  $FnFTBProtection = Java.loadClass('dev.ftb.mods.ftbchunks.api.Protection')
} catch (eFtbLoad) { }

function isSweepProtected(player, entity) {
  if (entity instanceof $FnPlayer || entity instanceof $FnVillager) return true
  try { if (entity instanceof $FnTamableAnimal && entity.isTame()) return true } catch (e1) {}
  try { if (entity instanceof $FnOwnableEntity && entity.getOwner() != null) return true } catch (e2) {}
  if ($FnFTBChunksAPI && $FnFTBProtection) {
    try {
      var api = $FnFTBChunksAPI.api()
      if (api && api.isManagerLoaded()) {
        var mgr = api.getManager()
        if (mgr && mgr.shouldPreventInteraction(player, $FnInteractionHand.MAIN_HAND, entity.blockPosition(), $FnFTBProtection.INTERACT_ENTITY, entity)) {
          return true
        }
      }
    } catch (eFtb) { return true }
  }
  return false
}
const $FnItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const $FnDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const $FnRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
const $FnIdentifier = Java.loadClass('net.minecraft.resources.Identifier')

const LIGHT_THRESHOLD = 7          // 光照 > 7 为明态
const DARK_TICKS_TO_SWITCH = 60    // 黑暗满 3 秒切暗态
const LIGHT_HOLD_TICKS = 20        // 明亮连续满 1 秒才切回明态（迟滞，避免跑动闪形态）
const SAVE_COOLDOWN_TICKS = 2400   // 挡灾冷却 120 秒
const LOCK_TICKS = 1200            // 锁定暗态 60 秒
const MODIFIER_STEP = 5            // equipmentModifiers 每 5 tick 刷新
const GLOW_RANGE = 50.0           // 运视描边半径
const GLOW_LIFE = 40              // 每次刷新续 2 秒，避免掉帧闪
const GLOW_SOURCE = 'naic:yunjuxian'
const SHOW_FORM_MESSAGE = true

const WEAPON_JIAN = 'naic:jujian'  // 明态：巨剪「缀」
const WEAPON_LIAN = 'naic:shouqi'  // 暗态：镰刀「收讫」
const JIAN_EXTRA_DAMAGE = 3        // 剪刀附加：3 点魔法
const LIAN_EXTRA_DAMAGE = 3        // 镰刀附加：3 点虚空
const SWEEP_RADIUS = 2.5
const SWEEP_RATIO = 0.5
const SWEEP_COOLDOWN_TICKS = 10
const SWEEP_KNOCKBACK = 0.4

const STATE = new Map()
const W = {}                        // 草稿对象：所有函数共用，按前缀区分
const EXTRA_BUSY = {}               // 防重入：附加伤害再次触发 onHit 时直接跳过
let lightWarned = false

function st(player) {
  W.st_id = String(player.uuid)
  W.st_s = STATE.get(W.st_id)
  if (!W.st_s) {
    W.st_s = { dark: 0, light: 0, form: 'milk', lock: 0, cd: 0, sweepCd: 0, wp: null, last: null, warned: false, shown: 0 }
    STATE.set(W.st_id, W.st_s)
  }
  return W.st_s
}

// KubeCurios 1.2.3 的单玩家描边：只写服务端观察者状态，客户端按 outlineColor 画，
// 不碰实体的发光标记，也不影响别人。
const glowByPlayer = new Map()
let glowWarned = false

function glowRefresh(player, form) {
  if (!player) return
  W.g_color = form === 'naic' ? 0xAA00AA : 0xFFFFFF
  try {
    W.g_aabb = player.getBoundingBox().inflate(GLOW_RANGE)
    W.g_list = player.level.getEntities(player, W.g_aabb, e => e instanceof $FnLivingEntity && e !== player)
  } catch (e) {
    return
  }
  W.g_uid = String(player.uuid)
  W.g_prev = glowByPlayer.get(W.g_uid) || new Set()
  W.g_next = new Set()
  for (W.g_i = 0; W.g_i < W.g_list.size(); W.g_i++) {
    W.g_e = W.g_list.get(W.g_i)
    if (W.g_e === null || W.g_e.isRemoved()) continue
    W.g_next.add(W.g_e.id)
    try {
      CuriosUtils.setEntityGlow(player, W.g_e, W.g_color, GLOW_LIFE, GLOW_SOURCE)
    } catch (e) {
      if (!glowWarned) {
        glowWarned = true
        console.warn('[naic] 运视描边不可用（需要 KubeCurios 1.2.3 的 setEntityGlow）：' + e)
      }
      return
    }
  }
  W.g_drop = []
  W.g_prev.forEach(id => { if (!W.g_next.has(id)) W.g_drop.push(id) })
  for (W.g_i = 0; W.g_i < W.g_drop.length; W.g_i++) {
    W.g_e = player.level.getEntity(W.g_drop[W.g_i])
    if (W.g_e !== null && !W.g_e.isRemoved()) {
      try { CuriosUtils.clearEntityGlow(player, W.g_e, GLOW_SOURCE) } catch (e) {}
    }
  }
  glowByPlayer.set(W.g_uid, W.g_next)
}

function lightAt(player) {
  try {
    return player.level.getMaxLocalRawBrightness(player.blockPosition())
  } catch (e) {
    if (!lightWarned) {
      lightWarned = true
      console.warn('[naic] 读取光照失败，暂时按明亮处理：' + e)
    }
    return 15
  }
}

// 形态是粘滞的：进暗要连续黑暗 3 秒，回明要连续明亮 1 秒，中途被打断就重新计。
function currentForm(s) {
  if (s.lock > 0) return 'naic'
  return s.form
}

function say(player, text, color) {
  if (!SHOW_FORM_MESSAGE) return
  player.sendOverlayMessage($FnComponent.literal(text).withColor(color))
}

function heldWeapon(player) {
  try { return CuriosUtils.itemId(player.mainHandItem) } catch (e) { return null }
}

function isOurWeapon(id) {
  W.wid_s = String(id)
  return W.wid_s === WEAPON_JIAN || W.wid_s === WEAPON_LIAN
}

function emptyStack() {
  try { return Item.getEmpty() } catch (e) { return $FnItemStack.EMPTY }
}

function takeWeapons(player) {
  try {
    W.tw_inv = player.inventory
    W.tw_size = W.tw_inv.getSlots()
    for (W.tw_i = 0; W.tw_i < W.tw_size; W.tw_i++) {
      W.tw_stack = W.tw_inv.getStackInSlot(W.tw_i)
      if (!W.tw_stack || W.tw_stack.isEmpty()) continue
      if (isOurWeapon(CuriosUtils.itemId(W.tw_stack))) W.tw_inv.setStackInSlot(W.tw_i, emptyStack())
    }
  } catch (e) {}
}

function trimToSingle(player) {
  W.tt_kept = false
  try {
    W.tt_inv = player.inventory
    W.tt_size = W.tt_inv.getSlots()
    for (W.tt_i = 0; W.tt_i < W.tt_size; W.tt_i++) {
      W.tt_stack = W.tt_inv.getStackInSlot(W.tt_i)
      if (!W.tt_stack || W.tt_stack.isEmpty()) continue
      if (!isOurWeapon(CuriosUtils.itemId(W.tt_stack))) continue
      if (!W.tt_kept) { W.tt_kept = true; continue }
      W.tt_inv.setStackInSlot(W.tt_i, emptyStack())
    }
  } catch (e) {}
  return W.tt_kept
}

function countOurWeapons(player) {
  W.cw_n = 0
  try {
    W.cw_inv = player.inventory
    W.cw_size = W.cw_inv.getSlots()
    for (W.cw_i = 0; W.cw_i < W.cw_size; W.cw_i++) {
      W.cw_stack = W.cw_inv.getStackInSlot(W.cw_i)
      if (!W.cw_stack || W.cw_stack.isEmpty()) continue
      if (isOurWeapon(CuriosUtils.itemId(W.cw_stack))) W.cw_n = W.cw_n + 1
    }
  } catch (e) {}
  return W.cw_n
}

function summonWeapon(player, s) {
  W.sw_form = currentForm(s)
  W.sw_id = W.sw_form === 'naic' ? WEAPON_LIAN : WEAPON_JIAN
  takeWeapons(player)
  try {
    W.sw_inv = player.inventory
    W.sw_size = W.sw_inv.getSlots()
    W.sw_slot = -1
    for (W.sw_i = 0; W.sw_i < Math.min(9, W.sw_size); W.sw_i++) {
      W.sw_cur = W.sw_inv.getStackInSlot(W.sw_i)
      if (!W.sw_cur || W.sw_cur.isEmpty()) { W.sw_slot = W.sw_i; break }
    }
    if (W.sw_slot < 0) {
      for (W.sw_j = 9; W.sw_j < W.sw_size; W.sw_j++) {
        W.sw_cur2 = W.sw_inv.getStackInSlot(W.sw_j)
        if (!W.sw_cur2 || W.sw_cur2.isEmpty()) { W.sw_slot = W.sw_j; break }
      }
    }
    console.info('[naic] 凝武 空位=' + W.sw_slot)
    if (W.sw_slot < 0) {
      say(player, '背包满了，凝不出来', 0xAA0000)
      return false
    }
    W.sw_stack = Item.of(W.sw_id)
    enchantWeapon(player, W.sw_stack, W.sw_id === WEAPON_JIAN)
    console.info('[naic] 凝武 造出=' + W.sw_stack)
    W.sw_inv.setStackInSlot(W.sw_slot, W.sw_stack)
    console.info('[naic] 凝武 写入=' + W.sw_inv.getStackInSlot(W.sw_slot))
    if (W.sw_slot < 9) {
      try {
        player.selectedSlot = W.sw_slot
      } catch (e) {
        console.warn('[naic] 凝武：切快捷栏失败' + e)
      }
    }
  } catch (e) {
    console.error('[naic] 凝武失败：' + e)
    try { player.tell($FnComponent.literal('凝武失败：' + e).withColor(0xAA0000)) } catch (err) {}
    say(player, '凝武失败', 0xAA0000)
    return false
  }
  s.wp = W.sw_form === 'naic' ? 'lian' : 'jian'
  // 召唤者标记走 persistentData，给服务端扫描用（别人拿着会化掉）
  try { player.persistentData.naicWeapon = true } catch (e) {}
  say(player, W.sw_form === 'naic' ? '收讫' : '缀', 0xFFAA00)
  return true
}

// 凝武的固定附魔：巨剪 抢夺 III + 火焰附加 I，镰刀 锋利 V + 抢夺 III。
// 附魔是数据包注册表，注册期取不到，只能凝武时从 registryAccess 拿。
// 不用 registry.get(Identifier)：它会撞上 get(ResourceKey)/get(int) 的重载歧义，
// 改成遍历 entrySet 找 id，再 wrapAsHolder。
// 注意 26.1.2 里 ResourceKey 的 id 访问方法叫 identifier()，location() 已经没有了。
function enchantOne(reg, id, level, stack) {
  W.eo_iter = reg.entrySet().iterator()
  while (W.eo_iter.hasNext()) {
    W.eo_e = W.eo_iter.next()
    if (String(W.eo_e.getKey().identifier()) === id) {
      stack.enchant(reg.wrapAsHolder(W.eo_e.getValue()), level)
      return true
    }
  }
  return false
}

function enchantWeapon(player, stack, isJian) {
  try {
    W.ew_reg = player.level.registryAccess().lookup($FnRegistries.ENCHANTMENT).orElse(null)
    if (W.ew_reg === null) {
      console.warn('[naic] 取不到附魔注册表，凝武没有附魔')
      return
    }
    if (isJian) {
      enchantOne(W.ew_reg, 'minecraft:looting', 3, stack)
      enchantOne(W.ew_reg, 'minecraft:fire_aspect', 1, stack)
    } else {
      enchantOne(W.ew_reg, 'minecraft:sharpness', 5, stack)
      enchantOne(W.ew_reg, 'minecraft:looting', 3, stack)
    }
  } catch (e) {
    console.warn('[naic] 凝武附魔失败：' + e)
  }
}

function dismissWeapon(player, s) {  if (!s.wp) return
  s.wp = null
  takeWeapons(player)
  try { player.persistentData.naicWeapon = false } catch (e) {}
}

function isBoss(target) {
  try {
    W.boss_tags = target.getType().getTags().toList()
    for (W.boss_i = 0; W.boss_i < W.boss_tags.size(); W.boss_i++) {
      // 经 MC 26.1.2 javap 核验：TagKey 方法名仍为 location()（非 identifier()）
      if (String(W.boss_tags.get(W.boss_i).location()) === 'c:bosses') return true
    }
  } catch (e) {}
  try {
    return target.getMaxHealth() >= 150
  } catch (e) {
    return false
  }
}

function sweepAround(player, target, dealt) {
  W.sp_id = ''
  try { W.sp_id = String(target.uuid) } catch (e) {}
  W.sp_box = null
  try { W.sp_box = target.getBoundingBox().inflate(SWEEP_RADIUS) } catch (e) { return }
  W.sp_level = player.level
  W.sp_dmg = Math.max(1, dealt * SWEEP_RATIO)
  W.sp_list = null
  try {
    W.sp_list = W.sp_level.getEntities(player, W.sp_box, e => e.isAlive())
  } catch (e) {
    return
  }
  W.sp_src = null
  try { W.sp_src = player.damageSources().playerAttack(player) } catch (e) {}

  for (W.sp_i = 0; W.sp_i < W.sp_list.size(); W.sp_i++) {
    W.sp_e = W.sp_list.get(W.sp_i)
    if (!(W.sp_e instanceof $FnLivingEntity)) continue
    if (W.sp_e.isSpectator()) continue
    if (isSweepProtected(player, W.sp_e)) continue
    try {
      if (W.sp_id !== '' && String(W.sp_e.uuid) === W.sp_id) continue
    } catch (e) {}
    if (W.sp_src !== null) {
      try { W.sp_e.hurtServer(W.sp_level, W.sp_src, W.sp_dmg) } catch (e) {}
    }
    try {
      W.sp_dx = W.sp_e.getX() - player.getX()
      W.sp_dz = W.sp_e.getZ() - player.getZ()
      W.sp_len = Math.sqrt(W.sp_dx * W.sp_dx + W.sp_dz * W.sp_dz)
      if (W.sp_len > 0.01) W.sp_e.knockback(SWEEP_KNOCKBACK, W.sp_dx / W.sp_len, W.sp_dz / W.sp_len)
      else W.sp_e.push(player)
    } catch (e) {}
  }

  try {
    W.sp_px = target.getX()
    W.sp_py = target.getY() + 1.0
    W.sp_pz = target.getZ()
    W.sp_level.sendParticles($FnParticleTypes.SWEEP_ATTACK, W.sp_px, W.sp_py, W.sp_pz, 1, 0, 0, 0, 0)
    W.sp_level.playSound(null, W.sp_px, W.sp_py, W.sp_pz, $FnSoundEvents.PLAYER_ATTACK_SWEEP.value(), $FnSoundSource.PLAYERS, 1.0, 1.0)
  } catch (e) {}
}

// 与〔运之具现 · 圆满〕同戴时，旧双生全面让位，只生效完整态。
function hasWanmanEquipped(p) {
  try { return !CuriosUtils.findEquipped(p, 'naic:yunjuxian_wanman').isEmpty() } catch (e) { return false }
}

CurioScripts.define('naic:yunjuxian', {
  equipmentModifiers(ctx) {
    W.p = ctx.entity()
    if (hasWanmanEquipped(W.p)) return
    W.s = st(W.p)

    if (W.p.persistentData.naicDied) {
      W.p.persistentData.naicDied = false
      W.s.cd = 0
      W.s.sweepCd = 0
      W.s.wp = null
      takeWeapons(W.p)
      try { W.p.persistentData.naicWeapon = false } catch (e) {}
      W.s.lock = 0
      W.s.dark = 0
      W.s.warned = false
      W.s.shown = 0
    }

    if (W.s.lock > 0) W.s.lock = W.s.lock - MODIFIER_STEP
    if (W.s.cd > 0) W.s.cd = W.s.cd - MODIFIER_STEP
    if (W.s.sweepCd > 0) W.s.sweepCd = W.s.sweepCd - MODIFIER_STEP

    if (W.s.lock <= 0) {
      if (lightAt(W.p) > LIGHT_THRESHOLD) {
        W.s.light = Math.min(W.s.light + MODIFIER_STEP, 400)
        W.s.dark = 0
        W.s.shown = 0
      } else {
        W.s.light = 0
        if (W.s.dark <= 0 && !W.s.warned) {
          W.s.warned = true
          say(W.p, '你感到有什么不对劲', 0xAA0000)
        }
        W.s.dark = Math.min(W.s.dark + MODIFIER_STEP, 400)
        if (W.s.dark < DARK_TICKS_TO_SWITCH) {
          W.f_remain = Math.ceil((DARK_TICKS_TO_SWITCH - W.s.dark) / 20)
          if (W.s.shown !== W.f_remain) {
            W.s.shown = W.f_remain
            say(W.p, '你感到有什么不对劲（' + W.f_remain + '）', 0xAA0000)
          }
        }
      }
    }

    // 形态推进（迟滞）
    if (W.s.lock > 0) {
      W.s.form = 'naic'
    } else if (W.s.form === 'milk') {
      if (W.s.dark >= DARK_TICKS_TO_SWITCH) W.s.form = 'naic'
    } else {
      if (W.s.light >= LIGHT_HOLD_TICKS) W.s.form = 'milk'
    }

    // 暴露挡灾状态给别的手册脚本：cd<=0 表示挡灾可用
    try {
      if (!global.naicSaveCd) global.naicSaveCd = {}
      global.naicSaveCd[W.p.uuid.toString()] = W.s.cd
    } catch (e) {}

    W.f_form = currentForm(W.s)
    if (W.s.last !== W.f_form) {
      if (W.s.last !== null) {
        if (W.s.wp) {
          dismissWeapon(W.p, W.s)
          say(W.p, '运线散了', 0xAAAAAA)
        }
        if (W.f_form === 'milk') {
          W.s.warned = false
          W.s.shown = 0
          say(W.p, '你感到舒畅无比', 0xFFAA00)
        }
      }
      W.s.last = W.f_form
    }

    glowRefresh(W.p, W.f_form)

    if (W.f_form === 'milk') {
      // 武器自身就是 sword 类型，伤害/攻速由物品属性给，饰品只给移速。
      // 举盾的减速由 naic_parry.js 给 movement_speed 加瞬时修饰符，这里不读 persistentData。
      return CurioEffects.attribute('minecraft:movement_speed', 0.10, 'add_multiplied_total')
    }

    return [
      CurioEffects.attribute('minecraft:attack_damage', 5, 'add_value'),
      CurioEffects.attribute('minecraft:attack_speed', 0.10, 'add_multiplied_total'),
      CurioEffects.attribute('minecraft:entity_interaction_range', 2, 'add_value'),
      CurioEffects.attribute('minecraft:max_health', -0.10, 'add_multiplied_total')
    ]
  },

  modifyIncomingDamage(ctx) {
    W.d_p = ctx.entity()
    if (hasWanmanEquipped(W.d_p)) return
    W.d_s = st(W.d_p)
    // 假死期间别抢：读手册写在玩家身上的时间窗（Rhino 里回调内别用 const，走 W 暂存）
    try {
      W.fp_until = W.d_p.persistentData.getLong('naicFeignUntil').orElse(0)
      W.fp_now = Date.now()
      if (W.fp_until > W.fp_now) {
        return
      }
    } catch (e) {
    }
    if (ctx.damageSource().is($FnDamageTypeTags.BYPASSES_INVULNERABILITY)) return
    W.d_amount = ctx.damage()
    // 举盾 / 招架的减伤在 naic_parry.js 的 EntityEvents.beforeHurt 里结算。
    // 这里只管挡灾与明态的 25% 免伤。
    try { W.d_p.persistentData.putFloat('naicYunHpBefore', W.d_p.getHealth()) } catch (e0) {}
    if (W.d_s.cd <= 0) {
      W.d_hp = W.d_p.getHealth() + W.d_p.getAbsorptionAmount()
      W.d_lethal = W.d_amount >= W.d_hp
      W.d_heavy = W.d_amount >= W.d_p.getMaxHealth() * 0.5
      // 致死那一下交给 onFatalDamage（统一免死），这里只处理半血以上的重击
      if (W.d_lethal) return
      if (W.d_heavy) {
        W.d_s.cd = SAVE_COOLDOWN_TICKS
        // 同步框架冷却，保证 Tooltip 与脚本一致（1.3.7 接口）
        try { ctx.setFatalDamageCooldown(SAVE_COOLDOWN_TICKS) } catch (e9) {}
        W.d_s.lock = LOCK_TICKS
        W.d_s.dark = DARK_TICKS_TO_SWITCH
        say(W.d_p, '真是不小心啊，笨蛋', 0xAA0000)
        W.d_p.invulnerableTime = 30
        return CurioEffects.multiplyDamage(0)
      }
    }
    if (currentForm(W.d_s) === 'milk' && Math.random() < 0.25) {
      return CurioEffects.multiplyDamage(0)
    }
  },

  // 免死：框架按 fatalDamagePriority 从高到低问，返回要恢复的血量；null 表示让路
  onFatalDamage(ctx) {
    var p = ctx.entity()
    if (!p) return null
    if (hasWanmanEquipped(p)) return null
    W.d_p = p
    W.d_s = st(p)
    if (W.d_s.cd > 0) return null
    // 假死窗口内不抢：交给手册，避免误读假死前残留的血量快照
    try {
      var feign = p.persistentData.getLong('naicFeignUntil').orElse(0)
      if (feign > Date.now()) return null
    } catch (e0) {}

    var hpWant = p.persistentData.getFloat('naicYunHpBefore').orElse(0)
    if (!(hpWant > 1)) hpWant = 1
    hpWant = Math.min(hpWant, p.getMaxHealth())

    // 1.3.7：副作用进成功回调（使用局部变量 s，避免多人同 tick 覆写 W.d_s）
    return CurioEffects.preventDeath(hpWant, after => {
      var target = after.entity()
      if (!target) return
      var s = st(target)
      s.cd = SAVE_COOLDOWN_TICKS
      s.lock = LOCK_TICKS
      s.dark = DARK_TICKS_TO_SWITCH
      say(target, '真是不小心啊，笨蛋', 0xAA0000)
      target.invulnerableTime = 30
    })
  },
  modifyOutgoingDamage(ctx) {
    W.o_s = st(ctx.entity())
    if (hasWanmanEquipped(ctx.entity())) return
    if (currentForm(W.o_s) === 'naic') return CurioEffects.multiplyDamage(1.05)
  },

  onHit(ctx) {
    if (EXTRA_BUSY[String(ctx.entity().uuid)]) return
    W.h_p = ctx.entity()
    if (hasWanmanEquipped(W.h_p)) return
    W.h_target = ctx.target()
    if (!W.h_target) return
    W.h_s = st(W.h_p)
    W.h_dealt = ctx.damage()
    if (W.h_dealt > 0) W.h_p.heal(W.h_dealt * 0.25 + 1)

    W.h_weapon = heldWeapon(W.h_p)
    if (W.h_dealt > 0 && (W.h_weapon === WEAPON_JIAN || W.h_weapon === WEAPON_LIAN)) {
      try {
        W.h_bonus = W.h_weapon === WEAPON_JIAN ? JIAN_EXTRA_DAMAGE : LIAN_EXTRA_DAMAGE
        W.h_src = W.h_weapon === WEAPON_JIAN
          ? W.h_p.damageSources().indirectMagic(W.h_p, W.h_p)
          : W.h_p.damageSources().fellOutOfWorld()
        // fellOutOfWorld 没有攻击者归属；虚空补刀前补上玩家击杀记忆，
        // 否则击杀会丢失玩家击杀加成、经验与 killed_by_player 掉落。
        // 只补 lastHurtByPlayer，不改成带玩家的伤害源，避免再次触发 onHit 递归。
        if (W.h_weapon === WEAPON_LIAN) {
          try { W.h_target.setLastHurtByPlayer(W.h_p, 100) } catch (e0) {}
        }
        // onHit 在伤害后置事件中执行，主命中此时已经写入 20 tick 无敌帧。
        // 附加段临时清掉它，结算完毕后恢复主命中留下的无敌帧。
        W.h_inv = W.h_target.invulnerableTime
        EXTRA_BUSY[String(W.h_p.uuid)] = true
        try {
          W.h_target.invulnerableTime = 0
          W.h_target.hurtServer(W.h_p.level, W.h_src, W.h_bonus)
        } finally {
          EXTRA_BUSY[String(W.h_p.uuid)] = false
          W.h_target.invulnerableTime = W.h_inv
        }
      } catch (e) {}
    }

    if (W.h_s.sweepCd <= 0 && currentForm(W.h_s) === 'naic' && W.h_weapon === WEAPON_LIAN) {
      W.h_s.sweepCd = SWEEP_COOLDOWN_TICKS
      sweepAround(W.h_p, W.h_target, W.h_dealt)
    }

    W.h_threshold = isBoss(W.h_target) ? 0.05 : 0.10
    if (W.h_target.isAlive() && W.h_target.getHealth() <= W.h_target.getMaxHealth() * W.h_threshold) {
      try { W.h_target.setLastHurtByPlayer(W.h_p, 100) } catch (eKillOwn) {}
      W.h_target.kill(W.h_p.level)
    }
  },

  onActivate(ctx) {
    W.a_p = ctx.entity()
    if (hasWanmanEquipped(W.a_p)) { try { ctx.resetActiveSkillCooldown() } catch (eOldCd) {}; return }
    W.a_s = st(W.a_p)
    if (W.a_s.wp) {
      dismissWeapon(W.a_p, W.a_s)
      say(W.a_p, '运线散了', 0xAAAAAA)
      return
    }
    summonWeapon(W.a_p, W.a_s)
  },

  onTick(ctx) {
    W.t_p = ctx.entity()
    if (hasWanmanEquipped(W.t_p)) {
      W.t_old = st(W.t_p)
      if (W.t_old.wp) dismissWeapon(W.t_p, W.t_old)
      return
    }
    W.t_s = st(W.t_p)

    if (W.t_s.wp) {
      W.t_n = countOurWeapons(W.t_p)
      if (W.t_n <= 0) {
        // 丢出去了 / 被别的东西吃掉了：背包里数不到就清状态
        W.t_s.wp = null
        try { W.t_p.persistentData.naicWeapon = false } catch (e) {}
      } else if (W.t_n > 1) {
        // 不管怎么刷出来的第二把，都只留一把
        trimToSingle(W.t_p)
      }
    } else if (countOurWeapons(W.t_p) > 0) {
      // 没有凝武状态却带着武器（从箱子、尸体、别人手里拿回来的）：化掉
      takeWeapons(W.t_p)
      say(W.t_p, '运线散了', 0xAAAAAA)
    }

    // 姿态与武器的一致性由 naic_parry.js 的服务端 tick 检查（同一个文件里改状态，不跨脚本读写）
    if (currentForm(W.t_s) !== 'milk') return
    if (W.t_p.getFoodData().getFoodLevel() < 18) return
    if (W.t_p.getHealth() >= W.t_p.getMaxHealth()) return
    if (Math.floor(ctx.equippedTicks() / 20) % 4 === 0) W.t_p.heal(1)
  }
})

// 玩家登出与停服时清理 STATE 与 global.naicSaveCd，避免内存累积或切存档残留
try {
  var $FnLoggedOut = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
  NativeEvents.onEvent($FnLoggedOut, function (event) {
    try {
      var pl = event.getEntity()
      if (pl == null) return
      var uid = String(pl.uuid)
      STATE.delete(uid)
      if (global.naicSaveCd) delete global.naicSaveCd[uid]
    } catch (eOut) {}
  })
} catch (eLoadOut) {}

try {
  var $FnServerStopping = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  NativeEvents.onEvent($FnServerStopping, function () {
    try {
      STATE.clear()
      if (global.naicSaveCd) {
        var ks = Object.keys(global.naicSaveCd)
        var ki
        for (ki = 0; ki < ks.length; ki++) delete global.naicSaveCd[ks[ki]]
      }
    } catch (eStop) {}
  })
} catch (eLoadStop) {}

})()
