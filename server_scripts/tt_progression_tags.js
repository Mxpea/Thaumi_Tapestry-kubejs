// 秘术织锦 — 主线六幕进度软锁：严格按同等获取难度对齐的「多选一」催化剂标签
// 放置路径：kubejs/server_scripts/tt_progression_tags.js
(function () {
  ServerEvents.tags('item', event => {
    // 第二幕 · 黄昏与黯夜（严格对齐：全部为中阶正式 Boss 战利品，剔除小怪/箱子杂物）
    // 暮色三线 Boss 掉落 ↔ 墓园深海巫妖监狱「腐化勇者」掉落骨杖
    event.add('tt:act2_weave_catalyst', [
      'twilightforest:fiery_blood',
      'twilightforest:fiery_tears',
      'twilightforest:alpha_yeti_fur',
      'graveyard:white_bone_staff',
      'graveyard:black_bone_staff',
      'graveyard:red_bone_staff',
      'graveyard:cyan_bone_staff',
      'graveyard:purple_bone_staff'
    ])

    // 第三幕 · 暗渊核心（严格对齐：全部为深暗虚空 Boss 级/终局核心产物）
    // 注：末影之景（Enderscape）无独立 Boss，其星云宝石不再混入本标签，改为直接作为星界点火器等配方的固定辅料
    event.add('tt:act3_void_catalyst', [
      'the_deep_void:soul_shard',
      'the_deep_void:sacred_cinnabar',
      'the_deep_void:misted_heart',
      'the_deep_void:voidrium_alloy'
    ])

    // 第四幕 · 苍穹与星界（严格对齐：全部为地牢/Boss 终局核心战利品，剔除普通采集/挖矿矿物）
    // Upfall 时空尖塔/倾斜圣物库核心 ↔ 星界维度四大 Boss/虚空吞噬者终局核心
    event.add('tt:act4_celestial_catalyst', [
      'upfall:rewinding_hourglass',
      'upfall:fold_heart',
      'astral_dimension:void_crystal',
      'astral_dimension:postrum_orb',
      'astral_dimension:setback'
    ])
  })
})()