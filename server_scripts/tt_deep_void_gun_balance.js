// 秘术织锦 — 深暗虚空枪械常驻轻度回调（全维度生效）
// 事件优先级：LivingIncomingDamageEvent @ EventPriority.HIGH（位于维度软限制 NORMAL 与 Boss 伤害额度 LOW 之前）
(function () {
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')

  // 可按物品 ID 独立调参的配置表（默认统一回调至 0.70 倍）
  var GUN_DAMAGE_MULT = {
    'the_deep_void:double_barrel_shotgun': 0.70, // 怨恨（双管霰弹）
    'the_deep_void:peril': 0.70,                 // 危难（主手）
    'the_deep_void:peril_off_hand': 0.70,        // 危难（副手）
    'the_deep_void:heresy': 0.70,                // 异端
    'the_deep_void:apostasy': 0.70,              // 叛教者
    'the_deep_void:eldritch_maw': 0.70,          // 深渊巨口
    'the_deep_void:misanthropy': 0.70            // 厌世
  }

  // 弹射物实体类型 ID → 对应枪械物品 ID（不含敌方 maniac_shotgun_pellet）
  var PROJECTILE_TO_GUN = {
    'the_deep_void:shotgun_pellet': 'the_deep_void:double_barrel_shotgun',
    'the_deep_void:peril_bullet': 'the_deep_void:peril',
    'the_deep_void:peril_bullet_no_cooldown': 'the_deep_void:peril_off_hand',
    'the_deep_void:bloodshot': 'the_deep_void:heresy',
    'the_deep_void:golden_bloodshot': 'the_deep_void:heresy',
    'the_deep_void:soul_fused_shot': 'the_deep_void:apostasy',
    'the_deep_void:void_pellet': 'the_deep_void:eldritch_maw',
    'the_deep_void:ichor_spit': 'the_deep_void:misanthropy'
  }

  function levelOf(entity) {
    if (entity == null) return null
    try {
      if (typeof entity.level === 'function') return entity.level()
    } catch (e) { }
    try {
      if (entity.level) return entity.level
    } catch (e2) { }
    return null
  }

  function entityTypeIdOf(entity) {
    if (entity == null) return ''
    try {
      var key = $BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType())
      if (key != null) return String(key)
    } catch (e) { }
    return ''
  }

  function itemIdOf(stack) {
    if (stack == null) return ''
    try {
      if (stack.isEmpty()) return ''
    } catch (e) { }
    try {
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      if (key != null) return String(key)
    } catch (e2) { }
    return ''
  }

  function matchWeaponMultiplier(source) {
    var direct = null
    var attacker = null
    try { direct = source.getDirectEntity() } catch (e) { }
    try { attacker = source.getEntity() } catch (e2) { }

    // 1. 优先按弹射物实体类型 ID 识别（避免玩家切武器或双持时误判/重复乘算）
    if (direct != null) {
      var directId = entityTypeIdOf(direct)
      var mappedGun = PROJECTILE_TO_GUN[directId]
      if (mappedGun !== undefined) {
        // 若存在非玩家发射者，放行以免误伤怪物自身弹幕
        if (attacker != null && !(attacker instanceof $Player)) return null
        return GUN_DAMAGE_MULT[mappedGun]
      }
    }

    // 2. 兜底覆盖无独立弹射物或通过过程直接 hurt() 的枪械（仅在非其他弹射物来源时检查主/副手）
    if (attacker instanceof $Player && (direct == null || direct === attacker)) {
      var mainId = ''
      var offId = ''
      try { mainId = itemIdOf(attacker.getMainHandItem()) } catch (e3) { }
      if (GUN_DAMAGE_MULT[mainId] !== undefined) return GUN_DAMAGE_MULT[mainId]

      try { offId = itemIdOf(attacker.getOffhandItem()) } catch (e4) { }
      if (GUN_DAMAGE_MULT[offId] !== undefined) return GUN_DAMAGE_MULT[offId]
    }

    return null
  }

  NativeEvents.onEvent($EventPriority.HIGH, $LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var lvl = levelOf(target)
    if (lvl == null) return
    try { if (lvl.isClientSide()) return } catch (e) { return }

    var amount = Number(event.getAmount())
    if (amount <= 0) return

    var source = event.getSource()
    if (source == null) return

    var mult = matchWeaponMultiplier(source)
    if (mult === null || mult === undefined || mult === 1.0) return

    // 同一伤害事件仅缩放一次
    event.setAmount(amount * mult)
  })
})()
