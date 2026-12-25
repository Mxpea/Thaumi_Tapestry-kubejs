// 秘术织锦 — 飞行状态效果运行时兜底上限（apothic_attributes:flying 最多 8 分钟，astral_dimension:flight 最多 6 分钟）
// 拦截任何超过上限的有限时长飞行效果（如自定义 NBT 药水/旧存档残留），不干涉无限时长效果（duration = -1）。
(function () {
  var EFFECT_CAPS = {
    'apothic_attributes:flying': 9600, // 8 分钟
    'astral_dimension:flight': 7200    // 6 分钟
  }

  var $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $MobEffectEventApplicable = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable')
  var $ApplicableResult = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')
  var $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')

  var inReplace = false

  function effectIdOf(inst) {
    if (inst == null) return ''
    try {
      var holder = inst.getEffect()
      if (holder == null) return ''
      var opt = holder.unwrapKey()
      if (opt != null && opt.isPresent()) {
        return String(opt.get().identifier())
      }
    } catch (e) { }
    return ''
  }

  NativeEvents.onEvent($Priority.HIGH, $MobEffectEventApplicable, function (event) {
    if (inReplace) return
    var entity = event.getEntity()
    if (entity == null) return
    var lvl = null
    try { lvl = typeof entity.level === 'function' ? entity.level() : entity.level } catch (e) { }
    if (lvl == null) return
    try { if (lvl.isClientSide()) return } catch (e2) { return }

    var inst = event.getEffectInstance()
    if (inst == null) return
    var eid = effectIdOf(inst)
    var cap = EFFECT_CAPS[eid]
    if (cap === undefined) return
    try { if (Boolean(inst.isInfiniteDuration())) return } catch (e3) { }
    var dur = 0
    try { dur = Number(inst.getDuration()) } catch (e4) { return }
    if (dur <= cap) return

    event.setResult($ApplicableResult.DO_NOT_APPLY)
    inReplace = true
    try {
      entity.addEffect(new $MobEffectInstance(
        inst.getEffect(),
        cap,
        inst.getAmplifier(),
        inst.isAmbient(),
        inst.isVisible(),
        inst.showIcon()
      ))
    } finally {
      inReplace = false
    }
  })
})()
