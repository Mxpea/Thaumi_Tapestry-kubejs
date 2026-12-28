// naic_lavendite_shard_recipe.js — 雪青石碎片的基础材料配方
// 1 雪青石可拆成 2 雪青石碎片，供蚀骨骨铃、万花信筒等配方使用。
(function () {
  ServerEvents.recipes(event => {
    event.shapeless(Item.of('the_deep_void:lavendite_shard', 2), [
      'the_deep_void:lavendite'
    ]).id('tt:lavendite_shard_from_lavendite')
  })
})()
