// 暮色森林三阶成长型功能饰品（tt:）— 核心运行时逻辑
// 遵循 MC 26.1.2 / NeoForge 26.1.2.130 / KubeJS 26.1.2-8.0.8 / Rhino 2101.2.8 / KubeCurios 1.5.0
// 安全承诺：不放置/破坏/替换任何方块，不对其他玩家施加负面或位移，所有 VFX 严格 viewerOnly: true
var ttTwilight = (function () {
  var UUID = Java.loadClass('java.util.UUID')
  var ArrayList = Java.loadClass('java.util.ArrayList')
  var Collections = Java.loadClass('java.util.Collections')
  var CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  var ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  var ExperienceOrb = Java.loadClass('net.minecraft.world.entity.ExperienceOrb')
  var MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  var AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  var DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  var BlockTags = Java.loadClass('net.minecraft.tags.BlockTags')
  var FluidTags = Java.loadClass('net.minecraft.tags.FluidTags')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  var TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var Direction = Java.loadClass('net.minecraft.core.Direction')
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var HeightmapTypes = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  var ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  var ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  var HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var EffectResult = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')

  var ID = {
    T1: 'tt:twilight_firefly_charm',
    T2: 'tt:twilight_wayfarer_compass',
    T3: 'tt:twilight_starlight_lantern'
  }
  var TIER_TO_ID = ['', ID.T1, ID.T2, ID.T3]
  var TF_DIM = 'twilightforest:twilight_forest'
  var SYNC_CHANNEL = 'tt:twilight_sync'

  var MOD_STEP = Identifier.parse('tt:twilight_step_height')
  var MOD_SPEED = Identifier.parse('tt:twilight_move_speed')
  var REMOVE_MOD_SIG = 'removeModifier(net.minecraft.resources.Identifier)'
  var PLAY_SOUND_SIG = 'playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'

  var TAG_C_BOSSES = TagKey.create(Registries.ENTITY_TYPE, Identifier.parse('c:bosses'))
  var TAG_MC_BOSSES = TagKey.create(Registries.ENTITY_TYPE, Identifier.parse('minecraft:bosses'))
  var TAG_TF_BOSSES = TagKey.create(Registries.ENTITY_TYPE, Identifier.parse('twilightforest:bosses'))

  var BEACON_CD = 300        // 15s
  var BEACON_DURATION = 3600 // 3 min (<= CurioVfx.MAX_DURATION_TICKS 6000)
  var BEACON_MAX = 3
  var RADAR_CD = 700         // 35s
  var SURFACE_CD = 3600      // 180s
  var MAX_HIGHLIGHT_BLOCKS = 256
  var MAGNET_RADIUS = 6.0
  var STEALTH_MULT = 0.45

  // 危险方块集合（星辉归表落点禁止）
  var HAZARD_BLOCKS = [
    Blocks.LAVA,
    Blocks.MAGMA_BLOCK,
    Blocks.FIRE,
    Blocks.SOUL_FIRE,
    Blocks.CACTUS,
    Blocks.POWDER_SNOW,
    Blocks.CAMPFIRE,
    Blocks.SOUL_CAMPFIRE,
    Blocks.SWEET_BERRY_BUSH,
    Blocks.WITHER_ROSE,
    Blocks.LAVA_CAULDRON,
    Blocks.POWDER_SNOW_CAULDRON
  ]

  function hasTag(obj, tag) {
    if (obj == null || tag == null) return false
    return Boolean(obj['is(net.minecraft.tags.TagKey)'](tag))
  }

  // 区块截面扫描谓词（跳过不含 TNT 或压力板的 16x16x16 截面）
  var TRAP_PREDICATE = function (state) {
    if (state == null) return false
    var blk = state.getBlock()
    if (blk === Blocks.TNT) return true
    return hasTag(state, BlockTags.PRESSURE_PLATES)
  }

  // 服务端运行时状态（均在登出 / 停服时清理）
  var activeWearers = new Set()      // uuid -> 当前可能佩戴或持有临时状态者
  var nvApplied = new Set()          // uuid -> 本脚本施加了无粒子夜视
  var nvBrightCount = new Map()      // uuid -> 离开暗处后连续明亮检测次数（防抖）
  var stepApplied = new Set()        // uuid -> 本脚本施加了 step_height
  var speedApplied = new Map()       // uuid -> 当前移速修饰符值 (0.10 / 0.20)
  var beaconQueues = new Map()       // uuid -> [{ id, dim, expireAt }]
  var beaconSeq = 0
  var beaconReadyAt = new Map()      // uuid -> tick
  var radarReadyAt = new Map()       // uuid -> tick
  var surfaceReadyAt = new Map()     // uuid -> tick
  var radarTracking = new Map()      // uuid -> { dim, scanId, spawnerId, trapId, bossBoxId, bossLineId, bossEntityId, expireAt, lastDx, lastDy, lastDz }

  var clientState = null

  global.ttTwilightSetClientState = function (tag, player) {
    if (tag == null) {
      clientState = null
      return
    }
    var recv = 0
    try {
      if (player != null && player.level != null) {
        recv = Number(player.level.getLevelData().getGameTime())
      }
    } catch (e) {}
    clientState = {
      recvTick: recv,
      beaconRem: Number(tag.getIntOr('bcRem', 0)),
      radarRem: Number(tag.getIntOr('rdRem', 0)),
      surfaceRem: Number(tag.getIntOr('sfRem', 0))
    }
  }
  try {
    if (typeof global.put === 'function') global.put('ttTwilightSetClientState', global.ttTwilightSetClientState)
  } catch (e) {}

  // ===== 通用工具 =====

  var errCounts = {}
  function logErr(key, msg) {
    var c = (errCounts[key] || 0) + 1
    errCounts[key] = c
    if (c <= 10) console.error('[tt_twilight] ' + msg + ' (#' + c + ')')
  }

  function mapKeys(m) {
    var out = []
    if (m == null) return out
    m.forEach(function (_, k) { out.push(k) })
    return out
  }

  function setValues(s) {
    var out = []
    if (s == null) return out
    s.forEach(function (v) { out.push(v) })
    return out
  }

  function entityUuid(entity) {
    if (entity == null) return ''
    try { if (entity.uuid != null) return String(entity.uuid) } catch (e) {}
    try {
      if (typeof entity.getUUID === 'function') {
        var u = entity.getUUID()
        if (u != null) return String(u.toString())
      }
    } catch (e2) {}
    return ''
  }

  function isServerPlayer(entity) {
    return entity instanceof ServerPlayer && !entity.isSpectator() && !entity.isRemoved()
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
    try {
      var ld = player.level.getLevelData()
      if (ld != null) return Number(ld.getGameTime())
    } catch (e) {}
    return 0
  }

  function dimId(level) {
    if (level == null) return ''
    try { return String(level.dimension().identifier()) } catch (e) {}
    try { return String(level.getDimension()) } catch (e2) {}
    return ''
  }

  function findPlayerByUuid(server, uuidStr) {
    if (server == null || !uuidStr) return null
    try {
      return server.getPlayerList().getPlayer(UUID.fromString(uuidStr))
    } catch (e) {
      return null
    }
  }

  function findLevelByDim(server, dimKey) {
    if (server == null || !dimKey) return null
    try {
      var lk = ResourceKey.create(Registries.DIMENSION, Identifier.parse(dimKey))
      return server.getLevel(lk)
    } catch (e) {
      return null
    }
  }

  function sendActionBar(player, text, color) {
    if (!isServerPlayer(player) || !text) return
    try {
      player.sendOverlayMessage(Component.literal(text).withColor(color || 0xFFFFFF))
    } catch (e) {
      logErr('actionBar', '发送动作栏失败: ' + e)
    }
  }

  function safeSound(name) {
    try { return SoundEvents[name] || null } catch (e) { return null }
  }

  function unwrapSound(s) {
    if (s == null) return null
    return typeof s.value === 'function' ? s.value() : s
  }

  function playSound(level, x, y, z, sound, volume, pitch) {
    var ev = unwrapSound(sound)
    if (ev == null || level == null) return
    try {
      level[PLAY_SOUND_SIG](null, x, y, z, ev, SoundSource.PLAYERS, volume, pitch)
    } catch (e) {}
  }

  function setTransientAttr(entity, attrHolder, modId, amount, op) {
    if (entity == null) return
    var inst = entity.getAttribute(attrHolder)
    if (inst == null) return
    inst.addOrUpdateTransientModifier(new AttributeModifier(modId, amount, op))
  }

  function removeTransientAttr(entity, attrHolder, modId) {
    if (entity == null) return
    var inst = entity.getAttribute(attrHolder)
    if (inst == null) return
    inst[REMOVE_MOD_SIG](modId)
  }

  function removeVfxQuiet(level, id) {
    if (level == null || !id) return
    try { CuriosVfx.remove(level, id) } catch (e) {}
  }

  function getBestTier(player) {
    if (player == null || player.isSpectator() || player.isRemoved()) return 0
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return 0
    var handler = inv.getCurios().get('charm')
    if (handler == null) return 0
    var stacks = handler.getStacks()
    var count = stacks.getSlots()
    var best = 0
    var i
    var stack
    var id
    for (i = 0; i < count; i++) {
      if (!inv.isSlotActive('charm', i)) continue
      stack = stacks.getStackInSlot(i)
      if (stack == null || stack.isEmpty()) continue
      id = CuriosUtils.itemId(stack)
      if (id === ID.T3) return 3
      if (id === ID.T2 && best < 2) best = 2
      else if (id === ID.T1 && best < 1) best = 1
    }
    return best
  }

  function isBossEntity(entity) {
    if (entity == null) return false
    try {
      var holder = entity.getType().builtInRegistryHolder()
      if (hasTag(holder, TAG_TF_BOSSES) || hasTag(holder, TAG_C_BOSSES) || hasTag(holder, TAG_MC_BOSSES)) return true
    } catch (e) {}
    return false
  }

  function isHazardBlock(blk) {
    var i
    for (i = 0; i < HAZARD_BLOCKS.length; i++) {
      if (blk === HAZARD_BLOCKS[i]) return true
    }
    return false
  }

  function isStandingOnIceOrSnow(player) {
    if (player == null || player.level == null) return false
    try {
      if (player.isInPowderSnow || Number(player.getTicksFrozen()) > 0) return true
      var level = player.level
      var bp = player.blockPosition()
      var below = bp.below()
      var stBelow = level.getBlockState(below)
      if (hasTag(stBelow, BlockTags.ICE) || stBelow.getBlock() === Blocks.POWDER_SNOW) return true
      var stAt = level.getBlockState(bp)
      if (stAt.getBlock() === Blocks.POWDER_SNOW) return true
    } catch (e) {}
    return false
  }

  function syncClient(player) {
    if (!isServerPlayer(player)) return
    var now = playerNow(player)
    var uuid = entityUuid(player)
    var tag = new CompoundTag()
    var bc = (beaconReadyAt.get(uuid) || 0) - now
    var rd = (radarReadyAt.get(uuid) || 0) - now
    var sf = (surfaceReadyAt.get(uuid) || 0) - now
    if (bc > 0) tag.putInt('bcRem', Math.min(bc, 72000))
    if (rd > 0) tag.putInt('rdRem', Math.min(rd, 72000))
    if (sf > 0) tag.putInt('sfRem', Math.min(sf, 72000))
    try { player.sendData(SYNC_CHANNEL, tag) } catch (e) {}
  }

  function isSneaking(player) {
    if (player == null) return false
    try { return Boolean(player.isShiftKeyDown()) } catch (e) {}
    try { return Boolean(player.isCrouching()) } catch (e2) {}
    return false
  }

  function getPitchYaw(player) {
    try {
      var rot = player.getRotationVector()
      if (rot != null) return { pitch: Number(rot.x), yaw: Number(rot.y) }
    } catch (e) {}
    return { pitch: 0.0, yaw: 0.0 }
  }

  // ===== 被动属性与夜视同步 =====

  var PRISM_RING_ID = 'prismwing:mirror_lake_ring'
  var PRISM_SCALES = {
    'prismwing:first_shed_frost_scale': true,
    'prismwing:frozenwing_aegis': true,
    'prismwing:prismwing_radiant_scale': true
  }

  function hasOtherNightVisionSource(player) {
    if (player == null) return false
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return false
    var curios = inv.getCurios()
    var hasMirror = false
    var hasScale = false
    var hasTideWet = false
    var inWater = false
    try { inWater = Boolean(player.isInWater()) } catch (eW) {}
    var it = curios.entrySet().iterator()
    var entry
    var slotName
    var handler
    var stacks
    var cnt
    var i
    var stack
    var id
    while (it.hasNext()) {
      entry = it.next()
      slotName = String(entry.getKey())
      handler = entry.getValue()
      if (handler == null) continue
      stacks = handler.getStacks()
      cnt = stacks.getSlots()
      for (i = 0; i < cnt; i++) {
        if (!inv.isSlotActive(slotName, i)) continue
        stack = stacks.getStackInSlot(i)
        if (stack == null || stack.isEmpty()) continue
        id = CuriosUtils.itemId(stack)
        if (id === PRISM_RING_ID) hasMirror = true
        else if (PRISM_SCALES[id] === true) hasScale = true
        else if (inWater && id === 'naic:tide_mark') hasTideWet = true
      }
    }
    return (hasMirror && hasScale) || hasTideWet
  }

  function clearOwnNightVision(player, uuid, forceIgnoreOther) {
    nvBrightCount.delete(uuid)
    if (!nvApplied.has(uuid)) return
    nvApplied.delete(uuid)
    if (!forceIgnoreOther && hasOtherNightVisionSource(player)) return
    try {
      var cur = player.getEffect(MobEffects.NIGHT_VISION)
      if (cur != null && !cur.isAmbient() && !cur.isVisible() && !cur.showIcon() && cur.getDuration() <= 420) {
        player.removeEffect(MobEffects.NIGHT_VISION)
      }
    } catch (e) {}
  }

  function clearPassiveModifiers(player, uuid) {
    if (stepApplied.has(uuid)) {
      stepApplied.delete(uuid)
      removeTransientAttr(player, Attributes.STEP_HEIGHT, MOD_STEP)
    }
    if (speedApplied.has(uuid)) {
      speedApplied.delete(uuid)
      removeTransientAttr(player, Attributes.MOVEMENT_SPEED, MOD_SPEED)
    }
    clearOwnNightVision(player, uuid, false)
  }

  function syncPlayerPassives(player) {
    if (!isServerPlayer(player)) return 0
    var uuid = entityUuid(player)
    var tier = getBestTier(player)
    if (tier <= 0) {
      clearPassiveModifiers(player, uuid)
      activeWearers.delete(uuid)
      return 0
    }
    activeWearers.add(uuid)
    var level = player.level
    var inTF = dimId(level) === TF_DIM

    // 1. step_height +0.5（一/二阶暮色生效，三阶全维度生效）
    var wantStep = (tier >= 3) || inTF
    if (wantStep) {
      if (!stepApplied.has(uuid)) {
        setTransientAttr(player, Attributes.STEP_HEIGHT, MOD_STEP, 0.5, Operation.ADD_VALUE)
        stepApplied.add(uuid)
      }
    } else if (stepApplied.has(uuid)) {
      stepApplied.delete(uuid)
      removeTransientAttr(player, Attributes.STEP_HEIGHT, MOD_STEP)
    }

    // 2. 移速（仅三阶：全维度 +10%，暮色 +20%）
    if (tier >= 3) {
      var wantSpeed = inTF ? 0.20 : 0.10
      if (speedApplied.get(uuid) !== wantSpeed) {
        setTransientAttr(player, Attributes.MOVEMENT_SPEED, MOD_SPEED, wantSpeed, Operation.ADD_MULTIPLIED_BASE)
        speedApplied.set(uuid, wantSpeed)
      }
    } else if (speedApplied.has(uuid)) {
      speedApplied.delete(uuid)
      removeTransientAttr(player, Attributes.MOVEMENT_SPEED, MOD_SPEED)
    }

    // 3. 暗处柔和夜视（按眼部光照采样防台阶/耕地误判 0 光；6↔8 滞后 + 连续 3s 明亮防抖；不抢占/误清镜湖之戒等其他夜视饰品）
    var light = 15
    try {
      var eyeBp = new BlockPos(Math.floor(Number(player.getX())), Math.floor(Number(player.getEyeY())), Math.floor(Number(player.getZ())))
      light = Number(level.getMaxLocalRawBrightness(eyeBp))
    } catch (eL) {}
    var hasOtherNv = hasOtherNightVisionSource(player)
    var wantNv = inTF || light <= 6 || (nvApplied.has(uuid) && light < 8)
    if (wantNv) {
      nvBrightCount.delete(uuid)
      var curNv = null
      try { curNv = player.getEffect(MobEffects.NIGHT_VISION) } catch (eNv) {}
      // 避开 Thaumaturge-Tinkers AwakenedHelm.update() 会每 tick 清除所有 ambient=true 夜视的逻辑
      var needRefresh = curNv == null || (!curNv.isAmbient() && !curNv.isVisible() && !curNv.showIcon() ? curNv.getDuration() <= 260 : curNv.getDuration() <= 220)
      if (needRefresh) {
        try {
          player.addEffect(new MobEffectInstance(MobEffects.NIGHT_VISION, 400, 0, false, false, false))
          nvApplied.add(uuid)
        } catch (eAdd) {}
      }
    } else if (hasOtherNv) {
      // 有镜湖之戒等其他夜视源时，绝不主动移除或覆盖夜视
      nvBrightCount.delete(uuid)
      nvApplied.delete(uuid)
    } else if (nvApplied.has(uuid)) {
      var bc = (nvBrightCount.get(uuid) || 0) + 1
      if (bc >= 3) {
        clearOwnNightVision(player, uuid, false)
      } else {
        nvBrightCount.set(uuid, bc)
      }
    }

    return tier
  }

  function applyEnvAdaptation(player, tier) {
    var inTF = dimId(player.level) === TF_DIM
    if (!(tier >= 3 || (tier === 2 && inTF))) return

    try {
      if (player.hasEffect(MobEffects.DARKNESS)) player.removeEffect(MobEffects.DARKNESS)
      if (player.hasEffect(MobEffects.BLINDNESS)) player.removeEffect(MobEffects.BLINDNESS)
      if (Number(player.getTicksFrozen()) > 0) player.setTicksFrozen(0)
      if (player.isInPowderSnow) player.setIsInPowderSnow(false)
      if (player.hasEffect(MobEffects.SLOWNESS) && isStandingOnIceOrSnow(player)) {
        player.removeEffect(MobEffects.SLOWNESS)
      }
      var fireTicks = Number(player.getRemainingFireTicks())
      if (fireTicks > 30) player.setRemainingFireTicks(30)
    } catch (e) {
      logErr('envAdapt', '环境适应异常: ' + e)
    }
  }

  function applyMagnet(player, tier) {
    var level = player.level
    var inTF = dimId(level) === TF_DIM
    if (!(tier >= 3 || (tier === 2 && inTF))) return

    var px = Number(player.getX())
    var py = Number(player.getY()) + 0.75
    var pz = Number(player.getZ())
    var playerMid = new Vec3(px, py, pz)
    var box = player.getBoundingBox().inflate(MAGNET_RADIUS)
    var items = level.getEntitiesOfClass(ItemEntity, box)
    var orbs = level.getEntitiesOfClass(ExperienceOrb, box)
    var r2 = MAGNET_RADIUS * MAGNET_RADIUS
    var i
    var ent
    var ex
    var ey
    var ez
    var dx
    var dy
    var dz
    var d2
    var d
    var entMid
    var clip
    var curVel
    var nx
    var ny
    var nz
    var hSpeed
    var scale
    var skipCloser
    var pi
    var other

    // 收集周围其他非旁观玩家，避免抢走别人正贴身拾取的物品
    var nearbyPlayers = level.getEntitiesOfClass(Player, box.inflate(MAGNET_RADIUS))

    for (i = 0; i < items.size(); i++) {
      ent = items.get(i)
      if (ent == null || !ent.isAlive() || ent.isRemoved()) continue
      if (ent.hasPickUpDelay()) continue
      ex = Number(ent.getX())
      ey = Number(ent.getY()) + 0.2
      ez = Number(ent.getZ())
      dx = px - ex
      dy = py - ey
      dz = pz - ez
      d2 = dx * dx + dy * dy + dz * dz
      if (d2 > r2 || d2 < 0.04) continue

      skipCloser = false
      for (pi = 0; pi < nearbyPlayers.size(); pi++) {
        other = nearbyPlayers.get(pi)
        if (other === player || !other.isAlive() || other.isSpectator()) continue
        if (other.distanceToSqr(ex, ey, ez) < d2) {
          skipCloser = true
          break
        }
      }
      if (skipCloser) continue

      entMid = new Vec3(ex, ey, ez)
      clip = level.clip(new ClipContext(playerMid, entMid, ClipBlock.COLLIDER, ClipFluid.NONE, player))
      if (clip != null && clip.getType() !== HitResultType.MISS) continue

      d = Math.sqrt(d2)
      curVel = ent.getDeltaMovement()
      nx = Number(curVel.x()) + (dx / d) * 0.14
      ny = Number(curVel.y()) + (dy / d) * 0.12
      nz = Number(curVel.z()) + (dz / d) * 0.14
      hSpeed = Math.sqrt(nx * nx + nz * nz)
      if (hSpeed > 0.45) {
        scale = 0.45 / hSpeed
        nx = nx * scale
        nz = nz * scale
      }
      ent.setDeltaMovement(new Vec3(nx, Math.max(-0.35, Math.min(0.4, ny)), nz))
    }

    for (i = 0; i < orbs.size(); i++) {
      ent = orbs.get(i)
      if (ent == null || !ent.isAlive() || ent.isRemoved()) continue
      ex = Number(ent.getX())
      ey = Number(ent.getY()) + 0.2
      ez = Number(ent.getZ())
      dx = px - ex
      dy = py - ey
      dz = pz - ez
      d2 = dx * dx + dy * dy + dz * dz
      if (d2 > r2 || d2 < 0.04) continue
      entMid = new Vec3(ex, ey, ez)
      clip = level.clip(new ClipContext(playerMid, entMid, ClipBlock.COLLIDER, ClipFluid.NONE, player))
      if (clip != null && clip.getType() !== HitResultType.MISS) continue
      d = Math.sqrt(d2)
      curVel = ent.getDeltaMovement()
      nx = Number(curVel.x()) + (dx / d) * 0.16
      ny = Number(curVel.y()) + (dy / d) * 0.14
      nz = Number(curVel.z()) + (dz / d) * 0.16
      hSpeed = Math.sqrt(nx * nx + nz * nz)
      if (hSpeed > 0.45) {
        scale = 0.45 / hSpeed
        nx = nx * scale
        nz = nz * scale
      }
      ent.setDeltaMovement(new Vec3(nx, Math.max(-0.35, Math.min(0.4, ny)), nz))
    }
  }

  // ===== 萤光路标（T1 [V] & T2 潜行 + [V]，FIFO 上限 3） =====

  function clearPlayerBeacons(uuid, server) {
    var q = beaconQueues.get(uuid)
    if (q == null) return
    beaconQueues.delete(uuid)
    var i
    var lvl
    for (i = 0; i < q.length; i++) {
      lvl = findLevelByDim(server, q[i].dim)
      removeVfxQuiet(lvl, q[i].id)
    }
  }

  function triggerFireflyBeacon(ctx, player) {
    var uuid = entityUuid(player)
    var now = playerNow(player)
    var ready = beaconReadyAt.get(uuid) || 0
    if (ready > now) {
      sendActionBar(player, '萤光路标冷却中：' + ((ready - now) / 20.0).toFixed(1) + ' 秒', 0xFBBF24)
      return
    }
    var level = player.level
    var server = level.getServer()
    var dKey = dimId(level)
    var q = beaconQueues.get(uuid)
    if (q == null) {
      q = []
      beaconQueues.set(uuid, q)
    }
    // 先清理已过期的路标
    var alive = []
    var i
    for (i = 0; i < q.length; i++) {
      if (q[i].expireAt > now) alive.push(q[i])
    }
    while (alive.length >= BEACON_MAX) {
      var oldest = alive.shift()
      removeVfxQuiet(findLevelByDim(server, oldest.dim), oldest.id)
    }
    beaconSeq = beaconSeq + 1
    var bId = 'tt:tf_bcn_' + uuid + '_' + beaconSeq
    var pos = player.position()
    try {
      ctx.vfx().geometry(pos, {
        id: bId,
        follow: false,
        yOffset: 0.04,
        duration: BEACON_DURATION,
        fadeIn: 10,
        fadeOut: 40,
        viewer: player,
        viewerOnly: true,
        layers: [
          {
            type: 'ring',
            offset: [0, 0.04, 0],
            rot: [90, 0, 0],
            radius: 0.55,
            samples: 24,
            width: 0.036,
            color: 0xB7F34A,
            coreColor: 0xF7FEE7,
            alpha: '0.55 + 0.25 * sin(t * 2.4)',
            spin: 't * 0.6',
            emissive: true
          },
          {
            type: 'curve',
            x: '0',
            y: 'u * 3.2',
            z: '0',
            closed: false,
            samples: 8,
            width: 0.042,
            color: 0xD9F99D,
            coreColor: 0xFFFFFF,
            alpha: '0.45 + 0.20 * sin(t * 2.0 + u * 3.14)',
            emissive: true
          },
          {
            type: 'star',
            offset: [0, 1.55, 0],
            points: 4,
            step: 1,
            radius: 0.22,
            width: 0.032,
            color: 0xBEF264,
            coreColor: 0xFFFFFF,
            alpha: '0.65 + 0.25 * sin(t * 3.0)',
            spin: 't * 1.6',
            emissive: true
          }
        ]
      })
    } catch (eVfx) {
      logErr('beaconVfx', '萤光路标生成失败: ' + eVfx)
      return
    }
    alive.push({ id: bId, dim: dKey, expireAt: now + BEACON_DURATION })
    beaconQueues.set(uuid, alive)
    beaconReadyAt.set(uuid, now + BEACON_CD)
    playSound(level, pos.x(), pos.y() + 0.6, pos.z(), safeSound('AMETHYST_BLOCK_CHIME'), 0.65, 1.55)
    sendActionBar(player, '已放置萤光路标（' + alive.length + '/' + BEACON_MAX + ' · 3 分钟）', 0xBEF264)
    syncClient(player)
  }

  // ===== 地牢探险波 / 星辉探测（T2 & T3 [V]） =====

  function clearRadarTracking(player, server) {
    var uuid = entityUuid(player)
    var tr = radarTracking.get(uuid)
    if (tr == null) return
    radarTracking.delete(uuid)
    var lvl = (player != null && dimId(player.level) === tr.dim) ? player.level : findLevelByDim(server, tr.dim)
    removeVfxQuiet(lvl, tr.scanId)
    removeVfxQuiet(lvl, tr.spawnerId)
    removeVfxQuiet(lvl, tr.trapId)
    removeVfxQuiet(lvl, tr.bossBoxId)
    removeVfxQuiet(lvl, tr.bossLineId)
  }

  function scanDungeonBlocks(player, radius) {
    var level = player.level
    var px = Number(player.getX())
    var py = Number(player.getY())
    var pz = Number(player.getZ())
    var r2 = radius * radius
    var minX = Math.floor(px - radius)
    var maxX = Math.floor(px + radius)
    var minY = Math.max(Number(level.getMinY()), Math.floor(py - radius))
    var maxY = Math.min(Number(level.getMinY()) + Number(level.getHeight()) - 1, Math.floor(py + radius))
    var minZ = Math.floor(pz - radius)
    var maxZ = Math.floor(pz + radius)
    var minCX = minX >> 4
    var maxCX = maxX >> 4
    var minCZ = minZ >> 4
    var maxCZ = maxZ >> 4
    var minSecIdx = minY >> 4
    var maxSecIdx = maxY >> 4
    var worldMinSec = Number(level.getMinY()) >> 4

    var chunkSource = level.getChunkSource()
    var spawners = []
    var traps = []
    var cx
    var cz
    var chunk
    var beIt
    var be
    var bp
    var blk
    var dx
    var dy
    var dz
    var d2
    var sections
    var secIdx
    var arrIdx
    var sec
    var baseY
    var lx
    var ly
    var lz
    var wx
    var wy
    var wz
    var st
    var trapBlk

    for (cx = minCX; cx <= maxCX; cx++) {
      for (cz = minCZ; cz <= maxCZ; cz++) {
        chunk = chunkSource.getChunkNow(cx, cz)
        if (chunk == null) continue

        // 1. 方块实体（刷怪笼、发射器、投掷器）：O(方块实体数)
        beIt = chunk.getBlockEntities().values().iterator()
        while (beIt.hasNext()) {
          be = beIt.next()
          if (be == null) continue
          bp = be.getBlockPos()
          dx = (bp.getX() + 0.5) - px
          dy = (bp.getY() + 0.5) - py
          dz = (bp.getZ() + 0.5) - pz
          d2 = dx * dx + dy * dy + dz * dz
          if (d2 > r2) continue
          blk = level.getBlockState(bp).getBlock()
          if (blk === Blocks.SPAWNER || blk === Blocks.TRIAL_SPAWNER) {
            spawners.push({ pos: bp.immutable(), d2: d2 })
          } else if (blk === Blocks.DISPENSER || blk === Blocks.DROPPER) {
            traps.push({ pos: bp.immutable(), d2: d2 })
          }
        }

        // 2. 非方块实体机关（TNT、各类压力板）：截面快速预筛
        sections = chunk.getSections()
        for (secIdx = minSecIdx; secIdx <= maxSecIdx; secIdx++) {
          arrIdx = secIdx - worldMinSec
          if (arrIdx < 0 || arrIdx >= sections.length) continue
          sec = sections[arrIdx]
          if (sec == null || sec.hasOnlyAir()) continue
          if (!sec.maybeHas(TRAP_PREDICATE)) continue
          baseY = secIdx << 4
          for (ly = 0; ly < 16; ly++) {
            wy = baseY + ly
            if (wy < minY || wy > maxY) continue
            dy = (wy + 0.5) - py
            if (dy * dy > r2) continue
            for (lx = 0; lx < 16; lx++) {
              wx = (cx << 4) + lx
              if (wx < minX || wx > maxX) continue
              dx = (wx + 0.5) - px
              if (dx * dx + dy * dy > r2) continue
              for (lz = 0; lz < 16; lz++) {
                wz = (cz << 4) + lz
                if (wz < minZ || wz > maxZ) continue
                dz = (wz + 0.5) - pz
                d2 = dx * dx + dy * dy + dz * dz
                if (d2 > r2) continue
                st = sec.getBlockState(lx, ly, lz)
                trapBlk = st.getBlock()
                if (trapBlk === Blocks.TNT || hasTag(st, BlockTags.PRESSURE_PLATES)) {
                  traps.push({ pos: new BlockPos(wx, wy, wz), d2: d2 })
                }
              }
            }
          }
        }
      }
    }

    spawners.sort(function (a, b) { return a.d2 - b.d2 })
    traps.sort(function (a, b) { return a.d2 - b.d2 })
    return { spawners: spawners, traps: traps }
  }

  function toBlockPosList(entries) {
    var list = new ArrayList()
    var limit = Math.min(entries.length, MAX_HIGHLIGHT_BLOCKS)
    var i
    for (i = 0; i < limit; i++) {
      list.add(entries[i].pos)
    }
    return list
  }

  function findNearestBoss(player, range) {
    var level = player.level
    var list = level.getEntitiesOfClass(LivingEntity, player.getBoundingBox().inflate(range))
    var r2 = range * range
    var best = null
    var bestD2 = r2 + 1
    var i
    var e
    var d2
    for (i = 0; i < list.size(); i++) {
      e = list.get(i)
      if (e == null || e === player || !e.isAlive() || e.isRemoved()) continue
      if (!isBossEntity(e)) continue
      d2 = e.distanceToSqr(player)
      if (d2 <= r2 && d2 < bestD2) {
        best = e
        bestD2 = d2
      }
    }
    return best
  }

  function triggerRadar(ctx, player, tier) {
    var uuid = entityUuid(player)
    var now = playerNow(player)
    var ready = radarReadyAt.get(uuid) || 0
    if (ready > now) {
      sendActionBar(player, '探险波冷却中：' + ((ready - now) / 20.0).toFixed(1) + ' 秒', 0xFBBF24)
      return
    }
    var level = player.level
    var radius = tier >= 3 ? 32 : 24
    var duration = tier >= 3 ? 300 : 240
    var bossRange = tier >= 3 ? 64.0 : 48.0
    var waveColor = tier >= 3 ? 0x5EEAD4 : 0x2DD4BF
    var waveEdge = tier >= 3 ? 0xFDE68A : 0x99F6E4

    clearRadarTracking(player, level.getServer())

    var scanId = 'tt:tf_scan_' + uuid
    var spawnerId = 'tt:tf_spn_' + uuid
    var trapId = 'tt:tf_trp_' + uuid
    var bossBoxId = 'tt:tf_bbox_' + uuid
    var bossLineId = 'tt:tf_bln_' + uuid

    var found = scanDungeonBlocks(player, radius)
    var spawnerList = toBlockPosList(found.spawners)
    var trapList = toBlockPosList(found.traps)
    var boss = findNearestBoss(player, bossRange)

    try {
      ctx.vfx().radarScan(player, {
        id: scanId,
        radius: radius,
        duration: tier >= 3 ? 52 : 44,
        bandWidth: 2.2,
        fillColor: waveColor,
        edgeColor: waveEdge,
        fillAlpha: 0.08,
        edgeWidth: 0.055,
        alpha: 0.55,
        viewer: player,
        viewerOnly: true
      })
      if (!spawnerList.isEmpty()) {
        ctx.vfx().blocks(spawnerList, {
          id: spawnerId,
          color: 0xF59E0B,
          coreColor: 0xFEF3C7,
          lineWidth: 0.045,
          fillColor: 0xF59E0B,
          fillAlpha: 0.14,
          throughWalls: true,
          alpha: 0.68,
          duration: duration,
          fadeIn: 6,
          fadeOut: 24,
          viewer: player,
          viewerOnly: true
        })
      }
      if (!trapList.isEmpty()) {
        ctx.vfx().blocks(trapList, {
          id: trapId,
          color: waveColor,
          coreColor: waveEdge,
          lineWidth: 0.036,
          fillColor: waveColor,
          fillAlpha: 0.10,
          throughWalls: true,
          alpha: 0.56,
          duration: duration,
          fadeIn: 6,
          fadeOut: 24,
          viewer: player,
          viewerOnly: true
        })
      }
    } catch (eVfx) {
      logErr('radarVfx', '探险波 VFX 失败: ' + eVfx)
    }

    var bossEntityId = -1
    var lastDx = 0
    var lastDy = 0
    var lastDz = 0
    if (boss != null) {
      bossEntityId = Number(boss.getId())
      var bx = Number(boss.getX())
      var by = Number(boss.getY()) + Number(boss.getBbHeight()) * 0.5
      var bz = Number(boss.getZ())
      lastDx = bx - Number(player.getX())
      lastDy = by - (Number(player.getY()) + 1.0)
      lastDz = bz - Number(player.getZ())
      try {
        ctx.vfx().box(boss.getBoundingBox(), {
          id: bossBoxId,
          color: 0xFDE68A,
          coreColor: 0xFFFFFF,
          lineWidth: 0.055,
          fillColor: 0xFDE68A,
          fillAlpha: 0.08,
          throughWalls: true,
          alpha: 0.55,
          duration: duration,
          fadeIn: 6,
          fadeOut: 24,
          viewer: player,
          viewerOnly: true
        })
        ctx.vfx().geometry(player, {
          id: bossLineId,
          follow: true,
          yOffset: 1.0,
          duration: duration,
          fadeIn: 6,
          fadeOut: 24,
          viewer: player,
          viewerOnly: true,
          uniforms: { dx: lastDx, dy: lastDy, dz: lastDz },
          layers: [{
            type: 'curve',
            x: 'u * uniform("dx", 0)',
            y: 'u * uniform("dy", 0)',
            z: 'u * uniform("dz", 0)',
            closed: false,
            samples: 12,
            width: 0.038,
            color: 0xFDE68A,
            coreColor: 0xFFFFFF,
            alpha: 0.48,
            emissive: true
          }]
        })
      } catch (eBoss) {
        logErr('radarBossVfx', 'Boss 指引线生成失败: ' + eBoss)
      }
    }

    radarTracking.set(uuid, {
      dim: dimId(level),
      scanId: scanId,
      spawnerId: spawnerList.isEmpty() ? null : spawnerId,
      trapId: trapList.isEmpty() ? null : trapId,
      bossBoxId: boss != null ? bossBoxId : null,
      bossLineId: boss != null ? bossLineId : null,
      bossEntityId: bossEntityId,
      expireAt: now + duration,
      lastDx: lastDx,
      lastDy: lastDy,
      lastDz: lastDz
    })

    radarReadyAt.set(uuid, now + RADAR_CD)
    playSound(level, player.getX(), player.getY() + 1.0, player.getZ(), safeSound('BEACON_ACTIVATE'), 0.6, tier >= 3 ? 1.4 : 1.2)
    var msg = (tier >= 3 ? '星辉探测' : '地牢探险') + '：刷怪笼 ' + found.spawners.length + ' · 机关 ' + found.traps.length
    if (boss != null) msg = msg + ' · 已标出首领方向'
    sendActionBar(player, msg, tier >= 3 ? 0xFDE68A : 0x5EEAD4)
    syncClient(player)
  }

  function updateRadarBossLine(player) {
    var uuid = entityUuid(player)
    var tr = radarTracking.get(uuid)
    if (tr == null || tr.bossEntityId < 0 || !tr.bossLineId) return
    var level = player.level
    if (dimId(level) !== tr.dim) return
    var boss = null
    try { boss = level['getEntity(int)'](tr.bossEntityId) } catch (e) {}
    if (boss == null || boss.isRemoved() || !boss.isAlive()) {
      removeVfxQuiet(level, tr.bossBoxId)
      removeVfxQuiet(level, tr.bossLineId)
      tr.bossBoxId = null
      tr.bossLineId = null
      tr.bossEntityId = -1
      return
    }
    var dx = Number(boss.getX()) - Number(player.getX())
    var dy = (Number(boss.getY()) + Number(boss.getBbHeight()) * 0.5) - (Number(player.getY()) + 1.0)
    var dz = Number(boss.getZ()) - Number(player.getZ())
    if (Math.abs(dx - tr.lastDx) < 0.005 && Math.abs(dy - tr.lastDy) < 0.005 && Math.abs(dz - tr.lastDz) < 0.005) return
    tr.lastDx = dx
    tr.lastDy = dy
    tr.lastDz = dz
    try { CuriosVfx.update(level, tr.bossLineId, { dx: dx, dy: dy, dz: dz }, 0.0) } catch (eU) {}
  }

  // ===== 星辉归表（T3 潜行 + [V]，独立 180s 冷却） =====

  function isSafeSurfaceSpot(level, cx, feetY, cz) {
    var maxY = Number(level.getMinY()) + Number(level.getHeight()) - 1
    var minY = Number(level.getMinY())
    if (feetY <= minY + 1 || feetY >= maxY - 2) return false
    var feetPos = new BlockPos(cx, feetY, cz)
    var headPos = new BlockPos(cx, feetY + 1, cz)
    var groundPos = new BlockPos(cx, feetY - 1, cz)
    if (!level.canSeeSky(feetPos)) return false

    var groundSt = level.getBlockState(groundPos)
    var feetSt = level.getBlockState(feetPos)
    var headSt = level.getBlockState(headPos)
    if (groundSt.isAir() || isHazardBlock(groundSt.getBlock())) return false
    if (!groundSt.getFluidState().isEmpty()) return false
    if (hasTag(groundSt, BlockTags.LEAVES)) return false
    if (groundSt.getCollisionShape(level, groundPos).isEmpty()) return false
    if (!groundSt.isFaceSturdy(level, groundPos, Direction.UP)) return false

    if (isHazardBlock(feetSt.getBlock()) || isHazardBlock(headSt.getBlock())) return false
    if (!feetSt.getFluidState().isEmpty() && hasTag(feetSt.getFluidState(), FluidTags.LAVA)) return false
    if (!headSt.getFluidState().isEmpty() && hasTag(headSt.getFluidState(), FluidTags.LAVA)) return false
    if (!feetSt.getCollisionShape(level, feetPos).isEmpty()) return false
    if (!headSt.getCollisionShape(level, headPos).isEmpty()) return false
    return true
  }

  function findSafeSurfacePos(player) {
    var level = player.level
    var dt = level.dimensionType()
    if (dt != null && Boolean(dt.hasCeiling())) return null

    var px = Math.floor(Number(player.getX()))
    var pz = Math.floor(Number(player.getZ()))
    var offsets = []
    var dx
    var dz
    for (dx = -4; dx <= 4; dx++) {
      for (dz = -4; dz <= 4; dz++) {
        if (dx * dx + dz * dz <= 16) {
          offsets.push({ dx: dx, dz: dz, d2: dx * dx + dz * dz })
        }
      }
    }
    offsets.sort(function (a, b) { return a.d2 - b.d2 })

    var i
    var cx
    var cz
    var hNoLeaves
    var hMotion
    for (i = 0; i < offsets.length; i++) {
      cx = px + offsets[i].dx
      cz = pz + offsets[i].dz
      if (!level.isLoaded(new BlockPos(cx, Math.floor(Number(player.getY())), cz))) continue
      hNoLeaves = Number(level.getHeight(HeightmapTypes.MOTION_BLOCKING_NO_LEAVES, cx, cz))
      if (isSafeSurfaceSpot(level, cx, hNoLeaves, cz)) {
        return new Vec3(cx + 0.5, hNoLeaves, cz + 0.5)
      }
      hMotion = Number(level.getHeight(HeightmapTypes.MOTION_BLOCKING, cx, cz))
      if (hMotion !== hNoLeaves && isSafeSurfaceSpot(level, cx, hMotion, cz)) {
        return new Vec3(cx + 0.5, hMotion, cz + 0.5)
      }
    }
    return null
  }

  function spawnStarlightBurst(ctx, player, pos) {
    try {
      ctx.vfx().magicCircle(pos, {
        radius: 1.45,
        color: 0x5EEAD4,
        coreColor: 0xFDE68A,
        width: 0.04,
        duration: 28,
        fadeIn: 2,
        fadeOut: 16,
        yOffset: 0.08,
        follow: false,
        viewer: player,
        viewerOnly: true
      })
      ctx.vfx().shockwave(pos, {
        radius: 2.6,
        rings: 2,
        color: 0xFDE68A,
        coreColor: 0xFFFFFF,
        width: 0.042,
        duration: 24,
        fadeIn: 1,
        fadeOut: 14,
        yOffset: 0.12,
        follow: false,
        viewer: player,
        viewerOnly: true
      })
    } catch (eVfx) {}
  }

  function triggerSurfaceReturn(ctx, player) {
    var uuid = entityUuid(player)
    var now = playerNow(player)
    var ready = surfaceReadyAt.get(uuid) || 0
    if (ready > now) {
      sendActionBar(player, '星辉归表冷却中：' + ((ready - now) / 20.0).toFixed(1) + ' 秒', 0xFBBF24)
      return
    }
    var level = player.level
    var dt = level.dimensionType()
    if (dt != null && Boolean(dt.hasCeiling())) {
      sendActionBar(player, '封顶维度无法使用星辉归表', 0xF87171)
      return
    }
    var dest = findSafeSurfacePos(player)
    if (dest == null) {
      sendActionBar(player, '周围 4 格内没有安全露天地面', 0xF87171)
      return
    }
    var origin = player.position()
    var rot = getPitchYaw(player)
    spawnStarlightBurst(ctx, player, origin)
    playSound(level, origin.x(), origin.y() + 0.8, origin.z(), safeSound('ENDERMAN_TELEPORT'), 0.7, 1.25)

    player.fallDistance = 0
    try { player.resetFallDistance() } catch (eF) {}
    player.teleportTo(level, dest.x(), dest.y(), dest.z(), Collections.emptySet(), rot.yaw, rot.pitch, false)

    spawnStarlightBurst(ctx, player, dest)
    playSound(level, dest.x(), dest.y() + 0.8, dest.z(), safeSound('AMETHYST_BLOCK_RESONATE'), 0.85, 1.35)
    surfaceReadyAt.set(uuid, now + SURFACE_CD)
    sendActionBar(player, '已通过星辉归表返回露天地面', 0x5EEAD4)
    syncClient(player)
  }

  // ===== 主动技能统一分发（严格最高阶生效） =====

  function handleActivate(ctx) {
    var player = ctx.entity()
    if (!isServerPlayer(player)) return
    var bestTier = getBestTier(player)
    if (bestTier <= 0) return
    var bestId = TIER_TO_ID[bestTier]
    if (ctx.itemId() !== bestId) {
      sendActionBar(player, '已装备更高阶暮色饰品，仅最高阶生效', 0xCBD5E1)
      return
    }
    var sneaking = isSneaking(player)
    if (bestTier === 1) {
      triggerFireflyBeacon(ctx, player)
    } else if (bestTier === 2) {
      if (sneaking) triggerFireflyBeacon(ctx, player)
      else triggerRadar(ctx, player, 2)
    } else {
      if (sneaking) triggerSurfaceReturn(ctx, player)
      else triggerRadar(ctx, player, 3)
    }
  }

  // ===== 原生事件注册 =====

  var nativeErrCounts = {}
  function onNative(priority, className, cb) {
    NativeEvents.onEvent(priority, Java.loadClass('net.neoforged.neoforge.event.' + className), function (event) {
      try {
        cb(event)
      } catch (e) {
        var c = (nativeErrCounts[className] || 0) + 1
        nativeErrCounts[className] = c
        if (c <= 10) console.error('[tt_twilight] 事件异常 (' + className + ' #' + c + '): ' + e)
      }
    })
  }

  // 冻伤伤害免疫（二阶暮色 / 三阶全维度）
  onNative(Priority.HIGH, 'entity.living.LivingIncomingDamageEvent', function (event) {
    var target = event.getEntity()
    if (!isServerPlayer(target)) return
    var src = event.getSource()
    if (src == null || !src.is(DamageTypeTags.IS_FREEZING)) return
    var tier = getBestTier(target)
    if (tier >= 3 || (tier === 2 && dimId(target.level) === TF_DIM)) {
      event.setCanceled(true)
    }
  })

  // 黑暗 / 失明 / 冰霜减速免疫（二阶暮色 / 三阶全维度）
  onNative(Priority.HIGH, 'entity.living.MobEffectEvent$Applicable', function (event) {
    var target = event.getEntity()
    if (!isServerPlayer(target)) return
    var tier = getBestTier(target)
    if (!(tier >= 3 || (tier === 2 && dimId(target.level) === TF_DIM))) return
    var eff = event.getEffectInstance().getEffect()
    if (MobEffects.DARKNESS.equals(eff) || MobEffects.BLINDNESS.equals(eff)) {
      event.setResult(EffectResult.DO_NOT_APPLY)
      return
    }
    if (MobEffects.SLOWNESS.equals(eff) && isStandingOnIceOrSnow(target)) {
      event.setResult(EffectResult.DO_NOT_APPLY)
    }
  })

  // 林荫隐息：三阶在暮色森林内降低普通敌对生物察觉距离至 0.45 倍（Boss 与已拉到仇恨目标不受影响）
  onNative(Priority.HIGH, 'entity.living.LivingChangeTargetEvent', function (event) {
    if (activeWearers.size === 0) return
    var newTarget = event.getNewAboutToBeSetTarget()
    if (!isServerPlayer(newTarget)) return
    if (dimId(newTarget.level) !== TF_DIM) return
    if (!activeWearers.has(entityUuid(newTarget))) return
    if (getBestTier(newTarget) < 3) return
    var ent = event.getEntity()
    if (!(ent instanceof Mob) || !(ent instanceof Enemy)) return
    if (isBossEntity(ent)) return
    if (ent.getTarget() === newTarget) return
    if (ent.getLastHurtByMob() === newTarget) return

    var followRange = 16.0
    try {
      var fr = ent.getAttributeValue(Attributes.FOLLOW_RANGE)
      if (fr > 0) followRange = Number(fr)
    } catch (eFr) {}
    var maxDist = followRange * STEALTH_MULT
    if (Number(ent.distanceToSqr(newTarget)) > maxDist * maxDist) {
      try { event.setCanceled(true) } catch (e1) {
        try { event.setNewAboutToBeSetTarget(null) } catch (e2) {}
      }
    }
  })

  // 生命周期事件
  onNative(Priority.NORMAL, 'entity.player.PlayerEvent$PlayerLoggedInEvent', function (event) {
    var player = event.getEntity()
    if (!isServerPlayer(player)) return
    syncPlayerPassives(player)
    syncClient(player)
  })

  onNative(Priority.NORMAL, 'entity.player.PlayerEvent$PlayerRespawnEvent', function (event) {
    var player = event.getEntity()
    if (!isServerPlayer(player)) return
    var uuid = entityUuid(player)
    clearPassiveModifiers(player, uuid)
    clearRadarTracking(player, player.level.getServer())
    syncPlayerPassives(player)
    syncClient(player)
  })

  onNative(Priority.NORMAL, 'entity.player.PlayerEvent$PlayerChangedDimensionEvent', function (event) {
    var player = event.getEntity()
    if (!isServerPlayer(player)) return
    clearRadarTracking(player, player.level.getServer())
    syncPlayerPassives(player)
    syncClient(player)
  })

  onNative(Priority.NORMAL, 'entity.player.PlayerEvent$PlayerLoggedOutEvent', function (event) {
    var player = event.getEntity()
    if (!(player instanceof ServerPlayer)) return
    var uuid = entityUuid(player)
    var server = player.level.getServer()
    clearPassiveModifiers(player, uuid)
    clearRadarTracking(player, server)
    clearPlayerBeacons(uuid, server)
    activeWearers.delete(uuid)
  })

  onNative(Priority.NORMAL, 'server.ServerStoppingEvent', function () {
    activeWearers.clear()
    nvApplied.clear()
    nvBrightCount.clear()
    stepApplied.clear()
    speedApplied.clear()
    beaconQueues.clear()
    beaconReadyAt.clear()
    radarReadyAt.clear()
    surfaceReadyAt.clear()
    radarTracking.clear()
  })

  // 服务端 Tick（仅遍历活跃佩戴者，常态近乎零开销）
  onNative(Priority.NORMAL, 'tick.ServerTickEvent$Post', function (event) {
    var server = event.getServer()
    var now = overworldNow(server)
    var i
    var keys
    var uuid
    var p
    var tier

    // 雷达 Boss 指引线逐 tick 平滑更新
    if (radarTracking.size > 0) {
      keys = mapKeys(radarTracking)
      for (i = 0; i < keys.length; i++) {
        uuid = keys[i]
        var tr = radarTracking.get(uuid)
        p = findPlayerByUuid(server, uuid)
        if (p == null || !p.isAlive() || tr == null || now >= tr.expireAt || dimId(p.level) !== tr.dim) {
          clearRadarTracking(p, server)
          continue
        }
        updateRadarBossLine(p)
      }
    }

    // 每 5 tick：环境适应 + 林间微吸
    if (now % 5 === 0 && activeWearers.size > 0) {
      keys = setValues(activeWearers)
      for (i = 0; i < keys.length; i++) {
        uuid = keys[i]
        p = findPlayerByUuid(server, uuid)
        if (p == null) {
          activeWearers.delete(uuid)
          continue
        }
        if (!isServerPlayer(p) || !p.isAlive()) continue
        tier = getBestTier(p)
        if (tier <= 0) {
          clearPassiveModifiers(p, uuid)
          activeWearers.delete(uuid)
          continue
        }
        if (tier >= 2) {
          applyEnvAdaptation(p, tier)
          applyMagnet(p, tier)
        }
      }
    }

    // 每 20 tick：同步属性与暗处柔和夜视 + 清理过期路标队列
    if (now % 20 === 0) {
      if (activeWearers.size > 0) {
        keys = setValues(activeWearers)
        for (i = 0; i < keys.length; i++) {
          uuid = keys[i]
          p = findPlayerByUuid(server, uuid)
          if (p == null) {
            activeWearers.delete(uuid)
            continue
          }
          if (!isServerPlayer(p)) continue
          syncPlayerPassives(p)
        }
      }
      if (beaconQueues.size > 0) {
        keys = mapKeys(beaconQueues)
        for (i = 0; i < keys.length; i++) {
          uuid = keys[i]
          var q = beaconQueues.get(uuid)
          if (q == null || q.length === 0) {
            beaconQueues.delete(uuid)
            continue
          }
          var kept = []
          var j
          for (j = 0; j < q.length; j++) {
            if (q[j].expireAt > now) kept.push(q[j])
          }
          if (kept.length === 0) beaconQueues.delete(uuid)
          else beaconQueues.set(uuid, kept)
        }
      }
    }
  })

  function safeHook(name, fn) {
    return function () {
      try {
        return fn.apply(null, arguments)
      } catch (e) {
        logErr('hook:' + name, '回调异常 (' + name + '): ' + e)
        return undefined
      }
    }
  }

  var apiObj = {
    getClientState: function () { return clientState },
    onEquip: safeHook('onEquip', function (e) {
      if (!isServerPlayer(e)) return
      syncPlayerPassives(e)
      syncClient(e)
    }),
    onUnequip: safeHook('onUnequip', function (e) {
      if (!isServerPlayer(e)) return
      var tier = syncPlayerPassives(e)
      if (tier <= 0) clearRadarTracking(e, e.level.getServer())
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
      var uuid = entityUuid(player)
      var now = playerNow(player)
      var changed = false
      var maps = [beaconReadyAt, radarReadyAt, surfaceReadyAt]
      var i
      var m
      var ready
      for (i = 0; i < maps.length; i++) {
        m = maps[i]
        ready = m.get(uuid) || 0
        if (ready - now > maxTicks) {
          m.set(uuid, now + maxTicks)
          changed = true
        }
      }
      if (changed) syncClient(player)
    })
  }

  global.ttTwilight = apiObj
  try {
    if (typeof global.put === 'function') global.put('ttTwilight', apiObj)
  } catch (e) {}
  console.info('[tt_twilight] 暮色森林三阶成长型饰品核心运行时已就绪')
  return apiObj
})()
