// 三阶主线毕业武器《霜虹巨弓》— 物品注册、三段独立结算、即时射线、虹耀过载与 Prism 可选联动
// 注意：严禁引用 net.minecraft.client.*；循环体内统一使用 var；不调用 level.getGameTime() 或 Registry.getKey().identifier()。
(function () {
  const $BowItem = Java.loadClass('net.minecraft.world.item.BowItem')
  const $ItemProperties = Java.loadClass('net.minecraft.world.item.Item$Properties')
  const $Items = Java.loadClass('net.minecraft.world.item.Items')
  const $ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  const $InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
  const $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $EndCrystal = Java.loadClass('net.minecraft.world.entity.boss.enderdragon.EndCrystal')
  const $Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  const $AbstractArrow = Java.loadClass('net.minecraft.world.entity.projectile.arrow.AbstractArrow')
  const $AbstractArrowPickup = Java.loadClass('net.minecraft.world.entity.projectile.arrow.AbstractArrow$Pickup')
  const $EntityType = Java.loadClass('net.minecraft.world.entity.EntityType')
  const $SpawnReason = Java.loadClass('net.minecraft.world.entity.EntitySpawnReason')
  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const $AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  const $ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  const $ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  const $ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  const $HitType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  const $DamageTypes = Java.loadClass('net.minecraft.world.damagesource.DamageTypes')
  const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  const $Enchantments = Java.loadClass('net.minecraft.world.item.enchantment.Enchantments')
  const $EnchantmentHelper = Java.loadClass('net.minecraft.world.item.enchantment.EnchantmentHelper')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  const $TrailParticleOption = Java.loadClass('net.minecraft.core.particles.TrailParticleOption')
  const $DustParticleOptions = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
  const $Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
  const $SoundEvent = Java.loadClass('net.minecraft.sounds.SoundEvent')
  const $SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  const $TagParser = Java.loadClass('net.minecraft.nbt.TagParser')
  const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  const $ManaItemHandler = Java.loadClass('velrondevs.botania.api.mana.ManaItemHandler')

  const FROST_MAGIC_KEY = $ResourceKey.create($Registries.DAMAGE_TYPE, $Identifier.parse('prismwing:frost_magic'))
  const RADIANT_MAGIC_KEY = $ResourceKey.create($Registries.DAMAGE_TYPE, $Identifier.parse('prismwing:radiant_magic'))
  const BOSS_TAG = $TagKey.create($Registries.ENTITY_TYPE, $Identifier.parse('c:bosses'))
  const DISPLAY_MARKER = 'prismwing.frost_bow_display'
  const OVERLOAD_CD_KEY = 'prismwing:frost_bow_overload_ready'
  const SYNC_CHANNEL = 'prismwing:bow_sync'
  const SHAKE_CHANNEL = 'prismwing:bow_shake'
  const RAINBOW_GLOW_KEY = 'prismwing:frost_bow_mark'
  const RAINBOW_MARK_TICKS = 100
  const EROSION_TICKS = 100
  const DEFAULT_USE_DURATION = 72000
  const FALLBACK_COLORS = [0xff4d4d, 0xffa64d, 0xffee55, 0x55ee88, 0x4de6ff, 0x4d79ff, 0xb84dff]
  const BOSS_FALLBACK_IDS = {
    'minecraft:ender_dragon': true,
    'minecraft:wither': true,
    'minecraft:warden': true,
    'botania:doppleganger': true,
    'graveyard:lich': true,
    'upfall:fold_warden': true
  }
  const BARRAGE_DEBUFFS = [
    { effect: $MobEffects.SLOWNESS, addTicks: 60, amp: 1, maxTicks: 300 },
    { effect: $MobEffects.WEAKNESS, addTicks: 60, amp: 0, maxTicks: 300 },
    { effect: $MobEffects.POISON, addTicks: 50, amp: 0, maxTicks: 240 },
    { effect: $MobEffects.WITHER, addTicks: 50, amp: 0, maxTicks: 240 },
    { effect: $MobEffects.MINING_FATIGUE, addTicks: 60, amp: 1, maxTicks: 300 },
    { effect: $MobEffects.DARKNESS, addTicks: 50, amp: 0, maxTicks: 240 },
    { effect: $MobEffects.GLOWING, addTicks: 80, amp: 0, maxTicks: 360 }
  ]
  const BARRAGE_BOSS_DEBUFFS = [
    { effect: $MobEffects.SLOWNESS, addTicks: 40, amp: 0, maxTicks: 200 },
    { effect: $MobEffects.WEAKNESS, addTicks: 50, amp: 0, maxTicks: 200 },
    { effect: $MobEffects.WITHER, addTicks: 40, amp: 0, maxTicks: 180 },
    { effect: $MobEffects.GLOWING, addTicks: 60, amp: 0, maxTicks: 240 }
  ]
  const CURVE_MAX_TICKS = 200        // 最长 10 秒
  const CURVE_SEARCH_RADIUS = 24.0   // 附近敌对生物索敌半径
  const CURVE_REHIT_CD = 16          // 同一生物重复穿刺最小间隔（0.8s，确保穿出后画弧）
  const CURVE_SPEED = 1.50           // 每 tick 飞行距离（2 子步 × 0.75 格）
  const CURVE_COLD = 196.0            // 每次曲线穿刺寒冷基础伤害
  const CURVE_RADIANT = 140.0         // 每次曲线穿刺光耀基础伤害
  const CURVE_MAX_ACTIVE = 6         // 全局同时活跃曲线光带上限
  const OVERLOAD_CONE_BASE_RADIUS = 0.35 // 过载射线近距离基础判定半径（格）
  const OVERLOAD_CONE_MAX_RADIUS = 3.0   // 过载射线最大锥形判定半径（格）
  const OVERLOAD_CONE_FULL_DIST = 20.0   // 到达最大判定半径的距离（格）
  const SOUND_OVERLOAD = 'playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'
  const POINT_DIST_SQR = 'distanceToSqr(net.minecraft.world.phys.Vec3)'
  const OVERLOAD_RELEASE_SOUND = $SoundEvent.createVariableRangeEvent($Identifier.parse('prismwing:frost_bow_overload_release'))

  const BOW_IDS = {
    1: 'prismwing:frost_rainbow_bow_t1',
    2: 'prismwing:frost_rainbow_bow_t2',
    3: 'prismwing:frost_rainbow_bow_t3'
  }

  const TIER_CFG = {
    1: {
      id: 'prismwing:frost_rainbow_bow_t1',
      durability: 1800,
      enchantability: 15,
      rarity: $Rarity.UNCOMMON,
      fireResistant: false,
      fullDraw: 20,
      minFullDraw: 20,
      minDraw: 3,
      pierce: 14,
      cold: 18,
      radiant: 8,
      manaCost: 0,
      velocity: 3.8,
      gravityMult: 0,
      ctrlCd: 160,
      blindTicks: 40,
      slowTicks: 60,
      slowAmp: 0,
      freezeAmt: 60
    },
    2: {
      id: 'prismwing:frost_rainbow_bow_t2',
      durability: 3600,
      enchantability: 20,
      rarity: $Rarity.RARE,
      fireResistant: true,
      fullDraw: 24,
      minFullDraw: 24,
      minDraw: 3,
      pierce: 31,
      cold: 40,
      radiant: 19,
      manaCost: 150,
      velocity: 4.8,
      gravityMult: 0.15,
      maxRange: 64.0,
      ctrlCd: 120,
      blindTicks: 50,
      slowTicks: 70,
      slowAmp: 1,
      freezeAmt: 90
    },
    3: {
      id: 'prismwing:frost_rainbow_bow_t3',
      durability: 6000,
      enchantability: 25,
      rarity: $Rarity.EPIC,
      fireResistant: true,
      fullDraw: 30,
      minFullDraw: 18,
      minDraw: 4,
      pierce: 55,
      cold: 70,
      radiant: 35,
      overloadPierce: 462,
      overloadCold: 595,
      overloadRadiant: 455,
      manaCost: 350,
      overloadMana: 80000,
      overloadExtraTicks: 60,
      overloadCd: 120,
      velocity: 4.6,
      gravityMult: 0.15,
      maxRange: 96.0,
      ctrlCd: 100,
      blindTicks: 60,
      slowTicks: 80,
      slowAmp: 1,
      freezeAmt: 120
    }
  }

  // 运行时状态（仅服务端，除 clientState 仅客户端读取）
  var TRACKED_ARROWS = new Map()   // arrowUuid -> arrowState
  var PENDING_PIERCE = new Map()   // targetEntityId -> pierceCtx
  var ACTIVE_PIERCE_CTX = null     // T3 射线穿刺段同步上下文
  var ACTIVE_BONUS_SEG = null      // 寒冷/光耀独立结算段防二次乘算上下文
  var CONTROL_CD = new Map()       // targetUuid -> readyServerTick
  var FROST_EROSION = new Map()    // targetUuid -> expireServerTick
  var OVERLOAD_READY = new Map()   // playerUuid -> readyWorldTick
  var WING_ACTIVE = new Map()      // playerUuid -> { activatedAt, lastSustain }
  var T2_CHARGE_ACTIVE = new Map() // playerUuid -> { level, lastVfxRenew }
  var RAINBOW_MARKS = new Map()    // playerUuid -> { target, level, until }
  var OVERLOAD_BARRAGES = []       // 十阵齐射状态数组
  var CURVE_RIBBONS = []           // 过载命中后的优雅曲线穿刺光带数组
  var TICK_ERROR_LOGGED = false    // tick 异常单次日志开关
  var MANA_ERROR_LOGGED = false    // 魔力扣除异常单次日志开关
  var clientState = null           // 仅客户端使用

  // ---- 通用辅助 ----

  function getServerTick(levelOrServer) {
    if (levelOrServer == null) return 0
    try {
      if (typeof levelOrServer.getTickCount === 'function') return Number(levelOrServer.getTickCount())
    } catch (e) { }
    try {
      var srv = levelOrServer.getServer()
      if (srv != null) return Number(srv.getTickCount())
    } catch (e2) { }
    return 0
  }

  function getWorldTick(entity) {
    if (entity == null || entity.level == null) return 0
    try {
      var srv = entity.level.getServer()
      if (srv != null) return Number(srv.overworld().getLevelData().getGameTime())
    } catch (e) { }
    try {
      return Number(entity.level.getLevelData().getGameTime())
    } catch (e2) { }
    return 0
  }

  function itemIdOf(stack) {
    if (stack == null || stack.isEmpty()) return ''
    try {
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      return key == null ? '' : String(key)
    } catch (e) {
      return ''
    }
  }

  function getEntityTypeOf(entity) {
    if (entity == null) return null
    try {
      if (typeof entity.getEntityType === 'function') return entity.getEntityType()
    } catch (e) { }
    try {
      if (typeof entity.getType === 'function') return entity.getType()
    } catch (e2) { }
    return null
  }

  function entityTypeIdOf(entity) {
    var et = getEntityTypeOf(entity)
    if (et == null) return ''
    try {
      var key = $BuiltInRegistries.ENTITY_TYPE.getKey(et)
      return key == null ? '' : String(key)
    } catch (e) {
      return ''
    }
  }

  function bowTierOf(stack) {
    var id = itemIdOf(stack)
    if (id === BOW_IDS[1]) return 1
    if (id === BOW_IDS[2]) return 2
    if (id === BOW_IDS[3]) return 3
    return 0
  }

  function getPitchYaw(entity) {
    if (entity == null) return { pitch: 0.0, yaw: 0.0 }
    try {
      var rot = entity.getRotationVector()
      if (rot != null) return { pitch: Number(rot.x), yaw: Number(rot.y) }
    } catch (e) { }
    try {
      var look = entity.getLookAngle()
      if (look != null) {
        var horiz = Math.sqrt(look.x() * look.x() + look.z() * look.z())
        return {
          pitch: Math.atan2(-look.y(), Math.max(1e-6, horiz)) * 180.0 / Math.PI,
          yaw: Math.atan2(-look.x(), look.z()) * 180.0 / Math.PI
        }
      }
    } catch (e2) { }
    return { pitch: 0.0, yaw: 0.0 }
  }

  function sendActionBar(player, text, color) {
    if (!(player instanceof $ServerPlayer)) return
    var comp = $Component.literal(text).withColor(color)
    try {
      player.sendOverlayMessage(comp)
      return
    } catch (e) { }
    try {
      player.setStatusMessage(comp)
    } catch (e2) { }
  }

  function playSound(level, pos, sound, volume, pitch) {
    try {
      level[SOUND_OVERLOAD](null, pos.x(), pos.y(), pos.z(), sound, $SoundSource.PLAYERS, volume, pitch)
    } catch (e) { }
  }

  function getEnchLevel(level, enchKey, stack) {
    if (stack == null || stack.isEmpty() || enchKey == null) return 0
    if (level != null) {
      try {
        var lookupOpt = level.registryAccess().lookup($Registries.ENCHANTMENT)
        if (lookupOpt.isPresent()) {
          var holderOpt = lookupOpt.get().get(enchKey)
          if (holderOpt.isPresent()) {
            var lv = Number($EnchantmentHelper.getItemEnchantmentLevel(holderOpt.get(), stack))
            if (lv > 0) return lv
          }
        }
      } catch (e) { }
    }
    try {
      var enchMap = stack.getEnchantments()
      if (enchMap != null && !enchMap.isEmpty()) {
        var entries = enchMap.entrySet().toArray()
        var targetKeyStr = String(enchKey)
        var idx
        var entry
        var h
        var hkOpt
        for (idx = 0; idx < entries.length; idx++) {
          entry = entries[idx]
          h = entry.getKey()
          if (h == null) continue
          try {
            hkOpt = h.unwrapKey()
            if (hkOpt != null && hkOpt.isPresent() && String(hkOpt.get()) === targetKeyStr) {
              return Number(entry.getIntValue())
            }
          } catch (eKey) { }
        }
      }
    } catch (e2) { }
    return 0
  }

  function getEffectiveFullDraw(tier, level, stack) {
    var cfg = TIER_CFG[tier]
    if (!cfg) return 20
    if (tier !== 3) return cfg.fullDraw
    var qc = getEnchLevel(level, $Enchantments.QUICK_CHARGE, stack)
    return Math.max(cfg.minFullDraw, cfg.fullDraw - qc * 4)
  }

  function queryMana(stack, player, cost, remove) {
    if (cost <= 0) return true
    if (stack == null || stack.isEmpty() || player == null) return false
    var amount = Math.round(cost)
    var handler = null
    try {
      handler = $ManaItemHandler.instance()
      return Boolean(handler.requestManaExactForTool(stack, player, amount, remove))
    } catch (e) {
      if (!MANA_ERROR_LOGGED) {
        MANA_ERROR_LOGGED = true
        console.error('[PrismWing][FrostBow] requestManaExactForTool 异常: ' + e)
      }
      if (handler != null) {
        try {
          return Boolean(handler.requestManaExact(stack, player, amount, remove))
        } catch (e2) {
          console.error('[PrismWing][FrostBow] requestManaExact 回退异常: ' + e2)
        }
      }
      return false
    }
  }

  function hasMana(stack, player, cost) {
    return queryMana(stack, player, cost, false)
  }

  function spendMana(stack, player, cost) {
    return queryMana(stack, player, cost, true)
  }

  function isBoss(entity) {
    if (entity == null) return false
    try {
      if (entity.getMaxHealth() >= 300) return true
    } catch (e) { }
    var et = getEntityTypeOf(entity)
    if (et != null) {
      try {
        if (typeof et.is === 'function' && et.is(BOSS_TAG)) return true
      } catch (e2) { }
      try {
        var tags = et.builtInRegistryHolder().tags().toList()
        var i
        for (i = 0; i < tags.size(); i++) {
          if (String(tags.get(i).location()) === 'c:bosses') return true
        }
      } catch (e3) { }
    }
    var eid = entityTypeIdOf(entity)
    return BOSS_FALLBACK_IDS[eid] === true
  }

  function beamColors() {
    if (typeof prismwingPrismaticBeam !== 'undefined' && prismwingPrismaticBeam && prismwingPrismaticBeam.colors) {
      return prismwingPrismaticBeam.colors
    }
    return FALLBACK_COLORS
  }

  function beamInnerItem() {
    if (typeof prismwingPrismaticBeam !== 'undefined' && prismwingPrismaticBeam && prismwingPrismaticBeam.innerItem) {
      return prismwingPrismaticBeam.innerItem
    }
    return 'kubejs:vfx_prismatic_inner'
  }

  function targetMidpoint(entity) {
    if (typeof prismwingPrismaticBeam !== 'undefined' && prismwingPrismaticBeam &&
        typeof prismwingPrismaticBeam.midpoint === 'function') {
      return prismwingPrismaticBeam.midpoint(entity)
    }
    return entity.position().add(0, entity.getBbHeight() * 0.5, 0)
  }

  function canHitEntity(shooter, level, entity) {
    if (entity == null || !(entity instanceof $LivingEntity)) return false
    if (entity === shooter || entity.getId() === shooter.getId()) return false
    if (!entity.isAlive() || entity.isRemoved()) return false
    if (entity.level !== level) return false
    if (entity instanceof $Player && entity.isSpectator()) return false
    try {
      if (shooter.isOnSameTeam(entity)) return false
    } catch (e) { }
    return true
  }

  function canHostileTarget(shooter, level, entity) {
    if (typeof prismwingPrismaticBeam !== 'undefined' && prismwingPrismaticBeam &&
        typeof prismwingPrismaticBeam.canTarget === 'function') {
      return prismwingPrismaticBeam.canTarget(shooter, level, entity)
    }
    return entity instanceof $Enemy && entity.isAlive() && !entity.isRemoved() &&
      entity.level === level && !shooter.isOnSameTeam(entity)
  }

  function hurtNoFrames(level, target, source, damage) {
    if (typeof prismwingPrismaticBeam !== 'undefined' && prismwingPrismaticBeam &&
        typeof prismwingPrismaticBeam.hurtWithoutFrames === 'function') {
      return prismwingPrismaticBeam.hurtWithoutFrames(level, target, source, damage)
    }
    var oldImmunity = target.invulnerableTime
    try {
      target.invulnerableTime = 0
      return target.hurtServer(level, source, damage)
    } finally {
      target.invulnerableTime = Math.max(target.invulnerableTime, oldImmunity)
    }
  }

  function hasPrismCurio(player) {
    if (player == null || typeof prismwing === 'undefined' || !prismwing) return false
    try {
      if (prismwing.tier(player) > 0) return true
      if (prismwing.equipped(player, 'ring', [prismwing.ring]) > 0) return true
      if (prismwing.equipped(player, 'necklace', [prismwing.pendant]) > 0) return true
    } catch (e) { }
    return false
  }

  function getPrismTier(player) {
    if (player == null || typeof prismwing === 'undefined' || !prismwing) return 0
    try {
      return Number(prismwing.tier(player) || 0)
    } catch (e) {
      return 0
    }
  }

  function getPrismProjectileMult(player) {
    if (player == null || typeof prismwing === 'undefined' || !prismwing) return 1.0
    try {
      var st = Number(prismwing.tier(player) || 0)
      if (st >= 2 && prismwing.projectileMultiplier && prismwing.projectileMultiplier[st]) {
        return Math.max(1.0, Number(prismwing.projectileMultiplier[st]))
      }
    } catch (e) { }
    return 1.0
  }

  function isColdOrMagicSource(source) {
    if (source == null) return false
    try {
      if (source.is(FROST_MAGIC_KEY) || source.is(RADIANT_MAGIC_KEY)) return true
      if (source.is($DamageTypes.FREEZE) || source.is($DamageTypes.MAGIC) || source.is($DamageTypes.INDIRECT_MAGIC)) return true
      if (source.is($DamageTypeTags.IS_FREEZING)) return true
    } catch (e) { }
    return false
  }

  // ---- 持久化冷却与客户端同步 ----

  function getOverloadReadyAt(player) {
    var uid = String(player.getUuid())
    var mem = OVERLOAD_READY.get(uid)
    if (mem !== undefined) return Number(mem)
    var saved = 0
    try {
      saved = Number(player.getPersistentData().getCompoundOrEmpty('PlayerPersisted').getLongOr(OVERLOAD_CD_KEY, 0))
    } catch (e) { }
    OVERLOAD_READY.set(uid, saved)
    return saved
  }

  function setOverloadReadyAt(player, tick) {
    var uid = String(player.getUuid())
    OVERLOAD_READY.set(uid, tick)
    try {
      var root = player.getPersistentData()
      var persisted = root.getCompoundOrEmpty('PlayerPersisted')
      persisted.putLong(OVERLOAD_CD_KEY, tick)
      root.put('PlayerPersisted', persisted)
    } catch (e) { }
  }

  function syncBowClientState(player) {
    if (!(player instanceof $ServerPlayer)) return
    var now = getWorldTick(player)
    var readyAt = getOverloadReadyAt(player)
    var rem = readyAt > now ? Math.max(0, Math.round(readyAt - now)) : 0
    var linked = hasPrismCurio(player)
    var pTier = getPrismTier(player)
    try {
      var tag = new $CompoundTag()
      tag.putInt('overloadRem', rem)
      tag.putBoolean('prismLinked', linked)
      tag.putInt('prismTier', pTier)
      player.sendData(SYNC_CHANNEL, tag)
    } catch (e) { }
  }

  function broadcastCameraShake(level, impactPos, maxRadius, durationTicks, baseStrength) {
    var srv = level != null ? level.getServer() : null
    if (srv == null) return
    var players = srv.getPlayerList().getPlayers()
    var r2 = maxRadius * maxRadius
    var i
    var pl
    var d2
    var dist
    var strength
    var tag
    for (i = 0; i < players.size(); i++) {
      pl = players.get(i)
      if (!(pl instanceof $ServerPlayer) || pl.hasDisconnected() || pl.level !== level) continue
      d2 = pl.position()[POINT_DIST_SQR](impactPos)
      if (d2 > r2) continue
      dist = Math.sqrt(d2)
      strength = baseStrength * Math.max(0, 1.0 - dist / maxRadius)
      if (strength < 0.08) continue
      try {
        tag = new $CompoundTag()
        tag.putInt('duration', durationTicks)
        tag.putDouble('strength', strength)
        pl.sendData(SHAKE_CHANNEL, tag)
      } catch (e) { }
    }
  }

  // ---- 虹标校准与棱镜折跃 ----

  function applyRainbowMark(shooter, level, target, serverTick, isT3Ray) {
    if (!hasPrismCurio(shooter)) return
    if (!canHostileTarget(shooter, level, target)) return
    var uid = String(shooter.getUuid())
    var old = RAINBOW_MARKS.get(uid)
    if (old && old.target !== target && old.level === level) {
      try { CuriosUtils.clearEntityGlow(shooter, old.target, RAINBOW_GLOW_KEY) } catch (e) { }
    }
    RAINBOW_MARKS.set(uid, { target: target, level: level, until: serverTick + RAINBOW_MARK_TICKS })
    try { CuriosUtils.setEntityGlow(shooter, target, 0xB8F5FF, RAINBOW_MARK_TICKS, RAINBOW_GLOW_KEY) } catch (e2) { }
    if (isT3Ray && typeof prismwingPrismaticBeam !== 'undefined' && prismwingPrismaticBeam &&
        typeof prismwingPrismaticBeam.markProjectileHit === 'function') {
      try { prismwingPrismaticBeam.markProjectileHit(shooter, target) } catch (e3) { }
    }
  }

  function getRainbowMarkTarget(player, level, origin, maxRange) {
    if (player == null || level == null) return null
    var uid = String(player.getUuid())
    var entry = RAINBOW_MARKS.get(uid)
    if (!entry) return null
    var tick = getServerTick(level)
    if (tick >= entry.until || entry.level !== level || !canHostileTarget(player, level, entry.target)) {
      RAINBOW_MARKS.delete(uid)
      return null
    }
    var distSqr = targetMidpoint(entry.target)[POINT_DIST_SQR](origin)
    if (distSqr > maxRange * maxRange) return null
    return entry.target
  }

  function triggerPrismChain(shooter, level, primaryTarget, excludeSet, coldAmt, radiantAmt, halfExtMult) {
    if (!hasPrismCurio(shooter)) return
    if (coldAmt <= 0 && radiantAmt <= 0) return
    var center = targetMidpoint(primaryTarget)
    var nearby = level.getEntitiesOfClass($LivingEntity, new $AABB(center, center).inflate(10.0))
    var candidates = []
    var i
    var cand
    var d2
    for (i = 0; i < nearby.size(); i++) {
      cand = nearby.get(i)
      if (!canHostileTarget(shooter, level, cand)) continue
      if (cand.getId() === primaryTarget.getId()) continue
      if (excludeSet && excludeSet.has(cand.getId())) continue
      d2 = targetMidpoint(cand)[POINT_DIST_SQR](center)
      if (d2 > 100.0) continue
      candidates.push({ entity: cand, d2: d2 })
    }
    if (candidates.length === 0) return
    candidates.sort(function (a, b) { return a.d2 - b.d2 })

    var colors = beamColors()
    var count = Math.min(2, candidates.length)
    var chainCold = coldAmt * 0.35
    var chainRadiant = radiantAmt * 0.35
    var j
    var victim
    for (j = 0; j < count; j++) {
      victim = candidates[j].entity
      try {
        CuriosUtils.spawnEntityBeam(primaryTarget, victim, colors[j % colors.length], 0.12, 12, {
          coreColor: 0xFFFFFF,
          fadeInTicks: 1,
          fadeOutTicks: 6
        })
      } catch (eBeam) { }
      dealBonusSegments(level, shooter, victim, chainCold, chainRadiant, halfExtMult)
    }
  }

  // ---- 三段结算（防无敌帧吞伤 + 外部增伤 50% 继承）----

  function dealSingleBonusDamage(level, shooter, target, key, baseAmount, halfExtMult) {
    if (baseAmount <= 0 || !target.isAlive() || target.isRemoved()) return false
    var source = level.damageSources().source(key, shooter)
    var prev = ACTIVE_BONUS_SEG
    ACTIVE_BONUS_SEG = { targetHalfMult: halfExtMult, afterDefenses: 0 }
    try {
      return hurtNoFrames(level, target, source, baseAmount)
    } finally {
      ACTIVE_BONUS_SEG = prev
    }
  }

  function dealBonusSegments(level, shooter, target, coldBase, radiantBase, halfExtMult) {
    if (target == null || !target.isAlive() || target.isRemoved()) return
    if (coldBase > 0) dealSingleBonusDamage(level, shooter, target, FROST_MAGIC_KEY, coldBase, halfExtMult)
    if (radiantBase > 0 && target.isAlive()) dealSingleBonusDamage(level, shooter, target, RADIANT_MAGIC_KEY, radiantBase, halfExtMult)
  }

  function applyControls(level, shooter, target, tier, serverTick, flameLevel, punchLevel, lookDir) {
    if (target == null || !target.isAlive() || target instanceof $Player) return
    var cfg = TIER_CFG[tier]
    if (!cfg) return
    if (flameLevel > 0) {
      try { target.igniteForSeconds(5) } catch (eF) { }
    }
    if (punchLevel > 0 && lookDir != null) {
      try { target.knockback(0.55 * punchLevel, -lookDir.x(), -lookDir.z()) } catch (eP) { }
    }

    var tid = String(target.getUuid())
    var curFrozen = 0
    var reqFrozen = 140
    try { curFrozen = Math.max(0, target.getTicksFrozen()) } catch (e) { }
    try { reqFrozen = target.getTicksRequiredToFreeze() } catch (e2) { }

    if (isBoss(target)) {
      if (tier === 1) {
        try { target.setTicksFrozen(Math.min(2147483647, curFrozen + 60)) } catch (e3) { }
        target.addEffect(new $MobEffectInstance($MobEffects.SLOWNESS, 30, 0, false, false))
      } else if (tier === 2) {
        target.addEffect(new $MobEffectInstance($MobEffects.GLOWING, 80, 0, false, false))
        try { target.setTicksFrozen(Math.min(2147483647, curFrozen + 90)) } catch (e4) { }
        target.addEffect(new $MobEffectInstance($MobEffects.WEAKNESS, 60, 0, false, false))
      } else if (tier === 3) {
        target.addEffect(new $MobEffectInstance($MobEffects.GLOWING, 100, 0, false, false))
        try { target.setTicksFrozen(Math.min(2147483647, curFrozen + 120)) } catch (e5) { }
        // 霜蚀易伤：刷新 5s，不叠加
        FROST_EROSION.set(tid, serverTick + EROSION_TICKS)
      }
      return
    }

    // 普通敌对生物控制
    try {
      var targetFrozen = tier === 3 ? Math.max(curFrozen, reqFrozen) + 100 : curFrozen + cfg.freezeAmt
      target.setTicksFrozen(Math.min(2147483647, targetFrozen))
    } catch (e6) { }
    var readyAt = CONTROL_CD.get(tid) || 0
    if (serverTick >= readyAt) {
      CONTROL_CD.set(tid, serverTick + cfg.ctrlCd)
      target.addEffect(new $MobEffectInstance($MobEffects.BLINDNESS, cfg.blindTicks, 0, false, false))
      target.addEffect(new $MobEffectInstance($MobEffects.SLOWNESS, cfg.slowTicks, cfg.slowAmp, false, false))
    }
  }

  function finishThreeStageAfterPierce(ctx, target, serverTick) {
    if (target == null || !target.isAlive() || target.isRemoved()) return
    var halfMult = Number(ctx.halfExtMult || 1.0)
    if (ctx.allowElemental) {
      dealBonusSegments(ctx.level, ctx.shooter, target, ctx.coldBase, ctx.radiantBase, halfMult)
    }
    if (target.isAlive()) {
      applyControls(ctx.level, ctx.shooter, target, ctx.tier, serverTick, ctx.flameLevel, ctx.punchLevel, ctx.lookDir)
      if (ctx.allowElemental) {
        applyRainbowMark(ctx.shooter, ctx.level, target, serverTick, ctx.isT3Ray === true)
      }
    }
  }

  // ---- T1/T2/T3未满蓄力 箭矢发射 ----

  function fireFrostArrow(tier, cfg, player, level, stack, hand, useTicks, effectiveFullDraw) {
    var creative = player.hasInfiniteMaterials()
    var ammoStack = player.getProjectile(stack)
    var manaArrow = false
    var allowElemental = true
    var infLevel = getEnchLevel(level, $Enchantments.INFINITY, stack)
    var powerLevel = getEnchLevel(level, $Enchantments.POWER, stack)
    var punchLevel = getEnchLevel(level, $Enchantments.PUNCH, stack)
    var flameLevel = getEnchLevel(level, $Enchantments.FLAME, stack)
    var handSlot = hand === $InteractionHand.OFF_HAND ? $EquipmentSlot.OFFHAND : $EquipmentSlot.MAINHAND
    var consumeAmmo = false

    var isPlainArrow = !ammoStack.isEmpty() && itemIdOf(ammoStack) === 'minecraft:arrow'
    if (tier === 1) {
      if (!creative && ammoStack.isEmpty()) return false
      consumeAmmo = !creative && !(isPlainArrow && infLevel > 0)
    } else if (tier === 2) {
      if (spendMana(stack, player, cfg.manaCost)) {
        manaArrow = true
      } else if (creative || !ammoStack.isEmpty()) {
        consumeAmmo = !creative && !(isPlainArrow && infLevel > 0)
        sendActionBar(player, '魔力不足（需 ' + cfg.manaCost + ' Mana），已消耗普通箭矢', 0xFBBF24)
      } else {
        sendActionBar(player, '魔力不足且无箭矢', 0xF87171)
        return false
      }
    } else if (tier === 3) {
      if (spendMana(stack, player, cfg.manaCost)) {
        manaArrow = true
      } else {
        allowElemental = false
        sendActionBar(player, '魔力不足（需 ' + cfg.manaCost + ' Mana），仅触发穿刺段', 0xFBBF24)
      }
    }

    var q = Math.min(1.0, Math.max(0.0, useTicks / effectiveFullDraw))
    var chargeScale = (q * q + 2.0 * q) / 3.0
    var template = ammoStack.isEmpty() ? new $ItemStack($Items.ARROW) : ammoStack.copyWithCount(1)
    var arrow = $Items.ARROW.createArrow(level, template, player, stack)
    var pyRot = getPitchYaw(player)
    arrow.shootFromRotation(player, pyRot.pitch, pyRot.yaw, 0.0, cfg.velocity * q, 0.25)
    // 禁用原版重力并由 synched entity data 同步给客户端，避免客户端按 -0.05/tick 预测下落、服务端每 tick 抬升导致位置闪烁
    arrow.setNoGravity(true)
    arrow.hurtMarked = true
    // 基础伤置极小值，实际穿刺伤由 LivingIncomingDamageEvent 精准接管
    arrow.setBaseDamage(0.01)
    if (q >= 0.999) arrow.setCritArrow(true)
    if (manaArrow || creative || (isPlainArrow && infLevel > 0)) {
      arrow.pickup = $AbstractArrowPickup.CREATIVE_ONLY
    }
    if (consumeAmmo && !ammoStack.isEmpty()) {
      ammoStack.shrink(1)
      if (ammoStack.isEmpty()) player.getInventory().removeItem(ammoStack)
    }
    if (!manaArrow && !creative) {
      try { stack.hurtAndBreak(1, player, handSlot) } catch (eHurt) { }
    }

    var serverTick = getServerTick(level)
    var arrowPowerMult = tier === 3 ? (1.0 + 0.25 * powerLevel) : (1.0 + 0.15 * powerLevel)
    var elemPowerMult = tier === 3 ? arrowPowerMult : 1.0
    TRACKED_ARROWS.set(String(arrow.getUuid()), {
      tier: tier,
      arrow: arrow,
      shooter: player,
      level: level,
      chargeScale: chargeScale,
      allowElemental: allowElemental,
      pierceBase: cfg.pierce * chargeScale * arrowPowerMult,
      coldBase: allowElemental ? cfg.cold * chargeScale * elemPowerMult : 0,
      radiantBase: allowElemental ? cfg.radiant * chargeScale * elemPowerMult : 0,
      powerLevel: powerLevel,
      punchLevel: punchLevel,
      flameLevel: flameLevel,
      gravityMult: cfg.gravityMult,
      lookDir: player.getLookAngle().normalize(),
      spawnedAt: serverTick
    })

    level.addFreshEntity(arrow)
    var eye = player.getEyePosition()
    playSound(level, eye, $Sounds.ARROW_SHOOT, 1.0, 1.0 / (level.getRandom().nextFloat() * 0.4 + 1.2) + q * 0.5)
    if (tier >= 2 && manaArrow) {
      playSound(level, eye, $Sounds.AMETHYST_BLOCK_CHIME, 0.55, 1.35 + tier * 0.1)
      if (tier === 2 && q >= 0.85) {
        var look = player.getLookAngle().normalize()
        spawnT2ShotVfx(level, eye.add(look.scale(0.65)).add(0, -0.1, 0), look)
      }
    }
    return true
  }

  function spawnT2ShotVfx(level, muzzle, look) {
    try {
      CuriosVfx.geometry(level, muzzle, {
        duration: 10,
        fadeIn: 1,
        fadeOut: 7,
        layers: [
          {
            type: 'ring',
            rot: rotForNormal(look),
            radius: 0.62,
            spin: 't * 3.2',
            samples: 36,
            width: 0.042,
            color: 0x8adfff,
            coreColor: 0xffffff,
            scaleExpr: 'lerp(0.35, 1.15, smoothstep(0, 0.35, p))',
            emissive: true
          }
        ]
      })
    } catch (eT2Muz) { }
  }

  function spawnT2HitVfx(level, target) {
    try {
      var pos = target.position().add(0, target.getBbHeight() * 0.5, 0)
      CuriosVfx.shockwave(level, pos, {
        follow: false,
        radius: 1.45,
        rings: 1,
        width: 0.05,
        duration: 10,
        fadeIn: 1,
        fadeOut: 7,
        color: 0x8adfff,
        coreColor: 0xffffff
      })
    } catch (eT2Hit) { }
  }

  function rotForNormal(dir) {
    var len = Math.sqrt(dir.x() * dir.x() + dir.y() * dir.y() + dir.z() * dir.z())
    if (len < 1e-5) return [0, 0, 90]
    var dx = dir.x() / len
    var dy = Math.max(-1.0, Math.min(1.0, dir.y() / len))
    var dz = dir.z() / len
    var rz = Math.acos(dy) * 180.0 / Math.PI
    var horiz = Math.sqrt(dx * dx + dz * dz)
    var ry = horiz < 1e-4 ? 0.0 : Math.atan2(dz, -dx) * 180.0 / Math.PI
    return [0.0, ry, rz]
  }

  function overloadVfxId(uid) {
    return 'pw_bow_oc_' + uid
  }

  function spawnOverloadChargeVfx(player) {
    var level = player.level
    var uid = String(player.getUuid())
    try {
      CuriosVfx.shockwave(level, player, {
        yOffset: 1.0,
        follow: false,
        radius: 4.5,
        rings: 2,
        width: 0.11,
        duration: 18,
        fadeIn: 1,
        fadeOut: 10,
        color: 0x4de6ff,
        coreColor: 0xffffff
      })
      CuriosVfx.geometry(level, player, {
        id: overloadVfxId(uid),
        yOffset: 1.15,
        follow: true,
        duration: 240,
        fadeIn: 5,
        fadeOut: 8,
        layers: [
          {
            type: 'orbit_trail',
            count: 7,
            exposure: 0.95,
            samples: 48,
            angle: 't * 3.1 + i * tau / count',
            radius: '1.15 + 0.1 * sin(t * 4.5 + i)',
            tiltX: 0.42,
            tiltZ: -0.25,
            width: 0.048,
            color: 0x80f0ff,
            coreColor: 0xffffff,
            hue: 'fract(t * 0.55 + i / count)',
            colorMix: 0.25,
            emissive: true
          },
          {
            type: 'ring',
            rot: [20, 0, 0],
            radius: 1.32,
            spin: 't * 2.1',
            samples: 64,
            width: 0.045,
            color: 0x4de6ff,
            coreColor: 0xffffff,
            hue: 'fract(u + t * 0.65)',
            colorMix: 0.28,
            alphaExpr: '0.68 + 0.22 * sin(t * 6.0)',
            emissive: true
          },
          {
            type: 'star',
            rot: [-20, 0, 0],
            points: 7,
            step: 2,
            radius: 1.12,
            spin: '-t * 2.5',
            width: 0.036,
            color: 0xb84dff,
            coreColor: 0xffffff,
            hue: 'fract(u - t * 0.65 + 0.4)',
            colorMix: 0.30,
            alphaExpr: '0.62 + 0.2 * sin(t * 5.0)',
            emissive: true
          }
        ]
      })
    } catch (eOcVfx) { }
  }

  function removeOverloadChargeVfx(level, uid) {
    if (level == null || !uid) return
    try { CuriosVfx.remove(level, overloadVfxId(uid)) } catch (eRm) { }
  }

  function t2ChargeVfxId(uid) {
    return 'pw_bow_t2_' + uid
  }

  function spawnT2ChargeVfx(player, withPulse) {
    var level = player.level
    var uid = String(player.getUuid())
    try {
      if (withPulse) {
        CuriosVfx.shockwave(level, player, {
          yOffset: 1.0,
          follow: false,
          radius: 2.2,
          rings: 1,
          width: 0.06,
          duration: 12,
          fadeIn: 1,
          fadeOut: 8,
          color: 0x8adfff,
          coreColor: 0xffffff
        })
      }
      CuriosVfx.geometry(level, player, {
        id: t2ChargeVfxId(uid),
        yOffset: 1.15,
        follow: true,
        duration: 240,
        fadeIn: 4,
        fadeOut: 7,
        layers: [
          {
            type: 'ring',
            rot: [18, 0, -10],
            radius: 1.02,
            spin: 't * 1.6',
            samples: 40,
            width: 0.026,
            color: 0x8adfff,
            coreColor: 0xffffff,
            alphaExpr: '0.52 + 0.16 * sin(t * 4.5)',
            emissive: true
          },
          {
            type: 'orbit_trail',
            count: 2,
            exposure: 0.6,
            samples: 24,
            angle: 't * 2.2 + i * tau / count',
            radius: '0.96',
            tiltX: 0.30,
            tiltZ: -0.18,
            width: 0.024,
            color: 0xb8f0ff,
            coreColor: 0xffffff,
            alpha: 0.58,
            emissive: true
          }
        ]
      })
    } catch (eT2ChVfx) { }
  }

  function removeT2ChargeVfx(level, uid) {
    if (level == null || !uid) return
    try { CuriosVfx.remove(level, t2ChargeVfxId(uid)) } catch (eT2Rm) { }
  }

  function spawnBowMuzzleVfx(level, muzzle, look, isOverload) {
    try {
      var rot = rotForNormal(look)
      if (isOverload) {
        CuriosVfx.geometry(level, muzzle, {
          duration: 24,
          fadeIn: 1,
          fadeOut: 12,
          layers: [
            {
              type: 'ring',
              rot: rot,
              radius: 2.15,
              spin: 't * 4.5',
              samples: 64,
              width: 0.12,
              color: 0x80f0ff,
              coreColor: 0xffffff,
              hue: 'fract(u + t * 0.9)',
              colorMix: 0.25,
              scaleExpr: 'lerp(0.22, 1.35, smoothstep(0, 0.28, p))',
              emissive: true
            },
            {
              type: 'star',
              rot: rot,
              points: 7,
              step: 3,
              radius: 1.85,
              spin: '-t * 5.2',
              width: 0.095,
              color: 0xb84dff,
              coreColor: 0xffffff,
              hue: 'fract(u - t * 1.1 + 0.5)',
              colorMix: 0.30,
              scaleExpr: 'lerp(0.18, 1.25, smoothstep(0, 0.32, p))',
              emissive: true
            },
            {
              type: 'ring',
              rot: rot,
              offset: [look.x() * 0.85, look.y() * 0.85, look.z() * 0.85],
              radius: 1.2,
              spin: 't * 6.0',
              samples: 48,
              width: 0.08,
              color: 0xffffff,
              coreColor: 0xffffff,
              hue: 'fract(u + t * 1.3 + 0.25)',
              colorMix: 0.38,
              scaleExpr: 'lerp(0.15, 1.1, smoothstep(0, 0.25, p))',
              emissive: true
            }
          ]
        })
      } else {
        CuriosVfx.geometry(level, muzzle, {
          duration: 14,
          fadeIn: 1,
          fadeOut: 9,
          layers: [
            {
              type: 'ring',
              rot: rot,
              radius: 0.95,
              spin: 't * 4.0',
              samples: 48,
              width: 0.07,
              color: 0x4de6ff,
              coreColor: 0xffffff,
              scaleExpr: 'lerp(0.3, 1.25, smoothstep(0, 0.35, p))',
              emissive: true
            },
            {
              type: 'star',
              rot: rot,
              points: 6,
              step: 2,
              radius: 0.72,
              spin: '-t * 4.5',
              width: 0.05,
              color: 0xb8f5ff,
              coreColor: 0xffffff,
              scaleExpr: 'lerp(0.2, 1.15, smoothstep(0, 0.35, p))',
              emissive: true
            }
          ]
        })
      }
    } catch (eMuz) { }
  }

  function spawnOverloadImpactVfx(level, pos) {
    try {
      CuriosVfx.shockwave(level, pos, {
        radius: 7.5,
        rings: 3,
        width: 0.20,
        duration: 26,
        fadeIn: 1,
        fadeOut: 14,
        color: 0x66eeff,
        coreColor: 0xffffff
      })
      CuriosVfx.shieldDome(level, pos, {
        kind: 'sphere',
        radiusExpr: 'lerp(0.6, 5.5, smoothstep(0, 1, p))',
        rings: 10,
        segments: 20,
        fillAlpha: 0.14,
        wireframe: true,
        duration: 20,
        fadeIn: 1,
        fadeOut: 12,
        color: 0x7ceeff,
        coreColor: 0xffffff
      })
    } catch (eImp) { }
  }

  function spawnBarrageNodeVfx(level, pos, aimPos, color) {
    try {
      var dir = aimPos.subtract(pos)
      var rot = rotForNormal(dir)
      CuriosVfx.geometry(level, pos, {
        duration: 18,
        fadeIn: 3,
        fadeOut: 7,
        layers: [
          {
            type: 'ring',
            rot: rot,
            radius: 1.05,
            spin: 't * 3.8',
            samples: 48,
            width: 0.075,
            color: color,
            coreColor: 0xffffff,
            colorMix: 0.22,
            scaleExpr: 'lerp(0.2, 1.15, smoothstep(0, 0.38, p)) * (1.0 - 0.75 * smoothstep(0.72, 1.0, p))',
            emissive: true
          },
          {
            type: 'star',
            rot: rot,
            points: 6,
            step: 2,
            radius: 0.88,
            spin: '-t * 4.2',
            width: 0.055,
            color: color,
            coreColor: 0xffffff,
            colorMix: 0.32,
            scaleExpr: 'lerp(0.15, 1.05, smoothstep(0, 0.38, p)) * (1.0 - 0.75 * smoothstep(0.72, 1.0, p))',
            emissive: true
          }
        ]
      })
    } catch (eNodeVfx) { }
  }

  function spawnOverloadPathCircles(level, muzzle, beamEnd, look) {
    try {
      var delta = beamEnd.subtract(muzzle)
      var len = delta.length()
      if (len < 6.0) return
      var dir = safeNormalize(delta, safeNormalize(look, new $Vec3(0, 0, 1)))
      var rot = rotForNormal(dir)
      var fracs = [0.25, 0.50, 0.75]
      var idx
      var d
      var pos
      var phase
      var starPts
      var starStep
      var radiusBase
      for (idx = 0; idx < fracs.length; idx++) {
        d = len * fracs[idx]
        if (d < 2.5 || d > len - 1.5) continue
        pos = muzzle.add(dir.scale(d))
        phase = (idx * 0.25).toFixed(2)
        if (idx === 0) {
          starPts = 7; starStep = 3; radiusBase = 2.05
        } else if (idx === 1) {
          starPts = 12; starStep = 5; radiusBase = 1.75
        } else {
          starPts = 6; starStep = 2; radiusBase = 2.30
        }
        CuriosVfx.geometry(level, pos, {
          duration: 28 + idx * 2,
          fadeIn: 2,
          fadeOut: 14,
          layers: [
            {
              type: 'ring',
              rot: rot,
              radius: radiusBase,
              spin: (idx % 2 === 0 ? 't * 3.4' : '-t * 3.4'),
              samples: 64,
              width: 0.105,
              color: 0x80f0ff,
              coreColor: 0xffffff,
              hue: 'fract(u + t * 0.85 + ' + phase + ')',
              colorMix: 0.26,
              scaleExpr: 'lerp(0.18, 1.32, smoothstep(0, 0.24, p))',
              emissive: true
            },
            {
              type: 'star',
              rot: rot,
              points: starPts,
              step: starStep,
              radius: radiusBase * 0.86,
              spin: (idx % 2 === 0 ? '-t * 4.2' : 't * 4.2'),
              width: 0.08,
              color: 0xb84dff,
              coreColor: 0xffffff,
              hue: 'fract(u - t * 0.95 + ' + phase + ' + 0.35)',
              colorMix: 0.30,
              scaleExpr: 'lerp(0.14, 1.24, smoothstep(0, 0.26, p))',
              emissive: true
            },
            {
              type: 'ring',
              rot: rot,
              radius: radiusBase * 0.56,
              spin: (idx % 2 === 0 ? 't * 5.2' : '-t * 5.2'),
              samples: 48,
              width: 0.06,
              color: 0xffffff,
              coreColor: 0xffffff,
              hue: 'fract(u + t * 1.15 + ' + phase + ' + 0.6)',
              colorMix: 0.38,
              scaleExpr: 'lerp(0.12, 1.12, smoothstep(0, 0.22, p))',
              emissive: true
            }
          ]
        })
      }
    } catch (ePath) { }
  }

  // ---- T3 满蓄力即时射线 & 虹耀过载 ----

  function spawnRayRings(level, start, end, look) {
    var delta = end.subtract(start)
    var len = delta.length()
    if (len < 3.0) return
    var up = Math.abs(look.y()) > 0.9 ? new $Vec3(1, 0, 0) : new $Vec3(0, 1, 0)
    var side = look.cross(up).normalize()
    var ortho = side.cross(look).normalize()
    var step = 5.5
    var maxRings = 16
    var d
    var ringCount = 0
    var c
    var k
    var ang
    var offset
    var p
    var colors = beamColors()
    for (d = step; d < len - 1.5 && ringCount < maxRings; d += step) {
      c = start.add(look.scale(d))
      for (k = 0; k < 6; k++) {
        ang = k * Math.PI * 2.0 / 6.0 + ringCount * 0.35
        offset = side.scale(Math.cos(ang) * 1.15).add(ortho.scale(Math.sin(ang) * 1.15))
        p = c.add(offset)
        level.sendParticles(new $DustParticleOptions(sampleRainbowColor((ringCount * 0.7 + k * 0.5) % Math.max(1, colors.length)), 2.0), p.x(), p.y(), p.z(), 1, 0.04, 0.04, 0.04, 0.0)
        if (k % 2 === 0) {
          level.sendParticles($ParticleTypes.END_ROD, p.x(), p.y(), p.z(), 0, offset.x() * 0.08, offset.y() * 0.08, offset.z() * 0.08, 1.0)
        }
      }
      ringCount++
    }
  }

  function spawnOverloadRainbowRay(level, muzzle, beamEnd, look) {
    var colors = beamColors()
    var dir = safeNormalize(beamEnd.subtract(muzzle), safeNormalize(look, new $Vec3(0, 0, 1)))
    var upRef = Math.abs(dir.y()) > 0.9 ? new $Vec3(1, 0, 0) : new $Vec3(0, 1, 0)
    var side = safeNormalize(dir.cross(upRef), new $Vec3(1, 0, 0))
    var ortho = safeNormalize(side.cross(dir), new $Vec3(0, 1, 0))
    var strandCount = Math.max(7, colors.length)
    var ringRadius = 0.48
    var s
    var ang
    var offset
    var c

    // 明亮白炽内芯
    CuriosUtils.spawnBeam(level, muzzle, beamEnd, 0xFFFFFF, 0.16, 18, {
      coreColor: 0xFFFFFF,
      fadeInTicks: 1,
      fadeOutTicks: 10
    })

    // 7 束环形七彩棱镜光带，第一人称与侧面视角均可清晰分辨七色
    for (s = 0; s < strandCount; s++) {
      ang = s * Math.PI * 2.0 / strandCount
      offset = side.scale(Math.cos(ang) * ringRadius).add(ortho.scale(Math.sin(ang) * ringRadius))
      c = colors[s % colors.length]
      CuriosUtils.spawnBeam(level, muzzle.add(offset), beamEnd.add(offset), c, 0.20, 22, {
        coreColor: c,
        fadeInTicks: 1,
        fadeOutTicks: 14
      })
    }
  }

  function spawnOverloadRecoilRainbow(level, origin, look) {
    if (level == null || origin == null || look == null) return
    try {
      var colors = beamColors()
      var maxPhase = Math.max(1, colors.length - 1)
      var back = safeNormalize(look.scale(-1.0), new $Vec3(0, 0, -1))
      var upRef = Math.abs(back.y()) > 0.9 ? new $Vec3(1, 0, 0) : new $Vec3(0, 1, 0)
      var side = safeNormalize(back.cross(upRef), new $Vec3(1, 0, 0))
      var ortho = safeNormalize(side.cross(back), new $Vec3(0, 1, 0))
      var count = 120
      var i
      var t
      var color
      var cone
      var az
      var sinC
      var cosC
      var dir
      var speed
      var duration
      var start
      var end
      for (i = 0; i < count; i++) {
        t = i / (count - 1)
        color = sampleRainbowColor(t * maxPhase)
        cone = (10.0 + Math.random() * 28.0) * Math.PI / 180.0
        az = i * 2.3999632 + Math.random() * 0.35
        sinC = Math.sin(cone)
        cosC = Math.cos(cone)
        dir = safeNormalize(
          back.scale(cosC)
            .add(side.scale(Math.cos(az) * sinC))
            .add(ortho.scale(Math.sin(az) * sinC)),
          back
        )
        // 光谱越偏向紫色（t 越接近 1），向后喷射速度越快；寿命固定 5 秒（100 tick）
        speed = 0.06 + Math.pow(t, 1.35) * 0.22 + Math.random() * 0.03
        duration = 100
        start = origin.add(side.scale(Math.cos(az) * 0.3)).add(ortho.scale(Math.sin(az) * 0.3))
        end = start.add(dir.scale(speed * duration))
        level.sendParticles(new $TrailParticleOption(end, color, duration), start.x(), start.y(), start.z(), 1, 0.0, 0.0, 0.0, 0.0)
        if (i % 2 === 0) {
          level.sendParticles(
            new $DustParticleOptions(color, 3.0),
            start.x() + back.x() * (0.35 + Math.random() * 1.4),
            start.y() + back.y() * (0.35 + Math.random() * 1.4),
            start.z() + back.z() * (0.35 + Math.random() * 1.4),
            1, 0.1, 0.1, 0.1, 0.0
          )
        }
      }
    } catch (eRec) { }
  }

  function overloadConeRadiusAt(dist) {
    if (dist <= 0) return OVERLOAD_CONE_BASE_RADIUS
    if (dist >= OVERLOAD_CONE_FULL_DIST) return OVERLOAD_CONE_MAX_RADIUS
    return OVERLOAD_CONE_BASE_RADIUS + (OVERLOAD_CONE_MAX_RADIUS - OVERLOAD_CONE_BASE_RADIUS) * (dist / OVERLOAD_CONE_FULL_DIST)
  }

  function matchOverloadConeHit(bb, eye, look, blockEnd, rayLen) {
    var directOpt = bb.inflate(OVERLOAD_CONE_BASE_RADIUS).clip(eye, blockEnd)
    if (directOpt.isPresent()) {
      var directPos = directOpt.get()
      return { hitPos: directPos, d2: directPos[POINT_DIST_SQR](eye), direct: true, perpDist: 0 }
    }
    var ex = eye.x()
    var ey = eye.y()
    var ez = eye.z()
    var lx = look.x()
    var ly = look.y()
    var lz = look.z()
    var cx = (bb.minX + bb.maxX) * 0.5
    var cy = (bb.minY + bb.maxY) * 0.5
    var cz = (bb.minZ + bb.maxZ) * 0.5
    var tProj = (cx - ex) * lx + (cy - ey) * ly + (cz - ez) * lz
    var tClamped = Math.max(0.0, Math.min(rayLen, tProj))
    var rx = ex + lx * tClamped
    var ry = ey + ly * tClamped
    var rz = ez + lz * tClamped
    var qx = Math.max(bb.minX, Math.min(rx, bb.maxX))
    var qy = Math.max(bb.minY, Math.min(ry, bb.maxY))
    var qz = Math.max(bb.minZ, Math.min(rz, bb.maxZ))
    var tHit = (qx - ex) * lx + (qy - ey) * ly + (qz - ez) * lz
    if (tHit < 0.0 || tHit > rayLen) return null
    var dx = qx - (ex + lx * tHit)
    var dy = qy - (ey + ly * tHit)
    var dz = qz - (ez + lz * tHit)
    var perpDist = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (perpDist > overloadConeRadiusAt(tHit)) return null
    var hitPos = new $Vec3(qx, qy, qz)
    return { hitPos: hitPos, d2: hitPos[POINT_DIST_SQR](eye), direct: false, perpDist: perpDist }
  }

  function fireT3Ray(cfg, player, level, stack, hand, useTicks, effectiveFullDraw) {
    var serverTick = getServerTick(level)
    var worldTick = getWorldTick(player)
    var handSlot = hand === $InteractionHand.OFF_HAND ? $EquipmentSlot.OFFHAND : $EquipmentSlot.MAINHAND
    var wantOverload = useTicks >= effectiveFullDraw + cfg.overloadExtraTicks
    var isOverload = false
    var allowElemental = false

    if (wantOverload) {
      var readyAt = getOverloadReadyAt(player)
      if (worldTick < readyAt) {
        var cdLeft = ((readyAt - worldTick) / 20.0).toFixed(1)
        sendActionBar(player, '虹耀过载冷却中（剩余 ' + cdLeft + ' 秒），已转为常规射线', 0xFBBF24)
      } else if (!spendMana(stack, player, cfg.overloadMana)) {
        sendActionBar(player, '魔力不足（需 ' + cfg.overloadMana + ' Mana），已转为常规射线', 0xFBBF24)
      } else {
        isOverload = true
        allowElemental = true
        setOverloadReadyAt(player, worldTick + cfg.overloadCd)
        syncBowClientState(player)
      }
    }

    if (!isOverload) {
      if (spendMana(stack, player, cfg.manaCost)) {
        allowElemental = true
      } else {
        allowElemental = false
        sendActionBar(player, '魔力不足（需 ' + cfg.manaCost + ' Mana），仅触发穿刺段', 0xFBBF24)
        if (!player.hasInfiniteMaterials()) {
          try { stack.hurtAndBreak(1, player, handSlot) } catch (eHurt) { }
        }
      }
    }

    var eye = player.getEyePosition()
    var look = player.getLookAngle().normalize()
    var maxEnd = eye.add(look.scale(cfg.maxRange))
    // 过载射线穿透所有方块，直达最大射程或首个命中的目标/末地水晶
    var blockClip = isOverload ? null : level.clip(new $ClipContext(eye, maxEnd, $ClipBlock.COLLIDER, $ClipFluid.NONE, player))
    var blockEnd = (blockClip != null && blockClip.getType() !== $HitType.MISS) ? blockClip.getLocation() : maxEnd

    // 搜索射线沿途可命中目标（生物与末地水晶）；过载采用随距离线性展开的锥形判定（0.35 -> 20m 处 3.0，此后保持 3.0）
    var searchBox = new $AABB(eye, blockEnd).inflate(isOverload ? OVERLOAD_CONE_MAX_RADIUS + 1.0 : 0.75)
    var nearby = level.getEntitiesOfClass($LivingEntity, searchBox)
    var crystals = level.getEntitiesOfClass($EndCrystal, searchBox)
    var candidates = []
    var i
    var cand
    var hitOpt
    var hitPos
    var d2
    var coneMatch
    for (i = 0; i < nearby.size(); i++) {
      cand = nearby.get(i)
      if (!canHitEntity(player, level, cand)) continue
      if (isOverload) {
        coneMatch = matchOverloadConeHit(cand.getBoundingBox(), eye, look, blockEnd, cfg.maxRange)
        if (coneMatch == null) continue
        candidates.push({ entity: cand, hitPos: coneMatch.hitPos, d2: coneMatch.d2, direct: coneMatch.direct, perpDist: coneMatch.perpDist, isCrystal: false })
      } else {
        hitOpt = cand.getBoundingBox().inflate(0.35).clip(eye, blockEnd)
        if (!hitOpt.isPresent()) continue
        hitPos = hitOpt.get()
        d2 = hitPos[POINT_DIST_SQR](eye)
        candidates.push({ entity: cand, hitPos: hitPos, d2: d2, direct: true, perpDist: 0, isCrystal: false })
      }
    }
    for (i = 0; i < crystals.size(); i++) {
      cand = crystals.get(i)
      if (cand == null || !cand.isAlive() || cand.isRemoved() || cand.level !== level) continue
      if (isOverload) {
        coneMatch = matchOverloadConeHit(cand.getBoundingBox(), eye, look, blockEnd, cfg.maxRange)
        if (coneMatch == null) continue
        candidates.push({ entity: cand, hitPos: coneMatch.hitPos, d2: coneMatch.d2, direct: coneMatch.direct, perpDist: coneMatch.perpDist, isCrystal: true })
      } else {
        hitOpt = cand.getBoundingBox().inflate(0.35).clip(eye, blockEnd)
        if (!hitOpt.isPresent()) continue
        hitPos = hitOpt.get()
        d2 = hitPos[POINT_DIST_SQR](eye)
        candidates.push({ entity: cand, hitPos: hitPos, d2: d2, direct: true, perpDist: 0, isCrystal: true })
      }
    }
    candidates.sort(function (a, b) {
      if (a.direct !== b.direct) return a.direct ? -1 : 1
      if (a.d2 !== b.d2) return a.d2 - b.d2
      return a.perpDist - b.perpDist
    })

    var hits = []
    var j
    if (!isOverload) {
      // 常规三阶射线穿透沿途所有实体（仅被实体方块阻挡）
      for (j = 0; j < candidates.length; j++) {
        hits.push(candidates[j])
      }
    } else if (candidates.length > 0) {
      // 过载射线不穿透实体，停在首个目标并由后续虹光曲线追踪多目标
      hits.push(candidates[0])
    }

    var beamEnd = (isOverload && hits.length > 0) ? hits[0].hitPos : blockEnd
    var muzzle = eye.add(look.scale(0.65)).add(0, -0.1, 0)

    // 3D 光束演出（复用 KubeCurios spawnBeam）
    if (!allowElemental) {
      try {
        CuriosUtils.spawnBeam(level, muzzle, beamEnd, 0xC8D3E0, 0.12, 12, {
          coreColor: 0xFFFFFF,
          fadeInTicks: 1,
          fadeOutTicks: 7
        })
      } catch (eB0) { }
    } else if (isOverload) {
      try {
        spawnOverloadRainbowRay(level, muzzle, beamEnd, look)
        spawnRayRings(level, muzzle, beamEnd, look)
        spawnBowMuzzleVfx(level, muzzle, look, true)
        spawnOverloadPathCircles(level, muzzle, beamEnd, look)
      } catch (eB1) { }
    } else {
      try {
        spawnBowMuzzleVfx(level, muzzle, look, false)
        CuriosUtils.spawnBeam(level, muzzle, beamEnd, 0xE6FFFF, 0.16, 16, {
          coreColor: 0xFFFFFF,
          fadeInTicks: 1,
          fadeOutTicks: 9
        })
        CuriosUtils.spawnBeam(level, muzzle, beamEnd, 0x4DE6FF, 0.48, 22, {
          coreColor: 0xB8F5FF,
          fadeInTicks: 1,
          fadeOutTicks: 14
        })
        CuriosUtils.spawnBeam(level, muzzle, beamEnd, 0x80F0FF, 0.72, 14, {
          coreColor: 0xD8FAFF,
          fadeInTicks: 1,
          fadeOutTicks: 10
        })
      } catch (eB2) { }
    }

    playSound(level, eye, $Sounds.ARROW_SHOOT, 0.9, 0.85)
    if (allowElemental) {
      playSound(level, eye, $Sounds.AMETHYST_BLOCK_CHIME, 0.75, isOverload ? 1.7 : 1.35)
      if (isOverload) {
        playSound(level, eye, OVERLOAD_RELEASE_SOUND, 2.0, 1.0)
        playSound(level, eye, $Sounds.BEACON_ACTIVATE, 0.65, 1.5)
        playSound(level, beamEnd, $Sounds.TRIDENT_THUNDER.value(), 0.45, 1.45)
      }
    }

    var powerLevel = getEnchLevel(level, $Enchantments.POWER, stack)
    var punchLevel = getEnchLevel(level, $Enchantments.PUNCH, stack)
    var flameLevel = getEnchLevel(level, $Enchantments.FLAME, stack)
    var powerMult = 1.0 + 0.25 * powerLevel
    var basePierce = isOverload ? cfg.overloadPierce : cfg.pierce
    var baseCold = allowElemental ? (isOverload ? cfg.overloadCold : cfg.cold) * powerMult : 0
    var baseRadiant = allowElemental ? (isOverload ? cfg.overloadRadiant : cfg.radiant) * powerMult : 0
    var rawPierce = basePierce * powerMult

    var hitIdSet = new Set()
    var primaryTarget = null
    var primaryHalfMult = 1.0
    var firstHitEntry = hits.length > 0 ? hits[0] : null
    var firstHitTarget = firstHitEntry != null ? firstHitEntry.entity : null
    var firstIsCrystal = firstHitEntry != null && firstHitEntry.isCrystal === true
    var firstHalfMult = 1.0
    var k
    var target
    var isCrystal
    var ctx
    var pierceSrc
    for (k = 0; k < hits.length; k++) {
      target = hits[k].entity
      isCrystal = hits[k].isCrystal === true
      hitIdSet.add(target.getId())
      pierceSrc = level.damageSources().source($DamageTypes.ARROW, player)
      if (isCrystal) {
        try { target.hurtServer(level, pierceSrc, rawPierce) } catch (eCry) { }
        continue
      }
      if (primaryTarget == null || (isBoss(target) && !isBoss(primaryTarget))) {
        primaryTarget = target
      }
      ctx = {
        tier: 3,
        shooter: player,
        level: level,
        allowElemental: allowElemental,
        pierceBase: rawPierce,
        coldBase: baseCold,
        radiantBase: baseRadiant,
        flameLevel: flameLevel,
        punchLevel: punchLevel,
        lookDir: look,
        isT3Ray: true,
        incomingExtMult: 1.0,
        preArmorAmount: 0,
        preExtMult: 1.0,
        halfExtMult: 1.0
      }
      ACTIVE_PIERCE_CTX = ctx
      try {
        hurtNoFrames(level, target, pierceSrc, rawPierce)
      } finally {
        ACTIVE_PIERCE_CTX = null
      }
      if (target === primaryTarget) primaryHalfMult = ctx.halfExtMult
      if (target === firstHitTarget) firstHalfMult = ctx.halfExtMult
      finishThreeStageAfterPierce(ctx, target, serverTick)
    }

    if (allowElemental && primaryTarget != null && primaryTarget.isAlive()) {
      triggerPrismChain(player, level, primaryTarget, hitIdSet, baseCold, baseRadiant, primaryHalfMult)
    }

    if (isOverload) {
      removeOverloadChargeVfx(level, String(player.getUuid()))
      spawnOverloadRecoilRainbow(level, muzzle, look)
      broadcastCameraShake(level, player.position(), 18.0, 9, 2.0)
      if (firstHitTarget != null) {
        spawnOverloadImpactVfx(level, firstHitEntry.hitPos)
        broadcastCameraShake(level, firstHitEntry.hitPos, 24.0, 9, 2.2)
        if (!firstIsCrystal) {
          startOverloadBarrage(player, level, firstHitTarget, firstHalfMult * powerMult)
        }
        startCurveRibbon(player, level, beamEnd, look, hitIdSet, firstHalfMult * powerMult)
      } else if (blockClip != null && blockClip.getType() !== $HitType.MISS) {
        spawnOverloadImpactVfx(level, blockEnd)
        broadcastCameraShake(level, blockEnd, 24.0, 8, 1.1)
        level.sendParticles($ParticleTypes.SNOWFLAKE, blockEnd.x(), blockEnd.y(), blockEnd.z(), 24, 0.5, 0.5, 0.5, 0.08)
      }
    }
    return true
  }

  // ---- T2 满蓄力穿透射线（淡冰蓝克制视效，保留满数值与饰品加成） ----

  function fireT2Ray(cfg, player, level, stack, hand, useTicks, effectiveFullDraw) {
    var serverTick = getServerTick(level)
    var handSlot = hand === $InteractionHand.OFF_HAND ? $EquipmentSlot.OFFHAND : $EquipmentSlot.MAINHAND
    var allowElemental = false

    if (spendMana(stack, player, cfg.manaCost)) {
      allowElemental = true
    } else {
      allowElemental = false
      sendActionBar(player, '魔力不足（需 ' + cfg.manaCost + ' Mana），仅触发穿刺段', 0xFBBF24)
      if (!player.hasInfiniteMaterials()) {
        try { stack.hurtAndBreak(1, player, handSlot) } catch (eHurt) { }
      }
    }

    var eye = player.getEyePosition()
    var look = player.getLookAngle().normalize()
    var maxEnd = eye.add(look.scale(cfg.maxRange))
    var blockClip = level.clip(new $ClipContext(eye, maxEnd, $ClipBlock.COLLIDER, $ClipFluid.NONE, player))
    var blockEnd = (blockClip != null && blockClip.getType() !== $HitType.MISS) ? blockClip.getLocation() : maxEnd

    var searchBox = new $AABB(eye, blockEnd).inflate(0.75)
    var nearby = level.getEntitiesOfClass($LivingEntity, searchBox)
    var crystals = level.getEntitiesOfClass($EndCrystal, searchBox)
    var hits = []
    var i
    var cand
    var hitOpt
    var hitPos
    var d2
    for (i = 0; i < nearby.size(); i++) {
      cand = nearby.get(i)
      if (!canHitEntity(player, level, cand)) continue
      hitOpt = cand.getBoundingBox().inflate(0.35).clip(eye, blockEnd)
      if (!hitOpt.isPresent()) continue
      hitPos = hitOpt.get()
      d2 = hitPos[POINT_DIST_SQR](eye)
      hits.push({ entity: cand, hitPos: hitPos, d2: d2, isCrystal: false })
    }
    for (i = 0; i < crystals.size(); i++) {
      cand = crystals.get(i)
      if (cand == null || !cand.isAlive() || cand.isRemoved() || cand.level !== level) continue
      hitOpt = cand.getBoundingBox().inflate(0.35).clip(eye, blockEnd)
      if (!hitOpt.isPresent()) continue
      hitPos = hitOpt.get()
      d2 = hitPos[POINT_DIST_SQR](eye)
      hits.push({ entity: cand, hitPos: hitPos, d2: d2, isCrystal: true })
    }
    hits.sort(function (a, b) { return a.d2 - b.d2 })

    var muzzle = eye.add(look.scale(0.65)).add(0, -0.1, 0)
    if (!allowElemental) {
      try {
        CuriosUtils.spawnBeam(level, muzzle, blockEnd, 0xC8D3E0, 0.10, 10, {
          coreColor: 0xFFFFFF,
          fadeInTicks: 1,
          fadeOutTicks: 6
        })
      } catch (eT2B0) { }
    } else {
      try {
        spawnT2ShotVfx(level, muzzle, look)
        CuriosUtils.spawnBeam(level, muzzle, blockEnd, 0xEBFBFF, 0.10, 12, {
          coreColor: 0xFFFFFF,
          fadeInTicks: 1,
          fadeOutTicks: 7
        })
        CuriosUtils.spawnBeam(level, muzzle, blockEnd, 0x7FDFFF, 0.26, 16, {
          coreColor: 0xD8F6FF,
          fadeInTicks: 1,
          fadeOutTicks: 10
        })
      } catch (eT2B1) { }
    }

    playSound(level, eye, $Sounds.ARROW_SHOOT, 0.85, 0.95)
    if (allowElemental) {
      playSound(level, eye, $Sounds.AMETHYST_BLOCK_CHIME, 0.6, 1.45)
    }

    var powerLevel = getEnchLevel(level, $Enchantments.POWER, stack)
    var punchLevel = getEnchLevel(level, $Enchantments.PUNCH, stack)
    var flameLevel = getEnchLevel(level, $Enchantments.FLAME, stack)
    var arrowPowerMult = 1.0 + 0.15 * powerLevel
    var rawPierce = cfg.pierce * arrowPowerMult
    var baseCold = allowElemental ? cfg.cold : 0
    var baseRadiant = allowElemental ? cfg.radiant : 0

    var k
    var target
    var isCrystal
    var ctx
    var pierceSrc
    var spawnedHitVfx = false
    for (k = 0; k < hits.length; k++) {
      target = hits[k].entity
      isCrystal = hits[k].isCrystal === true
      pierceSrc = level.damageSources().source($DamageTypes.ARROW, player)
      if (isCrystal) {
        try { target.hurtServer(level, pierceSrc, rawPierce) } catch (eT2Cry) { }
        continue
      }
      ctx = {
        tier: 2,
        shooter: player,
        level: level,
        allowElemental: allowElemental,
        pierceBase: rawPierce,
        coldBase: baseCold,
        radiantBase: baseRadiant,
        flameLevel: flameLevel,
        punchLevel: punchLevel,
        lookDir: look,
        chargeScale: 1.0,
        isT3Ray: false,
        incomingExtMult: 1.0,
        preArmorAmount: 0,
        preExtMult: 1.0,
        halfExtMult: 1.0
      }
      ACTIVE_PIERCE_CTX = ctx
      try {
        hurtNoFrames(level, target, pierceSrc, rawPierce)
      } finally {
        ACTIVE_PIERCE_CTX = null
      }
      finishThreeStageAfterPierce(ctx, target, serverTick)
      if (allowElemental && !spawnedHitVfx) {
        spawnedHitVfx = true
        spawnT2HitVfx(level, target)
      }
    }
    removeT2ChargeVfx(level, String(player.getUuid()))
    return true
  }

  // ---- 过载背部双源末地烛光翼 ----

  function emitWingParticles(level, player, countPerSide, minSpeed, maxSpeed) {
    var yawRad = getPitchYaw(player).yaw * Math.PI / 180.0
    var fx = -Math.sin(yawRad)
    var fz = Math.cos(yawRad)
    var rx = -Math.cos(yawRad)
    var rz = -Math.sin(yawRad)
    var px = player.getX()
    var py = player.getEyeY() - 0.35
    var pz = player.getZ()
    var backX = -fx * 0.45
    var backZ = -fz * 0.45

    var side
    var sign
    var sx
    var sz
    var i
    var backAngle
    var elevAngle
    var speed
    var cosE
    var dx
    var dy
    var dz
    var vx
    var vy
    var vz
    for (side = 0; side < 2; side++) {
      sign = side === 0 ? 1.0 : -1.0
      sx = px + backX + rx * 0.4 * sign
      sz = pz + backZ + rz * 0.4 * sign
      for (i = 0; i < countPerSide; i++) {
        backAngle = (15.0 + Math.random() * 10.0) * Math.PI / 180.0
        elevAngle = (-25.0 + Math.random() * 70.0) * Math.PI / 180.0
        speed = minSpeed + Math.random() * (maxSpeed - minSpeed)
        cosE = Math.cos(elevAngle)
        dx = rx * sign * Math.cos(backAngle) - fx * Math.sin(backAngle)
        dz = rz * sign * Math.cos(backAngle) - fz * Math.sin(backAngle)
        vx = dx * cosE * speed
        vy = Math.sin(elevAngle) * speed
        vz = dz * cosE * speed
        level.sendParticles($ParticleTypes.END_ROD, sx, py, sz, 0, vx, vy, vz, 1.0)
      }
    }
  }

  function updateOverloadWings(server, serverTick) {
    var players = server.getPlayerList().getPlayers()
    var activeIds = new Set()
    var activeT2Ids = new Set()
    var i
    var pl
    var uid
    var useStack
    var useTier
    var effectiveFull
    var useTicks
    var overloadAt
    var ws
    var t2s
    for (i = 0; i < players.size(); i++) {
      pl = players.get(i)
      if (!(pl instanceof $ServerPlayer) || !pl.isAlive() || pl.hasDisconnected()) continue
      uid = String(pl.getUuid())
      if (!pl.isUsingItem()) continue
      useStack = pl.getUseItem()
      useTier = bowTierOf(useStack)
      if (useTier === 2) {
        effectiveFull = getEffectiveFullDraw(2, pl.level, useStack)
        useTicks = DEFAULT_USE_DURATION - pl.getUseItemRemainingTicks()
        if (useTicks >= effectiveFull) {
          activeT2Ids.add(uid)
          t2s = T2_CHARGE_ACTIVE.get(uid)
          if (!t2s) {
            T2_CHARGE_ACTIVE.set(uid, { level: pl.level, lastVfxRenew: serverTick })
            spawnT2ChargeVfx(pl, true)
            playSound(pl.level, pl.getEyePosition(), $Sounds.AMETHYST_BLOCK_CHIME, 0.55, 1.4)
          } else {
            t2s.level = pl.level
            if (serverTick - t2s.lastVfxRenew >= 200) {
              t2s.lastVfxRenew = serverTick
              spawnT2ChargeVfx(pl, false)
            }
          }
        }
        continue
      }
      if (useTier !== 3) continue
      effectiveFull = getEffectiveFullDraw(3, pl.level, useStack)
      useTicks = DEFAULT_USE_DURATION - pl.getUseItemRemainingTicks()
      overloadAt = effectiveFull + TIER_CFG[3].overloadExtraTicks
      if (useTicks < overloadAt) continue

      activeIds.add(uid)
      ws = WING_ACTIVE.get(uid)
      if (!ws) {
        ws = { level: pl.level, activatedAt: serverTick, lastSustain: serverTick, lastAmbient: serverTick, lastVfxRenew: serverTick }
        WING_ACTIVE.set(uid, ws)
        emitWingParticles(pl.level, pl, 20, 0.22, 0.42)
        spawnOverloadChargeVfx(pl)
        playSound(pl.level, pl.getEyePosition(), $Sounds.AMETHYST_BLOCK_CHIME, 0.8, 1.85)
        playSound(pl.level, pl.getEyePosition(), $Sounds.AMETHYST_BLOCK_CHIME, 0.65, 1.35)
        playSound(pl.level, pl.getEyePosition(), $Sounds.BEACON_AMBIENT, 2.0, 1.0)
      } else {
        ws.level = pl.level
        if (serverTick - ws.lastSustain >= 3) {
          ws.lastSustain = serverTick
          emitWingParticles(pl.level, pl, 5, 0.18, 0.34)
        }
        if (serverTick - ws.lastAmbient >= 64) {
          ws.lastAmbient = serverTick
          playSound(pl.level, pl.getEyePosition(), $Sounds.BEACON_AMBIENT, 2.0, 1.0)
        }
        if (serverTick - ws.lastVfxRenew >= 200) {
          ws.lastVfxRenew = serverTick
          spawnOverloadChargeVfx(pl)
        }
      }
    }
    WING_ACTIVE.forEach(function (st, k) {
      if (!activeIds.has(k)) {
        removeOverloadChargeVfx(st.level, k)
        WING_ACTIVE.delete(k)
      }
    })
    T2_CHARGE_ACTIVE.forEach(function (st, k) {
      if (!activeT2Ids.has(k)) {
        removeT2ChargeVfx(st.level, k)
        T2_CHARGE_ACTIVE.delete(k)
      }
    })
  }

  // ---- 十阵差速内层法阵与虹彩齐射 ----

  function transformationNbt(scale, rollDeg) {
    var half = rollDeg * Math.PI / 360.0
    return '{translation:[0f,0f,0f],scale:[' + scale + 'f,' + scale + 'f,' + scale + 'f],' +
      'left_rotation:[0f,0f,' + Math.sin(half) + 'f,' + Math.cos(half) + 'f],right_rotation:[0f,0f,0f,1f]}'
  }

  function sampleCirclePos(level, center, idx) {
    var baseAz = (idx * 36.0 + (Math.random() * 28.0 - 14.0)) * Math.PI / 180.0
    var attempt
    var az
    var el
    var r
    var cx
    var cy
    var cz
    var bp
    for (attempt = 0; attempt < 9; attempt++) {
      az = baseAz + (attempt === 0 ? 0 : (Math.random() - 0.5) * 0.6)
      el = (10.0 + Math.random() * 65.0) * Math.PI / 180.0
      r = 5.0 + Math.random() * 10.0
      cx = center.x() + Math.cos(el) * Math.cos(az) * r
      cy = center.y() + Math.sin(el) * r
      cz = center.z() + Math.cos(el) * Math.sin(az) * r
      bp = new $BlockPos(Math.floor(cx), Math.floor(cy), Math.floor(cz))
      try {
        if (level.isLoaded(bp) && level.getBlockState(bp).isAir()) {
          return new $Vec3(cx, cy, cz)
        }
      } catch (e) { }
    }
    return new $Vec3(
      center.x() + Math.cos(baseAz) * 3.0,
      center.y() + 5.5 + (idx % 3) * 0.9,
      center.z() + Math.sin(baseAz) * 3.0
    )
  }

  function spawnCircleDisplay(level, pos, targetPos, innerId) {
    var display = $EntityType.ITEM_DISPLAY.create(level, $SpawnReason.COMMAND)
    if (display == null) return null
    var d = targetPos.subtract(pos)
    var horiz = Math.sqrt(d.x() * d.x() + d.z() * d.z())
    var yaw = Math.atan2(-d.x(), d.z()) * 180.0 / Math.PI
    var pitch = Math.atan2(-d.y(), Math.max(0.001, horiz)) * 180.0 / Math.PI
    try {
      display.mergeNbt($TagParser.parseCompoundFully(
        '{item:{id:"' + innerId + '",count:1},item_display:"fixed",' +
        'Rotation:[' + yaw + 'f,' + pitch + 'f],billboard:"fixed",brightness:{block:15,sky:15},' +
        'transformation:' + transformationNbt(0.15, 0) + '}'
      ))
      display.setPos(pos.x(), pos.y(), pos.z())
      display.addTag(DISPLAY_MARKER)
      if (!level.addFreshEntity(display)) {
        display.discard()
        return null
      }
      return display
    } catch (e) {
      try { display.discard() } catch (e2) { }
      return null
    }
  }

  function animateCircle(display, scale, rollDeg, ticks) {
    if (display == null || display.isRemoved()) return
    try {
      display.mergeNbt($TagParser.parseCompoundFully(
        '{interpolation_duration:' + ticks + ',start_interpolation:0,' +
        'transformation:' + transformationNbt(scale, rollDeg) + '}'
      ))
    } catch (e) { }
  }

  function startOverloadBarrage(shooter, level, target, halfExtMult) {
    var now = getServerTick(level)
    var mid = targetMidpoint(target)
    var colors = beamColors()
    var innerId = beamInnerItem()
    var nodes = []
    var i
    var spawnTick
    for (i = 0; i < 10; i++) {
      spawnTick = now + Math.floor(i * 1.5)
      nodes.push({
        index: i,
        pos: sampleCirclePos(level, mid, i),
        color: colors[i % colors.length],
        innerId: innerId,
        spawnTick: spawnTick,
        fireTick: spawnTick + 7,
        hardExpire: spawnTick + 42,
        display: null,
        spawned: false,
        expanded: false,
        fired: false,
        shrunk: false,
        done: false
      })
    }
    OVERLOAD_BARRAGES.push({
      shooter: shooter,
      level: level,
      target: target,
      lastTargetPos: mid,
      halfExtMult: halfExtMult,
      nodes: nodes
    })
  }

  function discardNode(node) {
    if (node.display != null) {
      try { node.display.discard() } catch (e) { }
      node.display = null
    }
    node.done = true
  }

  function clearBarrage(barrage) {
    var i
    for (i = 0; i < barrage.nodes.length; i++) {
      discardNode(barrage.nodes[i])
    }
  }

  function findNextBarrageTarget(shooter, level, center, radius) {
    if (shooter == null || level == null || center == null) return null
    var r2 = radius * radius
    var nearby = level.getEntitiesOfClass($LivingEntity, new $AABB(center, center).inflate(radius))
    var best = null
    var bestD2 = r2 + 1.0
    var i
    var cand
    var d2
    for (i = 0; i < nearby.size(); i++) {
      cand = nearby.get(i)
      if (!canHostileTarget(shooter, level, cand)) continue
      d2 = targetMidpoint(cand)[POINT_DIST_SQR](center)
      if (d2 <= r2 && d2 < bestD2) {
        best = cand
        bestD2 = d2
      }
    }
    return best
  }

  function applyBarrageDebuff(target) {
    if (target == null || !target.isAlive() || target.isRemoved() || target instanceof $Player) return
    var pool = isBoss(target) ? BARRAGE_BOSS_DEBUFFS : BARRAGE_DEBUFFS
    var picked = pool[Math.floor(Math.random() * pool.length)]
    var existing = null
    try { existing = target.getEffect(picked.effect) } catch (e) { }
    var curDur = existing != null ? Math.max(0, Number(existing.getDuration())) : 0
    var curAmp = existing != null ? Number(existing.getAmplifier()) : picked.amp
    var newDur = Math.min(picked.maxTicks, curDur + picked.addTicks)
    var newAmp = Math.max(curAmp, picked.amp)
    try {
      target.addEffect(new $MobEffectInstance(picked.effect, newDur, newAmp, false, true))
    } catch (e2) { }
  }

  function advanceBarrage(barrage, tick) {
    var level = barrage.level
    var target = barrage.target
    var targetAlive = target != null && target.isAlive() && !target.isRemoved() && target.level === level
    if (!targetAlive) {
      var nextTarget = findNextBarrageTarget(barrage.shooter, level, barrage.lastTargetPos, 10.0)
      if (nextTarget != null) {
        barrage.target = nextTarget
        target = nextTarget
        targetAlive = true
      }
    }
    if (targetAlive) barrage.lastTargetPos = targetMidpoint(target)
    var aimPos = barrage.lastTargetPos
    var allDone = true
    var i
    var node
    var bp
    var retarget
    for (i = 0; i < barrage.nodes.length; i++) {
      node = barrage.nodes[i]
      if (node.done) continue
      if (tick >= node.hardExpire) {
        discardNode(node)
        continue
      }
      if (!node.spawned) {
        if (tick >= node.spawnTick) {
          bp = new $BlockPos(Math.floor(node.pos.x()), Math.floor(node.pos.y()), Math.floor(node.pos.z()))
          if (!level.isLoaded(bp)) {
            node.done = true
            continue
          }
          node.display = spawnCircleDisplay(level, node.pos, aimPos, node.innerId)
          node.spawned = true
          if (node.display == null) {
            node.done = true
            continue
          }
          spawnBarrageNodeVfx(level, node.pos, aimPos, node.color)
        }
        allDone = false
        continue
      }
      if (node.display == null || node.display.isRemoved()) {
        node.done = true
        continue
      }
      if (!node.expanded && tick >= node.spawnTick + 1) {
        animateCircle(node.display, 1.1, 180.0, 6)
        node.expanded = true
      }
      if (!node.fired && tick >= node.fireTick) {
        node.fired = true
        targetAlive = target != null && target.isAlive() && !target.isRemoved() && target.level === level
        if (!targetAlive) {
          retarget = findNextBarrageTarget(barrage.shooter, level, barrage.lastTargetPos, 10.0)
          if (retarget != null) {
            barrage.target = retarget
            target = retarget
            targetAlive = true
            barrage.lastTargetPos = targetMidpoint(target)
            aimPos = barrage.lastTargetPos
          }
        }
        try {
          if (targetAlive) {
            CuriosUtils.spawnEntityBeam(node.display, target, node.color, 0.22, 12, {
              coreColor: 0xFFFFFF,
              fadeInTicks: 1,
              fadeOutTicks: 7
            })
          } else {
            CuriosUtils.spawnBeam(level, node.pos, aimPos, node.color, 0.22, 12, {
              coreColor: 0xFFFFFF,
              fadeInTicks: 1,
              fadeOutTicks: 7
            })
          }
        } catch (eBeam) { }
        if (node.index % 2 === 0) {
          playSound(level, node.pos, $Sounds.AMETHYST_BLOCK_CHIME, 0.45, 1.1 + node.index * 0.08)
        }
        if (targetAlive && !(target instanceof $Player) && barrage.shooter.isAlive()) {
          dealBonusSegments(level, barrage.shooter, target, 42.0, 42.0, barrage.halfExtMult)
          if (target.isAlive()) applyBarrageDebuff(target)
        }
      }
      if (node.fired && !node.shrunk && tick >= node.fireTick + 1) {
        animateCircle(node.display, 0.01, 240.0, 4)
        node.shrunk = true
      }
      if (node.fired && tick >= node.fireTick + 5) {
        discardNode(node)
        continue
      }
      allDone = false
    }
    return !allDone
  }

  // ---- 过载命中后的优雅 3D 虹光曲线穿刺 ----

  function sampleRainbowColor(phase) {
    var colors = beamColors()
    var len = colors.length
    if (len <= 0) return 0x4de6ff
    var wrapped = phase % len
    if (wrapped < 0) wrapped += len
    var idx0 = Math.floor(wrapped) % len
    var idx1 = (idx0 + 1) % len
    var frac = wrapped - Math.floor(wrapped)
    var c0 = colors[idx0]
    var c1 = colors[idx1]
    var r0 = (c0 >> 16) & 255
    var g0 = (c0 >> 8) & 255
    var b0 = c0 & 255
    var r1 = (c1 >> 16) & 255
    var g1 = (c1 >> 8) & 255
    var b1 = c1 & 255
    var r = Math.round(r0 + (r1 - r0) * frac)
    var g = Math.round(g0 + (g1 - g0) * frac)
    var b = Math.round(b0 + (b1 - b0) * frac)
    return (r << 16) | (g << 8) | b
  }

  function safeNormalize(v, fallback) {
    if (v == null || v.lengthSqr() < 1e-8) return fallback
    return v.normalize()
  }

  function rotateDirToward(curDir, targetDir, maxAngle) {
    var dot = Math.max(-1.0, Math.min(1.0, curDir.dot(targetDir)))
    var angle = Math.acos(dot)
    if (angle <= maxAngle) return targetDir
    if (angle < 1e-4) return curDir
    var ref
    var tangent
    if (dot < -0.999) {
      ref = Math.abs(curDir.y()) > 0.9 ? new $Vec3(1, 0, 0) : new $Vec3(0, 1, 0)
      tangent = safeNormalize(curDir.cross(ref), new $Vec3(1, 0, 0))
    } else {
      tangent = safeNormalize(targetDir.subtract(curDir.scale(dot)), curDir)
    }
    return safeNormalize(curDir.scale(Math.cos(maxAngle)).add(tangent.scale(Math.sin(maxAngle))), curDir)
  }

  function pickCurveTarget(ribbon, pos, dir, tick) {
    var level = ribbon.level
    var r2 = CURVE_SEARCH_RADIUS * CURVE_SEARCH_RADIUS
    var nearby = level.getEntitiesOfClass($LivingEntity, new $AABB(pos, pos).inflate(CURVE_SEARCH_RADIUS))
    var hasAnyHostile = false
    var best = null
    var bestCount = 2147483647
    var bestScore = 1e12
    var i
    var cand
    var mid
    var toCand
    var d2
    var cid
    var lastHit
    var count
    var toNorm
    var score
    for (i = 0; i < nearby.size(); i++) {
      cand = nearby.get(i)
      if (!canHostileTarget(ribbon.shooter, level, cand)) continue
      mid = targetMidpoint(cand)
      d2 = mid[POINT_DIST_SQR](pos)
      if (d2 > r2) continue
      hasAnyHostile = true
      cid = cand.getId()
      lastHit = ribbon.recentHitTick.get(cid)
      if (lastHit !== undefined && tick - lastHit < CURVE_REHIT_CD) continue
      count = ribbon.hitCounts.get(cid) || 0
      toCand = mid.subtract(pos)
      toNorm = safeNormalize(toCand, dir)
      score = Math.sqrt(d2) - dir.dot(toNorm) * 3.5
      if (count < bestCount || (count === bestCount && score < bestScore)) {
        best = cand
        bestCount = count
        bestScore = score
      }
    }
    return { target: best, hasAnyHostile: hasAnyHostile }
  }

  function startCurveRibbon(shooter, level, startPos, initDir, initialHitIds, halfExtMult) {
    if (shooter == null || level == null || startPos == null || initDir == null) return
    var now = getServerTick(level)
    var launchDir = safeNormalize(initDir, new $Vec3(0, 0, 1))
    var r2 = CURVE_SEARCH_RADIUS * CURVE_SEARCH_RADIUS
    var nearby = level.getEntitiesOfClass($LivingEntity, new $AABB(startPos, startPos).inflate(CURVE_SEARCH_RADIUS))
    var firstTarget = null
    var bestScore = 1e12
    var i
    var cand
    var cid
    var mid
    var d2
    var toNorm
    var score
    for (i = 0; i < nearby.size(); i++) {
      cand = nearby.get(i)
      if (!canHostileTarget(shooter, level, cand)) continue
      cid = cand.getId()
      if (initialHitIds != null && initialHitIds.has(cid)) continue
      mid = targetMidpoint(cand)
      d2 = mid[POINT_DIST_SQR](startPos)
      if (d2 > r2) continue
      toNorm = safeNormalize(mid.subtract(startPos), launchDir)
      score = Math.sqrt(d2) - launchDir.dot(toNorm) * 3.5
      if (score < bestScore) {
        bestScore = score
        firstTarget = cand
      }
    }
    // 附近无其他敌对生物时不触发曲线光带
    if (firstTarget == null) return

    var hitCounts = new Map()
    var recentHitTick = new Map()
    if (initialHitIds != null) {
      initialHitIds.forEach(function (id) {
        hitCounts.set(id, 1)
        recentHitTick.set(id, now)
      })
    }

    if (CURVE_RIBBONS.length >= CURVE_MAX_ACTIVE) {
      CURVE_RIBBONS.shift()
    }
    CURVE_RIBBONS.push({
      shooter: shooter,
      level: level,
      pos: startPos,
      dir: launchDir,
      target: firstTarget,
      hitCounts: hitCounts,
      recentHitTick: recentHitTick,
      halfExtMult: halfExtMult,
      expireTick: now + CURVE_MAX_TICKS,
      age: 0,
      combo: 0,
      overshootSubsteps: 3,
      chaseTicks: 0,
      emptyTicks: 0,
      swirlSign: Math.random() < 0.5 ? 1.0 : -1.0,
      phase: Math.random() * 7.0
    })
  }

  function advanceCurveRibbon(ribbon, tick) {
    if (ribbon == null || tick >= ribbon.expireTick) return false
    var shooter = ribbon.shooter
    var level = ribbon.level
    if (shooter == null || level == null || !shooter.isAlive() || shooter.hasDisconnected() || shooter.level !== level) {
      return false
    }
    var curBp = new $BlockPos(Math.floor(ribbon.pos.x()), Math.floor(ribbon.pos.y()), Math.floor(ribbon.pos.z()))
    if (!level.isLoaded(curBp)) return false

    var stepLen = CURVE_SPEED * 0.5
    var tickHadTarget = false
    var tickHasAnyHostile = false
    var sub
    var pos
    var dir
    var upRef
    var side
    var ortho
    var desiredDir
    var tgt
    var tgtId
    var tgtLastHit
    var targetValid
    var picked
    var aim
    var toTarget
    var dist
    var toDir
    var swirlWeight
    var offset
    var belowBp
    var maxTurn
    var nextPos
    var segStart
    var nearby
    var k
    var cand
    var cid
    var candLastHit
    var hitOpt
    var prevCount
    var hitMid
    var pIdx

    for (sub = 0; sub < 2; sub++) {
      pos = ribbon.pos
      dir = ribbon.dir
      upRef = Math.abs(dir.y()) > 0.9 ? new $Vec3(1, 0, 0) : new $Vec3(0, 1, 0)
      side = safeNormalize(dir.cross(upRef), new $Vec3(1, 0, 0))
      ortho = safeNormalize(side.cross(dir), new $Vec3(0, 1, 0))

      if (ribbon.overshootSubsteps > 0) {
        ribbon.overshootSubsteps -= 1
        tickHadTarget = true
        desiredDir = safeNormalize(dir.add(side.scale(0.22 * ribbon.swirlSign)).add(ortho.scale(0.16)), dir)
        dir = rotateDirToward(dir, desiredDir, 0.18)
      } else {
        tgt = ribbon.target
        targetValid = false
        if (tgt != null && canHostileTarget(shooter, level, tgt)) {
          tgtId = tgt.getId()
          tgtLastHit = ribbon.recentHitTick.get(tgtId)
          if (tgtLastHit === undefined || tick - tgtLastHit >= CURVE_REHIT_CD) {
            targetValid = true
          }
        }
        if (!targetValid) {
          picked = pickCurveTarget(ribbon, pos, dir, tick)
          ribbon.chaseTicks = 0
          if (picked.target != null) {
            ribbon.target = picked.target
            ribbon.emptyTicks = 0
            tgt = picked.target
            targetValid = true
          } else {
            ribbon.target = null
            if (picked.hasAnyHostile) {
              tickHasAnyHostile = true
              desiredDir = safeNormalize(dir.add(side.scale(0.32 * ribbon.swirlSign)).add(ortho.scale(0.08)), dir)
              dir = rotateDirToward(dir, desiredDir, 0.22)
            } else {
              desiredDir = safeNormalize(dir.add(0, 0.35, 0), dir)
              dir = rotateDirToward(dir, desiredDir, 0.20)
            }
          }
        }
        if (targetValid && tgt != null) {
          tickHadTarget = true
          aim = targetMidpoint(tgt)
          toTarget = aim.subtract(pos)
          dist = toTarget.length()
          toDir = safeNormalize(toTarget, dir)
          desiredDir = toDir
          if (dist > 2.2) {
            swirlWeight = Math.min(1.0, (dist - 2.2) / 5.5) * 0.42
            offset = side.scale(Math.sin(ribbon.age * 0.16) * ribbon.swirlSign * swirlWeight).add(ortho.scale(0.18 * swirlWeight))
            desiredDir = safeNormalize(toDir.add(offset), toDir)
          }
          belowBp = new $BlockPos(Math.floor(pos.x()), Math.floor(pos.y() - 0.9), Math.floor(pos.z()))
          try {
            if (level.isLoaded(belowBp) && !level.getBlockState(belowBp).isAir() && toDir.y() > -0.45) {
              desiredDir = safeNormalize(desiredDir.add(0, 0.25, 0), desiredDir)
            }
          } catch (eGnd) { }
          maxTurn = (dist < 3.5 || ribbon.chaseTicks > 18) ? 0.52 : 0.21
          dir = rotateDirToward(dir, desiredDir, maxTurn)
          ribbon.chaseTicks += 1
        }
      }

      ribbon.dir = dir
      nextPos = pos.add(dir.scale(stepLen))
      segStart = pos.subtract(dir.scale(0.06))
      try {
        CuriosUtils.spawnBeam(level, segStart, nextPos, sampleRainbowColor(ribbon.phase + ribbon.age * 0.14), 0.22, 18, {
          coreColor: 0xFFFFFF,
          fadeInTicks: 1,
          fadeOutTicks: 14
        })
      } catch (eBeam) { }

      nearby = level.getEntitiesOfClass($LivingEntity, new $AABB(pos, nextPos).inflate(0.65))
      for (k = 0; k < nearby.size(); k++) {
        cand = nearby.get(k)
        if (!canHostileTarget(shooter, level, cand)) continue
        cid = cand.getId()
        candLastHit = ribbon.recentHitTick.get(cid)
        if (candLastHit !== undefined && tick - candLastHit < CURVE_REHIT_CD) continue
        hitOpt = cand.getBoundingBox().inflate(0.55).clip(pos, nextPos)
        if (!hitOpt.isPresent() && targetMidpoint(cand)[POINT_DIST_SQR](nextPos) > 1.15) continue

        dealBonusSegments(level, shooter, cand, CURVE_COLD, CURVE_RADIANT, ribbon.halfExtMult)
        if (cand.isAlive()) {
          try {
            cand.setTicksFrozen(Math.min(2147483647, Math.max(0, cand.getTicksFrozen()) + 50))
          } catch (eFrz) { }
          applyBarrageDebuff(cand)
          applyRainbowMark(shooter, level, cand, tick, false)
        }
        prevCount = ribbon.hitCounts.get(cid) || 0
        ribbon.hitCounts.set(cid, prevCount + 1)
        ribbon.recentHitTick.set(cid, tick)
        ribbon.combo += 1

        hitMid = targetMidpoint(cand)
        for (pIdx = 0; pIdx < 4; pIdx++) {
          level.sendParticles($ParticleTypes.END_ROD, hitMid.x(), hitMid.y(), hitMid.z(), 0,
            (Math.random() - 0.5) * 0.26, (Math.random() - 0.2) * 0.24, (Math.random() - 0.5) * 0.26, 1.0)
        }
        level.sendParticles($ParticleTypes.SNOWFLAKE, hitMid.x(), hitMid.y(), hitMid.z(), 3, 0.25, 0.25, 0.25, 0.04)
        playSound(level, hitMid, $Sounds.AMETHYST_BLOCK_CHIME, 0.55, Math.min(2.0, 1.2 + ribbon.combo * 0.06))

        if (ribbon.target != null && cid === ribbon.target.getId()) {
          ribbon.target = null
          ribbon.chaseTicks = 0
          ribbon.swirlSign = -ribbon.swirlSign
          ribbon.overshootSubsteps = 3
        }
      }

      ribbon.pos = nextPos
      ribbon.age += 1
    }

    if (tick % 2 === 0) {
      level.sendParticles($ParticleTypes.END_ROD, ribbon.pos.x(), ribbon.pos.y(), ribbon.pos.z(), 0, 0, 0.02, 0, 0.0)
    } else {
      level.sendParticles($ParticleTypes.SNOWFLAKE, ribbon.pos.x(), ribbon.pos.y(), ribbon.pos.z(), 1, 0.04, 0.04, 0.04, 0.0)
    }

    if (!tickHadTarget) {
      ribbon.emptyTicks += 1
      if (tickHasAnyHostile) {
        if (ribbon.emptyTicks > 20) return false
      } else {
        if (ribbon.emptyTicks > 4) return false
      }
    }
    return true
  }

  // ---- 弓 releaseUsing 统一入口 ----

  function handleReleaseUsing(tier, stack, level, entity, timeLeft) {
    var cfg = TIER_CFG[tier]
    if (!cfg || !(entity instanceof $Player)) return false
    var useTicks = DEFAULT_USE_DURATION - timeLeft
    if (useTicks < cfg.minDraw) return false

    if (level.isClientSide()) {
      // 客户端仅阻止回退父类 BowItem 生成幽灵箭
      return true
    }
    if (!(entity instanceof $ServerPlayer)) return false
    var hand = entity.getUsedItemHand()
    var effectiveFullDraw = getEffectiveFullDraw(tier, level, stack)
    if (tier === 3 && useTicks >= effectiveFullDraw) {
      return fireT3Ray(cfg, entity, level, stack, hand, useTicks, effectiveFullDraw)
    }
    if (tier === 2 && useTicks >= effectiveFullDraw) {
      return fireT2Ray(cfg, entity, level, stack, hand, useTicks, effectiveFullDraw)
    }
    return fireFrostArrow(tier, cfg, entity, level, stack, hand, useTicks, effectiveFullDraw)
  }

  // ---- 物品注册（真实 BowItem 子类）----

  function makeBowProperties(id, cfg) {
    var key = $ResourceKey.create($Registries.ITEM, $Identifier.parse(id))
    var props = new $ItemProperties()
      .setId(key)
      .stacksTo(1)
      .durability(cfg.durability)
      .enchantable(cfg.enchantability)
      .rarity(cfg.rarity)
    if (cfg.fireResistant) props.fireResistant()
    return props
  }

  function registerBow(event, tier) {
    var cfg = TIER_CFG[tier]
    event.createCustom(cfg.id, function () {
      var props = makeBowProperties(cfg.id, cfg)
      return new JavaAdapter($BowItem, {
        getUseDuration: function () {
          return DEFAULT_USE_DURATION
        },
        use: function (level, player, hand) {
          var stack = player.getItemInHand(hand)
          if (tier === 1) {
            if (!player.hasInfiniteMaterials() && player.getProjectile(stack).isEmpty()) {
              return $InteractionResult.FAIL
            }
          } else if (tier === 2) {
            if (!player.hasInfiniteMaterials() && player.getProjectile(stack).isEmpty() && !hasMana(stack, player, cfg.manaCost)) {
              return $InteractionResult.FAIL
            }
          }
          // T3 无魔力也可拉弓触发穿刺段
          player.startUsingItem(hand)
          return $InteractionResult.CONSUME
        },
        releaseUsing: function (stack, level, entity, timeLeft) {
          return handleReleaseUsing(tier, stack, level, entity, timeLeft)
        }
      }, props)
    })
  }

  StartupEvents.registry('sound_event', function (event) {
    event.create('prismwing:frost_bow_overload_release')
  })

  StartupEvents.registry('item', function (event) {
    registerBow(event, 1)
    registerBow(event, 2)
    registerBow(event, 3)
    console.info('[PrismWing] 已注册三阶霜虹弓 t1/t2/t3')
  })

  function addBowsToTab(event) {
    try { event.add(BOW_IDS[1]) } catch (e) { }
    try { event.add(BOW_IDS[2]) } catch (e2) { }
    try { event.add(BOW_IDS[3]) } catch (e3) { }
  }

  try { StartupEvents.modifyCreativeTab('minecraft:combat', addBowsToTab) } catch (eTab2) { }

  // ---- 事件监听：三段防膨胀结算 ----

  function findArrowCtx(source) {
    if (source == null) return null
    var direct = null
    try { direct = source.getImmediate() } catch (e) { }
    if (!(direct instanceof $AbstractArrow)) return null
    return TRACKED_ARROWS.get(String(direct.getUuid())) || null
  }

  function registerNeoEvent(priority, className, handler) {
    NativeEvents.onEvent(priority, Java.loadClass(className), handler)
  }

  registerNeoEvent($Priority.HIGHEST, 'net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', function (event) {
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    if (ACTIVE_PIERCE_CTX != null && ACTIVE_BONUS_SEG == null) {
      event.setAmount(ACTIVE_PIERCE_CTX.pierceBase)
      return
    }
    if (ACTIVE_BONUS_SEG != null) return
    var arrowCtx = findArrowCtx(event.getSource())
    if (arrowCtx == null) return
    if (target === arrowCtx.shooter) return
    event.setAmount(arrowCtx.pierceBase)
    PENDING_PIERCE.set(target.getId(), {
      arrowKey: String(arrowCtx.arrow.getUuid()),
      recordedAt: getServerTick(target.level),
      tier: arrowCtx.tier,
      shooter: arrowCtx.shooter,
      level: arrowCtx.level,
      allowElemental: arrowCtx.allowElemental,
      pierceBase: arrowCtx.pierceBase,
      coldBase: arrowCtx.coldBase,
      radiantBase: arrowCtx.radiantBase,
      flameLevel: arrowCtx.flameLevel,
      punchLevel: arrowCtx.punchLevel,
      lookDir: arrowCtx.lookDir,
      chargeScale: arrowCtx.chargeScale,
      isT3Ray: false,
      incomingExtMult: 1.0,
      preArmorAmount: 0,
      preExtMult: 1.0,
      halfExtMult: 1.0
    })
  })

  // 霜蚀易伤：受到寒冷/魔法伤害 +12%（不叠加）
  registerNeoEvent($Priority.LOW, 'net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', function (event) {
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity) || target.level.isClientSide()) return
    if (!isColdOrMagicSource(event.getSource())) return
    var tid = String(target.getUuid())
    var until = FROST_EROSION.get(tid)
    if (until === undefined) return
    var now = getServerTick(target.level)
    if (now >= until) {
      FROST_EROSION.delete(tid)
      return
    }
    event.setAmount(event.getAmount() * 1.12)
  })

  registerNeoEvent($Priority.LOWEST, 'net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', function (event) {
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    if (ACTIVE_PIERCE_CTX != null && ACTIVE_BONUS_SEG == null) {
      ACTIVE_PIERCE_CTX.incomingExtMult = ACTIVE_PIERCE_CTX.pierceBase > 0
        ? Math.max(0, event.getAmount() / ACTIVE_PIERCE_CTX.pierceBase) : 1.0
      return
    }
    if (ACTIVE_BONUS_SEG != null) return
    var pCtx = PENDING_PIERCE.get(target.getId())
    if (pCtx && pCtx.pierceBase > 0) {
      pCtx.incomingExtMult = Math.max(0, event.getAmount() / pCtx.pierceBase)
    }
  })

  registerNeoEvent($Priority.HIGHEST, 'net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Pre', function (event) {
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    if (ACTIVE_BONUS_SEG != null) {
      ACTIVE_BONUS_SEG.afterDefenses = event.getNewDamage()
      return
    }
    if (ACTIVE_PIERCE_CTX != null) {
      ACTIVE_PIERCE_CTX.preArmorAmount = event.getNewDamage()
      return
    }
    var pCtx = PENDING_PIERCE.get(target.getId())
    if (pCtx) pCtx.preArmorAmount = event.getNewDamage()
  })

  registerNeoEvent($Priority.LOWEST, 'net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Pre', function (event) {
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    if (ACTIVE_BONUS_SEG != null) {
      var baseAfter = ACTIVE_BONUS_SEG.afterDefenses
      if (baseAfter > 0) {
        var curDmg = event.getNewDamage()
        if (curDmg >= baseAfter) {
          event.setNewDamage(baseAfter * ACTIVE_BONUS_SEG.targetHalfMult)
        } else {
          event.setNewDamage(curDmg * ACTIVE_BONUS_SEG.targetHalfMult)
        }
      }
      return
    }
    var ctx = ACTIVE_PIERCE_CTX != null ? ACTIVE_PIERCE_CTX : PENDING_PIERCE.get(target.getId())
    if (ctx) {
      ctx.preExtMult = ctx.preArmorAmount > 0 ? Math.max(0, event.getNewDamage() / ctx.preArmorAmount) : 1.0
      var totalExt = ctx.incomingExtMult * ctx.preExtMult
      var prismMult = getPrismProjectileMult(ctx.shooter)
      if (prismMult > 1.0) {
        var otherExt
        if (ctx.preExtMult < prismMult * 0.95) {
          event.setNewDamage(event.getNewDamage() * prismMult)
          otherExt = totalExt
        } else {
          otherExt = Math.max(0.1, totalExt / prismMult)
        }
        ctx.halfExtMult = prismMult * Math.max(0.1, 1.0 + (otherExt - 1.0) * 0.5)
      } else {
        ctx.halfExtMult = Math.max(0.1, 1.0 + (totalExt - 1.0) * 0.5)
      }
    }
  })

  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post', function (event) {
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity) || ACTIVE_BONUS_SEG != null || ACTIVE_PIERCE_CTX != null) return
    var id = target.getId()
    var pCtx = PENDING_PIERCE.get(id)
    if (!pCtx) return
    var src = event.getSource()
    var direct = null
    try { if (src != null) direct = src.getImmediate() } catch (eImm) { }
    // 校验本次受伤来源箭矢与 PENDING_PIERCE 记录一致，防止跨事件过期串伤
    if (!(direct instanceof $AbstractArrow) || String(direct.getUuid()) !== pCtx.arrowKey) return
    PENDING_PIERCE.delete(id)
    TRACKED_ARROWS.delete(pCtx.arrowKey)
    finishThreeStageAfterPierce(pCtx, target, getServerTick(target.level))
    if (pCtx.tier === 2 && pCtx.chargeScale >= 0.8) {
      spawnT2HitVfx(target.level, target)
    }
  })

  // ---- 事件监听：弹道重力维持、背部光翼、十阵齐射、定期清理 ----

  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.tick.ServerTickEvent$Post', function (event) {
    var server = event.getServer()
    var tick = server.getTickCount()

    // 1. 追踪箭矢低重力与粒子拖尾
    try {
      if (TRACKED_ARROWS.size > 0) {
        TRACKED_ARROWS.forEach(function (st, key) {
          var arrow = st.arrow
          if (arrow == null || arrow.isRemoved() || !arrow.isAlive() || tick - st.spawnedAt > 200) {
            TRACKED_ARROWS.delete(key)
            return
          }
          var dm = arrow.getDeltaMovement()
          if (arrow.onGround() || (arrow.tickCount > 0 && dm.lengthSqr() < 1e-4)) {
            TRACKED_ARROWS.delete(key)
            return
          }
          // T1/T2/T3 均已设 setNoGravity(true)，客户端与服务端统一按 0 重力直线飞行，避免位置闪烁
          if (arrow.tickCount % 2 === 0) {
            st.level.sendParticles($ParticleTypes.SNOWFLAKE, arrow.getX(), arrow.getY(), arrow.getZ(), 1, 0.02, 0.02, 0.02, 0.0)
            if (st.tier >= 2) {
              st.level.sendParticles($ParticleTypes.END_ROD, arrow.getX(), arrow.getY(), arrow.getZ(), 0, 0, 0, 0, 0.0)
            }
          }
        })
      }
    } catch (eArr) {
      if (!TICK_ERROR_LOGGED) {
        TICK_ERROR_LOGGED = true
        console.error('[PrismWing][FrostBow] tick 异常: ' + eArr)
      }
    }

    // 2. III 阶 4.5s 过载背部双源末地烛光翼
    try {
      updateOverloadWings(server, tick)
    } catch (eWing) {
      if (!TICK_ERROR_LOGGED) {
        TICK_ERROR_LOGGED = true
        console.error('[PrismWing][FrostBow] tick 异常: ' + eWing)
      }
    }

    // 3. 十阵差速法阵齐射推进
    var i
    for (i = OVERLOAD_BARRAGES.length - 1; i >= 0; i--) {
      try {
        if (advanceBarrage(OVERLOAD_BARRAGES[i], tick)) continue
      } catch (eBar) {
        console.error('[PrismWing][FrostBow] 十阵齐射异常中止: ' + eBar)
      }
      clearBarrage(OVERLOAD_BARRAGES[i])
      OVERLOAD_BARRAGES.splice(i, 1)
    }

    // 3.5 虹光曲线穿刺光带推进
    var ci
    for (ci = CURVE_RIBBONS.length - 1; ci >= 0; ci--) {
      try {
        if (advanceCurveRibbon(CURVE_RIBBONS[ci], tick)) continue
      } catch (eCrv) {
        console.error('[PrismWing][FrostBow] 虹光曲线穿刺异常中止: ' + eCrv)
      }
      CURVE_RIBBONS.splice(ci, 1)
    }

    // 4. 每 40 tick 清理过期状态并按需同步手持霜虹弓玩家
    if (tick % 40 === 0) {
      try {
        PENDING_PIERCE.forEach(function (entry, k) {
          if (entry == null || tick - (entry.recordedAt || 0) > 20) {
            PENDING_PIERCE.delete(k)
          }
        })
        CONTROL_CD.forEach(function (until, k) {
          if (tick >= until) CONTROL_CD.delete(k)
        })
        FROST_EROSION.forEach(function (until, k) {
          if (tick >= until) FROST_EROSION.delete(k)
        })
        RAINBOW_MARKS.forEach(function (entry, k) {
          if (tick >= entry.until || entry.target == null || entry.target.isRemoved() || !entry.target.isAlive()) {
            RAINBOW_MARKS.delete(k)
          }
        })
        var plist = server.getPlayerList().getPlayers()
        var p
        var j
        for (j = 0; j < plist.size(); j++) {
          p = plist.get(j)
          if (bowTierOf(p.getMainHandItem()) > 0 || bowTierOf(p.getOffhandItem()) > 0) {
            syncBowClientState(p)
          }
        }
      } catch (eSync) {
        if (!TICK_ERROR_LOGGED) {
          TICK_ERROR_LOGGED = true
          console.error('[PrismWing][FrostBow] tick 异常: ' + eSync)
        }
      }
    }
  })

  function cleanupAll(level) {
    var i
    for (i = OVERLOAD_BARRAGES.length - 1; i >= 0; i--) {
      if (level != null && OVERLOAD_BARRAGES[i].level !== level) continue
      clearBarrage(OVERLOAD_BARRAGES[i])
      OVERLOAD_BARRAGES.splice(i, 1)
    }
    var ci
    for (ci = CURVE_RIBBONS.length - 1; ci >= 0; ci--) {
      if (level != null && CURVE_RIBBONS[ci].level !== level) continue
      CURVE_RIBBONS.splice(ci, 1)
    }
    if (level == null) {
      TRACKED_ARROWS.clear()
      PENDING_PIERCE.clear()
      CONTROL_CD.clear()
      FROST_EROSION.clear()
      WING_ACTIVE.clear()
      T2_CHARGE_ACTIVE.clear()
      RAINBOW_MARKS.clear()
      OVERLOAD_READY.clear()
    } else {
      TRACKED_ARROWS.forEach(function (st, k) {
        if (st.level === level) TRACKED_ARROWS.delete(k)
      })
      RAINBOW_MARKS.forEach(function (entry, k) {
        if (entry.level === level) RAINBOW_MARKS.delete(k)
      })
      PENDING_PIERCE.forEach(function (entry, k) {
        if (entry.level === level) PENDING_PIERCE.delete(k)
      })
      T2_CHARGE_ACTIVE.forEach(function (entry, k) {
        if (entry.level === level) {
          removeT2ChargeVfx(entry.level, k)
          T2_CHARGE_ACTIVE.delete(k)
        }
      })
    }
  }

  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedInEvent', function (event) {
    var pl = event.getEntity()
    if (pl instanceof $ServerPlayer) syncBowClientState(pl)
  })
  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerRespawnEvent', function (event) {
    var pl = event.getEntity()
    if (pl instanceof $ServerPlayer) syncBowClientState(pl)
  })
  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent', function (event) {
    var pl = event.getEntity()
    if (pl == null) return
    var uid = String(pl.getUuid())
    var ws = WING_ACTIVE.get(uid)
    if (ws) removeOverloadChargeVfx(ws.level, uid)
    WING_ACTIVE.delete(uid)
    var t2s = T2_CHARGE_ACTIVE.get(uid)
    if (t2s) removeT2ChargeVfx(t2s.level, uid)
    T2_CHARGE_ACTIVE.delete(uid)
    RAINBOW_MARKS.delete(uid)
    OVERLOAD_READY.delete(uid)
  })
  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.server.ServerStoppingEvent', function () {
    cleanupAll(null)
  })
  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.level.LevelEvent$Unload', function (event) {
    if (!event.getLevel().isClientSide()) cleanupAll(event.getLevel())
  })
  registerNeoEvent($Priority.NORMAL, 'net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', function (event) {
    if (event.loadedFromDisk() && event.getEntity().entityTags().contains(DISPLAY_MARKER)) {
      event.setCanceled(true)
    }
  })

  // ---- 暴露公共接口（供 prismwing_prismatic_beam.js 与客户端脚本调用）----

  var api = {
    getRainbowMarkTarget: getRainbowMarkTarget,
    setClientState: function (tag, player) {
      if (tag == null) {
        clientState = null
        return
      }
      var recv = 0
      try {
        if (player != null && player.level != null) {
          recv = Number(player.level.getLevelData().getGameTime())
        }
      } catch (e) { }
      clientState = {
        recvTick: recv,
        overloadRem: Number(tag.getIntOr('overloadRem', 0)),
        prismLinked: Boolean(tag.getBooleanOr('prismLinked', false)),
        prismTier: Number(tag.getIntOr('prismTier', 0))
      }
    },
    getClientState: function () {
      return clientState
    }
  }

  try {
    if (typeof global !== 'undefined') {
      global.prismwingFrostBow = api
      if (typeof global.put === 'function') global.put('prismwingFrostBow', api)
    }
  } catch (eGlob) { }
})()
