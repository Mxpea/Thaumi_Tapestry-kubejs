// 秘术织锦 — Boss 集中限伤标签配置（破限武器 / 准破限武器 / 豁免持续伤害）
(function () {
  ServerEvents.tags('item', function (event) {
    // 完全破限：无视单次上限与伤害额度限制
    event.add('tt:boss_cap_bypass', [
      'prismwing:frost_rainbow_bow_t2',
      'prismwing:frost_rainbow_bow_t3'
    ])

    // 准破限：单次上限与每秒恢复额度均提升 50%（预留）
    event.add('tt:boss_cap_relaxed', [
    ])
  })

  ServerEvents.tags('damage_type', function (event) {
    // 持续性异常 / 环境 DOT 伤害豁免（不消耗额度、不被压到 0.1）
    event.add('tt:bypasses_boss_quota', [
      'minecraft:wither',
      'minecraft:on_fire',
      'minecraft:in_fire',
      'minecraft:hot_floor',
      'minecraft:campfire',
      'minecraft:starve',
      'minecraft:freeze',
      'macabre:bleeding',
      'the_deep_void:rotten',
      'the_deep_void:parasite',
      'the_deep_void:void_sickness',
      'thaumaturge:taint',
      'upfall:veil_gas'
    ])
  })
})()
