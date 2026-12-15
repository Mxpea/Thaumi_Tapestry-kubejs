// naic_tide_mark.js — 潮信（中期通用饰品槽（curio）饰品，naic 命名空间）
// 把整套海王甲压缩成一件；钓鱼战利品额外产出见 server_scripts/naic_tide_mark_loot.js 与 LootJS
// 效果：水下呼吸、水下夜视、游泳加速、水中缓慢下坠（仅在水中生效，离水即清）
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')

  const ID = 'naic:tide_mark'
  const WET_MS = 60          // 湿润相有效期
  const NV_TICKS = 260       // 夜视给 13 秒，避免 200 tick 以下频闪

  // 只清「自己给的」效果：剩余时长在 20 秒内的才删，避免误删玩家自己喝的药水
  function removeOurs(p, effect) {
    try {
      var e = p.getEffect(effect)
      if (e && e.getDuration() <= 400) p.removeEffect(effect)
    } catch (err) {}
  }

  function cleanWet(p) {
    removeOurs(p, $MobEffects.WATER_BREATHING)
    removeOurs(p, $MobEffects.DOLPHINS_GRACE)
    removeOurs(p, $MobEffects.SLOW_FALLING)
    removeOurs(p, $MobEffects.NIGHT_VISION)
  }

  CurioScripts.define(ID, {
    // onTick 每 20 tick 一次
    onTick(ctx) {
      var p = ctx.entity()
      if (!p) return
      // 钓鱼战利品判定用的佩戴时间戳（server tick 侧读取）
      try { p.persistentData.putLong('naicTideMarkOn', Date.now()) } catch (e0) {}

      if (p.isInWater()) {
        try {
          p.persistentData.putBoolean('naicTideWet', true)
          p.addEffect(new $MobEffectInstance($MobEffects.WATER_BREATHING, 60, 0, false, false, true))
          p.addEffect(new $MobEffectInstance($MobEffects.DOLPHINS_GRACE, 60, 0, false, false, true))
          p.addEffect(new $MobEffectInstance($MobEffects.SLOW_FALLING, 60, 0, false, false, true))
          // 夜视只在自己没有、或已有的那份是我们的（<= 400 tick）时才刷新
          var nv = null
          try { nv = p.getEffect($MobEffects.NIGHT_VISION) } catch (en) {}
          if (!nv || nv.getDuration() <= 400) {
            p.addEffect(new $MobEffectInstance($MobEffects.NIGHT_VISION, NV_TICKS, 0, false, false, true))
          }
        } catch (e) {}
      } else {
        try {
          if (p.persistentData.getBoolean('naicTideWet').orElse(false)) {
            cleanWet(p)
            p.persistentData.putBoolean('naicTideWet', false)
          }
        } catch (e1) {}
      }
    }
  })

  StartupEvents.registry('item', event => {
    event.create(ID, 'kubecurios:curio')
      .slot('curio')
      .displayName('潮信')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/tide_mark')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip('你能闻到信封里海风的腥气，带着它，就感觉好像海风一直在轻抚你，它是写给谁的，不重要了')
      .tooltip($Comp.literal('【被动】').withColor(0x80e3df)
        .append($Comp.literal('水下呼吸、水下夜视、游泳加速、水中缓慢下坠（仅在水中生效）。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【被动·钓鱼】').withColor(0x80e3df)
        .append($Comp.literal('钓鱼战利品结算时，额外掷一次拾遗战利品表。').withColor(0xe5e9f2)))
      .onUnequip(ctx => {
        try {
          var p = ctx.entity()
          if (!p) return
          p.persistentData.putLong('naicTideMarkOn', 0)
          if (p.persistentData.getBoolean('naicTideWet').orElse(false)) {
            cleanWet(p)
            p.persistentData.putBoolean('naicTideWet', false)
          }
        } catch (e) {}
      })
      .script(ID)
  })

  console.info('[naic] 潮信注册完成：naic:tide_mark')
})()
