// naic_dead_tome_recipes.js — 死灵知识手册的注魔配方（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
// 中央：借阅抄本；台座：菌株 ×6；源质 能量 / 移动 / 生命 各 222；不稳定度 0（不写即为 0）。
// 两条前置材料的合成在 data/naic/recipe/（transcript.json / strain.json）。
(function () {
  ServerEvents.recipes(event => {
    event.recipes.thaumaturge.infusion(
      'naic:dead_tome',
      'naic:transcript',
      [
        'naic:strain', 'naic:strain', 'naic:strain',
        'naic:strain', 'naic:strain', 'naic:strain'
      ],
      {
        'thaumaturge:potentia': 222,
        'thaumaturge:motus': 222,
        'thaumaturge:victus': 222
      }
    )
      .id('naic:dead_tome_infusion')
      .research('naic:dead_tome')
  })
})()
