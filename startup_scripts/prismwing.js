const prismwing = (() => {
  const Curios = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  const ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  const Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  const Villager = Java.loadClass('net.minecraft.world.entity.npc.villager.Villager')
  const TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  const OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
  const Projectile = Java.loadClass('net.minecraft.world.entity.projectile.Projectile')
  const Effects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const Effect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  const Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
  const DamageTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  const DamageTypes = Java.loadClass('net.minecraft.world.damagesource.DamageTypes')
  const Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  const Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
  const EffectResult = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')
  const Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  const CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')

  const tiers = ['prismwing:first_shed_frost_scale', 'prismwing:frozenwing_aegis', 'prismwing:prismwing_radiant_scale']
  const ring = 'prismwing:mirror_lake_ring'
  const pendant = 'prismwing:memory_crystal_pendant'
  const ringImmunity = [Effects.NAUSEA, Effects.BLINDNESS, Effects.DARKNESS, Effects.MINING_FATIGUE]
  const frostMagic = ResourceKey.create(Registries.DAMAGE_TYPE, Identifier.parse('prismwing:frost_magic'))
  const cooldownKey = 'prismwing:radiant_rewrite_ready'
  const cooldownChannel = 'prismwing:radiant_rewrite_tooltip'
  const projectileShield = [0, 0, 0.40, 0.75]
  const projectileMultiplier = [1, 1, 1.6, 3]
  const experienceBonus = 0.30
  const ringHighlight = { radius: 10, interval: 40, duration: 60 }
  const aura = { radius: 5, interval: 40, damage: 4 }
  const burst = { chance: 0.20, radius: 3, damage: 4, blindTicks: 40 }
  const normalCooldown = 12000
  const linkedCooldown = 9600
  let clientDeadline = null

  global.prismwingSetTooltipDeadline = deadline => { clientDeadline = deadline }

  function remainingClientCooldown(player) {
    if (clientDeadline == null) return null
    return Math.max(0, clientDeadline - player.level.getLevelData().getGameTime())
  }

  function isPlayer(entity) {
    return entity instanceof ServerPlayer && !entity.isSpectator() && !entity.isRemoved()
  }

  function equipped(player, slot, itemIds) {
    if (player == null || player.isSpectator() || player.isRemoved()) return 0
    const curioInventory = player.getCapability(Curios.INVENTORY)
    if (curioInventory == null) return 0
    const handler = curioInventory.getCurios().get(slot)
    if (handler == null) return 0
    const stacks = handler.getStacks()
    let highest = 0
    let id
    for (let index = 0; index < stacks.getSlots(); index++) {
      if (!curioInventory.isSlotActive(slot, index)) continue
      id = CuriosUtils.itemId(stacks.getStackInSlot(index))
      highest = Math.max(highest, itemIds.indexOf(id) + 1)
    }
    return highest
  }

  function tier(player) {
    return equipped(player, 'charm', tiers)
  }

  function rewriteDuration(hasPendant) {
    return hasPendant ? linkedCooldown : normalCooldown
  }

  function giveEffect(entity, effect, ticks, amplifier) {
    entity.addEffect(new Effect(effect, ticks, amplifier, false, false))
  }

  function affectsRing(effect) {
    return ringImmunity.some(blocked => blocked.equals(effect))
  }

  function eachEnemy(player, center, radius, apply) {
    const level = player.level
    const targets = level.getEntitiesOfClass(LivingEntity, center.getBoundingBox().inflate(radius))
    const playerTeam = player.getTeamId()
    const x = center.getX()
    const y = center.getY()
    const z = center.getZ()
    const radiusSquared = radius * radius
    let target
    for (let index = 0; index < targets.size(); index++) {
      target = targets.get(index)
      if (!(target instanceof Enemy) || !target.isAlive()) continue
      if (playerTeam && playerTeam === target.getTeamId()) continue
      if (target.distanceToSqr(x, y, z) <= radiusSquared) {
        apply(target)
      }
    }
  }

  function pulse(player, center, radius, damageType, damage, afterDamage) {
    const level = player.level
    const source = level.damageSources().source(damageType, player)
    eachEnemy(player, center, radius, target => {
      target.hurtServer(level, source, damage)
      if (target.isAlive()) afterDamage(target)
    })
  }

  function isProtectedFriendly(entity) {
    if (entity == null) return true
    if (entity instanceof Player || entity instanceof Villager) return true
    try {
      if (entity instanceof TamableAnimal && entity.isTame()) return true
    } catch (e) { }
    try {
      if (entity instanceof OwnableEntity && entity.getOwner() != null) return true
    } catch (e2) { }
    return false
  }

  function chillingBurst(player, center, radius, damage, blindTicks) {
    const level = player.level
    pulse(player, center, radius, DamageTypes.FREEZE, damage, target => {
      if (!isProtectedFriendly(target)) giveEffect(target, Effects.BLINDNESS, blindTicks, 0)
    })
    if (center.isAlive() && !(center instanceof Enemy) && !isProtectedFriendly(center)) {
      center.hurtServer(level, level.damageSources().source(DamageTypes.FREEZE, player), damage)
      if (center.isAlive()) giveEffect(center, Effects.BLINDNESS, blindTicks, 0)
    }
    level.sendParticles(Particles.SNOWFLAKE, center.getX(), center.getY() + 0.6, center.getZ(), 26, 0.8, 0.5, 0.8, 0.1)
  }

  function ranged(ctx) {
    const source = ctx.damageSource()
    return source.getImmediate() instanceof Projectile || source.is(DamageTags.IS_PROJECTILE)
  }

  function helmEffects(stage) {
    return {
      modifyOutgoingDamage(ctx) {
        if (stage >= 2 && ranged(ctx) && tier(ctx.entity()) === stage) {
          return CurioEffects.multiplyDamage(projectileMultiplier[stage])
        }
      },
      onHurt(ctx) {
        const attacker = ctx.attacker()
        const source = ctx.damageSource()
        if (attacker == null || ranged(ctx) || !attacker.isAlive() || tier(ctx.entity()) !== stage) return
        const direct = source.getImmediate()
        const melee = source.is(DamageTags.IS_PLAYER_ATTACK) || source.is(DamageTypes.MOB_ATTACK) || source.is(DamageTypes.MOB_ATTACK_NO_AGGRO)
        if (direct != null && direct.getId() === attacker.getId() && melee) {
          giveEffect(attacker, Effects.SLOWNESS, stage === 1 ? 60 : 80, stage === 1 ? 0 : 1)
        }
      },
      onHit(ctx) {
        const wearer = ctx.entity()
        if (stage < 2 || !wearer.isAlive() || !ranged(ctx) || tier(wearer) !== stage) return
        const target = ctx.target()
        if (target.isAlive() && !isProtectedFriendly(target)) giveEffect(target, Effects.SLOWNESS, 60, 1)
        if (stage === 3) {
          prismwingPrismaticBeam.markProjectileHit(wearer, target)
          if (!isProtectedFriendly(target) && wearer.getRandom().nextFloat() < burst.chance) {
            chillingBurst(wearer, target, burst.radius, burst.damage, burst.blindTicks)
          }
        }
      },
      onTick(ctx) {
        const player = ctx.entity()
        if (stage !== 3 || !player.isAlive() || player.tickCount % aura.interval !== 0 || tier(player) !== 3) return
        pulse(player, player, aura.radius, frostMagic, aura.damage, target => {
          giveEffect(target, Effects.SLOWNESS, 60, 0)
          giveEffect(target, Effects.GLOWING, 60, 0)
        })
      }
    }
  }

  function onEvent(className, callback) {
    NativeEvents.onEvent(Priority.LOW, Java.loadClass('net.neoforged.neoforge.event.' + className), callback)
  }

  onEvent('entity.living.MobEffectEvent$Applicable', event => {
    const player = event.getEntity()
    if (!isPlayer(player)) return
    const effect = event.getEffectInstance().getEffect()
    if ((Effects.SLOWNESS.equals(effect) && tier(player) > 0) ||
        (affectsRing(effect) && equipped(player, 'ring', [ring]) > 0)) {
      event.setResult(EffectResult.DO_NOT_APPLY)
    }
  })

  onEvent('entity.living.LivingIncomingDamageEvent', event => {
    const player = event.getEntity()
    if (!isPlayer(player)) return
    const frost = event.getSource().is(DamageTags.IS_FREEZING)
    const fall = event.getSource().is(DamageTags.IS_FALL)
    if (!frost && !fall) return
    const stage = tier(player)
    if ((frost && stage > 0) || (fall && stage >= 2)) event.setCanceled(true)
  })

  onEvent('entity.ProjectileImpactEvent', event => {
    const hit = event.getRayTraceResult()
    if (!(hit instanceof EntityHit)) return
    const target = hit.getEntity()
    if (!isPlayer(target)) return
    const projectile = event.getProjectile()
    const owner = projectile.getOwner()
    if (owner != null && owner.getId() === target.getId()) return
    const stage = tier(target)
    if (stage < 2 || target.getRandom().nextFloat() >= projectileShield[stage]) return
    event.setCanceled(true)
    var projPos = projectile.position()
    if (stage === 2) {
      try {
        CuriosVfx.shockwave(target.level, projPos, {
          follow: false,
          radius: 1.35,
          rings: 1,
          width: 0.055,
          duration: 10,
          fadeIn: 1,
          fadeOut: 7,
          color: 0x9ceaff,
          coreColor: 0xffffff
        })
      } catch (eShieldVfx) { }
    }
    projectile.discard()
    target.level.sendParticles(Particles.SNOWFLAKE, projectile.getX(), projectile.getY(), projectile.getZ(), 10, 0.15, 0.15, 0.15, 0.05)
  })

  onEvent('tick.PlayerTickEvent$Post', event => {
    const player = event.getEntity()
    if (!isPlayer(player) || !player.isAlive()) return
    const stage = tier(player)
    if (stage > 0) {
      if (player.getTicksFrozen() > 0) player.clearFreeze()
      if (player.hasEffect(Effects.SLOWNESS)) player.removeEffect(Effects.SLOWNESS)
    }
    if (stage === 2 && !player.onGround() && !player.isInWater() && !player.isPassenger() &&
        !player.isFallFlying() && !player.getAbilities().flying && player.getDeltaMovement().y() < 0 && player.getLastClientInput().jump()) {
      giveEffect(player, Effects.SLOW_FALLING, 4, 0)
    }
  })

  function cooldownClock(player) {
    return player.level.getServer().overworld().getLevelData().getGameTime()
  }

  function syncTooltipCooldown(player, deadline) {
    const data = new CompoundTag()
    data.putLong('deadline', deadline)
    player.sendData(cooldownChannel, data)
  }

  function restoreCooldown(event) {
    const player = event.getEntity()
    if (!(player instanceof ServerPlayer)) return
    const saved = player.getPersistentData().getCompoundOrEmpty('PlayerPersisted')
    const deadline = saved.getLongOr(cooldownKey, 0)
    const remaining = deadline - cooldownClock(player)
    if (remaining > 0) player.addItemCooldown(tiers[2], Math.min(remaining, normalCooldown))
    syncTooltipCooldown(player, deadline)
  }

  onEvent('entity.player.PlayerEvent$PlayerLoggedInEvent', restoreCooldown)
  onEvent('entity.player.PlayerEvent$PlayerRespawnEvent', restoreCooldown)

  function onFatalDamage(ctx) {
    const player = ctx.entity()
    if (!isPlayer(player) || tier(player) !== 3) return
    const level = player.level
    const now = cooldownClock(player)
    const root = player.getPersistentData()
    const persisted = root.getCompoundOrEmpty('PlayerPersisted')
    // 1.3.6 has a fixed native cooldown. Keep the old deadline for the longer
    // unlinked cooldown, already-running legacy cooldowns, and the tooltip.
    if (now < persisted.getLongOr(cooldownKey, 0)) return

    const duration = rewriteDuration(equipped(player, 'necklace', [pendant]) > 0)
    const deadline = now + duration
    const server = level.getServer()
    // 副作用放入 preventDeath 成功回调，避免被更高优先级免死接管时误写冷却与播特效
    return CurioEffects.preventDeath(player.getMaxHealth(), after => {
      const target = after.entity()
      if (!target || !isPlayer(target)) return
      try {
        var tRoot = target.getPersistentData()
        var tPersisted = tRoot.getCompoundOrEmpty('PlayerPersisted')
        tPersisted.putLong(cooldownKey, deadline)
        tRoot.put('PlayerPersisted', tPersisted)
      } catch (ePd) {
        console.error('[PrismWing] 虹光改写冷却写入失败: ' + ePd)
      }
      // KubeCurios restores health after this callback returns; play the effects after that.
      try {
        server.schedule(server.wrapRunnable(() => {
          if (!target.isAlive() || target.hasDisconnected() || target.level !== level) return
          try {
            syncTooltipCooldown(target, deadline)
            playRewriteEffects(target, level)
            target.addItemCooldown(tiers[2], duration)
          } catch (error) {
            console.error('[PrismWing] 虹光改写演出失败: ' + error)
          }
        }))
      } catch (error) {
        console.error('[PrismWing] 虹光改写演出排程失败: ' + error)
      }
    })
  }

  function playRewriteEffects(player, level) {
    const colors = [0xff4168, 0xffa04a, 0xffed75, 0x76f2ad, 0x5ae3fc, 0x8179ff, 0xe26eff]
    const originX = player.getX()
    const originY = player.getY()
    const originZ = player.getZ()
    let arcAngle, particleX, particleY, particleZ
    for (let point = 0; point < 21; point++) {
      arcAngle = point * Math.PI * 4 / 21
      particleX = originX + Math.cos(arcAngle) * 1.05
      particleY = originY + 0.45 + point * 0.06
      particleZ = originZ + Math.sin(arcAngle) * 1.05
      level.sendParticles(new Dust(colors[point % colors.length], 1.25), particleX, particleY, particleZ,
        3, 0.12, 0.1, 0.12, 0)
      if (point % 3 === 0) {
        // With a count of zero, the offsets specify the velocity of a single particle.
        level.sendParticles(Particles.END_ROD, particleX, particleY, particleZ, 0, 0, 0.12, 0, 1)
      }
    }
    giveEffect(player, Effects.WEAKNESS, 600, 0)
    pulse(player, player, 12, DamageTypes.MAGIC, 12, enemy => {
      enemy.knockback(1.6, player.getX() - enemy.getX(), player.getZ() - enemy.getZ())
      enemy.setTicksFrozen(enemy.getTicksRequiredToFreeze() + 40)
      giveEffect(enemy, Effects.GLOWING, 80, 0)
    })
    let angle, radius
    for (let index = 0; index < 42; index++) {
      angle = index * Math.PI * 2 / 42
      radius = 3 + (index % 3) * 3
      level.sendParticles(new Dust(colors[index % colors.length], 1.2), player.getX() + Math.cos(angle) * radius,
        player.getY() + 0.8, player.getZ() + Math.sin(angle) * radius, 2, 0.2, 0.15, 0.2, 0)
    }
    // KubeCurios 1.5.0 虹光改写终局演出：三重冲击波 + 碎裂穹顶 + 脚下十二芒虹彩星阵
    try {
      CuriosVfx.shockwave(level, player, {
        yOffset: 0.25,
        follow: false,
        radius: 12.0,
        rings: 3,
        width: 0.18,
        duration: 30,
        fadeIn: 1,
        fadeOut: 16,
        color: 0x80f0ff,
        coreColor: 0xffffff
      })
      CuriosVfx.shieldDome(level, player, {
        yOffset: 0.0,
        follow: true,
        kind: 'sphere',
        radiusExpr: 'lerp(0.8, 2.7, smoothstep(0, 0.35, p))',
        rings: 10,
        segments: 20,
        fillAlpha: 0.18,
        wireframe: true,
        duration: 40,
        fadeIn: 2,
        fadeOut: 18,
        color: 0x80f0ff,
        coreColor: 0xffffff
      })
      CuriosVfx.geometry(level, player, {
        yOffset: 0.12,
        follow: true,
        duration: 55,
        fadeIn: 4,
        fadeOut: 18,
        layers: [
          {
            type: 'ring',
            radius: 3.8,
            spin: 't * 1.4',
            samples: 72,
            width: 0.11,
            color: 0x80f0ff,
            coreColor: 0xffffff,
            hue: 'fract(u + t * 0.65)',
            colorMix: 0.28,
            scaleExpr: 'lerp(0.3, 1.0, smoothstep(0, 0.18, p))',
            alphaExpr: '1.0 - smoothstep(0.68, 1.0, p)',
            emissive: true
          },
          {
            type: 'star',
            points: 6,
            step: 2,
            radius: 3.2,
            spin: 't * 1.9',
            width: 0.085,
            color: 0xb84dff,
            coreColor: 0xffffff,
            hue: 'fract(u + t * 0.75 + 0.15)',
            colorMix: 0.32,
            scaleExpr: 'lerp(0.2, 1.0, smoothstep(0, 0.22, p))',
            alphaExpr: '0.92 * (1.0 - smoothstep(0.65, 1.0, p))',
            emissive: true
          },
          {
            type: 'star',
            points: 6,
            step: 2,
            radius: 3.2,
            spin: '-t * 1.9 + pi / 6',
            width: 0.085,
            color: 0x4de6ff,
            coreColor: 0xffffff,
            hue: 'fract(u - t * 0.75 + 0.55)',
            colorMix: 0.32,
            scaleExpr: 'lerp(0.2, 1.0, smoothstep(0, 0.22, p))',
            alphaExpr: '0.92 * (1.0 - smoothstep(0.65, 1.0, p))',
            emissive: true
          },
          {
            type: 'orbit_trail',
            count: 7,
            exposure: 0.9,
            samples: 48,
            angle: 't * 3.6 + i * tau / count',
            radius: 'lerp(1.1, 3.6, smoothstep(0, 0.3, p))',
            tiltX: 0.0,
            tiltY: 0.0,
            tiltZ: 0.0,
            offset: [0, 0.9, 0],
            width: 0.055,
            color: 0xffffff,
            coreColor: 0xffffff,
            hue: 'fract(t * 0.5 + i / count)',
            colorMix: 0.25,
            alphaExpr: '0.9 * (1.0 - smoothstep(0.6, 1.0, p))',
            emissive: true
          }
        ]
      })
    } catch (eRewriteVfx) {
      console.warn('[PrismWing] 虹光改写 Vfx 失败: ' + eRewriteVfx)
    }
  }

  onEvent('entity.living.LivingExperienceDropEvent', event => {
    const player = event.getAttackingPlayer()
    const currentXp = event.getDroppedExperience()
    if (currentXp <= 0 || !isPlayer(player) || !equipped(player, 'necklace', [pendant])) return
    const bonus = currentXp * experienceBonus
    const guaranteed = Math.floor(bonus)
    const fractional = player.getRandom().nextFloat() < bonus - guaranteed ? 1 : 0
    event.setDroppedExperience(Math.min(2147483647, currentXp + guaranteed + fractional))
  })

  return { tiers, ring, pendant, helmEffects, tier, isPlayer, ringImmunity, eachEnemy, giveEffect, Effects,
    equipped, rewriteDuration, remainingClientCooldown, projectileShield, projectileMultiplier,
    experienceBonus, ringHighlight, aura, burst, onFatalDamage }
})()

StartupEvents.registry('item', event => {
  const Component = Java.loadClass('net.minecraft.network.chat.Component')
  const colors = {
    lore: 0xb9b3ce,
    detail: 0xe5e9f2,
    defense: 0x8abaff,
    attack: 0xff9c91,
    flight: 0x80e3df,
    revival: 0xffd678,
    synergy: 0xd8a9ff,
    purification: 0xa2e7b0
  }
  const title = Component.literal('饰品效果').withColor(colors.flight)

  function lore(text) {
    return Component.literal(text).withColor(colors.lore)
  }

  function detail(color, label, text) {
    return Component.literal('【' + label + '】').withColor(color)
      .append(Component.literal(text).withColor(colors.detail))
  }

  const tierNames = ['无', '初褪冰鳞', '霜翼寒雾护符', '万色之契']

  function percent(value) {
    return Math.round(value * 100) + '%'
  }

  function minutes(ticks) {
    return ticks / 1200 + ' 分钟'
  }

  function wornStatus(ctx) {
    const worn = ctx.equipped()
    ctx.stat('佩戴状态', worn ? '已佩戴' : '未佩戴', worn ? 'aqua' : 'gray')
  }

  function showRewriteStatus(ctx) {
    const player = ctx.player()
    const remaining = prismwing.remainingClientCooldown(player)
    if (remaining == null) {
      ctx.stat('虹光改写', '等待同步', 'gray')
    } else if (remaining > 0) {
      const seconds = Math.ceil(remaining / 20)
      const tail = seconds % 60
      ctx.stat('虹光改写剩余', Math.floor(seconds / 60) + ':' + (tail < 10 ? '0' : '') + tail, 'gold')
    } else {
      const active = prismwing.tier(player) === 3
      ctx.stat('虹光改写', active ? '就绪' : '未佩戴三阶', active ? 'aqua' : 'gray')
    }
  }

  function showCharm(ctx, itemTier) {
    const player = ctx.player()
    const current = prismwing.tier(player)
    const ringWorn = prismwing.equipped(player, 'ring', [prismwing.ring]) > 0
    ctx.stat('当前主饰品', tierNames[current], current > 0 ? 'aqua' : 'gray')
    if (ctx.equipped() && current > itemTier) ctx.stat('本件主系效果', '已由更高阶接管', 'gray')
    if (itemTier >= 2 || current >= 2) {
      ctx.stat('当前弹射物加成', '拦截 ' + percent(prismwing.projectileShield[current]) + ' · 伤害 +' +
        percent(prismwing.projectileMultiplier[current] - 1), current >= 2 ? 'aqua' : 'gray')
    }
    const linked = ringWorn && current > 0
    ctx.stat('镜湖联动', linked ? '夜视 + 敌对高亮' :
      ringWorn ? '需佩戴主饰品' : '未佩戴镜湖冰环', linked ? 'light_purple' : 'gray')
    if (itemTier === 3) {
      const pendantWorn = prismwing.equipped(player, 'necklace', [prismwing.pendant]) > 0
      ctx.stat('下次触发冷却', minutes(prismwing.rewriteDuration(pendantWorn)) +
        (pendantWorn ? '（挂坠 -20%）' : '（未佩戴挂坠）'), pendantWorn ? 'light_purple' : 'gold')
    }
  }

  function showRing(ctx) {
    const stage = prismwing.tier(ctx.player())
    const active = ctx.equipped() && stage > 0
    const glow = prismwing.ringHighlight
    ctx.stat('镜湖联动', active ? '已生效 · ' + tierNames[stage] :
      stage > 0 ? '未佩戴冰环' : '需要任一阶主饰品', active ? 'light_purple' : 'gray')
    if (active) {
      ctx.stat('敌对高亮', glow.radius + ' 格 · 每 ' + glow.interval / 20 + ' 秒 · 持续 ' + glow.duration / 20 + ' 秒', 'aqua')
    }
  }

  function showPendant(ctx) {
    const worn = ctx.equipped()
    const stage = prismwing.tier(ctx.player())
    const linked = worn && stage === 3
    ctx.stat('当前击杀经验', '+' + percent(worn ? prismwing.experienceBonus : 0), worn ? 'green' : 'gray')
    ctx.stat('挂坠联动', linked ? '已生效 · 下次冷却 ' + minutes(prismwing.rewriteDuration(true)) :
      stage === 3 ? '未佩戴挂坠' : '需要三阶主饰品', linked ? 'light_purple' : 'gray')
    if (stage === 3) showRewriteStatus(ctx)
  }

  function withStatus(show, lines) {
    return ctx => {
      for (let index = 0; index < lines.length; index++) ctx.line(lines[index].copy())
      show(ctx)
    }
  }

  event.create('prismwing:unquenched_frost_scale')
    .displayName('未淬炼冰鳞胚')
    .texture('accessories:item/ice_scale')
    .tooltip('在坩埚中以寒冰与魔法源质淬炼。')

  event.create(prismwing.tiers[0], 'kubecurios:curio')
    .slot('charm').rarity('uncommon').texture('accessories:item/ice_scale')
    .displayName('初褪冰鳞')
    .tooltip(lore('摸起来凉凉的，紧张的时候捏一捏好像会安心一点。'))
    .dynamicTooltip(wornStatus)
    .holdDynamicTooltip('shift', title, withStatus(ctx => showCharm(ctx, 1), [
      detail(colors.defense, '防护', '免疫冰冻和缓慢。'),
      detail(colors.attack, '反击', '受到近战攻击后，使攻击者缓慢 I 持续 3 秒。')
    ]))
    .script(prismwing.tiers[0])

  event.create(prismwing.tiers[1], 'kubecurios:curio')
    .slot('charm').rarity('rare').texture('accessories:item/frost_wing_amulet')
    .displayName('霜翼寒雾护符')
    .tooltip(lore('刻意压制了虹彩流光的寒雾护盾，只为像普通冰龙一样滑过天际。'))
    .dynamicTooltip(wornStatus)
    .holdDynamicTooltip('shift', title, withStatus(ctx => showCharm(ctx, 2), [
      detail(colors.defense, '防护', '免疫冰冻、缓慢和摔落伤害。' + percent(prismwing.projectileShield[2]) + ' 概率拦截弹射物。'),
      detail(colors.attack, '反击', '受到近战攻击后，使攻击者缓慢 II 持续 4 秒。'),
      detail(colors.attack, '弹射物', '伤害 +' + percent(prismwing.projectileMultiplier[2] - 1) + '，命中时施加 3 秒缓慢 II。'),
      detail(colors.flight, '滑翔', '下落时按住跳跃键缓降。')
    ]))
    .curioVfx(vfx => {
      // 二阶异形霜翼光环（机娘风）：向后微歪戴在头顶后上方，淡冰蓝无虹彩，安静缓慢旋转
      vfx.geometry({
        bone: 'head',
        layers: [
          // 1. 主缺口外环（留出不对称断口）
          {
            type: 'ring',
            offset: [0.08, 0.66, -0.09],
            rot: [-18, 0, -20],
            radius: 0.40,
            arcStart: 0.0,
            arcEnd: 4.15,
            spin: 't * 0.25',
            samples: 28,
            width: 0.022,
            color: 0x8adfff,
            coreColor: 0xf2fdff,
            alpha: 0.72,
            emissive: true
          },
          // 2. 错位外扩短弧（机械副翼断环，嵌入主缺口）
          {
            type: 'ring',
            offset: [0.08, 0.66, -0.09],
            rot: [-18, 0, -20],
            radius: 0.46,
            arcStart: 4.55,
            arcEnd: 5.82,
            spin: 't * 0.25',
            samples: 14,
            width: 0.024,
            color: 0xbef2ff,
            coreColor: 0xffffff,
            alpha: 0.66,
            emissive: true
          },
          // 3. 反向纤细刻度弧（平衡不对称轮廓）
          {
            type: 'ring',
            offset: [0.08, 0.66, -0.09],
            rot: [-18, 0, -20],
            radius: 0.44,
            arcStart: 1.90,
            arcEnd: 2.55,
            spin: 't * 0.25',
            samples: 10,
            width: 0.013,
            color: 0x6fd0ff,
            coreColor: 0xe8fbff,
            alpha: 0.56,
            emissive: true
          },
          // 4. 异形三瓣切角内框（极坐标缓慢反转）
          {
            type: 'curve',
            offset: [0.08, 0.66, -0.09],
            rot: [-18, 0, -20],
            closed: true,
            rExpr: '0.26 + 0.055 * cos(3 * theta) + 0.028 * cos(6 * theta)',
            spin: '-t * 0.17',
            samples: 36,
            width: 0.014,
            color: 0x80e6ff,
            coreColor: 0xffffff,
            alpha: 0.48,
            emissive: true
          },
          // 5. 极细内收断环（收拢内外几何层）
          {
            type: 'ring',
            offset: [0.08, 0.66, -0.09],
            rot: [-18, 0, -20],
            radius: 0.34,
            arcStart: 0.35,
            arcEnd: 5.90,
            spin: '-t * 0.17',
            samples: 32,
            width: 0.010,
            color: 0x9ceaff,
            coreColor: 0xe8fbff,
            alpha: 0.32,
            emissive: true
          }
        ]
      })
    })
    .script(prismwing.tiers[1])

  event.create(prismwing.tiers[2], 'kubecurios:curio')
    .slot('charm').rarity('epic').texture('accessories:item/rainbow_crest_pact')
    .displayName('霜虹蜕鳞 · 万色之契')
    .glow(true)
    .tooltip(lore('……才、才不是送给你的呢！只是褪下来的鳞片太占地方了而已。'))
    .dynamicTooltip(ctx => {
      wornStatus(ctx)
      showRewriteStatus(ctx)
    })
    .holdDynamicTooltip('shift', title, withStatus(ctx => showCharm(ctx, 3), [
      lore('在强光下会隐约折射出七彩流光，握在手里带着微凉却舒适的温度。'),
      detail(colors.defense, '防护', '免疫冰冻、缓慢和摔落伤害。' + percent(prismwing.projectileShield[3]) + ' 概率拦截弹射物。'),
      detail(colors.attack, '反击', '受到近战攻击后，使攻击者缓慢 II 持续 4 秒。'),
      detail(colors.attack, '弹射物', '伤害 +' + percent(prismwing.projectileMultiplier[3] - 1) + '，命中施加 3 秒缓慢 II。'),
      detail(colors.attack, '冰霜冲击', percent(prismwing.burst.chance) + ' 概率触发：' + prismwing.burst.radius + ' 格 · ' + prismwing.burst.damage + ' 点冰冻伤害 · 失明 ' + prismwing.burst.blindTicks / 20 + ' 秒。'),
      prismwingPrismaticBeam.markTooltip(),
      detail(colors.attack, '霜虹光环', '每 ' + prismwing.aura.interval / 20 + ' 秒 · ' + prismwing.aura.radius + ' 格 · ' + prismwing.aura.damage + ' 点伤害，附缓慢与发光。'),
      detail(colors.flight, '飞行', '双击跳跃键即可自由飞行。'),
      detail(colors.revival, '虹光改写', '抵消致死伤害并回满生命，击退附近敌人。'),
      detail(colors.revival, '反噬', '触发后虚弱 I 持续 30 秒。'),
      detail(colors.purification, '扭曲净化', '佩戴时将永久、普通和临时扭曲值降至 0。')
    ]))
    .holdDynamicTooltip('alt', Component.literal('万色折射·七曜光束').withColor(colors.flight),
      ctx => prismwingPrismaticBeam.tooltip(ctx))
    .activeSkillCooldown(prismwingPrismaticBeam.linkedCooldown)
    .fatalDamageCooldown(prismwing.rewriteDuration(true))
    .fatalDamagePriority(10)
    .slotGlow(0xb84dff, 'ready')
    .attribute('neoforge:creative_flight', 1, 'add_value').hideAttribute()
    .itemAppearance('right_arm', -0.75, -4.5, 0, 0.56)
    .itemAppearance('head', 'prismwing:prism_dragon_halo', 0, -12, 0, 0.65)
    .curioVfx(vfx => {
      // 头顶虹彩圣冠细环（随头部骨骼仰俯）
      vfx.geometry({
        bone: 'head',
        layers: [
          {
            type: 'ring',
            offset: [0, 0.62, 0],
            radius: 0.44,
            spin: 't * 0.7',
            samples: 48,
            width: 0.024,
            color: 0x80f0ff,
            coreColor: 0xffffff,
            hue: 'fract(u + t * 0.16)',
            colorMix: 0.25,
            alpha: 0.68,
            emissive: true
          },
          {
            type: 'star',
            offset: [0, 0.62, 0],
            points: 6,
            step: 2,
            radius: 0.36,
            spin: '-t * 0.55',
            width: 0.018,
            color: 0xe26eff,
            coreColor: 0xffffff,
            hue: 'fract(u - t * 0.2 + 0.5)',
            colorMix: 0.32,
            alpha: 0.52,
            emissive: true
          }
        ]
      })
      // 周身三道流转虹彩星轨与斜倾腰环（第三人称仙气拉满、不遮挡第一人称视野）
      vfx.geometry({
        bone: 'body',
        layers: [
          {
            type: 'orbit_trail',
            offset: [0, -0.55, 0],
            count: 3,
            exposure: 1.0,
            samples: 48,
            angle: 't * 1.45 + i * tau / count',
            radius: '0.92 + 0.08 * sin(t * 2.1 + i * 2.0)',
            tiltX: 0.34,
            tiltZ: 0.26,
            width: 0.032,
            color: 0x80f0ff,
            coreColor: 0xffffff,
            hue: 'fract(t * 0.22 + i / count)',
            colorMix: 0.30,
            alpha: 0.72,
            emissive: true
          },
          {
            type: 'ring',
            offset: [0, -0.55, 0],
            rot: [16, 0, -10],
            radius: 0.72,
            spin: '-t * 0.45',
            samples: 56,
            width: 0.018,
            color: 0x66eeff,
            coreColor: 0xffffff,
            hue: 'fract(u - t * 0.14)',
            colorMix: 0.35,
            alpha: 0.36,
            emissive: true
          }
        ]
      })
    })
    .script(prismwing.tiers[2])

  event.create(prismwing.ring, 'kubecurios:curio')
    .slot('ring').rarity('rare').texture('accessories:item/mirror_lake_ring')
    .displayName('镜湖冰环')
    .tooltip(lore('万色回廊的镜面湖映照本心，拒绝一切干涉心智的杂音。'))
    .dynamicTooltip(wornStatus)
    .holdDynamicTooltip('shift', title, withStatus(showRing, [
      detail(colors.defense, '防护', '免疫反胃、失明、黑暗和挖掘疲劳。'),
      detail(colors.synergy, '套装联动', '搭配任一阶主饰品可获得夜视，并高亮附近敌对生物。'),
      detail(colors.synergy, '三阶联动', '搭配万色之契，七曜光束冷却从 ' + prismwingPrismaticBeam.normalCooldown / 20 +
        ' 秒缩短至 ' + prismwingPrismaticBeam.linkedCooldown / 20 + ' 秒。')
    ]))
    .script(prismwing.ring)

  event.create(prismwing.pendant, 'kubecurios:curio')
    .slot('necklace').rarity('epic').texture('accessories:item/memory_crystal_pendant')
    .displayName('记忆水晶挂坠')
    .tooltip(lore('里面封存着六千年来的记忆片段，还有几页偷偷刻下的凡人观察日记。'))
    .dynamicTooltip(wornStatus)
    .holdDynamicTooltip('shift', title, withStatus(showPendant, [
      detail(colors.purification, '经验', '击杀生物获得的经验平均 +' + percent(prismwing.experienceBonus) + '。'),
      detail(colors.synergy, '套装联动', '搭配三阶主饰品，新触发的虹光改写冷却缩短 20%。')
    ]))
})

StartupEvents.registry('creative_mode_tab', event => {
  event.create('prismwing:accessories')
    .icon(() => prismwing.ring)
    .content(() => [
      prismwing.tiers[0],
      prismwing.tiers[1],
      prismwing.tiers[2],
      prismwing.ring,
      prismwing.pendant,
      'thiefbell:thief_bell_ring'
    ])
    .displayName('饰品')
})
