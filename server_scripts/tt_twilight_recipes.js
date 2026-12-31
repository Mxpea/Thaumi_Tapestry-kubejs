// 暮色森林三阶成长型功能饰品（tt:）— 逐步工作台合成表
(function () {
  function registerShaped(event, id, result, pattern, key) {
    try {
      event.shaped(result, pattern, key).id(id)
    } catch (e) {
      console.error('[tt_twilight] 注册合成表失败 ' + id + ': ' + e)
    }
  }

  ServerEvents.recipes(function (event) {
    // 一阶：林荫萤灯挂饰
    registerShaped(event, 'tt:twilight_firefly_charm', 'tt:twilight_firefly_charm', [
      ' T ',
      'NMF',
      ' I '
    ], {
      T: 'twilightforest:torchberries',
      N: 'twilightforest:naga_scale',
      M: 'twilightforest:magic_map_focus',
      F: 'twilightforest:ironwood_ingot',
      I: 'twilightforest:ironwood_ingot'
    })

    // 二阶：秘境行者罗盘（3 条等效配方，任选一种中期核心材料，不卡死开荒顺序）
    var midCores = [
      { id: 'tt:twilight_wayfarer_compass_fiery', item: 'twilightforest:fiery_blood' },
      { id: 'tt:twilight_wayfarer_compass_carminite', item: 'twilightforest:carminite' },
      { id: 'tt:twilight_wayfarer_compass_yeti', item: 'twilightforest:alpha_yeti_fur' }
    ]
    var i
    for (i = 0; i < midCores.length; i++) {
      registerShaped(event, midCores[i].id, 'tt:twilight_wayfarer_compass', [
        ' S ',
        'KCM',
        ' X '
      ], {
        S: 'twilightforest:steeleaf_ingot',
        K: 'tt:twilight_firefly_charm',
        C: 'twilightforest:maze_map_focus',
        M: 'twilightforest:steeleaf_ingot',
        X: midCores[i].item
      })
    }

    // 三阶：暮色星辉圣灯
    registerShaped(event, 'tt:twilight_starlight_lantern', 'tt:twilight_starlight_lantern', [
      'F K',
      'CWA',
      ' K '
    ], {
      F: 'twilightforest:fiery_ingot',
      K: 'twilightforest:knightmetal_ingot',
      C: 'twilightforest:carminite',
      W: 'tt:twilight_wayfarer_compass',
      A: 'twilightforest:alpha_yeti_fur'
    })
  })
})()
