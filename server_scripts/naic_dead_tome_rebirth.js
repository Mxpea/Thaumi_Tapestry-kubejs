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
      const inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      const item = $Registries.ITEM.getValue(TOME_ID)
      return item != null && inv.get().isEquipped(item)
    } catch (e) {
      return false
    }
  }

  PlayerEvents.respawned(event => {
    const p = event.player
    if (!p) return
    // 只有真的还背着伤痕才处理；已经清零（amount>=0）的不再重复触发
    try {
      const m = p.getAttribute($Attr.MAX_HEALTH).getModifier(SCAR_ID)
      if (!m || m.amount() >= 0) return
    } catch (e) {
      return
    }
    const wearer = wearingTome(p)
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
