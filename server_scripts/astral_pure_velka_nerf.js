// 将 astral_dimension:pure_velka 原版每 5 秒（100 tick）刷新的伤害吸收 V（amp=4）
// 拦截并替换为每 10 秒（200 tick）刷新的伤害吸收 I（amp=0）。
(function () {
  var $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $MobEffectEventApplicable = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable')
  var $ApplicableResult = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')
  var $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

  var TARGET_ITEM_ID = 'astral_dimension:pure_velka'
  var ORIG_DURATION = 100
  var ORIG_AMPLIFIER = 4
  var NEW_DURATION = 200
  var NEW_AMPLIFIER = 0

  var inReplace = false

  function isTargetItem(stack) {
    if (stack == null || stack.isEmpty()) return false
    try {
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      return key != null && String(key) === TARGET_ITEM_ID
    } catch (e) {
      return false
    }
  }

  function hasPureVelka(entity) {
    if (entity == null) return false
    if (entity instanceof $Player) {
      var inv = entity.getInventory()
      if (inv == null) return false
      var size = inv.getContainerSize()
      var i
      for (i = 0; i < size; i++) {
        if (isTargetItem(inv.getItem(i))) return true
      }
      return false
    }
    try {
      if (isTargetItem(entity.getMainHandItem()) || isTargetItem(entity.getOffhandItem())) {
        return true
      }
    } catch (e) { }
    return false
  }

  NativeEvents.onEvent($Priority.HIGH, $MobEffectEventApplicable, function (event) {
    if (inReplace) return
    var entity = event.getEntity()
    if (entity == null || !entity.level || entity.level.isClientSide()) return
    var inst = event.getEffectInstance()
    if (inst == null) return
    if (inst.getDuration() !== ORIG_DURATION) return
    if (inst.getAmplifier() !== ORIG_AMPLIFIER) return
    if (inst.isAmbient() || inst.isVisible()) return
    var eff = inst.getEffect()
    if (eff == null || !eff.equals($MobEffects.ABSORPTION)) return
    if (!hasPureVelka(entity)) return

    event.setResult($ApplicableResult.DO_NOT_APPLY)
    inReplace = true
    try {
      entity.addEffect(new $MobEffectInstance($MobEffects.ABSORPTION, NEW_DURATION, NEW_AMPLIFIER, false, false))
    } finally {
      inReplace = false
    }
  })
})()
