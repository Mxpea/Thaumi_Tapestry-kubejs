// naic_terrastar_boots_effect.js — 泰拉星靴：属性、常驻效果
// 走位物理与魔力消耗在 server_scripts/naic_terrastar_boots_tick.js（魔力直接扣身上的魔力物品）。
// 26.1.2 拿不到 Level#getGameTime，时间戳全部用 Date.now() 毫秒。

(function () {

  const $Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')

  const ICE_FRICTION = 0.97

  const W = {}

  function isIceSurface(level, pos) {
    try {
      return level.getBlockState(pos).getBlock().getFriction() >= ICE_FRICTION
    } catch (e) { return false }
  }

  CurioScripts.define('naic:terrastar_boots', {

    equipmentModifiers(ctx) {
      return CurioEffects.attribute('minecraft:movement_speed', 0.12, 'add_multiplied_total')
    },

    onTick(ctx) {
      W.p = ctx.entity()
      W.now = Date.now()

      // 告诉 tick 脚本：这件饰品当前在身上
      W.p.persistentData.putLong('naicBootsOn', W.now)

      // 常驻：冰面抓地（压一次水平速度）
      if (W.p.onGround()) {
        W.ipos = new $BlockPos(W.p.blockPosition().getX(), W.p.blockPosition().getY() - 1, W.p.blockPosition().getZ())
        if (isIceSurface(W.p.level, W.ipos)) {
          try {
            W.dm = W.p.getDeltaMovement()
            W.p.setDeltaMovement(new $Vec3(W.dm.x() * 0.6, W.dm.y(), W.dm.z() * 0.6))
            W.p.hurtMarked = true
          } catch (e) {}
        }
      }
    }
  })

})()
