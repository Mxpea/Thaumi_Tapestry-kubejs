// 秘术织锦 — 深暗虚空（the_deep_void）终局枪械弹丸伤害 +40%
// 说明：枪械伤害由独立弹丸实体/过程结算，不经过物品 attack_damage 属性修饰符。
// 事件优先级：LivingIncomingDamageEvent @ HIGH（位于维度软限制 NORMAL 与 Boss 伤害额度 LOW 之前）
// 仅强化玩家归属的弹丸，不强化怪物发射的同名弹丸或 maniac_shotgun_pellet。
(function () {
  var BUFF_MULT = 1.4

  var GUN_PROJECTILES = {
    'the_deep_void:shotgun_pellet': true,
    'the_deep_void:peril_bullet': true,
    'the_deep_void:peril_bullet_no_cooldown': true,
    'the_deep_void:bloodshot': true,
    'the_deep_void:golden_bloodshot': true,
    'the_deep_void:soul_fused_shot': true,
    'the_deep_void:void_pellet': true,
    'the_deep_void:ichor_spit': true
  }

  var TARGET_GUNS = {
    'the_deep_void:double_barrel_shotgun': true,
    'the_deep_void:peril': true,
    'the_deep_void:peril_off_hand': true,
    'the_deep_void:heresy': true,
    'the_deep_void:apostasy': true,
    'the_deep_void:eldritch_maw': true,
    'the_deep_void:misanthropy': true
  }

  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')

  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_endgame_ranged] ' + msg)
  }

  function entityTypeIdOf(entity) {
    if (entity == null) return ''
    try {
      var et = typeof entity.getEntityType === 'function' ? entity.getEntityType() : null
      if (et != null) {
        var key = $BuiltInRegistries.ENTITY_TYPE.getKey(et)
        if (key != null) return String(key)
      }
    } catch (e) {}
    try {
      if (typeof entity.getType === 'function') return String(entity.getType() || '')
    } catch (e2) {}
    return ''
  }

  function itemIdOf(stack) {
    if (stack == null) return ''
    try {
      if (stack.isEmpty()) return ''
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      return key == null ? '' : String(key)
    } catch (e) {
      return ''
    }
  }

  NativeEvents.onEvent($EventPriority.HIGH, $LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var lvl = null
    try { lvl = typeof target.level === 'function' ? target.level() : target.level } catch (e) {}
    if (lvl == null) return
    try { if (lvl.isClientSide()) return } catch (e2) { return }

    var amt = Number(event.getAmount())
    if (!(amt > 0)) return

    var source = event.getSource()
    if (source == null) return

    var owner = null
    try {
      if (typeof source.getActual === 'function') owner = source.getActual()
    } catch (e3) {}
    if (owner == null) {
      try {
        if (typeof source.getEntity === 'function') owner = source.getEntity()
      } catch (e4) {}
    }
    if (!(owner instanceof $Player)) return

    var direct = null
    try {
      if (typeof source.getDirectEntity === 'function') direct = source.getDirectEntity()
    } catch (e5) {}
    if (direct == null) {
      try {
        if (typeof source.getImmediate === 'function') direct = source.getImmediate()
      } catch (e6) {}
    }

    var matched = false
    if (direct != null) {
      var projId = entityTypeIdOf(direct)
      if (GUN_PROJECTILES[projId] === true) {
        matched = true
      } else if (direct === owner && TARGET_GUNS[itemIdOf(owner.getMainHandItem())] === true) {
        // 兜底：部分过程直接对目标 hurt() 时 directEntity 即玩家本人（仅检查主手，防副手 peril_off_hand 误增幅近战武器）
        matched = true
      }
    }
    if (!matched) return

    try {
      event.setAmount(amt * BUFF_MULT)
    } catch (e7) {
      warnOnce('setAmount', '放大枪械伤害失败: ' + e7)
    }
  })
})()
