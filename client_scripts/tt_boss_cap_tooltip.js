// 秘术织锦 — Boss 伤害额度破限 / 准破限武器动态 Tooltip
(function () {
  var TOOLTIP_KEY = 'tt:boss_cap_tip'
  var $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')

  var BYPASS_TAG = $TagKey.create($Registries.ITEM, $Identifier.parse('tt:boss_cap_bypass'))
  var RELAXED_TAG = $TagKey.create($Registries.ITEM, $Identifier.parse('tt:boss_cap_relaxed'))

  var BYPASS_LINE = '§d[破限] 无视 Boss 伤害额度限制'
  var RELAXED_LINE = '§b[准破限] 对 Boss 伤害额度上限提升 50%'
  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_boss_cap_tooltip] ' + msg)
  }

  function hasItemTag(stack, tagKey) {
    if (!stack) return false
    try {
      if (stack.isEmpty()) return false
    } catch (e) {
      return false
    }
    try {
      var holder = stack.typeHolder()
      if (holder != null) {
        return Boolean(holder['is(net.minecraft.tags.TagKey)'](tagKey))
      }
    } catch (e2) {
      warnOnce('holderIs', 'holder.is(TagKey) 失败: ' + e2)
    }
    try {
      return Boolean(stack['is(net.minecraft.tags.TagKey)'](tagKey))
    } catch (e3) {
      warnOnce('stackIs', 'stack.is(TagKey) 失败: ' + e3)
    }
    return false
  }

  ItemEvents.modifyTooltips(function (event) {
    event.modifyAll(function (tooltip) {
      tooltip.dynamic(TOOLTIP_KEY)
    })
  })

  ItemEvents.dynamicTooltips(TOOLTIP_KEY, function (event) {
    var stack = event.item
    if (!stack) return
    if (hasItemTag(stack, BYPASS_TAG)) {
      event.add([$Component.literal(BYPASS_LINE)])
      return
    }
    if (hasItemTag(stack, RELAXED_TAG)) {
      event.add([$Component.literal(RELAXED_LINE)])
    }
  })
})()
