// naic_abyss_recipes.js — 深暗虚空 · 通用 charm 线 Ⅰ→Ⅳ 的升级配方
// 上一阶饰品 + 当前进度段的深暗虚空材料 → 下一阶（阶内效果累积）
(function () {
  ServerEvents.recipes(event => {
    // Ⅰ 窥渊之眼：初入 deep_void，无 Boss 掉落
    event.shapeless('tt:abyss_gaze', [
      'the_deep_void:ancient_onyx', 'the_deep_void:ancient_onyx', 'the_deep_void:ancient_onyx',
      'the_deep_void:dark_steel_scrap', 'the_deep_void:dark_steel_scrap', 'the_deep_void:dark_steel_scrap',
      'the_deep_void:grim_shard', 'the_deep_void:grim_shard', 'the_deep_void:grim_shard'
    ]).id('tt:abyss_gaze')

    // Ⅱ 蚀骨骨铃：Boss 前的洞穴高阶晶矿线
    event.shapeless('tt:abyss_boneprayer', [
      'tt:abyss_gaze',
      'the_deep_void:grim_gem', 'the_deep_void:grim_gem', 'the_deep_void:grim_gem',
      'the_deep_void:lavendite_shard', 'the_deep_void:lavendite_shard', 'the_deep_void:lavendite_shard',
      'the_deep_void:grim_shard', 'the_deep_void:grim_shard'
    ]).id('tt:abyss_boneprayer')

    // Ⅲ 殉道者披袍：Boss 前末段，深坑门票三料
    event.shapeless('tt:abyss_martyrrobe', [
      'tt:abyss_boneprayer',
      'the_deep_void:refined_cinnabar', 'the_deep_void:refined_cinnabar', 'the_deep_void:refined_cinnabar',
      'the_deep_void:void_lens', 'the_deep_void:void_lens', 'the_deep_void:void_lens',
      'the_deep_void:solid_void', 'the_deep_void:solid_void'
    ]).id('tt:abyss_martyrrobe')

    // Ⅳ 叛教者圣痕：深坑终局共享材料，不占某只 Boss 的专属证物
    event.shapeless('tt:abyss_stigmata', [
      'tt:abyss_martyrrobe',
      'the_deep_void:voidrium_gem', 'the_deep_void:voidrium_gem',
      'the_deep_void:voidrium_alloy', 'the_deep_void:voidrium_alloy',
      'the_deep_void:soul_fused_ingot', 'the_deep_void:soul_fused_ingot',
      'the_deep_void:void_matter', 'the_deep_void:void_matter'
    ]).id('tt:abyss_stigmata')
  })
})()
