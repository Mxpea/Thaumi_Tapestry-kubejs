// 秘术织锦 — Boss 伤害额度破限 / 准破限武器动态 Tooltip
(function () {
  var TOOLTIP_KEY = 'tt:boss_cap_tip'
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')

  var BYPASS_TAG_ID = $Identifier.parse('tt:boss_cap_bypass')
  var RELAXED_TAG_ID = $Identifier.parse('tt:boss_cap_relaxed')

  var BYPASS_LINE = '§d[破限] 无视 Boss 伤害额度限制'
  var RELAXED_LINE = '§b[准破限] 对 Boss 伤害额度上限提升 50%'
  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_boss_cap_tooltip] ' + msg)
  }

  function hasItemTag(stack, tagId) {
    if (!stack) return false
    try {
      if (stack.isEmpty()) return false
    } catch (e) {
      return false
    }
    // KubeJS 8 中 ItemStack.typeHolder() 与 Holder.is(TagKey) 均为 @HideFromJS
    try {
      if (typeof stack.hasTag === 'function') {
        return Boolean(stack.hasTag(tagId))
      }
    } catch (e2) {
      warnOnce('hasTag', 'stack.hasTag(Identifier) 失败: ' + e2)
    }
    try {
      if (typeof stack.asHolder === 'function') {
        var holder = stack.asHolder()
        if (holder != null && typeof holder.isTag === 'function') {
          return Boolean(holder.isTag(tagId))
        }
      }
    } catch (e3) {
      warnOnce('holderIsTag', 'stack.asHolder().isTag(Identifier) 失败: ' + e3)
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
    if (hasItemTag(stack, BYPASS_TAG_ID)) {
      event.add([$Component.literal(BYPASS_LINE)])
      return
    }
    if (hasItemTag(stack, RELAXED_TAG_ID)) {
      event.add([$Component.literal(RELAXED_LINE)])
    }
  })
})()
