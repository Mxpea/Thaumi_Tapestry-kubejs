// 秘术织锦 — 自定义 NBT 飞行药水 Tooltip 兜底提示
// 说明：注册表药水时长已由 startup_scripts 直接修改（flying 3:00 / long_flying 5:00 / extra_long_flying 8:00 / flight_potion 6:00），
// 原版 Tooltip、喷溅/滞留/药箭、JEI/EMI 会自动显示新时长；本脚本仅对 custom_effects 中超时的特殊物品补一行提示。
(function () {
  var EFFECT_CAPS = {
    'apothic_attributes:flying': { ticks: 9600, label: '08:00' },
    'astral_dimension:flight': { ticks: 7200, label: '06:00' }
  }

  var $DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $ItemTooltipEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')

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

  NativeEvents.onEvent($ItemTooltipEvent, function (event) {
    var stack = event.getItemStack()
    if (stack == null) return
    try { if (stack.isEmpty()) return } catch (e) { return }

    var contents = null
    try { contents = stack.get($DataComponents.POTION_CONTENTS) } catch (e2) { return }
    if (contents == null) return

    var custom = null
    try { custom = contents.customEffects() } catch (e3) { return }
    if (custom == null || custom.isEmpty()) return

    var i
    var inst
    var capInfo
    for (i = 0; i < custom.size(); i++) {
      inst = custom.get(i)
      if (inst == null) continue
      capInfo = EFFECT_CAPS[effectIdOf(inst)]
      if (!capInfo) continue
      try {
        if (!Boolean(inst.isInfiniteDuration()) && Number(inst.getDuration()) > capInfo.ticks) {
          event.getToolTip().add($Component.literal('§e[时长上限] 飞行效果最多持续 ' + capInfo.label))
          return
        }
      } catch (e4) { }
    }
  })
})()
