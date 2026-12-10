// naic_dead_tome_rebirth.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵手册：真死之后的“重生”——复活事件里清伤痕、回满血、补饱食度
(function () {
  const $Id = Java.loadClass('net.minecraft.resources.Identifier')
  const $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  const $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const SCAR_ID = $Id.parse('naic:dead_tome_scar')
  const TOME_ID = $Id.parse('naic:dead_tome')

  function wearingTome(p) {
    try {
      var inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      var item = $Registries.ITEM.getValue(TOME_ID)
      return item != null && inv.get().isEquipped(item)
    } catch (e) {
      return false
    }
  }

  PlayerEvents.respawned(event => {
    const p = event.player
    if (!p) return
    // 死亡就要重置假死冷却——不管这次有没有扣最大生命。
    // 之前只看「有没有伤痕」，导致只扣饱和/饱食度的假死之后真死，冷却不会清零。
    var hadScar = false
    try {
      var m0 = p.getAttribute($Attr.MAX_HEALTH).getModifier(SCAR_ID)
      hadScar = !!m0 && m0.amount() < 0
    } catch (e0) {}
    p.persistentData.putBoolean('naicTomeDied', true)
    if (!hadScar) {
      console.info('[naic_tome] 死亡重置：无伤痕，仅清冷却标记')
      return
    }
    var wearer = wearingTome(p)
    try {
      // 清伤痕（最大生命归还）
      p.getAttribute($Attr.MAX_HEALTH).addOrUpdateTransientModifier(
        new $Func(SCAR_ID, 0, $Op.ADD_VALUE))
      p.setHealth(p.getMaxHealth())
      p.getFoodData().setFoodLevel(20)
      // 通知饰品脚本：假死与冷却清零
      p.persistentData.putBoolean('naicTomeDied', true)
      if (wearer) {
        p.tell('重生完成，账还清了')
      }
      console.info('[naic_tome] 真死重生：伤痕清零、回满血、冷却将清零（佩戴=' + wearer + '）')
    } catch (e) {
      console.warn('[naic_tome] 重生处理失败：' + e)
    }
  })
})()

})()

