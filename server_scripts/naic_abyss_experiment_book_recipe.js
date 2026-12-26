// naic_abyss_experiment_book_recipe.js — 《枪械改件实验录》（B 面描述书）的合成。
// 书 + 枪械零件袋 = Patchouli guide_book；用 KubeJS 的 keepIngredient 让零件袋留在合成格原位，不消耗。
(function () {
  ServerEvents.recipes(event => {
    try {
      event.shapeless(Item.of('patchouli:guide_book[patchouli:book="naic:gun_experiments_notes"]'), [
        'minecraft:book',
        'naic:gun_parts_bag'
      ]).keepIngredient('naic:gun_parts_bag').id('naic:gun_experiments_notes_book')
    } catch (eBookRecipe) {
      console.warn('[naic][book] recipe register failed: ' + eBookRecipe)
    }
  })
})()
