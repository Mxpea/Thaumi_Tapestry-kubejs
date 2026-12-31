// 秘术织锦 — 神秘工匠灵液/灵宝武器真实伤害 Tooltip
(function () {
  var TOOLTIP_KEY = 'tt:ichor_true_damage_tip'
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')

  var ICHOR_WEAPON_IDS = [
    'thaumaturgetinker:ichor_sword',
    'thaumaturgetinker:ichor_sword_gem',
    'thaumaturgetinker:ichor_spear',
    'thaumaturgetinker:ichor_spear_gem',
    'thaumaturgetinker:ichor_axe',
    'thaumaturgetinker:ichor_axe_gem'
  ]

  var TIP_LINE = '§6[真实伤害] §e无视所有目标护甲（受附魔与饰品加成）'

  ItemEvents.modifyTooltips(function (event) {
    event.modify(ICHOR_WEAPON_IDS, function (tooltip) {
      tooltip.dynamic(TOOLTIP_KEY)
    })
  })

  ItemEvents.dynamicTooltips(TOOLTIP_KEY, function (event) {
    event.add([$Component.literal(TIP_LINE)])
  })
})()
