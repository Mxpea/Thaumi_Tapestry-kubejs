// naic_tags.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 护符槽标签
// Curios 内置 charm 槽用 curios:tag 验证器，物品必须进 curios:charm 标签才能放入。

ServerEvents.tags('item', event => {
  event.add('curios:charm', 'naic:yunjuxian')
})

})()
