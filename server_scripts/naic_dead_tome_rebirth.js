// naic_dead_tome_rebirth.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵手册：真死之后的“重生”——复活事件里清伤痕、回满血、补饱食度
(function () {
  const $Id = Java.loadClass('net.minecraft.resources.Identifier')
  const $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const SCAR_ID = $Id.parse('naic:dead_tome_scar')

  PlayerEvents.respawned(event => {
    const p = event.player
    if (!p) return
    // 只有真正背过伤痕的玩家才处理，避免所有人重生都弹“账还清了”
    try {
      if (!p.getAttribute($Attr.MAX_HEALTH).getModifier(SCAR_ID)) return
    } catch (e) {
      return
    }
    try {
      // 清伤痕（最大生命归还）
      p.getAttribute($Attr.MAX_HEALTH).addOrUpdateTransientModifier(
        new $Func(SCAR_ID, 0, $Op.ADD_VALUE))
      p.setHealth(p.getMaxHealth())
      p.getFoodData().setFoodLevel(20)
      // 通知饰品脚本：假死与冷却清零
      p.persistentData.putBoolean('naicTomeDied', true)
      p.tell('重生完成，账还清了')
      console.info('[naic_tome] 真死重生：伤痕清零、回满血、冷却将清零')
    } catch (e) {
      console.warn('[naic_tome] 重生处理失败：' + e)
    }
  })
})()

})()
