// 万花信筒：前期探索 belt（配方数量占位，可由维护者调）
(function () {
  ServerEvents.recipes(event => {
    event.shapeless('naic:wanhua_xintong', [
      'the_deep_void:dark_steel_scrap', 'the_deep_void:dark_steel_scrap', 'the_deep_void:dark_steel_scrap', 'the_deep_void:dark_steel_scrap',
      'the_deep_void:lavendite_shard', 'the_deep_void:lavendite_shard', 'the_deep_void:lavendite_shard', 'the_deep_void:lavendite_shard'
    ]).id('naic:wanhua_xintong')
  })
})()
