// naic_terrastar_boots_recipes.js — 泰拉星靴配方
// 符文祭坛（botania:runic_altar）：泰拉钢锭 + 精灵钢锭×2 + 盖亚锭 + 水/火/风符文各一
// 注意：Botania 的 ingredients 必须是字符串数组，写 { item: ... } 对象会解析失败
(function () {

ServerEvents.recipes(event => {
  event.custom({
    type: 'botania:runic_altar',
    ingredients: [
      'botania:terrasteel_ingot',
      'botania:elementium_ingot',
      'botania:elementium_ingot',
      'botania:gaia_ingot',
      'botania:rune_water',
      'botania:rune_fire',
      'botania:rune_air'
    ],
    mana: 50000,
    output: {
      id: 'naic:terrastar_boots'
    }
  }).id('naic:terrastar_boots')
})

})()
