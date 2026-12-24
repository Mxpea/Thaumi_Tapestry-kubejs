const prismwingPrismaticBeam = (() => {
  const Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  const EntityType = Java.loadClass('net.minecraft.world.entity.EntityType')
  const SpawnReason = Java.loadClass('net.minecraft.world.entity.EntitySpawnReason')
  const LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  const TagParser = Java.loadClass('net.minecraft.nbt.TagParser')
  const Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const DamageTypes = Java.loadClass('net.minecraft.world.damagesource.DamageTypes')
  const Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const Modifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
  const SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  const Component = Java.loadClass('net.minecraft.network.chat.Component')
  const ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  const Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
  const MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')

  const outerItem = 'kubejs:vfx_prismatic_outer'
  const innerItem = 'kubejs:vfx_prismatic_inner'
  const displayMarker = 'prismwing.prismatic_beam_display'
  const normalCooldown = 400
  const linkedCooldown = 200
  const windup = 10
  const shrinkTicks = 6
  const bounceCount = 10
  const segmentCount = 1 + bounceCount
  const segmentInterval = 3
  const stepLength = 10
  const preferredTargetRange = 10
  const maxTargetRange = 20
  const circleRadius = 1.8
  const outerRotation = 120
  const armorReduction = 0.30
  const effectDuration = 60
  const markStacks = 3
  const markDuration = 200
  const markDamage = 12
  const markArmorDuration = 100
  const colors = [0xff4d4d, 0xffa64d, 0xffee55, 0x55ee88, 0x4de6ff, 0x4d79ff, 0xb84dff]
  const armorId = Identifier.parse('prismwing:prismatic_armor_break')
  const armorBreak = new Modifier(armorId, -armorReduction, Operation.ADD_MULTIPLIED_TOTAL)
  const casts = []
  const armorTimers = new Map()
  const marks = new Map()
  const readyDust = colors.map(color => new Dust(color, 0.95))
  const sendToWearer = 'sendParticles(net.minecraft.server.level.ServerPlayer,net.minecraft.core.particles.ParticleOptions,boolean,boolean,double,double,double,int,double,double,double,double)'
  let lastReadyCheck = -1

  function play(level, at, sound, pitch) {
    level['playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'](
      null, at.x(), at.y(), at.z(), sound, SoundSource.PLAYERS, 0.8, pitch)
  }

  function transformation(scale, degrees) {
    const half = degrees * Math.PI / 360
    return '{translation:[0f,0f,0f],scale:[' + scale + 'f,' + scale + 'f,' + scale + 'f],' +
      'left_rotation:[0f,0f,' + Math.sin(half) + 'f,' + Math.cos(half) + 'f],right_rotation:[0f,0f,0f,1f]}'
  }

  function spawnDisplay(cast, pos, item) {
    const display = EntityType.ITEM_DISPLAY.create(cast.level, SpawnReason.COMMAND)
    if (display == null) return false
    cast.displays.push(display)
    // Rotation NBT is [yaw, pitch]. The raw rotation setters are not exposed by KubeJS here.
    display.mergeNbt(TagParser.parseCompoundFully('{item:{id:"' + item + '",count:1},item_display:"fixed",' +
      'Rotation:[' + cast.yaw + 'f,' + cast.pitch + 'f],billboard:"fixed",brightness:{block:15,sky:15},' +
      'transformation:' + transformation(0.1, 0) + '}'))
    display.setPos(pos.x(), pos.y(), pos.z())
    display.addTag(displayMarker)
    return cast.level.addFreshEntity(display)
  }

  function animate(display, scale, degrees, ticks) {
    if (display.isRemoved()) return
    display.mergeNbt(TagParser.parseCompoundFully('{interpolation_duration:' + ticks + ',start_interpolation:0,' +
      'transformation:' + transformation(scale, degrees) + '}'))
  }

  function clearDisplays(cast) {
    for (let i = 0; i < cast.displays.length; i++) cast.displays[i].discard()
    cast.displays.length = 0
  }

  function loadedPath(level, start, end) {
    const minX = Math.floor(Math.min(start.x(), end.x()) / 16)
    const maxX = Math.floor(Math.max(start.x(), end.x()) / 16)
    const minZ = Math.floor(Math.min(start.z(), end.z()) / 16)
    const maxZ = Math.floor(Math.max(start.z(), end.z()) / 16)
    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) if (!level.hasChunk(x, z)) return false
    }
    return true
  }

  function midpoint(entity) {
    return entity.position().add(0, entity.getBbHeight() * 0.5, 0)
  }

  function canTarget(player, level, entity) {
    return entity instanceof Enemy && entity.isAlive() && !entity.isRemoved() &&
      level === entity.level && !player.isOnSameTeam(entity)
  }

  function markKey(player, target) {
    return String(player.getUuid()) + '/' + String(target.getUuid())
  }

  function markProjectileHit(player, target) {
    if (!prismwing.isPlayer(player) || !canTarget(player, player.level, target)) return
    const level = player.level
    const tick = level.getServer().getTickCount()
    const key = markKey(player, target)
    const previous = marks.get(key)
    const stacks = previous && previous.target === target && previous.until > tick ? previous.stacks : 0
    marks.set(key, { target, level, stacks: Math.min(markStacks, stacks + 1), until: tick + markDuration })
  }

  function chooseDirection(cast, beam, start) {
    if (typeof global !== 'undefined' && global.prismwingFrostBow &&
        typeof global.prismwingFrostBow.getRainbowMarkTarget === 'function') {
      var marked = global.prismwingFrostBow.getRainbowMarkTarget(cast.player, cast.level, start, maxTargetRange)
      if (marked != null && canTarget(cast.player, cast.level, marked)) {
        var markOffset = midpoint(marked).subtract(start)
        if (markOffset.lengthSqr() > 1e-8) return markOffset.normalize()
      }
    }
    const nearby = cast.level.getEntitiesOfClass(LivingEntity, new AABB(start, start).inflate(maxTargetRange))
    const closeTargets = []
    const fartherTargets = []
    for (let i = 0; i < nearby.size(); i++) {
      let candidate = nearby.get(i)
      if (!canTarget(cast.player, cast.level, candidate)) continue
      let offset = midpoint(candidate).subtract(start)
      let distance = offset.lengthSqr()
      if (distance <= 1e-8 || distance > maxTargetRange * maxTargetRange) continue
      if (distance <= preferredTargetRange * preferredTargetRange) closeTargets.push(offset)
      else fartherTargets.push(offset)
    }
    const choices = closeTargets.length > 0 ? closeTargets : fartherTargets
    return choices.length === 0 ? beam.direction : choices[cast.player.getRandom().nextInt(choices.length)].normalize()
  }

  function insideBeam(target, start, end) {
    const bounds = target.getBoundingBox()
    const broad = bounds.inflate(0.5)
    if (!broad.contains(start) && !broad.clip(start, end).isPresent()) return false
    // Squared distance from a segment point to an AABB is convex in t.
    // KubeJS can also convert Vec3 to AABB, so select the point overload explicitly.
    const pointDistance = 'distanceToSqr(net.minecraft.world.phys.Vec3)'
    const delta = end.subtract(start)
    let lo = 0
    let hi = 1
    for (let i = 0; i < 14; i++) {
      let left = (2 * lo + hi) / 3
      let right = (lo + 2 * hi) / 3
      if (bounds[pointDistance](start.add(delta.scale(left))) <= bounds[pointDistance](start.add(delta.scale(right)))) hi = right
      else lo = left
    }
    return Math.min(bounds[pointDistance](start), bounds[pointDistance](end),
      bounds[pointDistance](start.add(delta.scale((lo + hi) * 0.5)))) <= 0.25
  }

  function extendEffect(target, effect, ticks, amplifier) {
    const current = target.getEffect(effect)
    if (current == null) {
      prismwing.giveEffect(target, effect, ticks, amplifier)
      return
    }
    if (current.isInfiniteDuration()) return
    target.addEffect(new MobEffectInstance(effect, Math.min(2147483647, current.getDuration() + ticks),
      Math.max(amplifier, current.getAmplifier()), current.isAmbient(), current.isVisible(), current.showIcon()))
  }

  function extendArmorBreak(cast, target, ticks) {
    const armor = target.getAttribute(Attributes.ARMOR)
    if (armor == null) return
    const key = String(target.getUuid())
    const now = cast.server.getTickCount()
    const previous = armorTimers.get(key)
    const until = previous && previous.target === target ? Math.max(now, previous.until) : now
    armor.addOrUpdateTransientModifier(armorBreak)
    armorTimers.set(key, { target, armor, level: cast.level, until: until + ticks })
  }

  function hurtWithoutFrames(level, target, source, damage) {
    const oldImmunity = target.invulnerableTime
    try {
      target.invulnerableTime = 0
      return target.hurtServer(level, source, damage)
    } finally {
      target.invulnerableTime = Math.max(target.invulnerableTime, oldImmunity)
    }
  }

  function detonateMark(cast, target) {
    const id = target.getId()
    if (cast.detonated.has(id)) return
    const key = markKey(cast.player, target)
    const mark = marks.get(key)
    if (!mark || mark.target !== target || mark.stacks < markStacks || mark.until <= cast.server.getTickCount()) return
    cast.detonated.add(id)
    marks.delete(key)
    hurtWithoutFrames(cast.level, target, cast.level.damageSources().source(DamageTypes.FREEZE, cast.player), markDamage)
    if (target.isAlive()) extendArmorBreak(cast, target, markArmorDuration)
    const center = midpoint(target)
    cast.level.sendParticles(ParticleTypes.SNOWFLAKE, center.x(), center.y(), center.z(), 14, 0.45, 0.4, 0.45, 0.08)
  }

  function applyEffect(cast, beam, target, direction) {
    const effects = prismwing.Effects
    const ticks = effectDuration
    if (beam.index === 2) extendEffect(target, effects.GLOWING, 100, 0)
    if (beam.index === 0) target.setRemainingFireTicks(Math.min(2147483647, Math.max(0, target.getRemainingFireTicks()) + ticks))
    if (beam.index === 1) {
      target.knockback(0.35, -direction.x(), -direction.z())
      extendArmorBreak(cast, target, ticks)
    }
    if (beam.index === 3) extendEffect(target, effects.POISON, ticks, 0)
    if (beam.index === 4) {
      extendEffect(target, effects.SLOWNESS, ticks, 1)
      target.setTicksFrozen(Math.min(2147483647, Math.max(target.getTicksFrozen(), target.getTicksRequiredToFreeze()) + 40))
    }
    if (beam.index === 5) extendEffect(target, effects.WEAKNESS, ticks, 0)
    if (beam.index === 6) extendEffect(target, effects.WITHER, ticks, 0)
  }

  function hitSegment(cast, beam, start, end, direction) {
    const monsters = cast.level.getEntitiesOfClass(LivingEntity, new AABB(start, end).inflate(0.5))
    const checked = new Set()
    for (let i = 0; i < monsters.size(); i++) {
      let target = monsters.get(i)
      if (!canTarget(cast.player, cast.level, target)) continue
      let id = target.getId()
      if (checked.has(id) || !insideBeam(target, start, end)) continue
      checked.add(id)
      if (!hurtWithoutFrames(cast.level, target, cast.damage, 4)) continue
      if (target.isAlive()) {
        detonateMark(cast, target)
        if (target.isAlive()) applyEffect(cast, beam, target, direction)
      }
      if (beam.index === 3 && cast.healed < 6) {
        cast.player.heal(0.5)
        cast.healed += 0.5
      }
    }
  }

  function step(cast, beam) {
    const start = beam.position
    const direction = chooseDirection(cast, beam, start)
    const end = start.add(direction.scale(stepLength))
    // A target steers the next segment; it does not anchor either end of the ray.
    const options = { coreColor: 0xffffff, fadeInTicks: 1, fadeOutTicks: 6 }
    CuriosUtils.spawnBeam(cast.level, start, end, colors[beam.index], 0.09, 14, options)
    hitSegment(cast, beam, start, end, direction)
    beam.position = end
    beam.direction = direction
  }

  function launch(cast) {
    animate(cast.displays[0], 0.1, outerRotation, shrinkTicks)
    animate(cast.displays[1], 0.1, -180, shrinkTicks)
    play(cast.level, cast.center, Sounds.BEACON_ACTIVATE, 1.6)
    cast.damage = cast.level.damageSources().source(DamageTypes.MAGIC, cast.player)
    for (let i = 0; i < colors.length; i++) {
      let angle = (outerRotation * Math.PI / 180) + i * Math.PI * 2 / colors.length
      let position = cast.center.add(cast.up.scale(circleRadius * Math.cos(angle)))
        .add(cast.right.scale(circleRadius * Math.sin(angle)))
      cast.beams.push({ index: i, position, direction: cast.look })
    }
  }

  function cooldownFor(player) {
    return prismwing.equipped(player, 'ring', [prismwing.ring]) > 0 ? linkedCooldown : normalCooldown
  }

  function showReadyParticles(player) {
    const level = player.level
    const x = player.getX(), y = player.getEyeY() - 0.25, z = player.getZ()
    let angle
    for (let point = 0; point < readyDust.length; point++) {
      angle = point * Math.PI * 2 / readyDust.length
      level[sendToWearer](player, readyDust[point], false, true,
        x + Math.cos(angle) * 0.95, y, z + Math.sin(angle) * 0.95, 1, 0, 0, 0, 0)
    }
    level[sendToWearer](player, ParticleTypes.END_ROD, false, true, x, y + 0.1, z, 8, 0.6, 0.18, 0.6, 0.035)
  }

  function notifyCooldownReady(server) {
    const now = server.overworld().getLevelData().getGameTime()
    // The server can keep processing ticks while the cooldown clock is frozen.
    if (now <= 0 || lastReadyCheck === now) return
    lastReadyCheck = now
    const players = server.getPlayerList().getPlayers()
    let player
    for (let index = 0; index < players.size(); index++) {
      player = players.get(index)
      if (!prismwing.isPlayer(player) || !player.isAlive() || player.hasDisconnected()) continue
      if (CuriosUtils.activeSkillCooldownDeadline(player, prismwing.tiers[2]) === now && prismwing.tier(player) === 3) {
        showReadyParticles(player)
      }
    }
  }

  function activate(ctx) {
    const player = ctx.entity()
    if (!prismwing.isPlayer(player) || !player.isAlive() || player.hasDisconnected() || prismwing.tier(player) !== 3) return
    ctx.setActiveSkillCooldown(cooldownFor(player))
    const level = player.level
    const server = level.getServer()
    const eye = player.getEyePosition()
    const look = player.getLookAngle()
    const rotation = player.getRotationVector()
    const pitch = rotation.x
    const yaw = rotation.y
    const yawRadians = yaw * Math.PI / 180
    // Player yaw determines the horizontal axis even when looking straight up or down.
    const right = new Vec3(-Math.cos(yawRadians), 0, -Math.sin(yawRadians))
    const center = eye.add(look.scale(1.8))
    if (!loadedPath(level, eye, center)) return
    const cast = { player, server, level, look, right, center, up: right.cross(look), yaw, pitch,
      started: server.getTickCount(), animated: false, segments: 0, healed: 0, displays: [], beams: [], detonated: new Set() }
    try {
      if (!spawnDisplay(cast, center, outerItem) || !spawnDisplay(cast, center.add(look.scale(0.04)), innerItem)) {
        clearDisplays(cast)
        return
      }
      play(level, center, Sounds.AMETHYST_BLOCK_CHIME, 0.55)
      casts.push(cast)
    } catch (error) {
      clearDisplays(cast)
      throw error
    }
  }

  function advance(cast, tick) {
    const player = cast.player
    if (!prismwing.isPlayer(player) || !player.isAlive() || player.hasDisconnected() || cast.level !== player.level) return false
    const age = tick - cast.started
    if (age < windup) {
      if (cast.displays.some(display => display.isRemoved())) return false
      if (!cast.animated && age > 0) {
        animate(cast.displays[0], 2.2, outerRotation, windup)
        animate(cast.displays[1], 2.2, -180, windup)
        cast.animated = true
      }
      return true
    }
    if (age === windup) launch(cast)
    if (age >= windup + shrinkTicks && cast.displays.length > 0) clearDisplays(cast)
    if (cast.segments < segmentCount && cast.beams.length > 0 && (age - windup) % segmentInterval === 0) {
      for (let i = 0; i < cast.beams.length; i++) step(cast, cast.beams[i])
      cast.segments++
    }
    return cast.displays.length > 0 || (cast.segments < segmentCount && cast.beams.length > 0)
  }

  function clearArmorBreak(entry, id) {
    try {
      entry.armor['removeModifier(net.minecraft.resources.Identifier)'](armorId)
    } catch (error) {
      console.error('[PrismWing] 七曜光束破防清理失败: ' + error)
    } finally {
      armorTimers.delete(id)
    }
  }

  function cleanup(level) {
    marks.forEach((mark, key) => {
      if (level == null || mark.level === level) marks.delete(key)
    })
    for (let i = casts.length - 1; i >= 0; i--) {
      if (level != null && level !== casts[i].level) continue
      clearDisplays(casts[i])
      casts.splice(i, 1)
    }
    armorTimers.forEach((entry, id) => {
      if (level != null && level !== entry.level) return
      clearArmorBreak(entry, id)
    })
  }

  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Post'), event => {
    const server = event.getServer()
    const tick = server.getTickCount()
    marks.forEach((mark, key) => {
      if (tick >= mark.until || mark.target.isRemoved() || !mark.target.isAlive()) marks.delete(key)
    })
    armorTimers.forEach((entry, id) => {
      if (tick >= entry.until || entry.target.isRemoved() || !entry.target.isAlive()) {
        clearArmorBreak(entry, id)
      }
    })
    for (let i = casts.length - 1; i >= 0; i--) {
      let cast = casts[i]
      try {
        if (advance(cast, tick)) continue
      } catch (error) {
        console.error('[PrismWing] 七曜光束中止: ' + error)
      }
      clearDisplays(cast)
      casts.splice(i, 1)
    }
    notifyCooldownReady(server)
  })
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent'), () => {
    lastReadyCheck = -1
    cleanup(null)
  })
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.level.LevelEvent$Unload'), event => {
    if (!event.getLevel().isClientSide()) cleanup(event.getLevel())
  })
  NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent'), event => {
    if (event.loadedFromDisk() && event.getEntity().entityTags().contains(displayMarker)) event.setCanceled(true)
  })

  const tooltipTextColor = 0xe5e9f2
  function detail(color, label, key) {
    return Component.literal('【' + label + '】').withColor(color)
      .append(Component.translatable(key).withColor(tooltipTextColor))
  }

  function tooltip(ctx) {
    ctx.line(detail(0x80e3df, '施法', 'tooltip.prismwing.prismatic_beam.activation'))
    ctx.line(detail(0x80e3df, '穿透弹射', 'tooltip.prismwing.prismatic_beam.damage'))
    ctx.line(detail(0xff9c91, '伤害', 'tooltip.prismwing.prismatic_beam.hit'))
    ctx.line(detail(0x80e3df, '七曜', 'tooltip.prismwing.prismatic_beam.effects'))
    ctx.line(detail(0xff9c91, '破防', 'tooltip.prismwing.prismatic_beam.armor'))
    ctx.line(detail(0xa2e7b0, '治疗', 'tooltip.prismwing.prismatic_beam.heal'))
    ctx.line(markTooltip())
    if (ctx.onCooldown()) {
      ctx.stat('七曜光束剩余', ctx.cooldownSeconds().toFixed(1) + ' 秒', 'gold')
      ctx.bar('剩余冷却', ctx.cooldownProgress(), 1, 10)
    } else {
      ctx.stat('七曜光束', ctx.equipped() ? '就绪' : '未佩戴', ctx.equipped() ? 'aqua' : 'gray')
    }
    const nextCooldown = cooldownFor(ctx.player())
    const linked = nextCooldown === linkedCooldown
    ctx.stat('下次主动冷却', nextCooldown / 20 + ' 秒' + (linked ? '（镜湖冰环）' : ''), linked ? 'light_purple' : 'aqua')
  }

  function markTooltip() {
    return Component.translatable('tooltip.prismwing.prismatic_beam.mark_label').withColor(0xff9c91)
      .append(Component.translatable('tooltip.prismwing.prismatic_beam.mark', markStacks, markDuration / 20,
        markDamage, markArmorDuration / 20).withColor(tooltipTextColor))
  }

  return { activate, normalCooldown, linkedCooldown, outerItem, innerItem, tooltip, markProjectileHit, markTooltip,
    colors, hurtWithoutFrames, midpoint, canTarget }
})()

StartupEvents.registry('item', event => {
  event.create(prismwingPrismaticBeam.outerItem).texture('kubejs:item/vfx_prismatic_outer')
  event.create(prismwingPrismaticBeam.innerItem).texture('kubejs:item/vfx_prismatic_inner')
})

StartupEvents.modifyCreativeTab('kubejs:tab', event => {
  event.remove('kubejs:vfx_prismatic_outer')
  event.remove('kubejs:vfx_prismatic_inner')
})
