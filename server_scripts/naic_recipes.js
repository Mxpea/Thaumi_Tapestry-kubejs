// naic_recipes.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 注魔配方
// 依赖 Thaumaturge + KubeThaum。目标版本若无 Thaumaturge，请整个删除本文件。
// 中央物：金锭；台座 8 件（铁砧工艺白巧克力 + 猫护符、Botania 红线 + 蕴魔丝线）；源质 生命 333 + 死亡 333；不稳定度 30。

ServerEvents.recipes(event => {
  event.recipes.thaumaturge.infusion(
    'naic:yunjuxian',
    'minecraft:gold_ingot',
    [
      'graveyard:vial_of_blood',
      'anvilcraft:black_chocolate',
      'anvilcraft:neoforge',
      'minecraft:wither_skeleton_skull',
      'thaumaturgetinker:cat_amulet',
      'botania:red_string',
      'botania:mana_string',
      'thaumaturge:salis_mundus'
    ],
    {
      'thaumaturge:victus': 333,
      'thaumaturge:mortuus': 333
    }
  )
    .instability(30)
    .id('naic:yunjuxian_infusion')

  // 中后期进阶：圆满（奥术注魔）。中央放双生，5 台座（中后期材料）+ 333+333 源质，不稳定度 40。
  event.recipes.thaumaturge.infusion(
    'naic:yunjuxian_wanman',
    'naic:yunjuxian',
    [
      'botania:terrasteel_ingot',
      'the_deep_void:voidrium_alloy',
      'upfall:nimbusite_ingot',
      'astral_dimension:lucid_ingot',
      'anvilcraft:transcendium_ingot'
    ],
    {
      'thaumaturge:victus': 333,
      'thaumaturge:mortuus': 333
    }
  )
    .instability(40)
    .id('naic:yunjuxian_wanman_infusion')
})
})()
