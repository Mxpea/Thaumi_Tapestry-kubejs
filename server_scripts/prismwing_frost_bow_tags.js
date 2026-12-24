// 三阶主线毕业武器《霜虹巨弓》— 物品标签（附魔兼容与弓类通用标签）
(function () {
  var BOWS = [
    'prismwing:frost_rainbow_bow_t1',
    'prismwing:frost_rainbow_bow_t2',
    'prismwing:frost_rainbow_bow_t3'
  ]

  ServerEvents.tags('item', function (event) {
    event.add('minecraft:enchantable/bow', BOWS)
    event.add('minecraft:enchantable/durability', BOWS)
    event.add('c:tools/bow', BOWS)
    event.add('c:tools/ranged_weapon', BOWS)
  })
})()
