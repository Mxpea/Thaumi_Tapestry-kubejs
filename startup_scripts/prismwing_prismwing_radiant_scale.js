(function () {
  const WarpHelper = Java.loadClass('com.leclowndu93150.thaumaturge.api.warp.WarpHelper')
  const WarpType = Java.loadClass('com.leclowndu93150.thaumaturge.api.warp.WarpType')
  const Attachments = Java.loadClass('com.leclowndu93150.thaumaturge.registry.TTAttachments')
  const warpTypes = [WarpType.PERMANENT, WarpType.NORMAL, WarpType.TEMPORARY]
  const effects = prismwing.helmEffects(3)
  effects.onActivate = ctx => prismwingPrismaticBeam.activate(ctx)
  effects.onFatalDamage = prismwing.onFatalDamage

  effects.equipmentModifiers = function (ctx) {
    const player = ctx.entity()
    if (!prismwing.isPlayer(player) || !player.isAlive() || prismwing.tier(player) !== 3) return

    const warp = WarpHelper.getWarp(player)
    let changed = false
    let type
    for (let index = 0; index < warpTypes.length; index++) {
      type = warpTypes[index]
      if (warp.get(type) > 0) {
        warp.set(type, 0)
        changed = true
      }
    }
    if (changed) player.syncData(Attachments.WARP.get())
  }

  CurioScripts.define('prismwing:prismwing_radiant_scale', effects)
})()
