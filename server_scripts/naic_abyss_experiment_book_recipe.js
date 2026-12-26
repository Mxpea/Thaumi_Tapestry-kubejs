// naic_abyss_experiment_book_recipe.js — 《枪械改件实验录》（B 面描述书）的合成。
// 书 + 简易枪械部件 = Patchouli guide_book。书是外部书 patchouli:gun_experiments_notes（见 instance/patchouli_books/）。
(function () {
  ServerEvents.recipes(event => {
    try {
      event.shapeless(Item.of('patchouli:guide_book[patchouli:book="patchouli:gun_experiments_notes"]'), [
        'minecraft:book',
        'the_deep_void:simple_gun_part'
      ]).id('naic:gun_experiments_notes_book')
    } catch (eBookRecipe) {
      console.warn('[naic][book] recipe register failed: ' + eBookRecipe)
    }
  })
})()
