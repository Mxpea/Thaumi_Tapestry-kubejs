// naic_devils_pact_recipes.js — 与恶魔的盟约：子弹与盟约戒指的注魔配方
// 子弹：中央火药 + 台座炼金黄铜 ×8；源质 魔力 6 / 死亡 6 / 机械 6；不稳定度 0
// 盟约戒指：中央子弹 + 台座血瓶 ×3 + 炙热血液 ×3 + 火药 ×1 + 皇家钢锭 ×1；源质 混沌 6 / 魔力 6 / 移动 6；不稳定度 66
(function () {
  ServerEvents.recipes(event => {
    event.recipes.thaumaturge.infusion(
      'naic:devil_bullet',
      'minecraft:gunpowder',
      [
        'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass',
        'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass'
      ],
      {
        'thaumaturge:praecantatio': 6,
        'thaumaturge:mortuus': 6,
        'thaumaturge:machina': 6
      }
    )
      .id('naic:devil_bullet_infusion')

    event.recipes.thaumaturge.infusion(
      'naic:devils_pact',
      'naic:devil_bullet',
      [
        'graveyard:vial_of_blood', 'graveyard:vial_of_blood', 'graveyard:vial_of_blood',
        'twilightforest:fiery_blood', 'twilightforest:fiery_blood', 'twilightforest:fiery_blood',
        'minecraft:gunpowder',
        'anvilcraft:royal_steel_ingot'
      ],
      {
        'thaumaturge:perditio': 6,
        'thaumaturge:praecantatio': 6,
        'thaumaturge:motus': 6
      }
    )
      .instability(66)
      .id('naic:devils_pact_infusion')
  })
})()
