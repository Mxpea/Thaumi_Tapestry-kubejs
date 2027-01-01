// 《秘术织锦》主线饰品 — 合成与注魔祭坛配方（共 12 条；未织之梭由亡神击杀直接发放）
(function () {
  ServerEvents.recipes(function (event) {
    var thaum = event.recipes.thaumaturge

    // 1. 第二幕融合：黄昏冰焰提灯 · 暮夜之契（注魔祭坛，不稳定度 8）
    thaum.infusion(
      'tt:twilight_soul_lantern',
      'gy:keepers_soul_lantern',
      [
        'twilightforest:fiery_blood',
        'twilightforest:fiery_tears',
        'twilightforest:alpha_yeti_fur',
        'twilightforest:alpha_yeti_fur',
        'twilightforest:naga_scale',
        'twilightforest:naga_scale',
        'twilightforest:knightmetal_ingot',
        'twilightforest:knightmetal_ingot'
      ],
      {
        'thaumaturge:ignis': 64,
        'thaumaturge:gelum': 64,
        'thaumaturge:mortuus': 64,
        'thaumaturge:spiritus': 48,
        'thaumaturge:praecantatio': 48
      }
    )
      .instability(8)
      .id('tt:mainline/twilight_soul_lantern_infusion')

    // 2. 第三幕上界 I 阶：悬风轻羽履（工作台）
    event.shaped('tt:upfall_zephyr_anklet', [
      'F F',
      'MLM',
      ' P '
    ], {
      F: 'minecraft:feather',
      M: 'minecraft:phantom_membrane',
      L: 'upfall:levitite_ingot',
      P: 'upfall:cloud_pearl'
    }).id('tt:mainline/upfall_zephyr_anklet')

    // 3. 第三幕上界 II 阶：苍穹折空履（注魔祭坛，不稳定度 6）
    thaum.infusion(
      'tt:upfall_skyfold_treads',
      'tt:upfall_zephyr_anklet',
      [
        'upfall:nimbusite_ingot',
        'upfall:nimbusite_ingot',
        'upfall:nimbusite_ingot',
        'upfall:nimbusite_ingot',
        '#tt:act3_sky_catalyst',
        'upfall:cloud_pearl',
        'upfall:cloud_pearl'
      ],
      {
        'thaumaturge:aer': 64,
        'thaumaturge:volatus': 64,
        'thaumaturge:praecantatio': 48
      }
    )
      .instability(6)
      .id('tt:mainline/upfall_skyfold_treads_infusion')

    // 4. 第三幕末影 I 阶：影玉相位镯（工作台）
    event.shaped('tt:enderscape_shadoline_bangle', [
      'SPS',
      'C C',
      'SPS'
    ], {
      S: 'enderscape:shadoline_ingot',
      P: 'minecraft:ender_pearl',
      C: 'minecraft:chorus_fruit'
    }).id('tt:mainline/enderscape_shadoline_bangle')

    // 5. 第三幕末影 II 阶：星云双门镯（注魔祭坛，不稳定度 6）
    thaum.infusion(
      'tt:enderscape_nebulite_rift_bangle',
      'tt:enderscape_shadoline_bangle',
      [
        'enderscape:nebulite',
        'enderscape:nebulite',
        'enderscape:nebulite',
        'enderscape:nebulite',
        'enderscape:shadoline_ingot',
        'enderscape:shadoline_ingot',
        'minecraft:ender_eye',
        'minecraft:ender_eye'
      ],
      {
        'thaumaturge:alienis': 64,
        'thaumaturge:tenebrae': 48,
        'thaumaturge:praecantatio': 48
      }
    )
      .instability(6)
      .id('tt:mainline/enderscape_nebulite_rift_bangle_infusion')

    // 6. 第三幕融合：星穹折跃翼（注魔祭坛，不稳定度 8）
    thaum.infusion(
      'tt:act3_skyfold_nebulite_wings',
      'tt:upfall_skyfold_treads',
      [
        'tt:enderscape_nebulite_rift_bangle',
        '#tt:act3_sky_catalyst',
        'enderscape:nebulite',
        'enderscape:nebulite',
        'upfall:nimbusite_ingot',
        'upfall:nimbusite_ingot'
      ],
      {
        'thaumaturge:aer': 80,
        'thaumaturge:volatus': 80,
        'thaumaturge:alienis': 64,
        'thaumaturge:praecantatio': 64
      }
    )
      .instability(8)
      .id('tt:mainline/act3_skyfold_nebulite_wings_infusion')

    // 7. 第四幕星界 I 阶：星尘额环（工作台，使用初入星界常见的玫瑰石英与虚空碎片）
    event.shaped('tt:astral_stardust_circlet', [
      'AEA',
      'M M',
      'AEA'
    ], {
      A: 'astral_dimension:astranite_ingot',
      E: 'astral_dimension:rose_quartz',
      M: 'astral_dimension:void_shards'
    }).id('tt:mainline/astral_stardust_circlet')

    // 8. 第四幕星界 II 阶：澄明星冠（注魔祭坛，不稳定度 5，虚空宝石替代金锭、星界之眼替代星界灵质）
    thaum.infusion(
      'tt:astral_lucid_crown',
      'tt:astral_stardust_circlet',
      [
        'astral_dimension:lucid_ingot',
        'astral_dimension:lucid_ingot',
        'astral_dimension:lucid_ingot',
        'astral_dimension:lucid_ingot',
        'astral_dimension:astral_eye',
        'astral_dimension:astral_eye',
        'astral_dimension:void_gem',
        'astral_dimension:void_gem'
      ],
      {
        'thaumaturge:lux': 64,
        'thaumaturge:auram': 48,
        'thaumaturge:praecantatio': 48
      }
    )
      .instability(5)
      .id('tt:mainline/astral_lucid_crown_infusion')

    // 9. 第四幕星界 III 阶：维尔卡星冕（注魔祭坛，不稳定度 7，整条线仅此处消耗 1 个纯净维尔卡）
    thaum.infusion(
      'tt:astral_velka_diadem',
      'tt:astral_lucid_crown',
      [
        'astral_dimension:pure_velka',
        'astral_dimension:astral_ectoplasm',
        'astral_dimension:lucid_ingot',
        'astral_dimension:lucid_ingot',
        'astral_dimension:astral_eye',
        'astral_dimension:astral_eye'
      ],
      {
        'thaumaturge:lux': 96,
        'thaumaturge:auram': 64,
        'thaumaturge:alienis': 64,
        'thaumaturge:praecantatio': 64
      }
    )
      .instability(7)
      .id('tt:mainline/astral_velka_diadem_infusion')

    // 10. 第四幕星界 IV 阶：逆境星穹冕（注魔祭坛，不稳定度 9，不再额外消耗纯净维尔卡）
    thaum.infusion(
      'tt:astral_setback_halo',
      'tt:astral_velka_diadem',
      [
        'astral_dimension:void_crystal',
        'astral_dimension:void_crystal',
        'astral_dimension:postrum_orb',
        'astral_dimension:setback',
        'astral_dimension:astral_ectoplasm',
        'astral_dimension:astral_ectoplasm'
      ],
      {
        'thaumaturge:alienis': 96,
        'thaumaturge:lux': 96,
        'thaumaturge:auram': 96,
        'thaumaturge:praecantatio': 80
      }
    )
      .instability(9)
      .id('tt:mainline/astral_setback_halo_infusion')

    // 11. 第四幕融合：渊星终冕（注魔祭坛，不稳定度 10）
    thaum.infusion(
      'tt:act4_abyss_astral_crown',
      'tt:astral_setback_halo',
      [
        'tt:abyss_stigmata',
        'the_deep_void:voidrium_alloy',
        'the_deep_void:voidrium_alloy',
        'astral_dimension:void_crystal',
        'astral_dimension:void_crystal',
        'astral_dimension:postrum_orb',
        'the_deep_void:soul_shard'
      ],
      {
        'thaumaturge:alienis': 128,
        'thaumaturge:tenebrae': 96,
        'thaumaturge:lux': 96,
        'thaumaturge:praecantatio': 96
      }
    )
      .instability(10)
      .id('tt:mainline/act4_abyss_astral_crown_infusion')

    // 12. 第五/六幕终章：秘术织锦 · 终章吊坠（注魔祭坛，不稳定度 12；不消耗亡神之蛋）
    thaum.infusion(
      'tt:finale_thaumic_tapestry_pendant',
      'tt:finale_unwoven_pendant',
      [
        'tt:thread_origin',
        'tt:thread_twilight',
        'tt:thread_sky',
        'tt:thread_abyss_astral',
        'tt:twilight_soul_lantern',
        'tt:act3_skyfold_nebulite_wings',
        'tt:act4_abyss_astral_crown',
        'thaumaturgetinker:ichorium'
      ],
      {
        'thaumaturge:praecantatio': 128,
        'thaumaturge:alienis': 128,
        'thaumaturge:auram': 128,
        'thaumaturge:lux': 128,
        'thaumaturge:tenebrae': 96,
        'thaumaturge:volatus': 96
      }
    )
      .instability(12)
      .id('tt:mainline/finale_thaumic_tapestry_pendant_infusion')
  })
})()
