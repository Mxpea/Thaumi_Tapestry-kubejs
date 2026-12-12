// naic_bound_time_bell_recipe.js — 缚时之钟的注魔配方
// 中央：时钟；台座：神秘锭 ×4 + 炼金黄铜锭 ×4
// 源质：交换 100 / 秩序 100 / 机械 100 / 移动 100 / 魔法 11；不稳定度 15
(function () {
  ServerEvents.recipes(event => {
    event.recipes.thaumaturge.infusion(
      'naic:bound_time_bell',
      'minecraft:clock',
      [
        'thaumaturge:ingot_thaumium', 'thaumaturge:ingot_thaumium',
        'thaumaturge:ingot_thaumium', 'thaumaturge:ingot_thaumium',
        'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass',
        'thaumaturge:ingot_brass', 'thaumaturge:ingot_brass'
      ],
      {
        'thaumaturge:permutatio': 100,
        'thaumaturge:ordo': 100,
        'thaumaturge:machina': 100,
        'thaumaturge:motus': 100,
        'thaumaturge:praecantatio': 11
      }
    )
      .instability(15)
      .id('naic:bound_time_bell_infusion')
  })
})()
