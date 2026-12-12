// naic_stuck_watch_recipe.js — 卡住的表·合成配方
// 泰拉凝聚（botania:terra_plate）：消耗 411411 魔力
// 材料：缚时之钟（注魔产物） + 暮色兔子怀表 + 铁砧工艺回溯图腾 + upfall 回溯沙漏

ServerEvents.recipes(event => {
  event.custom({
    type: 'botania:terra_plate',
    ingredients: [
      'naic:bound_time_bell',
      'twilightforest:pocket_watch',
      'anvilcraft:totem_of_recovery',
      'upfall:rewinding_hourglass'
    ],
    mana: 411411,
    result: {
      id: 'naic:stuck_watch'
    }
  }).id('naic:stuck_watch')
})
