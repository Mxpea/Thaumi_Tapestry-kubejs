// naic_salvage_recipes.js — 拾遗锭与潮信的配方
// 拾遗锭：锡罐 + 水母 + 鱼骨 + 浮木 + 藻类（无序合成）
// 潮信：海王套装 + 瓶中信息 + 拾遗锭 ×4（普通合成台 3×3）
(function () {
  ServerEvents.recipes(event => {

    event.shapeless('naic:salvage_ingot', [
      'aquaculture:tin_can',
      'aquaculture:jellyfish',
      'aquaculture:fish_bones',
      'aquaculture:driftwood',
      'aquaculture:algae'
    ]).id('naic:salvage_ingot')

    // 盔胸腿 / 靴瓶锭 / 锭锭锭
    event.shaped('naic:tide_mark', [
      'HCL',
      'BMS',
      'SSS'
    ], {
      H: 'aquaculture:neptunium_helmet',
      C: 'aquaculture:neptunium_chestplate',
      L: 'aquaculture:neptunium_leggings',
      B: 'aquaculture:neptunium_boots',
      M: 'aquaculture:message_in_a_bottle',
      S: 'naic:salvage_ingot'
    }).id('naic:tide_mark')

  })
})()
