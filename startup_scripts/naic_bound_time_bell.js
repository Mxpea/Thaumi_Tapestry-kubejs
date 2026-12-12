// naic_bound_time_bell.js — 缚时之钟（naic 命名空间）
// 注魔前置材料，不是饰品本体；注魔配方见 server_scripts/naic_bound_time_bell_recipe.js。
(function () {

  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')

  StartupEvents.registry('item', event => {
    event.create('naic:bound_time_bell')
      .displayName('缚时之钟')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/bound_time_bell')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip('用魔力铸就的钟，有暂时扯住一小片时间流的力量。')
      .tooltip($Comp.literal('注魔产物，用于合成卡住的表。').withColor(0x888888))
  })

  console.info('[naic] 缚时之钟注册完成：naic:bound_time_bell')
})()
