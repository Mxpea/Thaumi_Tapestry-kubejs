const prismwing = (() => {
  const Curios = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  const ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  const LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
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

  const tiers = ['prismwing:first_shed_frost_scale', 'prismwing:frozenwing_aegis', 'prismwing:prismwing_radiant_scale']
  const ring = 'prismwing:mirror_lake_ring'
  const pendant = 'prismwing:memory_crystal_pendant'
  const ringImmunity = [Effects.NAUSEA, Effects.BLINDNESS, Effects.DARKNESS, Effects.MINING_FATIGUE]
  const frostMagic = ResourceKey.create(Registries.DAMAGE_TYPE, Identifier.parse('prismwing:frost_magic'))
  const cooldownKey = 'prismwing:radiant_rewrite_ready'

  function isPlayer(entity) {
    return entity instanceof ServerPlayer && !entity.isSpectator() && !entity.isRemoved()
  }

  function equipped(player, slot, itemIds) {
    if (!isPlayer(player)) return 0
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

  function chillingBurst(player, center, radius, damage, blindTicks) {
    const level = player.level
    pulse(player, center, radius, DamageTypes.FREEZE, damage, target => giveEffect(target, Effects.BLINDNESS, blindTicks, 0))
    if (center.isAlive() && !(center instanceof Enemy)) {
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
          return CurioEffects.multiplyDamage(2)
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
        if (target.isAlive()) giveEffect(target, Effects.SLOWNESS, 60, 1)
        if (stage === 3 && wearer.getRandom().nextFloat() < 0.20) {
          chillingBurst(wearer, target, 3, 4, 40)
        }
      },
      onTick(ctx) {
        const player = ctx.entity()
        if (stage !== 3 || !player.isAlive() || player.tickCount % 40 !== 0 || tier(player) !== 3) return
        pulse(player, player, 5, frostMagic, 4, target => {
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
    if (stage < 2 || target.getRandom().nextFloat() >= (stage === 3 ? 0.75 : 0.40)) return
    event.setCanceled(true)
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

  function restoreCooldown(event) {
    const player = event.getEntity()
    if (!(player instanceof ServerPlayer)) return
    const saved = player.getPersistentData().getCompoundOrEmpty('PlayerPersisted')
    const remaining = saved.getLongOr(cooldownKey, 0) - cooldownClock(player)
    if (remaining > 0) player.addItemCooldown(tiers[2], Math.min(remaining, 12000))
  }

  onEvent('entity.player.PlayerEvent$PlayerLoggedInEvent', restoreCooldown)
  onEvent('entity.player.PlayerEvent$PlayerRespawnEvent', restoreCooldown)

  onEvent('entity.living.LivingDeathEvent', event => {
    const player = event.getEntity()
    if (!isPlayer(player) || tier(player) !== 3 || player.getHealth() > 0) return
    const level = player.level
    const now = cooldownClock(player)
    const root = player.getPersistentData()
    const persisted = root.getCompoundOrEmpty('PlayerPersisted')
    if (now < persisted.getLongOr(cooldownKey, 0)) return

    const duration = equipped(player, 'necklace', [pendant]) > 0 ? 9600 : 12000
    persisted.putLong(cooldownKey, now + duration)
    root.put('PlayerPersisted', persisted)
    event.setCanceled(true)
    player.setHealth(player.getMaxHealth())
    player.addItemCooldown(tiers[2], duration)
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
  })

  onEvent('entity.living.LivingExperienceDropEvent', event => {
    const player = event.getAttackingPlayer()
    const currentXp = event.getDroppedExperience()
    if (currentXp <= 0 || !equipped(player, 'necklace', [pendant])) return
    const bonus = currentXp * 0.30
    const guaranteed = Math.floor(bonus)
    const fractional = player.getRandom().nextFloat() < bonus - guaranteed ? 1 : 0
    event.setDroppedExperience(Math.min(2147483647, currentXp + guaranteed + fractional))
  })

  return { tiers, ring, pendant, helmEffects, tier, isPlayer, ringImmunity, eachEnemy, giveEffect, Effects }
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

  event.create('prismwing:unquenched_frost_scale')
    .displayName('未淬炼冰鳞胚')
    .texture('accessories:item/ice_scale')
    .tooltip('在坩埚中以寒冰与魔法源质淬炼。')

  event.create(prismwing.tiers[0], 'kubecurios:curio')
    .slot('charm').rarity('uncommon').texture('accessories:item/ice_scale')
    .displayName('初褪冰鳞')
    .tooltip(lore('摸起来凉凉的，紧张的时候捏一捏好像会安心一点。'))
    .holdTooltip('shift', title,
      detail(colors.defense, '防护', '免疫冰冻和缓慢。'),
      detail(colors.attack, '反击', '受到近战攻击后，使攻击者缓慢 I 持续 3 秒。')
    )
    .script(prismwing.tiers[0])

  event.create(prismwing.tiers[1], 'kubecurios:curio')
    .slot('charm').rarity('rare').texture('accessories:item/frost_wing_amulet')
    .displayName('霜翼寒雾护符')
    .tooltip(lore('刻意压制了虹彩流光的寒雾护盾，只为像普通冰龙一样滑过天际。'))
    .holdTooltip('shift', title,
      detail(colors.defense, '防护', '免疫冰冻、缓慢和摔落伤害。40% 概率拦截弹射物。'),
      detail(colors.attack, '反击', '受到近战攻击后，使攻击者缓慢 II 持续 4 秒。'),
      detail(colors.attack, '弹射物', '伤害 +100%，命中时施加 3 秒缓慢 II。'),
      detail(colors.flight, '滑翔', '下落时按住跳跃键缓降。')
    )
    .script(prismwing.tiers[1])

  event.create(prismwing.tiers[2], 'kubecurios:curio')
    .slot('charm').rarity('epic').texture('accessories:item/rainbow_crest_pact')
    .displayName('霜虹蜕鳞 · 万色之契')
    .glow(true)
    .tooltip(lore('……才、才不是送给你的呢！只是褪下来的鳞片太占地方了而已。'))
    .holdTooltip('shift', title,
      lore('在强光下会隐约折射出七彩流光，握在手里带着微凉却舒适的温度。'),
      detail(colors.defense, '防护', '免疫冰冻、缓慢和摔落伤害。75% 概率拦截弹射物。'),
      detail(colors.attack, '反击', '受到近战攻击后，使攻击者缓慢 II 持续 4 秒。'),
      detail(colors.attack, '弹射物', '伤害 +100%，命中施加 3 秒缓慢 II。'),
      detail(colors.attack, '冰霜冲击', '弹射物命中有 20% 概率引发冲击，使目标短暂失明。'),
      detail(colors.attack, '霜虹光环', '每 2 秒伤害附近敌人，并施加缓慢与发光。'),
      detail(colors.flight, '飞行', '双击跳跃键即可自由飞行。'),
      detail(colors.revival, '虹光改写', '抵消致死伤害并回满生命，击退附近敌人。'),
      detail(colors.revival, '冷却与反噬', '冷却 10 分钟，触发后虚弱 I 持续 30 秒。'),
      detail(colors.synergy, '挂坠联动', '搭配记忆水晶挂坠，触发时将本轮冷却缩至 8 分钟。'),
      detail(colors.purification, '扭曲净化', '佩戴时将永久、普通和临时扭曲值降至 0。')
    )
    .attribute('neoforge:creative_flight', 1, 'add_value').hideAttribute()
    .itemAppearance('right_arm', -0.75, -4.5, 0, 0.56)
    .script(prismwing.tiers[2])

  event.create(prismwing.ring, 'kubecurios:curio')
    .slot('ring').rarity('rare').texture('accessories:item/mirror_lake_ring')
    .displayName('镜湖冰环')
    .tooltip(lore('万色回廊的镜面湖映照本心，拒绝一切干涉心智的杂音。'))
    .holdTooltip('shift', title,
      detail(colors.defense, '防护', '免疫反胃、失明、黑暗和挖掘疲劳。'),
      detail(colors.synergy, '套装联动', '搭配任一阶主饰品可获得夜视，并高亮附近敌对生物。')
    )
    .script(prismwing.ring)

  event.create(prismwing.pendant, 'kubecurios:curio')
    .slot('necklace').rarity('epic').texture('accessories:item/memory_crystal_pendant')
    .displayName('记忆水晶挂坠')
    .tooltip(lore('里面封存着六千年来的记忆片段，还有几页偷偷刻下的凡人观察日记。'))
    .holdTooltip('shift', title,
      detail(colors.purification, '经验', '击杀生物获得的经验 +30%。'),
      detail(colors.synergy, '套装联动', '搭配三阶主饰品，虹光改写触发时将本轮冷却缩至 8 分钟。')
    )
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
