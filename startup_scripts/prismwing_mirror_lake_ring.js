CurioScripts.define('prismwing:mirror_lake_ring', {
  equipmentModifiers(ctx) {
    const player = ctx.entity()
    if (!prismwing.isPlayer(player)) return
    for (const effect of prismwing.ringImmunity) {
      if (player.hasEffect(effect)) player.removeEffect(effect)
    }
    const nightVision = player.getEffect(prismwing.Effects.NIGHT_VISION)
    if (prismwing.tier(player) > 0 && (nightVision == null || nightVision.getDuration() <= 220)) {
      prismwing.giveEffect(player, prismwing.Effects.NIGHT_VISION, 260, 0)
    }
  },
  onTick(ctx) {
    const player = ctx.entity()
    const glow = prismwing.ringHighlight
    if (!prismwing.isPlayer(player) || player.tickCount % glow.interval !== 0 || prismwing.tier(player) === 0) return
    prismwing.eachEnemy(player, player, glow.radius, target => prismwing.giveEffect(target, prismwing.Effects.GLOWING, glow.duration, 0))
  }
})
