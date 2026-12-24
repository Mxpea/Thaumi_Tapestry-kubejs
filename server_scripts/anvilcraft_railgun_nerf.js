// 铁砧工艺：铁砧炮（RailgunAnvilEntity）伤害削弱至 1/10（不影响普通下落铁砧）
(function () {
  var DAMAGE_MULTIPLIER = 0.1
  var $RailgunAnvilEntity = null
  var $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')

  try {
    $RailgunAnvilEntity = Java.loadClass('dev.dubhe.anvilcraft.entity.RailgunAnvilEntity')
  } catch (e) {
    console.warn('[AnvilCraft] 未找到 RailgunAnvilEntity 类，铁砧炮伤害削弱未启用: ' + e)
    return
  }

  NativeEvents.onEvent($Priority.HIGHEST, $LivingIncomingDamageEvent, function (event) {
    var source = event.getSource()
    if (source == null) return
    var direct = null
    try {
      direct = source.getImmediate()
    } catch (e) { }
    if (!(direct instanceof $RailgunAnvilEntity)) return
    event.setAmount(event.getAmount() * DAMAGE_MULTIPLIER)
  })
})()
