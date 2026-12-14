// naic_tide_mark.js — 潮信（中期项链饰品，naic 命名空间）
// 把整套海王甲压缩成一件；钓鱼战利品额外产出见 server_scripts/naic_salvage_recipes.js 与 LootJS 加持
// 效果：水下呼吸、水下夜视、游泳加速、水中缓慢下坠
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')

  const ID = 'naic:tide_mark'

  CurioScripts.define(ID, {
    // onTick 每 20 tick 一次，每次刷新 3 秒效果
    onTick(ctx) {
      var p = ctx.entity()
      if (!p) return
      // 钓鱼战利品判定用的佩戴时间戳（server tick 侧读取）
      try { p.persistentData.putLong('naicTideMarkOn', Date.now()) } catch (e0) {}
      try {
        p.addEffect(new $MobEffectInstance($MobEffects.WATER_BREATHING, 60, 0, false, false, true))
        p.addEffect(new $MobEffectInstance($MobEffects.NIGHT_VISION, 60, 0, false, false, true))
        p.addEffect(new $MobEffectInstance($MobEffects.DOLPHINS_GRACE, 60, 0, false, false, true))
        // 水中才有缓慢下坠，上岸不保留
        if (p.isInWater()) {
          p.addEffect(new $MobEffectInstance($MobEffects.SLOW_FALLING, 60, 0, false, false, true))
        }
      } catch (e) {}
    }
  })

  StartupEvents.registry('item', event => {
    event.create(ID, 'kubecurios:curio')
      .slot('necklace')
      .displayName('潮信')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/tide_mark')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip('你能闻到信封里海风的腥气，带着它，就感觉好像海风一直在轻抚你，它是写给谁的，不重要了')
      .tooltip($Comp.literal('【被动】').withColor(0x80e3df)
        .append($Comp.literal('水下呼吸、水下夜视、游泳加速、水中缓慢下坠。').withColor(0xe5e9f2)))
      .script(ID)
  })

  console.info('[naic] 潮信注册完成：naic:tide_mark')
})()
