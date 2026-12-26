// naic_abyss_gunmods.js — 深暗虚空 · 枪械专属改件（A 案：有代价的强化）
// 六件 ring：叛教者-终铸 / 七重圣礼 / 不厌 / 危难自持 / 张开的巨口 / 同罪。
// 原版枪的 NBT 与触发点见 the_deep_void 1.99.3.1.11 的 procedure 类。
(function () {
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $AbstractArrow = Java.loadClass('net.minecraft.world.entity.projectile.arrow.AbstractArrow')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $CustomData = Java.loadClass('net.minecraft.world.item.component.CustomData')
  const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectApplicable = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable')
  const $ApplicableResult = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')
  const $LivingHealEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingHealEvent')
  const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  const $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $AttrMod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Pose = Java.loadClass('net.minecraft.world.entity.Pose')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  const $ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  const $TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  const $OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
  const $AbstractHorse = Java.loadClass('net.minecraft.world.entity.animal.equine.AbstractHorse')
  const $AbstractVillager = Java.loadClass('net.minecraft.world.entity.npc.villager.AbstractVillager')

  // 这些 mod 类不能在 server_scripts 顶层 Java.loadClass：这时数据组件尚未绑定，
  // MCreator 实体类的静态初始化会抛 "Components not bound yet"。等到第一次运行时事件再加载。
  let $SoulFusedShot = null, $Bloodshot = null, $GoldenBloodshot = null
  let $IchorSpit = null, $VoidPellet = null, $ShotgunPellet = null, $PerilBullet = null, $PerilBulletNoCooldown = null
  let $DeepEffects = null, $Config = null
  let modReady = false, modWarned = false, modAttempted = false

  function ensureMod() {
    if (modReady) return true
    // 每次 JVM 只尝试一次：类初始化失败（Error）在 Rhino 里可能冒到 tick 外，
    // 不要每个 tick 重复抛 NoClassDefFoundError 刷日志。新开游戏会重置。
    if (modAttempted) return false
    modAttempted = true
    try {
      if ($SoulFusedShot == null) $SoulFusedShot = Java.loadClass('net.sombrius.thedeepvoid.entity.SoulFusedShotEntity')
      if ($Bloodshot == null) $Bloodshot = Java.loadClass('net.sombrius.thedeepvoid.entity.BloodshotEntity')
      if ($GoldenBloodshot == null) $GoldenBloodshot = Java.loadClass('net.sombrius.thedeepvoid.entity.GoldenBloodshotEntity')
      if ($IchorSpit == null) $IchorSpit = Java.loadClass('net.sombrius.thedeepvoid.entity.IchorSpitEntity')
      if ($VoidPellet == null) $VoidPellet = Java.loadClass('net.sombrius.thedeepvoid.entity.VoidPelletEntity')
      if ($ShotgunPellet == null) $ShotgunPellet = Java.loadClass('net.sombrius.thedeepvoid.entity.ShotgunPelletEntity')
      if ($PerilBullet == null) $PerilBullet = Java.loadClass('net.sombrius.thedeepvoid.entity.PerilBulletEntity')
      if ($PerilBulletNoCooldown == null) $PerilBulletNoCooldown = Java.loadClass('net.sombrius.thedeepvoid.entity.PerilBulletNoCooldownEntity')
      if ($DeepEffects == null) {
        $DeepEffects = Java.loadClass('net.sombrius.thedeepvoid.init.TheDeepVoidModMobEffects')
        ICHOR = $DeepEffects.ICHOR_BURN.holder()
        ABYSS_MARK = $DeepEffects.ABYSSAL_MARK.holder()
        HEXED = $DeepEffects.HEXED.holder()
      }
      if ($Config == null) $Config = Java.loadClass('net.sombrius.thedeepvoid.configuration.DeepVoidConfigConfiguration')
      if (SOUL_FUSED_TYPE == null) SOUL_FUSED_TYPE = $BuiltInRegistries.ENTITY_TYPE.getValue($Identifier.parse('the_deep_void:soul_fused_shot'))
      if (SHOTGUN_PELLET_TYPE == null) SHOTGUN_PELLET_TYPE = $BuiltInRegistries.ENTITY_TYPE.getValue($Identifier.parse('the_deep_void:shotgun_pellet'))
      modReady = true
      try { console.info('[naic][abyss] gunmod classes ready') } catch (eLog2) {}
      return true
    } catch (eLoad) {
      if (!modWarned) {
        modWarned = true
        try { console.warn('[naic][abyss] gunmod lazy init failed: ' + eLoad) } catch (eLog) {}
      }
      return false
    }
  }

  const RING_APOS = 'tt:abyss_ring_apostasy'
  const RING_HERESY = 'tt:abyss_ring_heresy'
  const RING_MISA = 'tt:abyss_ring_misanthropy'
  const RING_PERIL = 'tt:abyss_ring_peril'
  const RING_MAW = 'tt:abyss_ring_maw'
  const RING_SPITE = 'tt:abyss_ring_spite'

  const GUN_APOS = 'the_deep_void:apostasy'
  const GUN_HERESY = 'the_deep_void:heresy'
  const GUN_MISA = 'the_deep_void:misanthropy'
  const GUN_PERIL = 'the_deep_void:peril'
  const GUN_MAW = 'the_deep_void:eldritch_maw'
  const GUN_SPITE = 'the_deep_void:double_barrel_shotgun'

  let ICHOR = null, ABYSS_MARK = null, HEXED = null
  let PUS_DAMAGE_KEY = null

  const HEAL_BLOCK_APOS = 60
  const HEAL_BLOCK_PERIL = 60
  const HERESY_EXPOSE_TICKS = 200  // 用户 2026-12-24 改：全弹齐射后至少 10 秒不能潜行
  const MAW_MARK_MAX = 9   // 层数上限 10 层 = amplifier 0..9
  const BURN_TICKS = 220
  const BURN_MAX = 5
  const SELF_BURN_EVERY = 80
  const SPITE_EXTRA_PELLETS = 6
  const MAW_EXTRA_PELLETS = 4  // 用户 2026-12-24：深渊巨口每发 6→10 颗，方便打满 10 层印记

  // B 面「实验化改件」只在 bagB(...) 为真时生效，A 面路径保持原样。
  const APOS_B_FRAGMENTS = 12       // B面每发合计 12 枚残片（不含主弹）；弹仓上限2后原版满仓4碎片不再触发，全部由脚本补
  const APOS_B_MAG = 2              // B面弹仓压到2发
  const APOS_B_EXTRA_MAINS = 1      // 每次开火额外补1枚主弹体（连同原版主弹共2枚）
  const APOS_B_MAIN_SPEED = 3.0     // 主弹 8.0 → 3.0（不能打狙了；射程约降到37.5%）
  const APOS_B_FRAG_SPEED = 1.0     // 残片弹速恢复原版 1.0（约10格，不再0.5导致只有~5格）
  const APOS_B_FRAG_INACC = 2.0     // 原版散布6.0会让12片大量飞向旁边的怪/落空；收紧到2.0让弹片能吃到主目标
  const APOS_B_RELOAD_CD = 2        // 弹仓补满后再挂 2 tick 冷却：整段 25 tick → 约 12 tick
  const APOS_B_MAIN_DMG_MULT = 1.75 // 弹速降到3.0后补基础保住≈20：3.8×1.75=6.65，×3=19.95→ceil=20
  const APOS_B_FRAG_DMG_MULT = 1.0  // 弹速恢复1.0后不再×2补偿：基础3.8 × 速度1.0 → 仍约4/枚
  const APOS_A_SHOT_CD = 35         // A面终铸射击间隔：原版 25 tick → 35 tick
  // 异端 B · 脓血弹：多 DOT 混合，直伤压低，靠脓毒/圣露烧伤/中毒/凋零压血线。
  const HERESY_B_DMG_MULT = 0.75      // 普通/残片血弹直伤 ×0.75（“低一点”）
  const HERESY_B_SHOT_CD = 35         // B 面每次正常开火后 35 tick（原版 25t → 1.75s）
  const HERESY_B_SNIPE_SHOTS = 4.5    // 潜行独头狙：伤害约等于 4.5 发 B 面普通血弹（4–5 发之间）
  const HERESY_B_SNIPE_RANGE_MULT = 2.0 // 潜行独头狙：弹速×2 = 射程翻倍
  const HERESY_B_PUS_MAX = 5           // 自建脓毒最多 5 层（不走 MobEffect 的 amplifier）
  const HERESY_B_PUS_TICKS = 200       // 脓毒持续 10 秒；每次命中刷新
  const HERESY_B_PUS_EVERY = 40        // 脓毒每 2 秒结算一次（独立 nextTick）
  const HERESY_B_PUS_BASE = 1.0        // 脓毒每跳 = 1 + 层数 × 1
  const HERESY_B_PUS_PER_STACK = 1.0
  const HERESY_B_BURN_MAX = 5          // 圣露烧伤每次命中 +1 层，最多 5 层
  const HERESY_B_BURN_TICKS = 200
  const HERESY_B_ICHOR_EVERY = 10      // 圣露烧伤原版每 10 tick 一跳（1.25 + amplifier）
  const HERESY_B_POISON_TICKS = 100    // 中毒 I 短挂 5 秒压血线（原版毒不会直接毒死）
  const HERESY_B_POISON_EVERY = 25     // 中毒 I 原版每 25 tick 一跳
  const HERESY_B_WITHER_TICKS = 80     // 凋零 I 短挂 4 秒压回血
  const HERESY_B_WITHER_EVERY = 40     // 凋零 I 原版每 40 tick 一跳
  const MISA_B_CD_TICKS = 16        // 半自动点射：每发后 0.8 秒冷却（原版按住可连喷）
  const MISA_B_FOG_TICKS = 160     // 毒雾持续 8 秒
  const MISA_B_FOG_RADIUS = 3.5    // 毒雾半径（格）
  const MISA_B_FOG_SCAN = 5        // 每 5 tick 扫一次雾内目标；DOT 计时器仍每 tick 检查
  const MISA_B_STACK_TICKS = 20    // 雾内每秒 +1 层圣露烧伤
  const MISA_B_BURN_MAX = 5
  const MISA_B_ICHOR_TICK = 10     // 原版圣露烧伤每 10 tick 一跳（duration % 10 == 0）
  const MISA_B_POISON_TICK = 25    // 原版中毒 I 每 25 tick 一跳
  const MISA_B_WITHER_TICK = 40    // 原版凋零 I 每 40 tick 一跳
  const MISA_B_ICHOR_LINGER = 60   // 离开雾后剩余圣露烧伤最多再烧 3 秒
  const MISA_B_POISON_LINGER = 60  // 离开雾后剩余中毒最多再跳 3 秒
  const MISA_B_WITHER_LINGER = 40  // 离开雾后剩余凋零最多再跳 2 秒
  const MISA_B_SLOW_EVERY = 10
  const MISA_B_SLOW_DUR = 30       // 缓慢 I 每次刷新 1.5 秒，离开雾后自然到期
  const MAW_B_DAMAGE_MULT = 8      // 巨口 B · 独头弹：不补偿弹速，原版单颗 ×8（0.7→5.6；speed1 下实际约6）
  const MAW_B_MARK_AMP = 11        // 每次命中直接叠 12 层深渊印记（amplifier 11；不同于 A 的 10 层上限）
  const MAW_B_SPEED = 1.0          // 巨口 B：弹速 3.0→1.0，射程约缩到1/3，避免和异端单发狙抢远程定位
  const MAW_B_MARK_TICKS = 12      // 印记保持原版 12 tick；到期后原版还会延迟 8 tick 引爆
  const MAW_B_SHOT_CD = 30         // 射击间隔 30 tick（1.5 秒）> 印记到期+延迟引爆的 20 tick：一发一爆
  const SPITE_B_INACC = 24.0       // 原版 60/35 的散弹扩散收窄到 24
  const SPITE_B_PER_DEBUFF = 2     // 自身每有 1 种负面效果，这次射击多 2 颗弹丸
  const SPITE_B_BASE_PELLETS = 12  // 原版双管霰弹每发 12 颗，用于反馈「12 → 18」这类计数

  let SOUL_FUSED_TYPE = null, SHOTGUN_PELLET_TYPE = null

  let clock = 0
  let burstBusy = false
  let scaleBusy = false
  let mawBusy = false
  let spiteAdding = false
  let mawAdding = false
  let aposBBusy = false
  let bLogged = {}
  const B_DEBUG_LOG = false
  function bLog(msg) { if (!B_DEBUG_LOG) return; try { console.info('[tt][abyss][B] ' + msg) } catch (eLg) {} }
  function bWarnOnce(tag, err) {
    if (bLogged[tag]) return
    bLogged[tag] = true
    try { console.warn('[naic][abyss][B] ' + tag + ' failed: ' + err) } catch (eLg2) {}
  }

  // B 面范围/传染效果不得误伤队友、村民与已驯服宠物。
  function isFriendlyFireTarget(target, owner) {
    if (target == null) return true
    if (target === owner) return true
    if (target instanceof $Player) return true
    try { if (target instanceof $TamableAnimal && target.isTame()) return true } catch (eFT) {}
    try { if (target instanceof $AbstractHorse && target.isTamed()) return true } catch (eFH) {}
    try {
      if (target instanceof $OwnableEntity) {
        if (typeof target.getOwnerReference === 'function' && target.getOwnerReference() != null) return true
        if (typeof target.getOwnerUUID === 'function' && target.getOwnerUUID() != null) return true
      }
    } catch (eFO) {}
    try { if (target instanceof $AbstractVillager) return true } catch (eFV) {}
    return false
  }

  const APOS_STATE = new Map()      // uuid -> { kind:'reload'|'shot', due, before, extra }
  const APOS_A_CD = new Map()       // uuid -> clock：A面下一 tick 把这一发冷却校准到35 tick
  const APOS_HEAL_UNTIL = new Map() // uuid -> clock
  const APOS_B_SHOT = new Map()     // uuid -> { tick, mainSeen }
  const APOS_B_RELOAD = new Map()   // uuid -> { tick }
  const HERESY_SHOT = new Map()     // uuid -> { tick, volley, golden, full }
  const HERESY_B_SNIPE = new Map()  // uuid -> { tick, spawned }：B 面潜行单发狙，只放行第一颗原版齐射弹
  const HERESY_B_CD = new Map()     // uuid -> clock：下一 tick 把这一发的冷却校准为 35 tick
  const PUS_B_VICTIMS = new Map()   // entity uuid -> { target, stacks, nextTick, expireAt, logged }：脓血独立 DOT 时钟
  const HERESY_EXPOSE = new Map()   // uuid -> clock
  const HERESY_RELOAD = new Map()   // uuid -> { before }
  const HERESY_WARN = new Map()     // uuid -> 上次显示“暴露中，无法潜行”的 clock
  const PERIL_HEAL_UNTIL = new Map()
  const PERIL_ADR_SPEED = new Map() // uuid -> 当前已加移速比例（仅3层+）
  const MAW_RELOAD_UNTIL = new Map()
  const MAW_WATCH = new Map()       // entity uuid -> clock (直到何时允许把印记钳到上限)
  const MAW_B_FIRST = new Map()     // player uuid -> clock：这一轮的第一枚独头弹
  const MAW_B_HIT = new Map()       // entity uuid -> { until, owner }：独头弹命中后等待原版 addEffect 的窗口
  const MAW_B_WINDOW = new Map()    // player uuid -> { until, player }：开火后 20t 的印记兜底窗口（beforeHurt 没抓到也能改 12 层）
  const MAW_B_CD = new Map()        // player uuid -> clock：把这一发的冷却定为 30 tick
  const SPITE_LAST_PELLET = new Map()
  const SPITE_B_CLEAR = new Map()   // player uuid -> clock：本次开火后清空自身负面
  const MAW_LAST_PELLET = new Map()   // player uuid -> clock（每轮只补一次弹丸）
  const MISA_B_CD = new Map()       // player uuid -> clock：半自动冷却挂到枪上的时刻
  const MISA_B_FOGS = []            // { level, owner, x, y, z, r2, due }
  const MISA_B_AIR = new Map()      // IchorSpit entity id -> { level, owner, x, y, z, hit }
  const MISA_B_VICTIMS = new Map()  // entity uuid -> 独立 DOT 状态（nextIchor/nextPoison/nextWither 等）
  const BURN_STACKS = new Map()     // entity uuid -> { stacks, expireAt }
  const BURN_PENDING = new Map()    // entity uuid -> { target, n }
  const SELF_BURN_NEXT = new Map()  // player uuid -> clock
  const PERIL_B_GUARD = new Map() // uuid -> true：B面一次性护身，下一枪出手时清除
  const PERIL_B_MSG = new Map()
  const PERIL_ADR_SHOT = new Map() // uuid -> 开火前读到的肾上腺素层数（原版在自射伤害前会先把 NBT 清零）

  // 枪械零件袋（hands）：按当前主手自动视为装备那把枪的专属 ring。Ⅴ 不再兼管六环。
  function bagMode(p) {
    // Rhino 里 Optional.orElse(Integer) 返回的是 Java 包装对象，`=== 1` / `!== 1` 对它会得到 false/true。
    // 必须先 Number() 成 JS 数字，否则写进 1 也永远判成 A 面。
    try { return num(p.persistentData.getInt('naicGunBagSide').orElse(0), 0) } catch (eBm) { return 0 }
  }
  function bagB(p, itemId) {
    try {
      if (bagMode(p) !== 1 || CuriosUtils.findEquipped(p, 'tt:gun_parts_bag').isEmpty()) return false
      var held = heldId(p.mainHandItem)
      if (held === GUN_APOS) return itemId === RING_APOS
      if (held === GUN_HERESY) return itemId === RING_HERESY
      if (held === GUN_MISA) return itemId === RING_MISA
      if (held === GUN_PERIL) return itemId === RING_PERIL
      if (held === GUN_MAW) return itemId === RING_MAW
      if (held === GUN_SPITE) return itemId === RING_SPITE
    } catch (eBb) {}
    return false
  }
  function wornByGunBag(p, itemId) {
    try {
      if (bagMode(p) !== 0) return false
      if (CuriosUtils.findEquipped(p, 'tt:gun_parts_bag').isEmpty()) return false
      var held = heldId(p.mainHandItem)
      if (held === GUN_APOS) return itemId === RING_APOS
      if (held === GUN_HERESY) return itemId === RING_HERESY
      if (held === GUN_MISA) return itemId === RING_MISA
      if (held === GUN_PERIL) return itemId === RING_PERIL
      if (held === GUN_MAW) return itemId === RING_MAW
      if (held === GUN_SPITE) return itemId === RING_SPITE
    } catch (eW) {}
    return false
  }

  function worn(p, itemId) {
    try { if (!CuriosUtils.findEquipped(p, itemId).isEmpty()) return true } catch (eDirect) {}
    return wornByGunBag(p, itemId)
  }

  function heldId(stack) {
    try {
      if (stack == null || stack.isEmpty()) return ''
      var it = stack.getItem()
      var key = $BuiltInRegistries.ITEM.getKey(it)
      return key == null ? '' : String(key)
    } catch (e) { return '' }
  }

  function readTag(stack) {
    try {
      var comps = stack.getComponents()
      var cd = comps != null ? comps.get($DataComponents.CUSTOM_DATA) : null
      return cd != null ? cd.copyTag() : new $CompoundTag()
    } catch (e) { return new $CompoundTag() }
  }

  function writeTag(stack, tag) {
    try { $CustomData.set($DataComponents.CUSTOM_DATA, stack, tag); return true } catch (e) { return false }
  }

  function num(v, fallback) {
    try { var n = Number(v); return isNaN(n) ? fallback : n } catch (e) { return fallback }
  }

  // 26.1.2 DamageSource 的直接来源：getDirectEntity 为主，旧名兜底
  function directOf(src) {
    if (!src) return null
    try { if (typeof src.getDirectEntity === 'function') return src.getDirectEntity() } catch (e0) {}
    try { if (typeof src.getImmediate === 'function') return src.getImmediate() } catch (e1) {}
    try { return src.getEntity() } catch (e2) {}
    return null
  }

  function sourceKey(src) {
    if (!src) return ''
    try {
      var h = src.typeHolder()
      var opt = h.unwrapKey()
      if (opt.isPresent()) {
        var rk = opt.get()
        try { return String(rk.identifier()) } catch (eA) { return String(rk.location()) }
      }
    } catch (eB) {}
    try { return String(src.getMsgId()) } catch (eC) {}
    return ''
  }

  function isHarmful(inst) {
    try { return String(inst.getEffect().value().getCategory()) === 'HARMFUL' } catch (e) { return false }
  }

  // 同罪 B · 负面回收弹：数「种」不是数层；同一个效果只算 1 种。
  function countHarmfulTypes(p) {
    var n = 0
    try {
      var it = p.getActiveEffects().iterator()
      while (it.hasNext()) {
        var mi = it.next()
        if (mi != null && isHarmful(mi)) n++
      }
    } catch (eCh) {}
    return n
  }

  function clearHarmfulEffects(p) {
    try {
      var holders = []
      var it = p.getActiveEffects().iterator()
      while (it.hasNext()) {
        var mi = it.next()
        if (mi != null && isHarmful(mi)) holders.push(mi.getEffect())
      }
      for (var i = 0; i < holders.length; i++) {
        try { p.removeEffect(holders[i]) } catch (eRm) {}
      }
    } catch (eCl) {}
  }

  // =========================================================================
  // 1) 叛教者-终铸
  // =========================================================================
  // 终铸 B：12枚融魂残片，全部无穿透、恢复原版弹速1.0（约10格）；基础伤害不补偿。
  function spawnAposBFragments(p, count) {
    if (!ensureMod() || SOUL_FUSED_TYPE == null) return
    var look = p.getLookAngle()
    var dmg = num($Config.APOSTASYSOULFUSEDSHOT.get(), 3.8) * APOS_B_FRAG_DMG_MULT
    var made = 0
    for (var i = 0; i < count; i++) {
      try {
        var e = p.level.createEntity(SOUL_FUSED_TYPE)
        if (e == null) continue
        e.setOwner(p)
        e.setBaseDamage(dmg)
        e.setSilent(true)
        try { e.setPierceLevel(0) } catch (ePierce) { bWarnOnce('aposFragPierce', ePierce) }
        e.setPos(p.getX(), p.getEyeY() - 0.1, p.getZ())
        e.shoot(look.x, look.y, look.z, APOS_B_FRAG_SPEED, APOS_B_FRAG_INACC)
        p.level.addFreshEntity(e)
        made++
      } catch (eSp) { bWarnOnce('aposFragSpawn', eSp) }
    }
    bLog('apos fragments made=' + made + '/' + count)
  }

  // 终铸 B：每次开火在原版主弹之外再补 1 枚同规格主弹体。用原版主弹出膛时的位置/方向快照，
  // 不受下一 tick 玩家被后坐力推走或转头影响。调用时 aposBBusy=true，避免被当成碎片二次改弹道。
  function spawnAposBExtraMain(p, snap) {
    if (!ensureMod() || SOUL_FUSED_TYPE == null) return
    try {
      var e = p.level.createEntity(SOUL_FUSED_TYPE)
      if (e == null) return
      e.setOwner(p)
      e.setBaseDamage(num($Config.APOSTASYSOULFUSEDSHOT.get(), 3.8) * APOS_B_MAIN_DMG_MULT)
      e.setSilent(true)
      try { e.setPierceLevel(0) } catch (eMainP) { bWarnOnce('aposExtraMainPierce', eMainP) }
      e.setPos(snap.x, snap.y, snap.z)
      e.shoot(snap.lx, snap.ly, snap.lz, APOS_B_MAIN_SPEED, 0.0)
      var addedOk = p.level.addFreshEntity(e)
      var eDm = e.getDeltaMovement()
      bLog('apos B extra main made id=' + e.id + ' ok=' + addedOk + ' removed=' + e.isRemoved() + ' pos=' + e.getX() + ',' + e.getY() + ',' + e.getZ() + ' vel=' + eDm.x + ',' + eDm.y + ',' + eDm.z)
    } catch (eMainS) { bWarnOnce('aposBExtraMain', eMainS) }
  }

  // 终铸 B：原版补弹 lambda 在 +10 tick 把 rounds 写回 4 后，把余下冷却压到 2 tick。
  // A 面（worn 为真）不走这里；B 面也不享受 A 面的 25% 血量折扣，仍付原版 50%。
  function tickAposB(p, key) {
    var rd = APOS_B_RELOAD.get(key)
    if (rd !== undefined) {
      var stack = p.mainHandItem
      if (heldId(stack) !== GUN_APOS) { APOS_B_RELOAD.delete(key); return }
      var rounds = num(readTag(stack).getDoubleOr('deep_void:rounds', 0.0), 0)
      if (rounds > 0) {
        if (rounds > APOS_B_MAG) {
          var rtag = readTag(stack)
          rtag.putDouble('deep_void:rounds', APOS_B_MAG)
          writeTag(stack, rtag)
          bLog('apos B reload mag -> ' + APOS_B_MAG)
        }
        try { p.getCooldowns()['addCooldown(net.minecraft.world.item.ItemStack,int)'](stack, APOS_B_RELOAD_CD); bLog('apos B reload cooldown trimmed') } catch (eCd) { bWarnOnce('aposReloadCd', eCd) }
        APOS_B_RELOAD.delete(key)
      } else if (clock - rd.tick > 200) {
        APOS_B_RELOAD.delete(key)
      }
    }
    var sb = APOS_B_SHOT.get(key)
    if (sb !== undefined && clock > sb.tick + 2) APOS_B_SHOT.delete(key)
  }

  function tickApos(p, key) {
    var acd = APOS_A_CD.get(key)
    if (acd !== undefined && clock >= acd) {
      APOS_A_CD.delete(key)
      var acdStack = p.mainHandItem
      if (worn(p, RING_APOS) && heldId(acdStack) === GUN_APOS) {
        try { p.getCooldowns()['addCooldown(net.minecraft.world.item.ItemStack,int)'](acdStack, APOS_A_SHOT_CD); bLog('apos A shot cooldown ' + APOS_A_SHOT_CD) } catch (eAcd) { bWarnOnce('aposACd', eAcd) }
      }
    }
    var st = APOS_STATE.get(key)
    if (!st) return
    if (!worn(p, RING_APOS)) { APOS_STATE.delete(key); return }
    var stack = p.mainHandItem
    if (heldId(stack) !== GUN_APOS) { APOS_STATE.delete(key); return }
    if (clock < st.due) return
    var tag = readTag(stack)
    var rounds = num(tag.getDoubleOr('deep_void:rounds', 0.0), 0)
    if (st.kind === 'reload') {
      if (rounds > 0) {
        tag.putDouble('deep_void:rounds', 6.0)
        writeTag(stack, tag)
        var target = st.before - Math.ceil(st.before * 0.25)
        if (p.getHealth() < target) { try { p.setHealth(target) } catch (eH) {} }
        APOS_HEAL_UNTIL.set(key, clock + HEAL_BLOCK_APOS)
        APOS_STATE.delete(key)
      }
    } else if (st.kind === 'shot') {
      // A面只打主弹：原版本来会在弹数==4时多喷4片；开火前先临时设3绕过，开火扣到2后在这里还原成3。
      if (rounds === 2) {
        tag.putDouble('deep_void:rounds', 3.0)
        writeTag(stack, tag)
      }
      APOS_STATE.delete(key)
    }
  }

  // =========================================================================
  // 2) 七重圣礼
  // =========================================================================
  function heresyExposeMod(p, amount) {
    try {
      var inst = p.getAttribute($Attributes.MOVEMENT_SPEED)
      if (inst == null) return
      inst.addOrUpdateTransientModifier(new $AttrMod($Identifier.parse('tt:abyss_heresy_expose'), amount, $Op.ADD_MULTIPLIED_BASE))
    } catch (e) {}
  }

  function tickHeresy(p, key) {
    var until = HERESY_EXPOSE.get(key)
    if (until !== undefined) {
      if (clock < until) {
        try { p.setShiftKeyDown(false) } catch (eS) {}
        try { p.setPose($Pose.STANDING) } catch (eP) {}
        heresyExposeMod(p, -0.20)
      } else {
        HERESY_EXPOSE.delete(key)
        heresyExposeMod(p, 0.0)
      }
    }
    var rd = HERESY_RELOAD.get(key)
    if (rd) {
      var stack = p.mainHandItem
      if (!worn(p, RING_HERESY) || heldId(stack) !== GUN_HERESY) { HERESY_RELOAD.delete(key); return }
      var rounds = num(readTag(stack).getDoubleOr('deep_void:rounds', 0.0), 0)
      if (rounds > 0) {
        var target = rd.before - Math.ceil(rd.before * 0.25)
        if (p.getHealth() < target) { try { p.setHealth(target) } catch (eH) {} }
        HERESY_RELOAD.delete(key)
      HERESY_WARN.delete(key)
      }
    }
  }

  // 异端 B：正常/残片直伤 ×0.75 后，下一 tick 把原版 25t 冷却改成 35t（原版 procedure 会在同一 tick 先写25）。
  function tickHeresyB(p, key) {
    var cd = HERESY_B_CD.get(key)
    if (cd !== undefined && clock >= cd) {
      var stack = p.mainHandItem
      if (heldId(stack) === GUN_HERESY) {
        try { p.getCooldowns()['addCooldown(net.minecraft.world.item.ItemStack,int)'](stack, HERESY_B_SHOT_CD); bLog('heresy B shot cooldown ' + HERESY_B_SHOT_CD) } catch (eHcd) { bWarnOnce('heresyBCd', eHcd) }
      }
      HERESY_B_CD.delete(key)
    }
    var sn = HERESY_B_SNIPE.get(key)
    if (sn !== undefined && clock > sn.tick + 2) HERESY_B_SNIPE.delete(key)
  }

  // 异端 B · 脓血弹：每个目标一套独立 DOT 状态，不是新的 MobEffect。
  // 命中 +1 层脓毒（最多 5 层）和 +1 层圣露烧伤（最多 5 层），并短挂中毒 I / 凋零 I。
  // 刷新只延长各 expire/Until；nextTick / nextIchor / nextPoison / nextWither 只在首次挂状态时设置，
  // 所以重新上效果不会吞掉已经排好的下一跳。原版 Blood Boil（热血沸腾）由弹体命中自行施加。
  function pusDamageSource(level) {
    if (PUS_DAMAGE_KEY == null) PUS_DAMAGE_KEY = $ResourceKey.create($Registries.DAMAGE_TYPE, $Identifier.parse('tt:pus_blood'))
    return level.damageSources().source(PUS_DAMAGE_KEY)
  }

  function addPusBlood(victim, owner) {
    try {
      if (!(victim instanceof $LivingEntity) || !victim.isAlive() || victim.isRemoved()) return
      var key = String(victim.uuid)
      var st = PUS_B_VICTIMS.get(key)
      if (st == null || st.target !== victim || clock >= st.expireAt) {
        st = {
          target: victim, owner: (owner instanceof $Player ? owner : null), stacks: 0, burnStacks: 0,
          nextTick: clock + HERESY_B_PUS_EVERY,
          nextIchor: clock + HERESY_B_ICHOR_EVERY,
          nextPoison: clock + HERESY_B_POISON_EVERY,
          nextWither: clock + HERESY_B_WITHER_EVERY,
          ichorUntil: clock, poisonUntil: clock, witherUntil: clock,
          expireAt: clock, logged: false
        }
        PUS_B_VICTIMS.set(key, st)
      }
      st.target = victim
      if (owner instanceof $Player) st.owner = owner
      if (st.stacks < HERESY_B_PUS_MAX) st.stacks++
      if (st.burnStacks < HERESY_B_BURN_MAX) st.burnStacks++
      st.ichorUntil = clock + HERESY_B_BURN_TICKS
      st.poisonUntil = clock + HERESY_B_POISON_TICKS
      st.witherUntil = clock + HERESY_B_WITHER_TICKS
      st.expireAt = Math.max(clock + HERESY_B_PUS_TICKS, st.ichorUntil, st.poisonUntil, st.witherUntil)
      bLog('heresy B pus hit stacks=' + st.stacks + ' burn=' + st.burnStacks + ' nextTick=' + st.nextTick + ' expire=' + st.expireAt)
    } catch (ePus) { bWarnOnce('heresyBPusHit', ePus) }
  }

  function tickPusBlood() {
    if (PUS_B_VICTIMS.size === 0) return
    PUS_B_VICTIMS.forEach(function (st, key) {
      try {
        var target = st.target
        if (target == null || target.isRemoved() || !target.isAlive()) { PUS_B_VICTIMS.delete(key); return }
        if (clock >= st.expireAt) { PUS_B_VICTIMS.delete(key); return }
        var level = target.level

        if (clock >= st.nextTick) {
          var dmg = HERESY_B_PUS_BASE + st.stacks * HERESY_B_PUS_PER_STACK
          if (level != null && !level.isClientSide()) {
            try {
              if (st.owner != null) target.setLastHurtByPlayer(st.owner, 100)
              target.hurtServer(level, pusDamageSource(level), dmg)
            } catch (ePd) { bWarnOnce('heresyBPusDamage', ePd) }
          }
          st.nextTick += HERESY_B_PUS_EVERY
          if (st.nextTick <= clock) st.nextTick = clock + HERESY_B_PUS_EVERY
          bLog('heresy B pus tick dmg=' + dmg + ' stacks=' + st.stacks)
        }

        if (clock >= st.nextIchor) {
          if (clock < st.ichorUntil && st.burnStacks > 0) {
            try { target.addEffect(new $MobEffectInstance(ICHOR, HERESY_B_ICHOR_EVERY, st.burnStacks - 1, false, true)) } catch (ePe) {}
          }
          st.nextIchor += HERESY_B_ICHOR_EVERY
          if (st.nextIchor <= clock) st.nextIchor = clock + HERESY_B_ICHOR_EVERY
        }

        if (clock >= st.nextPoison) {
          if (clock < st.poisonUntil) {
            try { target.addEffect(new $MobEffectInstance($MobEffects.POISON, HERESY_B_POISON_EVERY, 0, false, true)) } catch (ePo) {}
          }
          st.nextPoison += HERESY_B_POISON_EVERY
          if (st.nextPoison <= clock) st.nextPoison = clock + HERESY_B_POISON_EVERY
        }

        if (clock >= st.nextWither) {
          if (clock < st.witherUntil) {
            try { target.addEffect(new $MobEffectInstance($MobEffects.WITHER, HERESY_B_WITHER_EVERY, 0, false, true)) } catch (eWi) {}
          }
          st.nextWither += HERESY_B_WITHER_EVERY
          if (st.nextWither <= clock) st.nextWither = clock + HERESY_B_WITHER_EVERY
        }
      } catch (ePt) { bWarnOnce('heresyBPusTick', ePt) }
    })
  }

  // isCrouching 看的是 Pose，不是 shift 字段；ServerEvents.tick 里设了也可能被当 tick 的玩家更新覆盖。
  // 在 PlayerEvents.tick（玩家 tick 之后）再强制一次站姿和 shift=false，覆盖整段 10 秒暴露。
  PlayerEvents.tick(event => {
    // 暴露期必须每 tick 覆盖站姿，不能按 tickCount % N 节流；无暴露玩家时开头直接 return。
    if (HERESY_EXPOSE.size === 0) return
    try {
      var pe = event.player
      if (pe == null) return
      var pkey = String(pe.uuid)
      var pu = HERESY_EXPOSE.get(pkey)
      if (pu !== undefined && clock < pu) {
        try {
          if (pe.isShiftKeyDown() || pe.isCrouching()) {
            var hwLast = HERESY_WARN.get(pkey)
            if (hwLast === undefined || clock - hwLast >= 20) {
              HERESY_WARN.set(pkey, clock)
              pe.sendOverlayMessage($Component.literal('暴露中：无法潜行（' + Math.ceil((pu - clock) / 20) + ' 秒）').withColor(0xff8f8f))
            }
          }
        } catch (eHW) {}
        try { pe.setShiftKeyDown(false) } catch (eS1) {}
        try { pe.setPose($Pose.STANDING) } catch (eP1) {}
      }
    } catch (e) {}
  })

  function adjustHeresyArrow(e, owner, ctx) {
    var look = owner.getLookAngle()
    var gold = e instanceof $GoldenBloodshot
    if (ctx.volley) {
      if (gold) {
        e.setBaseDamage(num($Config.HERESYBLOODSHOTSHOTGUN.get(), 25.0))
        e.setPierceLevel(2)
        e.shoot(look.x, look.y, look.z, 5.0, 0.0)
      } else {
        e.setPierceLevel(1)
        e.shoot(look.x, look.y, look.z, 4.0, 1.0)
      }
    } else if (gold) {
      // 普通/满仓的黄金血弹：统一抬到普通血弹的弹伤（4.0）
      e.setBaseDamage(num($Config.HERESYBLOODSHOT.get(), 4.0))
    }
  }

  // =========================================================================
  // 3) 不厌
  // =========================================================================
  function setBurn(target, stacks) {
    try {
      target.addEffect(new $MobEffectInstance(ICHOR, BURN_TICKS, stacks - 1, false, true))
      BURN_STACKS.set(String(target.uuid), { stacks: stacks, expireAt: clock + BURN_TICKS })
    } catch (e) {}
  }

  function addBurnStack(target, add) {
    if (target == null || !target.isAlive()) return
    var key = String(target.uuid)
    var cur = null
    try { cur = target.getEffect(ICHOR) } catch (e0) {}
    var st = BURN_STACKS.get(key)
    var base = 0
    if (cur != null) base = st ? st.stacks : cur.getAmplifier() + 1
    var next = base + add
    if (next < 1) next = 1
    if (next > BURN_MAX) next = BURN_MAX
    setBurn(target, next)
  }

  function processBurnPending() {
    if (BURN_PENDING.size === 0) return
    BURN_PENDING.forEach(function (v, key) {
      try {
        var target = v.target
        if (target == null || !target.isAlive()) return
        var cur = target.getEffect(ICHOR)
        var st = BURN_STACKS.get(key)
        var base = (cur != null && st != null) ? st.stacks : 0
        var next = base + v.n
        if (next < 1) next = 1
        if (next > BURN_MAX) next = BURN_MAX
        setBurn(target, next)
      } catch (e) {}
    })
    BURN_PENDING.clear()
  }

  function perilGuardSet(p, on) {
    try {
      var ms = p.getAttribute($Attributes.MOVEMENT_SPEED)
      if (ms != null) ms.addOrUpdateTransientModifier(new $AttrMod($Identifier.parse('tt:peril_b_speed'), on ? 0.20 : 0.0, $Op.ADD_MULTIPLIED_BASE))
      var kb = p.getAttribute($Attributes.KNOCKBACK_RESISTANCE)
      if (kb != null) kb.addOrUpdateTransientModifier(new $AttrMod($Identifier.parse('tt:peril_b_kb'), on ? 1.0 : 0.0, $Op.ADDITION))
    } catch (eG) {}
  }
  function clearPerilGuard(p, key) {
    if (!PERIL_B_GUARD.has(key)) return
    PERIL_B_GUARD.delete(key)
    perilGuardSet(p, false)
  }

  function perilAdrenalineOf(p) {
    try {
      if (heldId(p.mainHandItem) !== GUN_PERIL) return 0
      return Math.floor(num(readTag(p.mainHandItem).getDoubleOr('adrenaline', 0.0), 0))
    } catch (ePA) { return 0 }
  }
  function perilSetSpeedMod(p, pct) {
    try {
      var inst = p.getAttribute($Attributes.MOVEMENT_SPEED)
      if (inst != null) inst.addOrUpdateTransientModifier(new $AttrMod($Identifier.parse('tt:abyss_peril_adrenaline_speed'), pct, $Op.ADD_MULTIPLIED_BASE))
    } catch (ePS) {}
  }
  function tickPerilAdrenaline(p, key) {
    var next = 0
    if (worn(p, RING_PERIL)) {
      var adr = perilAdrenalineOf(p)
      if (adr >= 5) next = 0.20
      else if (adr >= 3) next = 0.10
    }
    var prev = PERIL_ADR_SPEED.get(key)
    if (prev === undefined && next === 0) return
    if (prev === next) return
    perilSetSpeedMod(p, next)
    if (next === 0) PERIL_ADR_SPEED.delete(key)
    else PERIL_ADR_SPEED.set(key, next)
  }

  function tickMisanthropy(p, key) {
    if (!worn(p, RING_MISA)) { SELF_BURN_NEXT.delete(key); return }
    var nxt = SELF_BURN_NEXT.get(key)
    if (nxt === undefined) { SELF_BURN_NEXT.set(key, clock + SELF_BURN_EVERY); return }
    if (clock >= nxt) {
      addBurnStack(p, 1)
      SELF_BURN_NEXT.set(key, clock + SELF_BURN_EVERY)
    }
  }

  // =========================================================================
  // 3b) 不厌 B · 毒雾阵地
  // =========================================================================
  // B 面慢点射：开火后下一 tick 才给枪挂冷却，避免在本次 use 之前把自己卡住。
  function tickMisanthropyB(p, key) {
    var due = MISA_B_CD.get(key)
    if (due === undefined || clock < due) return
    MISA_B_CD.delete(key)
    var stack = p.mainHandItem
    if (heldId(stack) !== GUN_MISA) return
    try { p.getCooldowns()['addCooldown(net.minecraft.world.item.ItemStack,int)'](stack, MISA_B_CD_TICKS); bLog('misa B cooldown ' + MISA_B_CD_TICKS) } catch (eMcd) { bWarnOnce('misaBCd', eMcd) }
  }

  // 巨口 B · 独头弹：原版每次射击会挂 25 tick（Marksman 45 tick）冷却。
  // B 的印记只有 30 tick，下一 tick 把冷却改成 20 tick，保证下一发总能赶在引爆前续层。
  function tickMawB(p, key) {
    var bw = MAW_B_WINDOW.get(key)
    if (bw !== undefined && clock > bw.until) MAW_B_WINDOW.delete(key)
    var due = MAW_B_CD.get(key)
    if (due === undefined || clock < due) return
    MAW_B_CD.delete(key)
    var stack = p.mainHandItem
    if (heldId(stack) !== GUN_MAW) return
    try { p.getCooldowns()['addCooldown(net.minecraft.world.item.ItemStack,int)'](stack, MAW_B_SHOT_CD); bLog('maw B cooldown ' + MAW_B_SHOT_CD) } catch (eMcd2) { bWarnOnce('mawBCd', eMcd2) }
  }

  // 同罪 B · 负面回收弹：弹丸生成完（下一 tick）再把 HARMFUL 效果全部清掉。
  function tickSpiteB(p, key) {
    var due = SPITE_B_CLEAR.get(key)
    if (due === undefined || clock < due) return
    SPITE_B_CLEAR.delete(key)
    clearHarmfulEffects(p)
  }

  // 命中/落点：同一点附近 2 格内的旧雾合并并续到 8 秒，避免连射堆出一堆重叠雾团。
  function addMisaFog(level, owner, x, y, z) {
    try {
      for (var i = 0; i < MISA_B_FOGS.length; i++) {
        var old = MISA_B_FOGS[i]
        if (old.level !== level) continue
        var dx = old.x - x, dy = old.y - y, dz = old.z - z
        if (dx * dx + dy * dy + dz * dz <= 4.0) {
          old.x = x; old.y = y; old.z = z; old.owner = owner; old.due = clock + MISA_B_FOG_TICKS
          bLog('misa fog merged/refreshed due=' + old.due)
          return
        }
      }
    } catch (eMf) { bWarnOnce('misaFogMerge', eMf) }
    MISA_B_FOGS.push({ level: level, owner: owner, x: x, y: y, z: z, r2: MISA_B_FOG_RADIUS * MISA_B_FOG_RADIUS, due: clock + MISA_B_FOG_TICKS })
    bLog('misa fog created x=' + x.toFixed(2) + ' y=' + y.toFixed(2) + ' z=' + z.toFixed(2) + ' due=' + (clock + MISA_B_FOG_TICKS))
  }

  // 给雾内目标续上“剩余 DOT 时长”，只延长离雾后的结算窗口；三条 next* 计时器原样保留。
  function fogTouch(level, target, f) {
    var key = String(target.uuid)
    var st = MISA_B_VICTIMS.get(key)
    if (st == null) {
      st = {
        target: target, level: level, ichorStacks: 1,
        nextStack: clock + MISA_B_STACK_TICKS,
        nextIchor: clock, nextPoison: clock, nextWither: clock, nextSlow: clock,
        ichorUntil: clock + MISA_B_ICHOR_LINGER,
        poisonUntil: clock + MISA_B_POISON_LINGER,
        witherUntil: clock + MISA_B_WITHER_LINGER,
        fogSeenAt: clock, expireAt: clock + MISA_B_ICHOR_LINGER
      }
      MISA_B_VICTIMS.set(key, st)
      bLog('misa fog victim added ' + key + ' clock=' + clock)
    } else {
      st.target = target; st.level = level
      if (clock >= st.expireAt) {
        // 上一轮已经烧完才再次进雾：层数从头叠。
        st.ichorStacks = 1
        st.nextStack = clock + MISA_B_STACK_TICKS
        st.nextIchor = clock; st.nextPoison = clock; st.nextWither = clock; st.nextSlow = clock
      }
    }
    st.fogSeenAt = clock
    st.ichorUntil = clock + MISA_B_ICHOR_LINGER
    st.poisonUntil = clock + MISA_B_POISON_LINGER
    st.witherUntil = clock + MISA_B_WITHER_LINGER
    st.expireAt = clock + Math.max(MISA_B_ICHOR_LINGER, Math.max(MISA_B_POISON_LINGER, MISA_B_WITHER_LINGER))
  }

  function tickMisaBFog() {
    // 1) 雾到期消失
    for (var fi = MISA_B_FOGS.length - 1; fi >= 0; fi--) {
      if (clock >= MISA_B_FOGS[fi].due) MISA_B_FOGS.splice(fi, 1)
    }

    // 2) IchorSpit 追踪：弹体消失（撞方块/寿命到）时用最后坐标补一个落点雾。
    //    命中实体的情况已由 afterHurt 直接放雾，并标记 hit，避免重复。
    if (MISA_B_AIR.size > 0) {
      var airIds = Array.from(MISA_B_AIR.keys())
      for (var ai = 0; ai < airIds.length; ai++) {
        var aid = airIds[ai], tr = MISA_B_AIR.get(aid)
        if (tr == null) continue
        var te = null
        try { te = tr.level.getEntity(aid) } catch (eGet) {}
        if (te != null && !te.isRemoved()) {
          tr.x = te.getX(); tr.y = te.getY(); tr.z = te.getZ()
          continue
        }
        MISA_B_AIR.delete(aid)
        if (!tr.hit) addMisaFog(tr.level, tr.owner, tr.x, tr.y, tr.z)
      }
    }

    // 3) 每 5 tick 扫描雾内目标；只续“剩余时长”和叠层，不重置三条 DOT 计时器。
    if (MISA_B_FOGS.length > 0 && clock % MISA_B_FOG_SCAN === 0) {
      for (var fj = 0; fj < MISA_B_FOGS.length; fj++) {
        var f = MISA_B_FOGS[fj]
        if (clock >= f.due) continue
        try {
          var r = MISA_B_FOG_RADIUS
          var box = new $AABB(f.x - r, f.y - r, f.z - r, f.x + r, f.y + r, f.z + r)
          // 26.1.2 的 Level.getEntities 同时有 Entity 与 EntityTypeTest 两个三参重载，Rhino 无法从 null 推断；
          // 改用无歧义的 getEntitiesOfClass（同 mawBurstAround 已验证的写法）。
          var list = f.level.getEntitiesOfClass($LivingEntity, box)
          for (var li = 0; li < list.size(); li++) {
            var t = list.get(li)
            if (t == null || t.isRemoved() || !t.isAlive() || t === f.owner) continue
            if (isFriendlyFireTarget(t, f.owner)) continue
            var dx = t.getX() - f.x, dy = t.getY() - f.y, dz = t.getZ() - f.z
            if (dx * dx + dy * dy + dz * dz > f.r2) continue
            fogTouch(f.level, t, f)
          }
        } catch (eScan) { bWarnOnce('misaFogScan', eScan) }
        try {
          f.level.sendParticles($ParticleTypes.SPORE_BLOSSOM_AIR, f.x, f.y + 0.8, f.z, 6, 1.8, 0.5, 1.8, 0.01)
        } catch (ePart) { bWarnOnce('misaFogParticles', ePart) }
      }
    }

    // 4) 每个目标自己的 DOT 时钟：nextIchor / nextPoison / nextWither 各自到点才挂一次效果。
    //    每次挂的 duration 正好等于该效果的一跳间隔（ICHOR 10 / POISON 25 / WITHER 40），
    //    所以一跳都不会因为刷新雾而被重置吞掉；离开雾只是不再续窗口。
    if (MISA_B_VICTIMS.size > 0) {
      MISA_B_VICTIMS.forEach(function (st, key) {
        var target = st.target
        if (target == null || target.isRemoved() || !target.isAlive()) { MISA_B_VICTIMS.delete(key); return }
        if (!st.logged) { st.logged = true; bLog('misa fog victim ticking ' + key + ' stacks=' + st.ichorStacks) }
        var inFog = (clock - st.fogSeenAt) <= MISA_B_FOG_SCAN
        if (inFog && clock >= st.nextStack) {
          if (st.ichorStacks < MISA_B_BURN_MAX) st.ichorStacks++
          st.nextStack = clock + MISA_B_STACK_TICKS
        }
        if (clock >= st.nextIchor) {
          if (clock < st.ichorUntil) {
            try { target.addEffect(new $MobEffectInstance(ICHOR, MISA_B_ICHOR_TICK, st.ichorStacks - 1, false, true)) } catch (eI) {}
          }
          st.nextIchor += MISA_B_ICHOR_TICK
        }
        if (clock >= st.nextPoison) {
          if (clock < st.poisonUntil) {
            try { target.addEffect(new $MobEffectInstance($MobEffects.POISON, MISA_B_POISON_TICK, 0, false, true)) } catch (ePo) {}
          }
          st.nextPoison += MISA_B_POISON_TICK
        }
        if (clock >= st.nextWither) {
          if (clock < st.witherUntil) {
            try { target.addEffect(new $MobEffectInstance($MobEffects.WITHER, MISA_B_WITHER_TICK, 0, false, true)) } catch (eWi) {}
          }
          st.nextWither += MISA_B_WITHER_TICK
        }
        if (inFog && clock >= st.nextSlow) {
          try { target.addEffect(new $MobEffectInstance($MobEffects.SLOWNESS, MISA_B_SLOW_DUR, 0, false, true)) } catch (eSl) {}
          st.nextSlow = clock + MISA_B_SLOW_EVERY
        }
        if (clock >= st.expireAt) MISA_B_VICTIMS.delete(key)
      })
    }
  }

  // =========================================================================
  // 5) 张开的巨口 — 额外 AoE 爆裂
  // =========================================================================
  function mawBurstAround(victim, source, dmg) {
    if (burstBusy) return
    if (!(dmg > 0)) return
    var level = victim.level
    var wearer = null
    try {
      var box = victim.getBoundingBox().inflate(32.0)
      var players = level.getEntitiesOfClass($Player, box)
      for (var i = 0; i < players.size(); i++) {
        var pl = players.get(i)
        if (worn(pl, RING_MAW)) { wearer = pl; break }
      }
    } catch (eP) {}
    if (wearer == null) return
    burstBusy = true
    try {
      var list = level.getEntitiesOfClass($LivingEntity, victim.getBoundingBox().inflate(1.0))
      for (var j = 0; j < list.size(); j++) {
        var other = list.get(j)
        if (other == null || other === victim || other === wearer) continue
        if (!other.isAlive() || other.isRemoved()) continue
        if (isFriendlyFireTarget(other, wearer)) continue
        try { other.hurtServer(level, source, dmg) } catch (eHurt) {}
      }
    } catch (e) {} finally { burstBusy = false }
  }

  // =========================================================================
  // 6) 同罪
  // =========================================================================
  function spawnSpitePellet(owner, inacc) {
    if (!ensureMod() || SHOTGUN_PELLET_TYPE == null) return
    try {
      var e = owner.level.createEntity(SHOTGUN_PELLET_TYPE)
      if (e == null) return
      var look = owner.getLookAngle()
      e.setOwner(owner)
      e.setBaseDamage(num($Config.DOUBLEBARRELSHOTGUN.get(), 0.7))
      e.setSilent(true)
      e.setPos(owner.getX(), owner.getEyeY() - 0.1, owner.getZ())
      e.shoot(look.x, look.y, look.z, 3.0, inacc === undefined ? 60.0 : inacc)
      owner.level.addFreshEntity(e)
    } catch (eSp) {}
  }

  function spreadHarmful(owner, victim) {
    try {
      if (!(victim instanceof $LivingEntity)) return
      var box = victim.getBoundingBox().inflate(3.0)
      var list = victim.level.getEntitiesOfClass($LivingEntity, box)
      var best = null
      var bestD = 1.0e9
      for (var i = 0; i < list.size(); i++) {
        var e = list.get(i)
        if (e == null || e === victim || e === owner) continue
        if (!e.isAlive() || e.isRemoved()) continue
        if (isFriendlyFireTarget(e, owner)) continue
        var d = e.distanceToSqr(victim)
        if (d < bestD) { bestD = d; best = e }
      }
      if (best == null || bestD > 9.0) return
      var it = owner.getActiveEffects().iterator()
      while (it.hasNext()) {
        var mi = it.next()
        if (!isHarmful(mi)) continue
        try { best.addEffect(new $MobEffectInstance(mi)) } catch (eAdd) {}
      }
    } catch (e) {}
  }

  // =========================================================================
  // 事件：右键（发生在原版枪 procedure 之前）
  // =========================================================================
  ItemEvents.rightClicked(event => {
    try {
      if (!ensureMod()) return
      var p = event.player
      if (!(p instanceof $Player)) return
      var stack = p.mainHandItem
      if (stack == null || stack.isEmpty()) return
      var id = heldId(stack)
      var key = String(p.uuid)
      var anyGun = (id === GUN_APOS || id === GUN_HERESY || id === GUN_MISA || id === GUN_PERIL || id === GUN_MAW || id === GUN_SPITE)
      if (anyGun && PERIL_B_GUARD.has(key)) clearPerilGuard(p, key)

      // 危难B：倒置轮盘，自射率按当前肾上腺素 1/2,1/3,1/4,1/5,1/6 递减；原版仍负责 roll。
      // 同时给 A/B 的 beforeHurt 存一份开火前层数快照：原版自射成功时先把 NBT 的 adrenaline 清成 0 再 hurt，
      // 到 beforeHurt 再读 mainHandItem 只能读到 0，3 层起的判断会永远失效。
      if (id === GUN_PERIL) {
        var btag = readTag(stack)
        var badr = Math.floor(num(btag.getDoubleOr('adrenaline', 0.0), 0))
        PERIL_ADR_SHOT.set(key, badr)
        if (bagB(p, RING_PERIL)) {
          btag.putDouble('selfShot', Math.min(6, 2 + badr))
          writeTag(stack, btag)
        }
      }

      if (id === GUN_APOS && worn(p, RING_APOS)) {
        var tag = readTag(stack)
        var rounds = num(tag.getDoubleOr('deep_void:rounds', 0.0), 0)
        if (rounds > 0) APOS_A_CD.set(key, clock + 1)
        if (rounds <= 0) {
          APOS_STATE.set(key, { kind: 'reload', due: clock + 1, before: p.getHealth(), extra: false })
        } else if (rounds === 4) {
          tag.putDouble('deep_void:rounds', 3.0)
          writeTag(stack, tag)
          APOS_STATE.set(key, { kind: 'shot', due: clock + 1, extra: false })
        } else {
          // A面只打主弹：6 / 5 / 3 / 2 / 1 发都走原版递减即可；只有开火前是4的那发要绕过原版碎片分支。
          APOS_STATE.delete(key)
        }
      }

      // 终铸 B · 近判处刑：记住这一发（供 spawned 里补残片/调弹道），空仓时记下短换弹。
      if (id === GUN_APOS && bagB(p, RING_APOS)) {
        var abTag = readTag(stack)
        var abRounds = num(abTag.getDoubleOr('deep_void:rounds', 0.0), 0)
        if (abRounds > APOS_B_MAG) {
          abTag.putDouble('deep_void:rounds', APOS_B_MAG)
          writeTag(stack, abTag)
          bLog('apos B mag clamped ' + abRounds + ' -> ' + APOS_B_MAG)
          abRounds = APOS_B_MAG
        }
        if (abRounds > 0) {
          APOS_B_SHOT.set(key, { tick: clock, mainSeen: false })
          // 在原版开火流程之前先补一发主弹（同位置同方向，同一 tick）；这里必须用aposBBusy跳过事件改写，
          // 否则它会被当成“第一枚主弹”吃掉 mainSeen，原版主弹反而被忽略。
          if (APOS_B_EXTRA_MAINS > 0) {
            var abPreLook = p.getLookAngle()
            var abPreSnap = { x: p.getX(), y: p.getEyeY() - 0.1, z: p.getZ(), lx: abPreLook.x, ly: abPreLook.y, lz: abPreLook.z }
            aposBBusy = true
            try { for (var abpm = 0; abpm < APOS_B_EXTRA_MAINS; abpm++) spawnAposBExtraMain(p, abPreSnap) } finally { aposBBusy = false }
          }
        } else APOS_B_RELOAD.set(key, { tick: clock })
        bLog('apos click rounds=' + abRounds + ' clock=' + clock)
      }

      if (id === GUN_HERESY && worn(p, RING_HERESY)) {
        var htag = readTag(stack)
        var hr = num(htag.getDoubleOr('deep_void:rounds', 0.0), 0)
        var hgold = htag.getBooleanOr('deep_void:goldBlood', false)
        if (hr > 0) {
          var volley = hr === 7 && p.isShiftKeyDown()
          HERESY_SHOT.set(key, { tick: clock, volley: volley, golden: hgold, full: hr === 7 })
          if (volley) HERESY_EXPOSE.set(key, clock + HERESY_EXPOSE_TICKS)
        } else if (hr === -1) {
          // 上一发是全弹齐射，原版随后会把装填代价设为 45%（30% 带全套枪手甲）
          HERESY_RELOAD.set(key, { before: p.getHealth() })
        }
      }

      // 异端 B · 脓血弹：潜行满仓把原版 7 发齐射压成 1 发狙击弹（spawned 里取消其余 6 发）；
      // 所有 B 面开火后下一 tick 把冷却从原版 25t 校准为 35t。空仓/换弹不记。
      if (id === GUN_HERESY && bagB(p, RING_HERESY)) {
        var hbTag = readTag(stack)
        var hbRounds = num(hbTag.getDoubleOr('deep_void:rounds', 0.0), 0)
        if (hbRounds > 0) {
          if (Math.floor(hbRounds) === 7 && p.isShiftKeyDown()) {
            HERESY_B_SNIPE.set(key, { tick: clock, spawned: false })
          }
          HERESY_B_CD.set(key, clock + 1)
        }
        bLog('heresy B click rounds=' + hbRounds + ' shift=' + p.isShiftKeyDown() + ' clock=' + clock)
      }

      // 不厌 B · 毒雾阵地：每次真正开火后下一 tick 挂 0.8 秒冷却，按住右键不再连喷。
      if (id === GUN_MISA && bagB(p, RING_MISA)) {
        var mbTag = readTag(stack)
        var mbShot = num(mbTag.getDoubleOr('shot', 0.0), 0)
        if (mbShot > 0) MISA_B_CD.set(key, clock + 1)
        bLog('misa click shot=' + mbShot + ' clock=' + clock)
      }

      // 巨口 B · 独头弹：只在这一发真的开火（shot>0）时安排下一 tick 校准冷却。
      // 换弹（shot<=0）保持原版 12 发弹仓与 8 血代价，不享受 A 面的换弹减半。
      if (id === GUN_MAW && bagB(p, RING_MAW)) {
        var mawBTag = readTag(stack)
        var mawBShot = num(mawBTag.getDoubleOr('shot', 0.0), 0)
        if (mawBShot > 0) {
          MAW_B_CD.set(key, clock + 1)
          MAW_B_WINDOW.set(key, { until: clock + 20, player: p })
        }
        bLog('maw click shot=' + mawBShot + ' clock=' + clock)
      }

      // 同罪 B · 负面回收弹：开火后下一 tick 清空全部 HARMFUL 效果（增益保留）。
      if (id === GUN_SPITE && bagB(p, RING_SPITE)) {
        var spiteBTag = readTag(stack)
        if (num(spiteBTag.getDoubleOr('shot', 0.0), 0) > 0) SPITE_B_CLEAR.set(key, clock + 1)
        bLog('spite click shot=' + num(spiteBTag.getDoubleOr('shot', 0.0), 0))
      }

      if (id === GUN_MAW && worn(p, RING_MAW)) {
        var mtag = readTag(stack)
        var ms = num(mtag.getDoubleOr('shot', 0.0), 0)
        if (ms <= 0) {
          MAW_RELOAD_UNTIL.set(key, clock + 25)
        } else if (ms === 12) {
          // 满仓射击：自己也叠 1 层深渊印记
          var cur = p.getEffect(ABYSS_MARK)
          var amp = 0
          if (cur != null) amp = Math.min(cur.getAmplifier() + 1, MAW_MARK_MAX)
          try { p.addEffect(new $MobEffectInstance(ABYSS_MARK, 12, amp)) } catch (eAdd) {}
        }
      }
    } catch (e) { bWarnOnce('rightClicked', e) }
  })

  // =========================================================================
  // 事件：实体生成（修改刚生成的原版枪弹丸）
  // =========================================================================
  function spawnMawPellet(owner) {
    try {
      var ne = owner.level.createEntity($BuiltInRegistries.ENTITY_TYPE.getValue($Identifier.parse('the_deep_void:void_pellet')))
      if (ne == null) return
      ne.setOwner(owner)
      ne.setBaseDamage($Config.ELDRITCHMAW.get())
      ne.setSilent(true)
      var look = owner.getLookAngle()
      ne.setPos(owner.getX(), owner.getEyeY() - 0.1, owner.getZ())
      ne.shoot(look.x, look.y, look.z, 3.0, 15.0)
      owner.level.addFreshEntity(ne)
    } catch (eMp) {}
  }

  NativeEvents.onEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', function (event) {
    var cancelHeresySniper = false
    try {
      if (event.loadedFromDisk() || event.getLevel().isClientSide()) return
      if (!ensureMod()) return
      if (spiteAdding || mawAdding || aposBBusy) return
      var e = event.getEntity()
      if (e == null) return
      var owner = null

      if (e instanceof $SoulFusedShot) {
        owner = e.getOwner()
        if (!(owner instanceof $Player)) return
        if (worn(owner, RING_APOS)) {
          bLog('apos A SoulFusedShot joined id=' + e.id + ' pierce=' + e.getPierceLevel() + ' base=' + e.getBaseDamage())
        }
        if (!bagB(owner, RING_APOS) || heldId(owner.mainHandItem) !== GUN_APOS) return
        var abKey = String(owner.uuid)
        var abSt = APOS_B_SHOT.get(abKey)
        if (abSt == null || abSt.tick !== clock) { bLog('apos soul shot with no pending tick=' + clock + ' has=' + (abSt != null)); return }
        var abLook = owner.getLookAngle()
        if (!abSt.mainSeen) {
          // 本发第一枚生成的融魂弹是主弹：无穿透、弹速 8→4。
          abSt.mainSeen = true
          try { e.setBaseDamage(num(e.getBaseDamage(), 0) * APOS_B_MAIN_DMG_MULT) } catch (eAbD) { bWarnOnce('aposBDirectDmg', eAbD) }
          try { e.setPierceLevel(0) } catch (ePmr) { bWarnOnce('aposMainPierce', ePmr) }
          e.shoot(abLook.x, abLook.y, abLook.z, APOS_B_MAIN_SPEED, 0.0)
          var abNowRounds = num(readTag(owner.mainHandItem).getDoubleOr('deep_void:rounds', 0.0), 0)
          var abModFrags = Math.floor(abNowRounds) === 4 ? 4 : 0
          var abExtra = APOS_B_FRAGMENTS - abModFrags
          bLog('apos B main adjusted id=' + e.id + ' roundsNow=' + abNowRounds + ' extra=' + abExtra + ' plannedTotal=' + APOS_B_FRAGMENTS)
          if (abExtra > 0) {
            aposBBusy = true
            try { spawnAposBFragments(owner, abExtra) } finally { aposBBusy = false }
          }
        } else {
          // 原版在满仓（rounds==4）时自己生的 4 枚残片：同样取消穿透，弹速保持原版1.0。
          try { e.setBaseDamage(num(e.getBaseDamage(), 0) * APOS_B_FRAG_DMG_MULT) } catch (eAbF) { bWarnOnce('aposBFragDmg', eAbF) }
          try { e.setPierceLevel(0) } catch (ePfr) { bWarnOnce('aposFragPierce', ePfr) }
          e.shoot(abLook.x, abLook.y, abLook.z, APOS_B_FRAG_SPEED, APOS_B_FRAG_INACC)
          bLog('apos B mod-fragment adjusted id=' + e.id)
        }
        return
      }

      if (e instanceof $Bloodshot || e instanceof $GoldenBloodshot) {
        owner = e.getOwner()
        if (owner instanceof $Player && worn(owner, RING_HERESY)) {
          var hc = HERESY_SHOT.get(String(owner.uuid))
          if (hc != null && hc.tick === clock) adjustHeresyArrow(e, owner, hc)
        } else if (owner instanceof $Player && bagB(owner, RING_HERESY) && heldId(owner.mainHandItem) === GUN_HERESY) {
          var hbKey = String(owner.uuid)
          var hbSnipe = HERESY_B_SNIPE.get(hbKey)
          if (hbSnipe != null && hbSnipe.tick === clock) {
            // 异端 B · 潜行大狙：只放行 7 发齐射里的第一颗；其余 6 颗在事件外 event.cancel()。
            if (hbSnipe.spawned) {
              cancelHeresySniper = true
              try { e.discard() } catch (eHbd) {}
            } else {
              hbSnipe.spawned = true
              var hbGold = e instanceof $GoldenBloodshot
              var hbNormBase = hbGold ? num($Config.HERESYGOLDENBLOODSHOT.get(), 2.5) : num($Config.HERESYBLOODSHOT.get(), 4.0)
              var hbNormSpeed = hbGold ? 5.0 : 4.0
              var hbSnipeSpeed = hbNormSpeed * HERESY_B_SNIPE_RANGE_MULT
              // 最终伤害≈弹速×baseDamage。要把大狙控制成 4.5 发普通 B 血弹的伤害，按速度翻倍折算 baseDamage。
              var hbSnipeBase = hbNormBase * HERESY_B_DMG_MULT * HERESY_B_SNIPE_SHOTS * hbNormSpeed / hbSnipeSpeed
              e.setBaseDamage(hbSnipeBase)
              var hbLook = owner.getLookAngle()
              e.shoot(hbLook.x, hbLook.y, hbLook.z, hbSnipeSpeed, 0.0)
              bLog('heresy B sniper first gold=' + hbGold + ' base=' + hbSnipeBase + ' speed=' + hbSnipeSpeed + ' shots=' + HERESY_B_SNIPE_SHOTS)
            }
          } else {
            // 异端 B · 脓血弹：普通射击/残片不改弹道/穿透/弹速，只把直伤 ×0.75；叠脓血由 beforeHurt 处理。
            try {
              var hbOld = num(e.getBaseDamage(), 0)
              e.setBaseDamage(hbOld * HERESY_B_DMG_MULT)
              bLog('heresy B bullet direct damage ' + hbOld + ' -> ' + (hbOld * HERESY_B_DMG_MULT))
            } catch (eHbm) { bWarnOnce('heresyBDirectDmg', eHbm) }
          }
        }
        if (!cancelHeresySniper) return
      }

      if (e instanceof $IchorSpit) {
        owner = e.getOwner()
        if (owner instanceof $Player && worn(owner, RING_MISA)) {
          var ilook = owner.getLookAngle()
          e.shoot(ilook.x, ilook.y, ilook.z, 3.0, 1.0)
        }
        // 不厌 B：登记自己的弹体，由 server tick 追踪坐标，落点补雾。
        if (owner instanceof $Player && bagB(owner, RING_MISA) && heldId(owner.mainHandItem) === GUN_MISA) {
          try {
            MISA_B_AIR.set(e.id, { level: e.level, owner: owner, x: e.getX(), y: e.getY(), z: e.getZ(), hit: false })
            bLog('misa air tracked id=' + e.id + ' clock=' + clock)
          } catch (eTr) {}
        }
        return
      }

      if (e instanceof $VoidPellet) {
        owner = e.getOwner()
        if (owner instanceof $Player && worn(owner, RING_MAW) && heldId(owner.mainHandItem) === GUN_MAW) {
          var mkey = String(owner.uuid)
          if (MAW_LAST_PELLET.get(mkey) !== clock) {
            MAW_LAST_PELLET.set(mkey, clock)
            mawAdding = true
            try {
              for (var mi = 0; mi < MAW_EXTRA_PELLETS; mi++) spawnMawPellet(owner)
            } finally { mawAdding = false }
          }
        }
        return
      }

      if (e instanceof $ShotgunPellet) {
        owner = e.getOwner()
        if (owner instanceof $Player) {
          if (worn(owner, RING_SPITE)) {
            var key = String(owner.uuid)
            if (SPITE_LAST_PELLET.get(key) !== clock) {
              SPITE_LAST_PELLET.set(key, clock)
              spiteAdding = true
              try {
                for (var i = 0; i < SPITE_EXTRA_PELLETS; i++) spawnSpitePellet(owner)
              } finally { spiteAdding = false }
            }
          } else if (bagB(owner, RING_SPITE) && heldId(owner.mainHandItem) === GUN_SPITE) {
            // 同罪 B · 负面回收弹：原版 60/35 散射全部收紧到 24；每 1 种负面 +2 颗弹丸。
            var skey = String(owner.uuid)
            var slook = owner.getLookAngle()
            e.shoot(slook.x, slook.y, slook.z, 3.0, SPITE_B_INACC)
            if (SPITE_LAST_PELLET.get(skey) !== clock) {
              SPITE_LAST_PELLET.set(skey, clock)
              var sbTypes = countHarmfulTypes(owner)
              var sbExtra = SPITE_B_PER_DEBUFF * sbTypes
              var sbTotal = SPITE_B_BASE_PELLETS + sbExtra
              bLog('spite B harmfulTypes=' + sbTypes + ' extra=' + sbExtra + ' total=' + sbTotal)
              if (sbExtra > 0) {
                spiteAdding = true
                try {
                  for (var si = 0; si < sbExtra; si++) spawnSpitePellet(owner, SPITE_B_INACC)
                } finally { spiteAdding = false }
              }
            }
          }
        }
        return
      }
    } catch (e) { bWarnOnce('spawned', e) }
    if (cancelHeresySniper) { try { event.setCanceled(true) } catch (eHc) {} }
  })

  // 巨口 B · 独头弹：原版一次会生 5+1 颗 VoidPellet。这里只放行每轮第一颗（改成高伤、零散布的独头弹），
  // 其余在 EntityJoinLevel 阶段用 event.cancel() 取消，避免它们也叠印记或造成伤害。
  // event.cancel()/EventExit 必须在 try/catch 之外调用。
  NativeEvents.onEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', function (event) {
    var cancelSpawn = false
    try {
      if (event.loadedFromDisk() || event.getLevel().isClientSide()) return
      if (ensureMod()) {
        var bE = event.getEntity()
        if (bE instanceof $VoidPellet) {
          var bOwner = bE.getOwner()
          if (bOwner instanceof $Player) {
            var bKey = String(bOwner.uuid)
            if (bagB(bOwner, RING_MAW) && heldId(bOwner.mainHandItem) === GUN_MAW) {
              if (MAW_B_FIRST.get(bKey) === clock) {
                cancelSpawn = true
                try { bE.discard() } catch (eDisc) {}
              } else {
                MAW_B_FIRST.set(bKey, clock)
                bLog('maw B first pellet customized clock=' + clock)
                bE.setBaseDamage(num($Config.ELDRITCHMAW.get(), 0.7) * MAW_B_DAMAGE_MULT)
                var bLook = bOwner.getLookAngle()
                bE.shoot(bLook.x, bLook.y, bLook.z, MAW_B_SPEED, 0.0)
              }
            }
          }
        }
      }
    } catch (eBv) { bWarnOnce('mawSpawn', eBv) }
    if (cancelSpawn) { if (!bLogged['mawCancelLog']) { bLogged['mawCancelLog'] = true; bLog('maw B cancel requested') } try { event.setCanceled(true) } catch (eBc) {} }
  })

  // =========================================================================
  // 受伤判定前：终铸B的每枚SoulFusedShot在该次 hurtServer 的无敌帧判断之前清 invulnerableTime。
  // KubeJS EntityEvents.beforeHurt 实际是 LivingDamageEvent.Pre（在无敌帧判定/扣减之后），
  // 在那里清零对本次伤害无效，所以必须用更早的 NeoForge LivingIncomingDamageEvent。
  // =========================================================================
  NativeEvents.onEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', function (event) {
    try {
      if (!ensureMod()) return
      var v = event.getEntity()
      var de = directOf(event.getSource())
      if (!(v instanceof $LivingEntity) || !(de instanceof $SoulFusedShot)) return
      var owner = de.getOwner()
      if (!(owner instanceof $Player)) return
      if (!bagB(owner, RING_APOS)) return
      var invBefore = v.invulnerableTime
      v.invulnerableTime = 0
      bLog('apos B early incoming id=' + de.id + ' amount=' + event.getAmount() + ' invulnBefore=' + invBefore + ' -> 0 victim=' + v.uuid)
    } catch (eAposEarly) { bWarnOnce('aposBEarlyIncoming', eAposEarly) }
  })

  // =========================================================================
  // 事件：受伤前（增伤 / 自射保命 / 换弹代价 / 印记观测）
  // =========================================================================
  EntityEvents.beforeHurt(event => {
    try {
      if (!ensureMod()) return
      var victim = event.entity
      var srcKey = sourceKey(event.source)
      var de = directOf(event.source)
      var dmg = num(event.getDamage(), 0)

      // 危难B护身：下一次开火前，减伤 30%（任何来源的受伤）。
      if (victim instanceof $Player && PERIL_B_GUARD.has(String(victim.uuid))) { dmg = dmg * 0.70; event.setDamage(dmg) }

      // 危难自持（重做）：肾上腺素 1–4 层每层使危难枪子弹伤害 +10%，到 5 层总加成改为 +66.6%。
      if (de != null && (de instanceof $PerilBullet || de instanceof $PerilBulletNoCooldown)) {
        var adrAtk = null
        try { adrAtk = event.source.getEntity() } catch (eAdrAtk) {}
        if (adrAtk instanceof $Player && worn(adrAtk, RING_PERIL)) {
          var adr = Math.floor(num(readTag(adrAtk.mainHandItem).getDoubleOr('adrenaline', 0.0), 0))
          if (adr > 0) {
            var adrPct = adr >= 5 ? 0.666 : adr * 0.10
            dmg = dmg * (1 + adrPct)
            event.setDamage(dmg)
          }
        }
      }

      // 巨口：在伤害事件（早于弹丸的 doPostHurtEffects 添加印记）就登记 watch，
      // 这样下面的 MobEffectEvent.Applicable 才能把无上限的印记钳到 10 层。
      if (de instanceof $VoidPellet) {
        var mwOwner = de.getOwner()
        if (mwOwner instanceof $Player && victim !== mwOwner) {
          if (worn(mwOwner, RING_MAW)) {
            MAW_WATCH.set(String(victim.uuid), clock + 80)
          } else if (bagB(mwOwner, RING_MAW) && heldId(mwOwner.mainHandItem) === GUN_MAW) {
            // 巨口 B：这一枚独头弹命中后，原版会紧接着 addEffect(深渊印记)；在 Applicable 里把那一次印记的时长延长。
            MAW_B_HIT.set(String(victim.uuid), { until: clock + 5, owner: mwOwner })
            bLog('maw B hit armed victim=' + String(victim.uuid) + ' clock=' + clock)
          }
        }
      }

      // 异端 B · 脓血弹：每颗 Bloodshot / GoldenBloodshot 命中活体就 +1 层脓血。
      // 不改原版齐射/残片的数量与弹道；直伤在 spawned 里 ×0.5，伤害重心转到脓血独立 DOT。
      if (de instanceof $Bloodshot || de instanceof $GoldenBloodshot) {
        var hpOwner = de.getOwner()
        if (hpOwner instanceof $Player && victim !== hpOwner && bagB(hpOwner, RING_HERESY)
            && heldId(hpOwner.mainHandItem) === GUN_HERESY) {
          addPusBlood(victim, hpOwner)
        }
      }

      // 终铸B：无敌帧清零在更早的 LivingIncomingDamageEvent 里做（见上方 apos B early incoming）。
      // 此处 beforeHurt 是 LivingDamageEvent.Pre，发生的时机已经晚于无敌帧判定，不能再在这里清零。
      // A面只打主弹，不需要重置；缠灵+25%保留。
      if (de instanceof $SoulFusedShot) {
        var aposOwner = de.getOwner()
        if (aposOwner instanceof $Player && victim instanceof $LivingEntity) {
          var aposA = worn(aposOwner, RING_APOS)
          var aposBRing = bagB(aposOwner, RING_APOS)
          bLog('apos SoulFusedShot hit id=' + de.id + ' dmg=' + dmg + ' invuln=' + victim.invulnerableTime + ' aposA=' + aposA + ' aposB=' + aposBRing + ' victim=' + victim.uuid)
          if (aposA && victim.hasEffect(HEXED)) event.setDamage(dmg * 1.25)
        }
      }

      if (victim instanceof $Player) {
        var key = String(victim.uuid)

        // 危难 A 面：0–2 层锁 1 血，3–5 层自射 ×6.66。B 面关闭 A 面，只做“前两发不致命 + 护身”。
        var perilA = worn(victim, RING_PERIL)
        var perilB = bagB(victim, RING_PERIL)
        if (srcKey === 'the_deep_void:suicide' && (perilA || perilB)) {
          var adrSnap = PERIL_ADR_SHOT.get(key)
          var adrNow = adrSnap !== undefined ? adrSnap : Math.floor(num(readTag(victim.mainHandItem).getDoubleOr('adrenaline', 0.0), 0))
          PERIL_ADR_SHOT.delete(key)
          var hp = victim.getHealth()
          if (perilA) {
            if (adrNow >= 3) { dmg = dmg * 6.66; event.setDamage(dmg) }
            if (adrNow < 3 && dmg >= hp) event.setDamage(Math.max(0, hp - 1))
          } else if (adrNow < 3) {
            // B 面：前两发自射不致命，给一层下一枪出手前有效的减伤/移速/击退抗性。
            if (dmg >= hp) event.setDamage(Math.max(0, hp - 1))
            PERIL_B_GUARD.set(key, true)
            perilGuardSet(victim, true)
          }
          PERIL_HEAL_UNTIL.set(key, clock + HEAL_BLOCK_PERIL)
        }

        // 张开的巨口：换弹的生命代价减半（原版对玩家造成 8/4 点 MAGIC 伤害）
        if (srcKey === 'minecraft:magic' && worn(victim, RING_MAW) && heldId(victim.mainHandItem) === GUN_MAW) {
          var until = MAW_RELOAD_UNTIL.get(key)
          if (until !== undefined && clock <= until) {
            event.setDamage(dmg * 0.5)
            MAW_RELOAD_UNTIL.delete(key)
          }
        }
      }
    } catch (e) {}
  })

  // =========================================================================
  // 事件：受伤后（圣露烧伤命中计数 / 同罪扩散 / 巨口爆裂 / 印记观测）
  // =========================================================================
  EntityEvents.afterHurt(event => {
    try {
      if (!ensureMod()) return
      var victim = event.entity
      var de = directOf(event.source)
      var key = String(victim.uuid)

      if (de instanceof $SoulFusedShot) {
        var aposAfterOwner = de.getOwner()
        if (aposAfterOwner instanceof $Player) {
          var aposAfterDmg = typeof event.getDamage === 'function' ? Number(event.getDamage()) : Number(event.damage)
          bLog('apos SoulFusedShot afterHurt id=' + de.id + ' dmg=' + aposAfterDmg + ' victim=' + victim.uuid)
        }
      }

      if (de instanceof $IchorSpit) {
        var mOwner = de.getOwner()
        if (mOwner instanceof $Player && worn(mOwner, RING_MISA)) {
          var v = BURN_PENDING.get(key)
          if (v == null) BURN_PENDING.set(key, { target: victim, n: 1 })
          else v.n = v.n + 1
        }
        // 不厌 B：吐沫命中活体即在其位置留下毒雾。
        if (mOwner instanceof $Player && bagB(mOwner, RING_MISA) && heldId(mOwner.mainHandItem) === GUN_MISA && victim !== mOwner) {
          try {
            var hitAir = MISA_B_AIR.get(de.id)
            if (hitAir != null) hitAir.hit = true
            addMisaFog(mOwner.level, mOwner, victim.getX(), victim.getY(), victim.getZ())
            bLog('misa B spit hit fog add clock=' + clock)
          } catch (eFogHit) { bWarnOnce('misaFogHit', eFogHit) }
        }
      }

      if (de instanceof $ShotgunPellet) {
        var sOwner = de.getOwner()
        if (sOwner instanceof $Player && worn(sOwner, RING_SPITE)) {
          spreadHarmful(sOwner, victim)
        }
      }

      if (de instanceof $VoidPellet) {
        var vOwner = de.getOwner()
        if (vOwner instanceof $Player && victim !== vOwner) {
          if (worn(vOwner, RING_MAW)) {
            MAW_WATCH.set(key, clock + 80)
          } else if (bagB(vOwner, RING_MAW) && heldId(vOwner.mainHandItem) === GUN_MAW) {
            MAW_B_HIT.set(key, { until: clock + 5, owner: vOwner })
          }
        }
      }

      if (sourceKey(event.source) === 'the_deep_void:eldritch_void') {
        var actual = typeof event.getDamage === 'function' ? Number(event.getDamage()) : Number(event.damage)
        mawBurstAround(victim, event.source, actual)
      }
    } catch (e) {}
  })

  // =========================================================================
  // 事件：每 tick（状态机收尾 / 自身叠层 / 暴露减益）
  // =========================================================================
  ServerEvents.tick(event => {
    clock = (clock + 1) % 2147483647
    if (!ensureMod()) return
    try {
      var arr = event.server.players
      for (var i = 0; i < arr.size(); i++) {
        var p = arr.get(i)
        if (p == null) continue
        var key = String(p.uuid)
        try { tickApos(p, key) } catch (eA) { bWarnOnce('tickApos', eA) }
        try { tickAposB(p, key) } catch (eAB) { bWarnOnce('tickAposB', eAB) }
        try { tickHeresy(p, key) } catch (eH) { bWarnOnce('tickHeresy', eH) }
        try { tickHeresyB(p, key) } catch (eHB) { bWarnOnce('tickHeresyB', eHB) }
        if (clock % 10 === 0) try { tickMisanthropy(p, key) } catch (eM) { bWarnOnce('tickMisanthropy', eM) }
        try { tickMisanthropyB(p, key) } catch (eMB) { bWarnOnce('tickMisanthropyB', eMB) }
        try { tickMawB(p, key) } catch (eMawB) { bWarnOnce('tickMawB', eMawB) }
        try { tickSpiteB(p, key) } catch (eSpiteB) { bWarnOnce('tickSpiteB', eSpiteB) }
        if (clock % 5 === 0) try { tickPerilAdrenaline(p, key) } catch (ePA2) {}
        try {
          var pu = PERIL_HEAL_UNTIL.get(key)
          if (pu !== undefined && clock >= pu) PERIL_HEAL_UNTIL.delete(key)
          var mu = MAW_RELOAD_UNTIL.get(key)
          if (mu !== undefined && clock >= mu) MAW_RELOAD_UNTIL.delete(key)
        } catch (eC) {}
      }
      try { tickMisaBFog() } catch (eFog) { bWarnOnce('tickMisaBFog', eFog) }
      try { tickPusBlood() } catch (ePusTick) { bWarnOnce('tickPusBlood', ePusTick) }
      processBurnPending()
      if (BURN_STACKS.size > 0) {
        BURN_STACKS.forEach(function (v, k) { if (v == null || clock >= v.expireAt) BURN_STACKS.delete(k) })
      }
      if (MAW_WATCH.size > 0) {
        MAW_WATCH.forEach(function (until, key) { if (clock >= until) MAW_WATCH.delete(key) })
      }
    } catch (e) { bWarnOnce('serverTick', e) }
  })

  // =========================================================================
  // 原生事件：治疗削减（渎神 −50% / 透支 −100%）
  // =========================================================================
  NativeEvents.onEvent($Priority.LOW, $LivingHealEvent, function (event) {
    try {
      var p = event.getEntity()
      if (!(p instanceof $Player)) return
      var key = String(p.uuid)
      var amt = event.getAmount()
      if (!(amt > 0)) return

      var perilUntil = PERIL_HEAL_UNTIL.get(key)
      if (perilUntil !== undefined && clock < perilUntil) {
        event.setAmount(0)
        return
      }
      var aposUntil = APOS_HEAL_UNTIL.get(key)
      if (aposUntil !== undefined && clock < aposUntil) {
        event.setAmount(amt * 0.5)
      }
    } catch (e) {}
  })

  // =========================================================================
  // 原生事件：负面效果持续时间 +30%（同罪）；深渊印记钳到 10 层（巨口）
  // =========================================================================
  NativeEvents.onEvent($Priority.LOW, $MobEffectApplicable, function (event) {
    if (scaleBusy) return
    try {
      var ent = event.getEntity()
      if (!(ent instanceof $Player)) return
      var inst = event.getEffectInstance()
      if (inst == null) return
      if (inst.getDuration() <= 0) return
      if (!worn(ent, RING_SPITE)) return
      if (!isHarmful(inst)) return
      var nd = Math.floor(inst.getDuration() * 1.3)
      if (nd <= inst.getDuration()) return
      event.setResult($ApplicableResult.DO_NOT_APPLY)
      scaleBusy = true
      try {
        ent.addEffect(new $MobEffectInstance(inst.getEffect(), nd, inst.getAmplifier(), inst.isAmbient(), inst.isVisible(), inst.showIcon()))
      } finally { scaleBusy = false }
    } catch (e) {}
  })

  NativeEvents.onEvent($Priority.LOW, $MobEffectApplicable, function (event) {
    if (mawBusy) return
    if (!ensureMod()) return
    try {
      var inst = event.getEffectInstance()
      if (inst == null) return
      if (!inst.getEffect().equals(ABYSS_MARK)) return
      var ent = event.getEntity()
      var key = String(ent.uuid)

      // 巨口 B · 独头弹（12层调参）：一次命中直接叠 12 层深渊印记（amplifier 11），不沿用原版的 +1 累加；
      // 印记保持原版 12 tick，原版到期后延迟 8 tick 引爆；下一次射击要 30 tick 后 → 一发一爆。
      var bHit = MAW_B_HIT.get(key)
      var bOwner = null
      var bVia = ''
      if (bHit != null && bHit.owner != null && clock < bHit.until) {
        MAW_B_HIT.delete(key)
        bOwner = bHit.owner
        try { MAW_B_WINDOW.delete(String(bOwner.uuid)) } catch (eBwDel) {}
        bVia = 'hit'
      } else if (MAW_B_WINDOW.size > 0) {
        // 兜底：有些命中路径 beforeHurt 没抓到 VoidPellet（或 afterHurt 也没进）；
        // 原版 procedure 仍会在开火后 ≤15t 调 addEffect。这里用开火时写的 20t 窗口改层数。
        var bestUntil = -1
        var bestKey = null
        MAW_B_WINDOW.forEach(function (w, wk) {
          if (w != null && w.player != null && clock <= w.until && w.until > bestUntil) { bestUntil = w.until; bestKey = wk }
        })
        if (bestKey != null) {
          var bwHit = MAW_B_WINDOW.get(bestKey)
          MAW_B_WINDOW.delete(bestKey)
          bOwner = bwHit.player
          bVia = 'shot-window'
        }
      }
      if (bOwner != null) {
        var nextAmp = MAW_B_MARK_AMP
        var nextDur = Math.max(inst.getDuration(), MAW_B_MARK_TICKS)
        event.setResult($ApplicableResult.DO_NOT_APPLY)
        mawBusy = true
        try {
          ent.addEffect(new $MobEffectInstance(ABYSS_MARK, nextDur, nextAmp, inst.isAmbient(), inst.isVisible()))
        } finally { mawBusy = false }
        bLog('maw B mark twelve via ' + bVia + ' amp=' + inst.getAmplifier() + ' -> ' + nextAmp + ' dur=' + nextDur)
        return
      }

      if (inst.getAmplifier() <= MAW_MARK_MAX) return
      var watch = MAW_WATCH.get(key)
      if (watch === undefined || clock >= watch) return
      event.setResult($ApplicableResult.DO_NOT_APPLY)
      mawBusy = true
      try {
        ent.addEffect(new $MobEffectInstance(ABYSS_MARK, 12, MAW_MARK_MAX, inst.isAmbient(), inst.isVisible()))
      } finally { mawBusy = false }
    } catch (e) {}
  })

  // =========================================================================
  // 玩家离开：清掉只在内存里的状态与留在他身上的临时速度修饰符
  // =========================================================================
  PlayerEvents.loggedOut(event => {
    try {
      var p = event.player
      if (!p) return
      var key = String(p.uuid)
      APOS_STATE.delete(key)
      APOS_A_CD.delete(key)
      APOS_HEAL_UNTIL.delete(key)
      APOS_B_SHOT.delete(key)
      APOS_B_RELOAD.delete(key)
      HERESY_SHOT.delete(key)
      HERESY_B_CD.delete(key)
      HERESY_B_SNIPE.delete(key)
      PUS_B_VICTIMS.delete(key)
      HERESY_RELOAD.delete(key)
      if (HERESY_EXPOSE.has(key)) {
        HERESY_EXPOSE.delete(key)
        heresyExposeMod(p, 0.0)
      }
      PERIL_HEAL_UNTIL.delete(key)
      PERIL_ADR_SPEED.delete(key)
      PERIL_B_GUARD.delete(key)
      PERIL_B_MSG.delete(key)
      PERIL_ADR_SHOT.delete(key)
      MAW_RELOAD_UNTIL.delete(key)
      MAW_B_FIRST.delete(key)
      MAW_B_HIT.delete(key)
      MAW_B_WINDOW.delete(key)
      MAW_B_CD.delete(key)
      SPITE_B_CLEAR.delete(key)
      SPITE_LAST_PELLET.delete(key)
      MAW_LAST_PELLET.delete(key)
      SELF_BURN_NEXT.delete(key)
      MISA_B_CD.delete(key)
    } catch (e) {}
  })

  ServerEvents.unloaded(event => {
    APOS_STATE.clear()
    APOS_A_CD.clear()
    APOS_HEAL_UNTIL.clear()
    APOS_B_SHOT.clear()
    APOS_B_RELOAD.clear()
    HERESY_SHOT.clear()
    HERESY_B_CD.clear()
    HERESY_B_SNIPE.clear()
    HERESY_EXPOSE.clear()
    HERESY_RELOAD.clear()
    HERESY_WARN.clear()
    PERIL_HEAL_UNTIL.clear()
    PERIL_ADR_SPEED.clear()
    PERIL_B_GUARD.clear()
    PERIL_B_MSG.clear()
    PERIL_ADR_SHOT.clear()
    MAW_RELOAD_UNTIL.clear()
    MAW_WATCH.clear()
    MAW_B_FIRST.clear()
    MAW_B_HIT.clear()
    MAW_B_WINDOW.clear()
    MAW_B_CD.clear()
    SPITE_B_CLEAR.clear()
    SPITE_LAST_PELLET.clear()
    MAW_LAST_PELLET.clear()
    BURN_STACKS.clear()
    BURN_PENDING.clear()
    SELF_BURN_NEXT.clear()
    MISA_B_CD.clear()
    MISA_B_FOGS.length = 0
    MISA_B_AIR.clear()
    MISA_B_VICTIMS.clear()
    PUS_B_VICTIMS.clear()
  })
})()
