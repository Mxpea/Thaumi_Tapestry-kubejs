// naic_tags.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 护符槽标签
// Curios 内置 charm 槽用 curios:tag 验证器，物品必须进 curios:charm 标签才能放入。

ServerEvents.tags('item', event => {
  event.add('curios:charm', 'naic:yunjuxian')
  event.add('curios:back', 'naic:dead_tome')

  // shears 类型会自动把巨剪塞进 c:tools/shear；但铁砧工艺的「八合一」多功能工具配方
  // 正是拿 #c:tools/shear 当输入并把 8 个输入的附魔合并进产物 —— 凝武是免费召的，
  // 不摘掉这个标签就成了一条「免费武器换永久工具 + 附魔」的路子。
  event.remove('c:tools/shear', 'naic:jujian')
})

})()
