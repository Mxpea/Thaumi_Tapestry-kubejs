// naic_tags.js — naic 命名空间投稿（运之具现 · 双生 / 死灵知识手册）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// Curios 内置槽用 curios:tag 验证器，物品必须进对应标签才能放入：
// 运之具现走 charm，死灵知识手册走 back。

ServerEvents.tags('item', event => {
  event.add('curios:charm', 'naic:yunjuxian')
  event.add('curios:charm', 'naic:yunjuxian_wanman')
  event.add('curios:back', 'naic:dead_tome')
  event.add('curios:hands', 'naic:tide_mark')
  event.add('curios:ring', 'naic:devils_pact')
  event.add('curios:ring', 'naic:null_pointer')
  event.add('curios:hands', 'naic:gardening_gloves')

  // shears 类型会自动把巨剪塞进 c:tools/shear；但铁砧工艺的「八合一」多功能工具配方
  // 正是拿 #c:tools/shear 当输入并把 8 个输入的附魔合并进产物 —— 凝武是免费召的，
  // 不摘掉这个标签就成了一条「免费武器换永久工具 + 附魔」的路子。
  event.remove('c:tools/shear', 'naic:jujian')
  event.remove('c:tools/shear', 'naic:jujian_wanman')
})

})()
