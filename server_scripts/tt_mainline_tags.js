// 《秘术织锦》主线饰品 — Curios 槽位标签注册（严格复用冻结的 9 个槽位）
(function () {
  ServerEvents.tags('item', function (event) {
    // 第二幕融合
    event.add('curios:charm', 'tt:twilight_soul_lantern')

    // 第三幕：上界 / 末影之景 / 融合翼
    event.add('curios:feet', 'tt:upfall_zephyr_anklet')
    event.add('curios:feet', 'tt:upfall_skyfold_treads')
    event.add('curios:bracelet', 'tt:enderscape_shadoline_bangle')
    event.add('curios:bracelet', 'tt:enderscape_nebulite_rift_bangle')
    event.add('curios:back', 'tt:act3_skyfold_nebulite_wings')

    // 第四幕：星界维度 4 阶 + 渊星终冕融合
    event.add('curios:head', 'tt:astral_stardust_circlet')
    event.add('curios:head', 'tt:astral_lucid_crown')
    event.add('curios:head', 'tt:astral_velka_diadem')
    event.add('curios:head', 'tt:astral_setback_halo')
    event.add('curios:head', 'tt:act4_abyss_astral_crown')

    // 第五/六幕终局
    event.add('curios:necklace', 'tt:finale_unwoven_pendant')
    event.add('curios:necklace', 'tt:finale_thaumic_tapestry_pendant')
  })
})()
