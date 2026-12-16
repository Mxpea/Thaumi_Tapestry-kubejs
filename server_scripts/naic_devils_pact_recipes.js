// naic_devils_pact_recipes.js — 与恶魔的盟约配方（无序合成）
(function () {
  ServerEvents.recipes(event => {
    event.shapeless('naic:devils_pact', [
      'minecraft:obsidian',
      'minecraft:blaze_powder',
      'anvilcraft:cursed_gold_nugget',
      'minecraft:iron_ingot'
    ]).id('naic:devils_pact')
  })
})()
