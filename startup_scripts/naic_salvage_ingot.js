// naic_salvage_ingot.js — 拾遗锭（前置材料，naic 命名空间）
// 由钓鱼杂物压成：锡罐 + 水母 + 鱼骨 + 浮木 + 藻类（无序合成）
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')

  StartupEvents.registry('item', event => {
    event.create('naic:salvage_ingot')
      .displayName('拾遗锭')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/salvage_ingot')
      .component($DC.RARITY, $Rarity.UNCOMMON)
      .tooltip('罐头、鱼骨、木头、水母、藻。压在一起，还能用。')
      .tooltip($Comp.literal('在钓鱼人眼里，垃圾只是还没放对地方的材料。').withColor(0x888888))
  })

  console.info('[naic] 拾遗锭注册完成：naic:salvage_ingot')
})()
