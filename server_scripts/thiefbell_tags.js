// 盗铃者之戒 — 物品标签
// 把戒指加入 Curios 的 ring 物品标签（等价于 data/curios/tags/item/ring.json）。
// 两处同时存在不会产生重复条目；/reload 后也可以用本事件补上标签。
ServerEvents.tags('item', event => {
  // 第一个参数是标签 ID，第二个参数是要加入的物品 ID
  event.add('curios:ring', 'thiefbell:thief_bell_ring')
  console.info('[thiefbell] 已把 thiefbell:thief_bell_ring 加入 curios:ring 标签')
})
