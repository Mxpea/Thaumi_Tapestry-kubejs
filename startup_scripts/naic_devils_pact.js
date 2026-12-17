// naic_devils_pact.js — 与恶魔的盟约（naic 命名空间，戒指）
// 佩戴者射出的箭每 7 发一轮：前 6 发速度 -15% 并追踪准星最近的敌人；第 7 发锁定佩戴者，命中 200% 箭伤
// 箭矢的追踪与伤害逻辑在 server_scripts/naic_devils_pact_arrows.js
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')

  const ID = 'naic:devils_pact'
  const COUNT_KEY = 'naicPactCount'

  StartupEvents.registry('item', event => {
    event.create(ID, 'kubecurios:curio')
      .slot('ring')
      .displayName('与恶魔的盟约')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/devils_pact')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip('魔鬼没有骗你：前六颗，指哪打哪。')
      .tooltip($Comp.literal('【契约】').withColor(0xff7a5c)
        .append($Comp.literal('你射出的箭每 7 发一轮：前 6 发速度 -15%、箭伤 +20%，追踪准星最近的敌人；第 7 发锁定你自己，造成 200% 箭伤。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【代价】').withColor(0xff7a5c)
        .append($Comp.literal('被你锁定的目标中途死亡时，箭会改而追你。').withColor(0xe5e9f2)))
      .onEquip(ctx => {
        // 从佩戴开始计数：每次戴上清零
        try {
          var p = ctx.entity()
          if (p) p.persistentData.putInt(COUNT_KEY, 0)
        } catch (e) {}
      })
  })

  // 前置材料：子弹（注魔台合成，中央炼金黄铜 + 火药）
  StartupEvents.registry('item', event => {
    event.create('naic:devil_bullet')
      .displayName('子弹')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/devil_bullet')
      .component($DC.RARITY, $Rarity.UNCOMMON)
  })

  console.info('[naic] 与恶魔的盟约注册完成：naic:devils_pact')
})()
