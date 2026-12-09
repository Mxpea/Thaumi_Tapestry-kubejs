// naic_terrastar_boots.js — 泰拉星靴（naic 命名空间）
// 目标：26.1.2 / KubeCurios 1.3.2 / Curios 15.0.0 / Botania-Revived 2.0.4
// 槽位：Curios 内置 feet 槽；验证器由 data/naic/curios/slots/feet.json 叠加 kubecurios:whitelist
(function () {

const $RegDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const $RegRarity = Java.loadClass('net.minecraft.world.item.Rarity')
const $RegComponent = Java.loadClass('net.minecraft.network.chat.Component')

const C_MANA  = 0x5be8e8
const C_WATER = 0x4b9cd3
const C_LAVA  = 0xe07c3a
const C_EARTH = 0xa0c060
const C_DIM   = 0x888888

function tb(text, color) {
  return $RegComponent.literal(text).withColor(color)
}

StartupEvents.registry('item', event => {
  var title = tb('饰品效果', C_MANA)

  event.create('naic:terrastar_boots', 'kubecurios:curio')
    .slot('feet')
    .displayName('泰拉星靴')
    .texture('naic:item/terrastar_boots')
    .component($RegDataComponents.RARITY, $RegRarity.EPIC)
    .tooltip('在符文祭坛上，以三核之力与泰拉凝聚铸成。')
    .tooltip(tb('三颗核平时收拢成踝环；对应地形触发时展开亮起。', C_DIM))
    .tooltip(tb('石板里的魔力不够时三核同时熄灭，只保留常驻效果。', C_DIM))
    .holdTooltip('shift', title,
      tb('【常驻】', C_EARTH).append(tb('移速 +12%，冰面不打滑。', 0xe5e9f2)),
      tb('【水核·蓝】', C_WATER).append(tb('水面行走，每铺一块消耗 1 点魔力；潜行可下潜。', 0xe5e9f2)),
      tb('【火核·橙】', C_LAVA).append(tb('岩浆行走，每铺一块消耗 1 点魔力；身处岩浆时不会着火。', 0xe5e9f2)),
      tb('【风核·青】', C_MANA).append(tb('伪飞行 60 魔力/秒（每 tick 3 点）；按住跳跃上升，松手下落。', 0xe5e9f2)),
      tb('【魔力】', C_DIM).append(tb('魔力从身上的魔力物品里扣（魔力石板等）；没有就直接不生效。', 0xe5e9f2)),
      tb('【注意】', C_DIM).append(tb('无手动开关；无创造飞行；不占盔甲靴子格。', 0xe5e9f2))
    )
    .script('naic:terrastar_boots')

  console.info('[naic] 泰拉星靴注册完成')
})

})()
