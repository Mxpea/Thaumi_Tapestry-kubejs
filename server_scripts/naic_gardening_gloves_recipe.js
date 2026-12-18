// naic_gardening_gloves_recipe.js — 园艺护手配方（无序合成）
(function () {
  ServerEvents.recipes(event => {
    event.shapeless('naic:gardening_gloves', [
      'botania:manasteel_ingot',
      'botania:manasteel_ingot',
      'minecraft:leather',
      '#botania:petals',
      'botania:fertilizer'
    ]).id('naic:gardening_gloves')
  })
})()
