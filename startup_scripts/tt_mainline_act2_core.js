// 《秘术织锦》主线饰品 — 第二幕融合核心：黄昏冰焰提灯 · 暮夜之契（tt:twilight_soul_lantern）
// 兼容基线：MC 26.1.2 / NeoForge 26.1.2.130 / KubeJS 8.0.8 / Rhino 2101.2.8 / KubeCurios 1.5.0
(function () {
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  var Villager = Java.loadClass('net.minecraft.world.entity.npc.villager.Villager')
  var TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  var OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
  var MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  var CustomData = Java.loadClass('net.minecraft.world.item.component.CustomData')
  var DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  var EntityTypeTags = Java.loadClass('net.minecraft.tags.EntityTypeTags')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var UUID = Java.loadClass('java.util.UUID')
  var HashSet = Java.loadClass('java.util.HashSet')
  var JavaString = Java.loadClass('java.lang.String')

  var EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var LivingDamagePostEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post')
  var LivingDeathEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDeathEvent')
  var PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
  var PlayerLoggedInEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedInEvent')
  var PlayerRespawnEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerRespawnEvent')
  var PlayerCloneEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$Clone')
  var ServerTickPostEvent = Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Post')
  var ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')

  var ITEM_ID = 'tt:twilight_soul_lantern'
  var SYNC_CHANNEL = 'tt:mainline_sync'
  var PD_NOVA_READY = 'tt_act2_nova_ready'
  var PD_SHROUD_READY = 'tt_act2_shroud_ready'

  var NOVA_CD_TICKS = 440         // 22s
  var SHROUD_CD_TICKS = 1500      // 75s
  var SHARD_MAX = 2
  var SHARD_REGEN_TICKS = 400     // 20s
  var SOUL_MAX = 10
  var SOUL_DECAY_IDLE_TICKS = 600 // 30s
  var SOUL_DECAY_STEP_TICKS = 40  // 2s per stack
  var SOUL_BUFF_TICKS = 60        // 3s
  var SOUL_ATTACK_ICD = 8         // 0.4s
  var SOUL_HEAL_ICD = 40          // 2s
  var PLAY_SOUND_SIG = 'playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'
  var IS_TAG_SIG = 'is(net.minecraft.tags.TagKey)'

  var activeWearers = new HashSet()
  var soulsMap = new Map()        // uuid -> { count, lastCombatTick, buffUntil, nextMode, attackIcdTick, healIcdTick, lastDecayTick }
  var shardsMap = new Map()       // uuid -> { count, nextRegenTick }
  var inBonusDamage = false
  var errCount = new Map()
  var clientState = null

  function logErr(key, msg) {
    var n = (errCount.get(key) || 0) + 1
    errCount.set(key, n)
    if (n <= 5) console.error('[tt_mainline_act2] ' + msg + ' (#' + n + ')')
  }

  function isServerPlayer(e) {
    return e instanceof ServerPlayer && !e.isRemoved()
  }

  function entityUuid(e) {
    if (e == null) return ''
    try { if (typeof e.getStringUuid === 'function') return String(e.getStringUuid()) } catch (e1) {}
    try { if (typeof e.getStringUUID === 'function') return String(e.getStringUUID()) } catch (e2) {}
    return ''
  }

  function overworldNow(server) {
    if (server == null) return 0
    try {
      var ow = server.overworld()
      if (ow != null) {
        var ld = ow.getLevelData()
        if (ld != null) return Number(ld.getGameTime())
      }
    } catch (e) {}
    try { return Number(server.getTickCount()) } catch (e2) {}
    return 0
  }

  function playerNow(player) {
    if (player == null || player.level == null) return 0
    var srv = player.level.getServer()
    if (srv != null) return overworldNow(srv)
    try { return Number(player.level.getLevelData().getGameTime()) } catch (e) {}
    return 0
  }

  function findPlayerByUuid(server, uuidStr) {
    if (server == null || !uuidStr) return null
    try { return server.getPlayerList().getPlayer(UUID.fromString(uuidStr)) } catch (e) { return null }
  }

  function sendActionBar(player, text, color) {
    if (!isServerPlayer(player) || !text) return
    try { player.sendOverlayMessage(Component.literal(text).withColor(color || 0xFFFFFF)) } catch (e) {}
  }

  function safeSound(name) {
    try { return SoundEvents[name] || null } catch (e) { return null }
  }

  function playSound(level, x, y, z, sound, vol, pitch) {
    if (sound == null || level == null) return
    var ev = typeof sound.value === 'function' ? sound.value() : sound
    if (ev == null) return
    try { level[PLAY_SOUND_SIG](null, x, y, z, ev, SoundSource.PLAYERS, vol, pitch) } catch (e) {}
  }

  function getActiveLanternStack(player) {
    if (player == null || player.isSpectator() || player.isRemoved()) return null
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return null
    var handler = inv.getCurios().get('charm')
    if (handler == null) return null
    var stacks = handler.getStacks()
    var count = stacks.getSlots()
    var i
    var st
    for (i = 0; i < count; i++) {
      if (!inv.isSlotActive('charm', i)) continue
      st = stacks.getStackInSlot(i)
      if (st == null || st.isEmpty()) continue
      if (CuriosUtils.itemId(st) === ITEM_ID) return st
    }
    return null
  }

  function isWearing(player) {
    return getActiveLanternStack(player) != null
  }

  function setItemInt(stack, key, val) {
    if (stack == null || stack.isEmpty()) return
    try {
      var comps = stack.getComponents()
      var cd = comps != null ? comps.get(DataComponents.CUSTOM_DATA) : null
      var tag = cd != null ? cd.copyTag() : new CompoundTag()
      if (Number(tag.getIntOr(key, -1)) === val) return
      tag.putInt(key, val)
      CustomData.set(DataComponents.CUSTOM_DATA, stack, tag)
    } catch (e) {
      logErr('setItemInt', '写入 CUSTOM_DATA 失败: ' + e)
    }
  }

  function readPdLong(player, key) {
    try {
      var pd = player.persistentData
      if (pd != null && Boolean(pd.contains(key))) return Number(pd.getLongOr(key, 0))
    } catch (e) {}
    return 0
  }

  function writePdLong(player, key, val) {
    try {
      var pd = player.persistentData
      if (pd != null) pd.putLong(key, val)
    } catch (e) {}
  }

  function getSoulState(uuid) {
    var st = soulsMap.get(uuid)
    if (st == null) {
      st = {
        count: 0,
        lastCombatTick: 0,
        buffUntil: 0,
        nextMode: 'frost',
        attackIcdTick: 0,
        healIcdTick: 0,
        lastDecayTick: 0
      }
      soulsMap.set(uuid, st)
    }
    return st
  }

  function getShardState(uuid) {
    var st = shardsMap.get(uuid)
    if (st == null) {
      st = { count: SHARD_MAX, nextRegenTick: 0 }
      shardsMap.set(uuid, st)
    }
    return st
  }

  function sourceEntityOf(src) {
    if (src == null) return null
    try { if (typeof src.getActual === 'function') return src.getActual() } catch (e) {}
    try { if (typeof src.getEntity === 'function') return src.getEntity() } catch (e2) {}
    return null
  }

  function directEntityOf(src) {
    if (src == null) return null
    try { if (typeof src.getImmediate === 'function') return src.getImmediate() } catch (e) {}
    try { if (typeof src.getDirectEntity === 'function') return src.getDirectEntity() } catch (e2) {}
    return null
  }

  function sourceMsgIdOf(src) {
    if (src == null) return ''
    try {
      if (typeof src.getMsgId === 'function') {
        var m = src.getMsgId()
        if (m != null) return String(m).toLowerCase()
      }
    } catch (e) {}
    return ''
  }

  function sourceTypeIdOf(src) {
    if (src == null) return ''
    try {
      var th = src.typeHolder()
      if (th != null) {
        var opt = th.unwrapKey()
        if (opt != null && opt.isPresent()) return String(opt.get().identifier()).toLowerCase()
      }
    } catch (e) {}
    return ''
  }

  function entityTypeObj(entity) {
    if (entity == null) return null
    try { if (typeof entity.getEntityType === 'function') return entity.getEntityType() } catch (e) {}
    try {
      if (typeof entity.getType === 'function') {
        var t = entity.getType()
        if (t != null && typeof t !== 'string' && !(t instanceof JavaString)) return t
      }
    } catch (e2) {}
    return null
  }

  function isUndead(entity) {
    var et = entityTypeObj(entity)
    if (et == null) return false
    try {
      var h = et.builtInRegistryHolder()
      if (h != null && Boolean(h[IS_TAG_SIG](EntityTypeTags.UNDEAD))) return true
    } catch (e) {}
    return false
  }

  function isTamedOrOwned(entity) {
    if (entity == null) return false
    try { if (entity instanceof TamableAnimal && entity.isTame()) return true } catch (e) {}
    try { if (entity instanceof OwnableEntity && entity.getOwner() != null) return true } catch (e2) {}
    return false
  }

  function getUuidObj(entity) {
    if (entity == null) return null
    try { if (typeof entity.getUuid === 'function') return entity.getUuid() } catch (e1) {}
    try { if (typeof entity.getUUID === 'function') return entity.getUUID() } catch (e2) {}
    return null
  }

  function isOwnedBy(entity, player) {
    if (entity == null || player == null) return false
    try { if (typeof entity.isOwner === 'function' && Boolean(entity.isOwner(player))) return true } catch (e0) {}
    try {
      if (typeof entity.getOwnerUuid === 'function') {
        var ou = entity.getOwnerUuid()
        var pu = getUuidObj(player)
        if (ou != null && pu != null && Boolean(ou.equals(pu))) return true
      }
    } catch (e1) {}
    try { if (entity instanceof TamableAnimal && entity.isTame() && entity.getOwner() === player) return true } catch (e2) {}
    try { if (entity instanceof OwnableEntity && entity.getOwner() === player) return true } catch (e3) {}
    try {
      if (typeof entity.getOwner === 'function') {
        var ow = entity.getOwner()
        if (ow != null && (ow === player || (typeof ow.equals === 'function' && Boolean(ow.equals(player))))) return true
      }
    } catch (e4) {}
    return false
  }

  function isHostileNonPlayer(entity) {
    if (entity == null || !(entity instanceof LivingEntity)) return false
    if (entity instanceof Player || entity instanceof Villager) return false
    if (isTamedOrOwned(entity)) return false
    return entity instanceof Enemy
  }

  function resolvePlayerOwner(entity) {
    if (entity == null) return null
    if (entity instanceof Player) return entity
    try {
      if (entity instanceof TamableAnimal && entity.isTame()) {
        var o1 = entity.getOwner()
        if (o1 instanceof Player) return o1
      }
    } catch (e) {}
    try {
      if (entity instanceof OwnableEntity) {
        var o2 = entity.getOwner()
        if (o2 instanceof Player) return o2
      }
    } catch (e2) {}
    return null
  }

  function knockbackFrom(target, px, py, pz, strength, up) {
    if (target == null || !target.isAlive()) return
    var dx = Number(target.getX()) - px
    var dz = Number(target.getZ()) - pz
    var len = Math.sqrt(dx * dx + dz * dz)
    if (len < 0.001) {
      dx = 1
      dz = 0
      len = 1
    }
    var vx = (dx / len) * strength
    var vz = (dz / len) * strength
    try {
      var cur = target.getDeltaMovement()
      target.setDeltaMovement(new Vec3(cur.x() * 0.35 + vx, Math.max(cur.y(), up), cur.z() * 0.35 + vz))
      target.hurtMarked = true
    } catch (e) {}
  }

  function syncClient(player) {
    if (!isServerPlayer(player)) return
    var uuid = entityUuid(player)
    var now = playerNow(player)
    var soul = getSoulState(uuid)
    var shard = getShardState(uuid)
    var novaRem = Math.max(0, readPdLong(player, PD_NOVA_READY) - now)
    var shroudRem = Math.max(0, readPdLong(player, PD_SHROUD_READY) - now)
    var tag = new CompoundTag()
    tag.putString('scope', 'act2')
    tag.putInt('souls', soul.count)
    tag.putInt('shards', shard.count)
    tag.putInt('novaRem', Math.floor(novaRem))
    tag.putInt('shroudRem', Math.floor(shroudRem))
    try { player.sendData(SYNC_CHANNEL, tag) } catch (e) {}
    var stack = getActiveLanternStack(player)
    if (stack != null) setItemInt(stack, 'shield_shards', shard.count)
  }

  function triggerShieldBurst(player, level) {
    var px = Number(player.getX())
    var py = Number(player.getY())
    var pz = Number(player.getZ())
    var list = level.getEntitiesOfClass(LivingEntity, player.getBoundingBox().inflate(3.5))
    var r2 = 3.5 * 3.5
    var i
    var e
    for (i = 0; i < list.size(); i++) {
      e = list.get(i)
      if (!isHostileNonPlayer(e) || !e.isAlive()) continue
      if (e.distanceToSqr(px, py, pz) > r2) continue
      knockbackFrom(e, px, py, pz, 0.72, 0.25)
      try { e.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 60, 0, false, true, true)) } catch (eEf) {}
    }
    try {
      level.sendParticles(ParticleTypes.SNOWFLAKE, px, py + 0.9, pz, 16, 1.2, 0.4, 1.2, 0.05)
      level.sendParticles(ParticleTypes.FLAME, px, py + 0.9, pz, 14, 1.2, 0.4, 1.2, 0.05)
    } catch (eP) {}
    playSound(level, px, py + 0.9, pz, safeSound('GLASS_BREAK'), 0.65, 1.35)
    playSound(level, px, py + 0.9, pz, safeSound('AMETHYST_BLOCK_CHIME'), 0.7, 1.2)
  }

  function triggerGraveShroud(player, level, now) {
    var uuid = entityUuid(player)
    var soul = getSoulState(uuid)
    var used = Math.min(5, soul.count)
    soul.count = soul.count - used
    var px = Number(player.getX())
    var py = Number(player.getY())
    var pz = Number(player.getZ())

    try { player.removeEffect(MobEffects.BLINDNESS) } catch (e1) {}
    try { player.removeEffect(MobEffects.DARKNESS) } catch (e2) {}
    try { player.removeEffect(MobEffects.SLOWNESS) } catch (e3) {}

    var list = level.getEntitiesOfClass(LivingEntity, player.getBoundingBox().inflate(4.5))
    var r2 = 4.5 * 4.5
    var i
    var e
    for (i = 0; i < list.size(); i++) {
      e = list.get(i)
      if (!isHostileNonPlayer(e) || !e.isAlive()) continue
      if (e.distanceToSqr(px, py, pz) > r2) continue
      knockbackFrom(e, px, py, pz, 0.95, 0.30)
    }

    var shieldVal = Math.min(18, 8 + used * 2)
    var amp = Math.min(4, Math.max(0, Math.ceil(shieldVal / 4) - 1))
    try {
      player.addEffect(new MobEffectInstance(MobEffects.ABSORPTION, 120, amp, false, true, true))
      if (Number(player.getAbsorptionAmount()) < shieldVal) player.setAbsorptionAmount(shieldVal)
      player.addEffect(new MobEffectInstance(MobEffects.SPEED, 80, 1, false, true, true))
    } catch (eEf) {}

    writePdLong(player, PD_SHROUD_READY, now + SHROUD_CD_TICKS)
    try {
      CuriosVfx.shockwave(level, player.position().add(0, 0.15, 0), {
        radius: 4.5,
        color: 0x38BDF8,
        coreColor: 0xFB923C,
        alpha: 0.78,
        duration: 24,
        fadeOut: 14,
        emissive: true
      })
    } catch (eVfx) {}
    playSound(level, px, py + 0.8, pz, safeSound('TOTEM_USE'), 0.45, 1.35)
    sendActionBar(player, '坟冢护幕触发！（吸收盾 +' + shieldVal + '）', 0x7DD3FC)
    syncClient(player)
  }

  function handleActivate(ctx) {
    var player = ctx.entity()
    if (!isServerPlayer(player)) return
    if (!isWearing(player)) return
    var level = player.level
    var uuid = entityUuid(player)
    var now = playerNow(player)
    var novaReady = readPdLong(player, PD_NOVA_READY)
    if (now < novaReady) {
      sendActionBar(player, '黄昏咏叹冷却中：' + ((novaReady - now) / 20.0).toFixed(1) + ' 秒', 0xFBBF24)
      return
    }

    var soul = getSoulState(uuid)
    var used = soul.count
    soul.count = 0
    soul.lastCombatTick = now

    var radius = 6.0 + used * 0.5
    var r2 = radius * radius
    var dmg = 6.0 + used * 2.5
    var px = Number(player.getX())
    var py = Number(player.getY())
    var pz = Number(player.getZ())
    var magicSrc = level.damageSources().indirectMagic(player, player)

    var hitCount = 0
    var hostiles = level.getEntitiesOfClass(LivingEntity, player.getBoundingBox().inflate(radius))
    var i
    var t
    inBonusDamage = true
    try {
      for (i = 0; i < hostiles.size(); i++) {
        t = hostiles.get(i)
        if (!isHostileNonPlayer(t) || !t.isAlive()) continue
        if (t.distanceToSqr(px, py, pz) > r2) continue
        t.hurtServer(level, magicSrc, dmg)
        if (t.isAlive()) {
          t.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 100, 0, false, true, true))
          t.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 100, 1, false, true, true))
        }
        hitCount = hitCount + 1
      }
    } finally {
      inBonusDamage = false
    }

    // 强化 28 格内己方古尔从者与驯服宠物 10 秒
    var buffCount = 0
    var allies = level.getEntitiesOfClass(LivingEntity, player.getBoundingBox().inflate(28.0))
    var aR2 = 28.0 * 28.0
    var ally
    for (i = 0; i < allies.size(); i++) {
      ally = allies.get(i)
      if (ally == null || ally === player || !ally.isAlive()) continue
      if (ally.distanceToSqr(px, py, pz) > aR2) continue
      if (isOwnedBy(ally, player)) {
        try {
          ally.addEffect(new MobEffectInstance(MobEffects.STRENGTH, 200, 1, false, true, true))
          ally.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 200, 1, false, true, true))
          ally.addEffect(new MobEffectInstance(MobEffects.SPEED, 200, 0, false, true, true))
          buffCount = buffCount + 1
        } catch (eAb) {}
      }
    }

    writePdLong(player, PD_NOVA_READY, now + NOVA_CD_TICKS)
    try {
      ctx.vfx().shockwave(player.position().add(0, 0.25, 0), {
        radius: radius,
        color: 0x38BDF8,
        coreColor: 0xE0F2FE,
        alpha: 0.90,
        duration: 28,
        fadeOut: 16,
        emissive: true
      })
      ctx.vfx().shockwave(player.position().add(0, 0.55, 0), {
        radius: radius * 0.92,
        color: 0xFB923C,
        coreColor: 0xFEF08A,
        alpha: 0.88,
        duration: 32,
        fadeOut: 18,
        emissive: true
      })
      level.sendParticles(ParticleTypes.SNOWFLAKE, px, py + 1.0, pz, 28, radius * 0.35, 0.5, radius * 0.35, 0.08)
      level.sendParticles(ParticleTypes.FLAME, px, py + 1.0, pz, 28, radius * 0.35, 0.5, radius * 0.35, 0.08)
    } catch (eVfx) {}

    playSound(level, px, py + 1.0, pz, safeSound('BLAZE_SHOOT'), 0.75, 0.9)
    playSound(level, px, py + 1.0, pz, safeSound('PLAYER_HURT_FREEZE'), 0.8, 1.15)
    sendActionBar(player, '黄昏咏叹：冰焰新星（消耗 ' + used + ' 暮魂 · 命中 ' + hitCount + (buffCount > 0 ? ' · 强化 ' + buffCount + ' 仆从' : '') + '）', 0xFDBA74)
    syncClient(player)
  }

  // ===== 伤害事件 =====

  NativeEvents.onEvent(EventPriority.NORMAL, LivingIncomingDamageEvent, function (event) {
    if (inBonusDamage) return
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    if (!isWearing(target)) return
    var source = event.getSource()
    if (source == null) return

    var msgId = sourceMsgIdOf(source)
    var typeId = sourceTypeIdOf(source)

    // 凋零与细雪/冰冻伤害免疫
    if (msgId.indexOf('wither') >= 0 || typeId.indexOf('wither') >= 0) {
      event.setCanceled(true)
      return
    }
    try {
      if (Boolean(source[IS_TAG_SIG](DamageTypeTags.IS_FREEZING)) || msgId.indexOf('freeze') >= 0 || typeId.indexOf('freeze') >= 0) {
        event.setCanceled(true)
        target.setTicksFrozen(0)
        return
      }
    } catch (eFr) {}

    var amt = Number(event.getAmount())
    if (amt <= 0) return

    // 火焰伤害 -30%
    try {
      if (Boolean(source[IS_TAG_SIG](DamageTypeTags.IS_FIRE))) {
        amt = amt * 0.70
      }
    } catch (eFire) {}

    var attacker = sourceEntityOf(source)
    // 亡灵伤害 -25%
    if (attacker != null && isUndead(attacker)) {
      amt = amt * 0.75
    }

    // 黄昏魂盾：受到敌对攻击消耗 1 片 → -25% 伤害 + 3.5 格冰火击退减速
    if (attacker != null && attacker !== target && isHostileNonPlayer(attacker)) {
      var uuid = entityUuid(target)
      var shard = getShardState(uuid)
      var now = playerNow(target)
      if (shard.count > 0) {
        if (shard.count === SHARD_MAX) {
          shard.nextRegenTick = now + SHARD_REGEN_TICKS
        }
        shard.count = shard.count - 1
        amt = amt * 0.75
        triggerShieldBurst(target, target.level)
        syncClient(target)
      }
    }

    event.setAmount(amt)
  })

  NativeEvents.onEvent(LivingDamagePostEvent, function (event) {
    if (inBonusDamage) return
    var target = event.getEntity()
    if (target == null) return
    var source = event.getSource()
    if (source == null) return

    // A) 玩家受到伤害 → 坟冢护幕（生命首次跌破 35%）
    if (target instanceof ServerPlayer && !target.isRemoved() && isWearing(target)) {
      var hp = Number(target.getHealth())
      var maxHp = Number(target.getMaxHealth())
      if (hp > 0 && maxHp > 0 && hp < maxHp * 0.35) {
        var nowT = playerNow(target)
        var shroudReady = readPdLong(target, PD_SHROUD_READY)
        if (nowT >= shroudReady) {
          triggerGraveShroud(target, target.level, nowT)
        }
      }
    }

    // B) 玩家主手直接攻击敌对生物 → 冰焰暮魂附伤（>=8 tick ICD）
    var attacker = sourceEntityOf(source)
    var direct = directEntityOf(source)
    if (attacker instanceof ServerPlayer && direct === attacker && isHostileNonPlayer(target) && target.isAlive()) {
      if (!isWearing(attacker)) return
      try {
        if (Boolean(source[IS_TAG_SIG](DamageTypeTags.IS_PROJECTILE)) || Boolean(source[IS_TAG_SIG](DamageTypeTags.IS_FIRE)) || Boolean(source[IS_TAG_SIG](DamageTypeTags.IS_EXPLOSION))) return
      } catch (eTag) {}
      var pUuid = entityUuid(attacker)
      var nowA = playerNow(attacker)
      var soul = getSoulState(pUuid)
      if (nowA < soul.attackIcdTick) return
      soul.lastCombatTick = nowA
      if (nowA > soul.buffUntil && soul.count > 0) {
        soul.count = soul.count - 1
        soul.buffUntil = nowA + SOUL_BUFF_TICKS
      }
      if (nowA <= soul.buffUntil) {
        soul.attackIcdTick = nowA + SOUL_ATTACK_ICD
        var mode = soul.nextMode
        soul.nextMode = mode === 'frost' ? 'fire' : 'frost'
        var lvl = attacker.level
        inBonusDamage = true
        try {
          target.hurtServer(lvl, lvl.damageSources().indirectMagic(attacker, attacker), 2.0)
          if (target.isAlive()) {
            if (mode === 'frost') {
              target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, 60, 0, false, true, true))
              lvl.sendParticles(ParticleTypes.SNOWFLAKE, target.getX(), target.getY() + target.getBbHeight() * 0.5, target.getZ(), 6, 0.25, 0.3, 0.25, 0.03)
            } else {
              target.igniteForSeconds(3.0)
              lvl.sendParticles(ParticleTypes.FLAME, target.getX(), target.getY() + target.getBbHeight() * 0.5, target.getZ(), 6, 0.25, 0.3, 0.25, 0.03)
            }
          }
        } catch (eHit) {
          logErr('soulHit', '冰焰暮魂附伤失败: ' + eHit)
        } finally {
          inBonusDamage = false
        }
        syncClient(attacker)
      }
    }
  })

  // 击杀任意敌对生物 → 回 2 HP (2s ICD) + 2 暮魂（亡灵 3 层）
  NativeEvents.onEvent(LivingDeathEvent, function (event) {
    var dead = event.getEntity()
    if (!isHostileNonPlayer(dead)) return
    var source = event.getSource()
    if (source == null) return
    var owner = resolvePlayerOwner(sourceEntityOf(source))
    if (!(owner instanceof ServerPlayer) || !isWearing(owner)) return
    var uuid = entityUuid(owner)
    var now = playerNow(owner)
    var soul = getSoulState(uuid)
    soul.lastCombatTick = now
    var gain = isUndead(dead) ? 3 : 2
    soul.count = Math.min(SOUL_MAX, soul.count + gain)
    if (now >= soul.healIcdTick) {
      soul.healIcdTick = now + SOUL_HEAL_ICD
      try { owner.heal(2.0) } catch (eH) {}
    }
    syncClient(owner)
  })

  // 跨死亡保留冷却
  NativeEvents.onEvent(PlayerCloneEvent, function (event) {
    try {
      var oldP = event.getOriginal()
      var newP = event.getEntity()
      if (oldP == null || newP == null) return
      var oldPd = oldP.persistentData
      var newPd = newP.persistentData
      if (oldPd == null || newPd == null) return
      if (Boolean(oldPd.contains(PD_NOVA_READY))) newPd.putLong(PD_NOVA_READY, oldPd.getLongOr(PD_NOVA_READY, 0))
      if (Boolean(oldPd.contains(PD_SHROUD_READY))) newPd.putLong(PD_SHROUD_READY, oldPd.getLongOr(PD_SHROUD_READY, 0))
    } catch (e) {
      logErr('clone', '复制 Act2 冷却失败: ' + e)
    }
  })

  NativeEvents.onEvent(PlayerLoggedInEvent, function (event) {
    var p = event.getEntity()
    if (!isServerPlayer(p)) return
    if (isWearing(p)) {
      activeWearers.add(entityUuid(p))
      syncClient(p)
    }
  })

  NativeEvents.onEvent(PlayerRespawnEvent, function (event) {
    var p = event.getEntity()
    if (!isServerPlayer(p)) return
    if (isWearing(p)) {
      activeWearers.add(entityUuid(p))
      syncClient(p)
    }
  })

  NativeEvents.onEvent(PlayerLoggedOutEvent, function (event) {
    var uuid = entityUuid(event.getEntity())
    if (!uuid) return
    activeWearers.remove(uuid)
    soulsMap.delete(uuid)
    shardsMap.delete(uuid)
  })

  NativeEvents.onEvent(ServerStoppingEvent, function () {
    activeWearers.clear()
    soulsMap.clear()
    shardsMap.clear()
    inBonusDamage = false
  })

  NativeEvents.onEvent(ServerTickPostEvent, function (event) {
    var server = event.getServer()
    if (server == null) return
    var now = overworldNow(server)
    if (now % 10 !== 0) return
    if (activeWearers.size() === 0) return

    var it = activeWearers.iterator()
    var removeList = []
    var uuid
    var p
    var soul
    var shard
    var dirty
    while (it.hasNext()) {
      uuid = it.next()
      p = findPlayerByUuid(server, uuid)
      if (p == null || !isServerPlayer(p) || !isWearing(p)) {
        removeList.push(uuid)
        continue
      }
      // 免疫凋零与细雪冰冻状态
      try { if (p.hasEffect(MobEffects.WITHER)) p.removeEffect(MobEffects.WITHER) } catch (eW) {}
      try { if (Number(p.getTicksFrozen()) > 0) p.setTicksFrozen(0) } catch (eF) {}

      dirty = false
      // 魂盾再生（每 20 秒 1 片）
      shard = getShardState(uuid)
      if (shard.count < SHARD_MAX && now >= shard.nextRegenTick) {
        shard.count = shard.count + 1
        if (shard.count < SHARD_MAX) shard.nextRegenTick = now + SHARD_REGEN_TICKS
        dirty = true
      }

      // 脱战 30 秒后暮魂消退
      soul = getSoulState(uuid)
      if (soul.count > 0 && now - soul.lastCombatTick >= SOUL_DECAY_IDLE_TICKS && now - soul.lastDecayTick >= SOUL_DECAY_STEP_TICKS) {
        soul.count = soul.count - 1
        soul.lastDecayTick = now
        dirty = true
      }

      if (dirty) syncClient(p)
    }
    var i
    for (i = 0; i < removeList.length; i++) {
      activeWearers.remove(removeList[i])
    }
  })

  function safeHook(name, fn) {
    return function () {
      try { return fn.apply(null, arguments) } catch (e) {
        logErr('hook:' + name, '回调异常 (' + name + '): ' + e)
        return undefined
      }
    }
  }

  var apiObj = {
    ITEM_ID: ITEM_ID,
    getClientState: function () { return clientState },
    setClientState: function (tag, player) {
      if (tag == null) {
        clientState = null
        return
      }
      var recv = 0
      try { if (player != null && player.level != null) recv = Number(player.level.getLevelData().getGameTime()) } catch (e) {}
      clientState = {
        souls: Number(tag.getIntOr('souls', 0)),
        shards: Number(tag.getIntOr('shards', 2)),
        novaRem: Number(tag.getIntOr('novaRem', 0)),
        shroudRem: Number(tag.getIntOr('shroudRem', 0)),
        recvTick: recv
      }
    },
    onEquip: safeHook('onEquip', function (e) {
      if (!isServerPlayer(e)) return
      var uuid = entityUuid(e)
      activeWearers.add(uuid)
      var shard = getShardState(uuid)
      var stack = getActiveLanternStack(e)
      if (stack != null) setItemInt(stack, 'shield_shards', shard.count)
      syncClient(e)
    }),
    onUnequip: safeHook('onUnequip', function (e) {
      if (!isServerPlayer(e)) return
      if (!isWearing(e)) activeWearers.remove(entityUuid(e))
      syncClient(e)
    }),
    onTick: safeHook('onTick', function (ctx) {
      var e = ctx.entity()
      if (!isServerPlayer(e)) return
      activeWearers.add(entityUuid(e))
    }),
    onActivate: safeHook('onActivate', handleActivate),
    clampCooldowns: safeHook('clampCooldowns', function (player, maxTicks) {
      if (!isServerPlayer(player)) return
      var now = playerNow(player)
      var changed = false
      var nr = readPdLong(player, PD_NOVA_READY)
      if (nr - now > maxTicks) {
        writePdLong(player, PD_NOVA_READY, now + maxTicks)
        changed = true
      }
      var sr = readPdLong(player, PD_SHROUD_READY)
      if (sr - now > maxTicks) {
        writePdLong(player, PD_SHROUD_READY, now + maxTicks)
        changed = true
      }
      if (changed) syncClient(player)
    })
  }

  global.ttMainlineAct2 = apiObj
  try { if (typeof global.put === 'function') global.put('ttMainlineAct2', apiObj) } catch (e) {}
  console.info('[tt_mainline_act2] 黄昏冰焰提灯核心运行时已就绪')
})()
