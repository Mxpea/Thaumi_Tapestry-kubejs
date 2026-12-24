// 守夜人提灯三阶系列（gy:）— 跨模组配方与 curios:charm 标签
(function () {
  ServerEvents.tags('item', function (event) {
    event.add('curios:charm', 'gy:dark_iron_lantern')
    event.add('curios:charm', 'gy:blood_bound_brazier')
    event.add('curios:charm', 'gy:keepers_soul_lantern')
  })

  ServerEvents.recipes(function (event) {
    var thaum = event.recipes.thaumaturge

    // 一阶 · 暗铁提灯（神秘时代 · 炼金坩埚）
    thaum.crucible('gy:dark_iron_lantern', 'graveyard:fire_brazier', {
      'thaumaturge:mortuus': 16,
      'thaumaturge:tenebrae': 12,
      'thaumaturge:lux': 8
    }).id('gy:dark_iron_lantern_crucible')

    // 二阶 · 血祭冥灯（植物魔法 · 符文祭坛）
    // 注：botania:runic_altar 的 ingredients 必须是字符串数组，输出字段使用 output: { id: ... }
    // 注：祭坛献祭不消耗 graveyard:vial_of_blood 的血量概念，玩家可打完腐化勇者再复用
    event.custom({
      type: 'botania:runic_altar',
      ingredients: [
        'gy:dark_iron_lantern',
        'graveyard:soul_fire_brazier',
        'graveyard:sarcophagus',
        'graveyard:vial_of_blood',
        'graveyard:corruption',
        'graveyard:corruption',
        'botania:rune_fire',
        'botania:rune_wrath'
      ],
      mana: 30000,
      output: {
        id: 'gy:blood_bound_brazier'
      }
    }).id('gy:blood_bound_brazier_runic_altar')

    // 三阶 · 墓主魂灯 · 五色古尔之契（神秘时代 · 注魔祭坛）
    // 防误吞提醒：合成前请先确认五把古尔之杖内没有存放带棺材的食尸鬼从者！
    thaum.infusion(
      'gy:keepers_soul_lantern',
      'gy:blood_bound_brazier',
      [
        'graveyard:white_bone_staff',
        'graveyard:black_bone_staff',
        'graveyard:cyan_bone_staff',
        'graveyard:purple_bone_staff',
        'graveyard:red_bone_staff',
        'graveyard:dark_iron_block',
        'graveyard:dark_iron_block',
        'graveyard:sarcophagus'
      ],
      {
        'thaumaturge:exanimis': 96,
        'thaumaturge:mortuus': 64,
        'thaumaturge:spiritus': 64,
        'thaumaturge:tenebrae': 48,
        'thaumaturge:praecantatio': 48
      }
    )
      .instability(7)
      .id('gy:keepers_soul_lantern_infusion')
  })
})()
