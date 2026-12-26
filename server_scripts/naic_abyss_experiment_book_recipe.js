// naic_abyss_experiment_book_recipe.js — 《枪械改件实验录》（B 面描述书）的合成。
// 书 + 枪械零件袋 = Patchouli guide_book；零件袋在 startup 里设了 containerItem，合成后原样返还、不消耗。
(function () {
  ServerEvents.recipes(event => {
    try {
      event.shapeless(Item.of('patchouli:guide_book[patchouli:book="naic:gun_experiments_notes"]'), [
        'minecraft:book',
        'naic:gun_parts_bag'
      ]).id('naic:gun_experiments_notes_book')
    } catch (eBookRecipe) {
      console.warn('[naic][book] recipe register failed: ' + eBookRecipe)
    }
  })
})()
