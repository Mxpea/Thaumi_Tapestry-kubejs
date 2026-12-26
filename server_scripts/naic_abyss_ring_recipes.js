// naic_abyss_ring_recipes.js — 深暗虚空 · 枪械改件（A 案）的合成
// 5 件 IV ring：远古枪械部件 ×1 + 对应首领的专属证物 ×4
// 怨恨「同罪」III ring：简易枪械部件 ×1 + 太古髓骨虫甲片 ×2
(function () {
  ServerEvents.recipes(event => {
    event.shapeless('tt:abyss_ring_apostasy', [
      'the_deep_void:ancient_gun_part',
      'the_deep_void:soul_shard', 'the_deep_void:soul_shard', 'the_deep_void:soul_shard', 'the_deep_void:soul_shard'
    ]).id('tt:abyss_ring_apostasy')

    event.shapeless('tt:abyss_ring_heresy', [
      'the_deep_void:ancient_gun_part',
      'the_deep_void:bottle_of_ambrosia', 'the_deep_void:bottle_of_ambrosia', 'the_deep_void:bottle_of_ambrosia', 'the_deep_void:bottle_of_ambrosia'
    ]).id('tt:abyss_ring_heresy')

    event.shapeless('tt:abyss_ring_misanthropy', [
      'the_deep_void:ancient_gun_part',
      'the_deep_void:flesh_bone', 'the_deep_void:flesh_bone', 'the_deep_void:flesh_bone', 'the_deep_void:flesh_bone'
    ]).id('tt:abyss_ring_misanthropy')

    event.shapeless('tt:abyss_ring_peril', [
      'the_deep_void:ancient_gun_part',
      'the_deep_void:misted_heart', 'the_deep_void:misted_heart', 'the_deep_void:misted_heart', 'the_deep_void:misted_heart'
    ]).id('tt:abyss_ring_peril')

    event.shapeless('tt:abyss_ring_maw', [
      'the_deep_void:ancient_gun_part',
      'the_deep_void:sacred_cinnabar', 'the_deep_void:sacred_cinnabar', 'the_deep_void:sacred_cinnabar', 'the_deep_void:sacred_cinnabar'
    ]).id('tt:abyss_ring_maw')

    event.shapeless('tt:abyss_ring_spite', [
      'the_deep_void:simple_gun_part',
      'the_deep_void:bone_crawler_molt_piece', 'the_deep_void:bone_crawler_molt_piece'
    ]).id('tt:abyss_ring_spite')

    // 枪械零件袋：六件枪械改件收拢为一件 hands 集成饰品（主手哪把枪就启用对应改件）。
    event.shapeless('tt:gun_parts_bag', [
      'tt:abyss_ring_apostasy', 'tt:abyss_ring_heresy', 'tt:abyss_ring_misanthropy',
      'tt:abyss_ring_peril', 'tt:abyss_ring_maw', 'tt:abyss_ring_spite'
    ]).id('tt:gun_parts_bag')

    // Ⅴ「叛教者罪刃」——注魔祭坛「三钉刑」：中心Ⅳ圣痕，16 个基座（六种首领证物各1 + 终局材）。不再消耗六环。
    // 源质各 100：感官/工具/移动对应三钉，死亡/监禁/虚空作受刑；不稳定度 12（占位）。
    try {
      event.recipes.thaumaturge.infusion(
        'tt:apostate_sinblade',
        'tt:abyss_stigmata',
        [
          'the_deep_void:soul_shard',
          'the_deep_void:bottle_of_ambrosia',
          'the_deep_void:flesh_bone',
          'the_deep_void:misted_heart',
          'the_deep_void:sacred_cinnabar',
          'the_deep_void:bone_crawler_molt_piece',
          'the_deep_void:voidrium_alloy', 'the_deep_void:voidrium_alloy', 'the_deep_void:voidrium_alloy',
          'the_deep_void:soul_fused_ingot', 'the_deep_void:soul_fused_ingot', 'the_deep_void:soul_fused_ingot',
          'the_deep_void:void_matter', 'the_deep_void:void_matter', 'the_deep_void:void_matter',
          'the_deep_void:voidrium_gem'
        ],
        {
          'thaumaturge:sensus': 100,
          'thaumaturge:instrumentum': 100,
          'thaumaturge:motus': 100,
          'thaumaturge:mortuus': 100,
          'thaumaturge:vinculum': 100,
          'thaumaturge:vacuos': 100
        }
      ).instability(12).id('tt:apostate_sinblade_infusion')
      console.info('[naic][sinblade] infusion recipe registered: tt:apostate_sinblade_infusion')
    } catch (eSinRecipe) {
      console.warn('[naic][sinblade] infusion recipe register failed: ' + eSinRecipe)
    }
  })
})()
