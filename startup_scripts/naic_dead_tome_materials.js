// naic_dead_tome_materials.js — 死灵知识手册的前置材料（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
// 借阅抄本、菌株：普通物品，只作为手册注魔链的前置材料。
(function () {
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $Lore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
  const $List = Java.loadClass('java.util.ArrayList')
  const $Dc = Java.loadClass('net.minecraft.core.component.DataComponents')

  StartupEvents.registry('item', event => {
    const tLore = new $List()
    tLore.add($Comp.literal('登记在册的底本覆写到空书上：字有了，菌没有。').withColor(0xb9b3ce))

    event.create('naic:transcript')
      .texture('minecraft:item/writable_book')
      .component($Dc.LORE, new $Lore(tLore))

    const sLore = new $List()
    sLore.add($Comp.literal('配好的死灵细菌，活的。').withColor(0xb9b3ce))

    event.create('naic:strain')
      .texture('naic:item/strain')
      .component($Dc.LORE, new $Lore(sLore))
  })
})()
