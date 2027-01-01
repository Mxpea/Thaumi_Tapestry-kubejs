// 《秘术织锦》主线饰品 — 第三幕核心：上界（低空飞行+免摔）× 末影之景（虚空救生+128格手动双门）× 融合翼
// 兼容基线：MC 26.1.2 / NeoForge 26.1.2.130 / KubeJS 8.0.8 / Rhino 2101.2.8 / KubeCurios 1.5.0
(function () {
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  var Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var Items = Java.loadClass('net.minecraft.world.item.Items')
  var EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  var Direction = Java.loadClass('net.minecraft.core.Direction')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  var ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  var ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  var HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  var ThrownEnderpearl = Java.loadClass('net.minecraft.world.entity.projectile.throwableitemprojectile.ThrownEnderpearl')
  var UUID = Java.loadClass('java.util.UUID')
  var Set = Java.loadClass('java.util.HashSet')

  var EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var EntityJoinLevelEvent = Java.loadClass('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent')
  var PlayerChangedDimEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerChangedDimensionEvent')
  var PlayerLoggedInEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedInEvent')
  var PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
  var ServerTickPostEvent = Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Post')
  var ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  var NeoForgeMod = Java.loadClass('net.neoforged.neoforge.common.NeoForgeMod')

  var ID_ZEPHYR = 'tt:upfall_zephyr_anklet'
  var ID_SKYFOLD = 'tt:upfall_skyfold_treads'
  var ID_SHADOLINE = 'tt:enderscape_shadoline_bangle'
  var ID_NEBULITE = 'tt:enderscape_nebulite_rift_bangle'
  var ID_WINGS = 'tt:act3_skyfold_nebulite_wings'
  var ID_FINALE = 'tt:finale_thaumic_tapestry_pendant'
  var SYNC_CHANNEL = 'tt:mainline_sync'

  var VOID_RESCUE_CD = 3600       // 180s
  var PORTAL_CD = 200             // 10s
  var PORTAL_LIFE = 2400          // 120s
  var PORTAL_DEBOUNCE = 8         // 0.4s
  var PORTAL_TRAVEL_CD = 50       // 2.5s
  var PORTAL_TRIGGER_R2 = 1.35 * 1.35
  var PORTAL_MIN_DIST = 2.5
  var VEIL_GAS_ICD = 25           // halve veil_gas tick frequency

  var EXTERNAL_FLIGHT_CHEST = {
    'anvilcraft:ionocraft_backpack': true,
    'anvilcraft:weatherproof_spacesuit_chestplate': true,
    'thaumaturgetinker:ichor_chest_gem': true
  }
  var FLIGHT_EFFECT_IDS = [
    Identifier.parse('apothic_attributes:flying'),
    Identifier.parse('astral_dimension:flight')
  ]
  var PLAY_SOUND_SIG = 'playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'
  var IS_TAG_SIG = 'is(net.minecraft.tags.TagKey)'

  var activeWearers = new Map()      // uuid -> true
  var airJumpedSet = new Map()       // uuid -> true
  var veilGasNextAt = new Map()      // uuid -> tick
  var voidGlideStart = new Map()     // uuid -> tick
  var capWarnAt = new Map()          // uuid -> tick
  var lastSafePos = new Map()        // uuid -> { dim, x, y, z }
  var voidRescueReadyAt = new Map()  // uuid -> tick
  var portalCdReadyAt = new Map()    // uuid -> tick
  var travelCdUntil = new Map()      // uuid -> tick
  var lastActivateTick = new Map()   // uuid -> tick
  var pendingPearlCd = []            // [{ uuid, tick }]
  var PORTAL_PAIRS = new Map()       // ownerUuid -> { pairId, ownerUuid, dim, posA, posB, vfxA, vfxB, active, expireAt, placedATick }
  var nextPairSeq = 1
  var errCount = new Map()
  var clientState = null

  function mapKeys(m) {
    var out = []
    if (m == null) return out
    m.forEach(function (v, k) { out.push(k) })
    return out
  }

  function logErr(key, msg) {
    var n = (errCount.get(key) || 0) + 1
    errCount.set(key, n)
    if (n <= 5) console.error('[tt_mainline_act3] ' + msg + ' (#' + n + ')')
  }

  function getPitchYaw(entity) {
    if (entity == null) return { pitch: 0.0, yaw: 0.0 }
    try {
      var rot = entity.getRotationVector()
      if (rot != null) return { pitch: Number(rot.x), yaw: Number(rot.y) }
    } catch (e) {}
    try {
      var look = entity.getLookAngle()
      if (look != null) {
        var horiz = Math.sqrt(look.x() * look.x() + look.z() * look.z())
        return {
          pitch: Math.atan2(-look.y(), Math.max(1e-6, horiz)) * 180.0 / Math.PI,
          yaw: Math.atan2(-look.x(), look.z()) * 180.0 / Math.PI
        }
      }
    } catch (e2) {}
    return { pitch: 0.0, yaw: 0.0 }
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

  function dimId(level) {
    if (level == null) return ''
    try { return String(level.dimension().identifier()) } catch (e) {}
    try { return String(level.getDimension()) } catch (e2) {}
    return ''
  }

  function findPlayerByUuid(server, uuidStr) {
    if (server == null || !uuidStr) return null
    try { return server.getPlayerList().getPlayer(UUID.fromString(uuidStr)) } catch (e) { return null }
  }

  function findLevelByDim(server, dimKey) {
    if (server == null || !dimKey) return null
    var keyStr = String(dimKey)
    try {
      var lvl = server.getLevel(ResourceKey.create(Registries.DIMENSION, Identifier.parse(keyStr)))
      if (lvl != null) return lvl
    } catch (e) {
      logErr('findLevelByDim', '按 ResourceKey 查找维度失败 (' + keyStr + '): ' + e)
    }
    try {
      var it = server.getAllLevels().iterator()
      var cand
      while (it.hasNext()) {
        cand = it.next()
        if (dimId(cand) === keyStr) return cand
      }
    } catch (e2) {
      logErr('findLevelByDimAll', '遍历服务端维度列表失败 (' + keyStr + '): ' + e2)
    }
    return null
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

  function removeVfxQuiet(level, id, vfxHandle) {
    if (!id) return -1
    var sid = String(id)
    var sent = 0
    if (level != null) {
      try {
        sent = Number(CuriosVfx.remove(level, sid))
      } catch (e) {
        logErr('removeVfx', 'CuriosVfx.remove 失败 (id=' + sid + '): ' + e)
      }
    }
    if (sent <= 0 && vfxHandle != null && typeof vfxHandle.remove === 'function') {
      try {
        sent = Number(vfxHandle.remove(sid))
      } catch (e2) {
        logErr('removeVfxHandle', 'ctx.vfx().remove 失败 (id=' + sid + '): ' + e2)
      }
    }
    if (sent <= 0) {
      logErr('removeVfxZero', '移除传送门 VFX 未发送包 (id=' + sid + ', dim=' + dimId(level) + ', sent=' + sent + ')')
    }
    return sent
  }

  function getCurioStatus(player) {
    var out = { upfall: 0, ender: 0, flightCount: 0, finale: false }
    if (player == null || player.isSpectator() || player.isRemoved()) return out
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return out
    var curios = inv.getCurios()
    var checkSlots = ['feet', 'bracelet', 'back', 'necklace']
    var sIdx
    var slotName
    var handler
    var stacks
    var i
    var st
    var id
    for (sIdx = 0; sIdx < checkSlots.length; sIdx++) {
      slotName = checkSlots[sIdx]
      handler = curios.get(slotName)
      if (handler == null) continue
      stacks = handler.getStacks()
      for (i = 0; i < stacks.getSlots(); i++) {
        if (!inv.isSlotActive(slotName, i)) continue
        st = stacks.getStackInSlot(i)
        if (st == null || st.isEmpty()) continue
        id = CuriosUtils.itemId(st)
        if (id === ID_ZEPHYR) {
          if (out.upfall < 1) out.upfall = 1
        } else if (id === ID_SKYFOLD) {
          if (out.upfall < 2) out.upfall = 2
          out.flightCount = out.flightCount + 1
        } else if (id === ID_SHADOLINE) {
          if (out.ender < 1) out.ender = 1
        } else if (id === ID_NEBULITE) {
          if (out.ender < 2) out.ender = 2
        } else if (id === ID_WINGS) {
          out.upfall = 3
          out.ender = 3
          out.flightCount = out.flightCount + 1
        } else if (id === ID_FINALE) {
          out.finale = true
        }
      }
    }
    return out
  }

  function hasExternalTrueFlight(player, status) {
    if (status.finale) return true
    if (player.isCreative() || player.isSpectator()) return true
    // 原生飞行属性超出本饰品自身贡献
    try {
      var holder = NeoForgeMod.CREATIVE_FLIGHT
      if (holder != null) {
        var inst = player.getAttribute(holder)
        if (inst != null && Number(inst.getValue()) > status.flightCount + 0.01) return true
      }
    } catch (eAttr) {}
    // 胸甲飞行装备（喷气背包 / 航天胸甲 / 灵液胸甲）
    try {
      var chest = player.getItemBySlot(EquipmentSlot.CHEST)
      if (chest != null && !chest.isEmpty()) {
        var cId = String(BuiltInRegistries.ITEM.getKey(chest.getItem()))
        if (EXTERNAL_FLIGHT_CHEST[cId] === true) return true
      }
    } catch (eCh) {}
    // 漂浮 / 飞行药水效果
    try { if (player.hasEffect(MobEffects.LEVITATION)) return true } catch (eLev) {}
    var i
    var opt
    for (i = 0; i < FLIGHT_EFFECT_IDS.length; i++) {
      try {
        opt = BuiltInRegistries.MOB_EFFECT.get(FLIGHT_EFFECT_IDS[i])
        if (opt != null && opt.isPresent() && player.hasEffect(opt.get())) return true
      } catch (eEf) {}
    }
    return false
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

  function syncClient(player) {
    if (!isServerPlayer(player)) return
    var uuid = entityUuid(player)
    var now = playerNow(player)
    var vr = Math.max(0, (voidRescueReadyAt.get(uuid) || 0) - now)
    var pc = Math.max(0, (portalCdReadyAt.get(uuid) || 0) - now)
    var pair = PORTAL_PAIRS.get(uuid)
    var stage = 0 // 0=等待A门 1=已放A门待放B门 2=双门激活
    if (pair != null) stage = pair.active ? 2 : 1
    var tag = new CompoundTag()
    tag.putString('scope', 'act3')
    tag.putInt('voidRescueRem', Math.floor(vr))
    tag.putInt('portalCdRem', Math.floor(pc))
    tag.putInt('portalStage', stage)
    try { player.sendData(SYNC_CHANNEL, tag) } catch (e) {}
  }

  function isClearForBody(level, bx, by, bz) {
    var feet = new BlockPos(bx, by, bz)
    var head = new BlockPos(bx, by + 1, bz)
    try {
      return level.getBlockState(feet).getCollisionShape(level, feet).isEmpty() &&
        level.getBlockState(head).getCollisionShape(level, head).isEmpty()
    } catch (e) {
      return false
    }
  }

  function isSolidSupport(level, bx, by, bz) {
    var pos = new BlockPos(bx, by, bz)
    try {
      return !level.getBlockState(pos).getCollisionShape(level, pos).isEmpty()
    } catch (e) {
      return false
    }
  }

  function findSafePortalPos(player) {
    var level = player.level
    var eye = player.getEyePosition()
    var look = player.getLookAngle().normalize()
    var end = eye.add(look.scale(128.0))
    var hit = null
    try {
      hit = level.clip(new ClipContext(eye, end, ClipBlock.COLLIDER, ClipFluid.NONE, player))
    } catch (eClip) {}

    if (hit == null || hit.getType() !== HitResultType.BLOCK) {
      return eye.add(look.scale(64.0))
    }

    var bp = hit.getBlockPos()
    var dir = hit.getDirection()
    var base
    if (dir === Direction.UP) {
      base = bp.above()
    } else if (dir === Direction.DOWN) {
      base = bp.below(2)
    } else {
      base = bp.relative(dir)
      if (!isSolidSupport(level, base.getX(), base.getY() - 1, base.getZ()) &&
          isSolidSupport(level, base.getX(), base.getY() - 2, base.getZ())) {
        base = base.below(1)
      }
    }

    var cx = base.getX()
    var cy = base.getY()
    var cz = base.getZ()
    if (isClearForBody(level, cx, cy, cz)) {
      return new Vec3(cx + 0.5, cy + 0.05, cz + 0.5)
    }
    var offY
    for (offY = 1; offY <= 3; offY++) {
      if (isClearForBody(level, cx, cy + offY, cz)) {
        return new Vec3(cx + 0.5, cy + offY + 0.05, cz + 0.5)
      }
    }
    var fallback = hit.getLocation().subtract(look.scale(1.5))
    return new Vec3(fallback.x(), Math.max(level.getMinY() + 1, fallback.y()), fallback.z())
  }

  function spawnPortalVfx(level, pos, color, coreColor, vfxId, yaw, texId) {
    var rotY = Number(yaw) || 0
    var sid = String(vfxId)
    try {
      CuriosVfx.geometry(level, pos.add(0, 1.0, 0), {
        id: sid,
        follow: false,
        duration: PORTAL_LIFE + 20,
        fadeIn: 6,
        fadeOut: 16,
        layers: [
          // 1. 竖向长方形末地折跃门星空主体（双面渲染，非发光混合保留深邃星空暗色）
          {
            type: 'quad',
            texture: texId,
            billboard: 'none',
            rot: [0, rotY, 0],
            size: 2.2,
            color: 0xFFFFFF,
            alpha: 0.96,
            emissive: false
          },
          // 2. 外圈发光矩形描边（精确贴合 1.24×2.00 竖向长方形，4 顶点直线边框）
          {
            type: 'curve',
            rot: [0, rotY, 0],
            closed: true,
            x: '0.87681 * cos(theta + 0.785398)',
            y: '1.41421 * sin(theta + 0.785398)',
            z: '0',
            samples: 4,
            width: 0.085,
            color: color,
            coreColor: coreColor,
            alpha: '0.80 + 0.16 * sin(t * 2.8)',
            emissive: true
          },
          // 3. 内圈锐利高光矩形描边
          {
            type: 'curve',
            rot: [0, rotY, 0],
            closed: true,
            x: '0.84853 * cos(theta + 0.785398)',
            y: '1.38593 * sin(theta + 0.785398)',
            z: '0',
            samples: 4,
            width: 0.032,
            color: coreColor,
            coreColor: 0xFFFFFF,
            alpha: 0.96,
            emissive: true
          }
        ]
      })
      return sid
    } catch (e) {
      logErr('portalVfx', '生成传送门 VFX 失败: ' + e)
      return null
    }
  }

  function closePair(ownerUuid, server, fallbackLevel, vfxHandle) {
    var pair = PORTAL_PAIRS.get(ownerUuid)
    if (pair == null) return
    PORTAL_PAIRS.delete(ownerUuid)
    var lvl = (fallbackLevel != null && dimId(fallbackLevel) === pair.dim)
      ? fallbackLevel
      : findLevelByDim(server, pair.dim)
    if (lvl == null) {
      logErr('closePair', '无法解析传送门所在维度 (dim=' + pair.dim + ', vfxA=' + pair.vfxA + ', vfxB=' + pair.vfxB + ')')
    }
    var useHandle = (fallbackLevel != null && dimId(fallbackLevel) === pair.dim) ? vfxHandle : null
    var sentA = removeVfxQuiet(lvl, pair.vfxA, useHandle)
    var sentB = removeVfxQuiet(lvl, pair.vfxB, useHandle)
    console.info('[tt_mainline_act3] 关闭星云双门: dim=' + pair.dim + ' vfxA=' + pair.vfxA + ' (sent=' + sentA + ') vfxB=' + pair.vfxB + ' (sent=' + sentB + ')')
  }

  function triggerVoidRescue(player, now) {
    var uuid = entityUuid(player)
    var level = player.level
    var curDim = dimId(level)
    var saved = lastSafePos.get(uuid)
    var destX
    var destY
    var destZ
    if (saved != null && saved.dim === curDim) {
      destX = saved.x
      destY = saved.y
      destZ = saved.z
    } else {
      var sp = null
      try {
        var rd = level.getRespawnData()
        if (rd != null) sp = rd.pos()
      } catch (eSp) {}
      if (sp != null) {
        destX = Number(sp.getX()) + 0.5
        destY = Math.max(Number(level.getMinY()) + 64, Number(sp.getY()) + 1)
        destZ = Number(sp.getZ()) + 0.5
      } else {
        destX = Number(player.getX())
        destY = Math.max(Number(level.getMinY()) + 64, 80)
        destZ = Number(player.getZ())
      }
    }

    voidRescueReadyAt.set(uuid, now + VOID_RESCUE_CD)
    player.resetFallDistance()
    player.setDeltaMovement(new Vec3(0, 0.1, 0))
    player.hurtMarked = true
    var pyRescue = getPitchYaw(player)
    try { player.teleportTo(level, destX, destY, destZ, new Set(), pyRescue.yaw, pyRescue.pitch, false) } catch (eTp) {
      try { player.teleportTo(destX, destY, destZ) } catch (eTp2) {}
    }
    try { player.addEffect(new MobEffectInstance(MobEffects.SLOW_FALLING, 80, 0, false, true, true)) } catch (eEf) {}
    try {
      CuriosVfx.shockwave(level, new Vec3(destX, destY + 0.2, destZ), {
        radius: 2.8,
        color: 0xC026D3,
        coreColor: 0x38BDF8,
        alpha: 0.85,
        duration: 24,
        fadeOut: 14,
        emissive: true
      })
    } catch (eVfx) {}
    playSound(level, destX, destY + 1.0, destZ, safeSound('ENDERMAN_TELEPORT'), 0.9, 0.85)
    sendActionBar(player, '影玉相位救生：已拉回安全地面（冷却 180 秒）', 0xD8B4FE)
    syncClient(player)
  }

  function handleZephyrJump(player) {
    if (!isServerPlayer(player)) return
    var st = getCurioStatus(player)
    if (st.upfall < 1) return
    var abil = player.getAbilities()
    if (abil != null && Boolean(abil.flying)) return
    var uuid = entityUuid(player)
    if (airJumpedSet.has(uuid)) return
    airJumpedSet.set(uuid, true)
    var look = player.getLookAngle()
    var hl = Math.sqrt(look.x() * look.x() + look.z() * look.z())
    var fx = hl > 0.001 ? look.x() / hl : 0
    var fz = hl > 0.001 ? look.z() / hl : 0
    var vel = player.getDeltaMovement()
    player.setDeltaMovement(new Vec3(vel.x() + fx * 0.14, 0.46, vel.z() + fz * 0.14))
    player.resetFallDistance()
    player.hurtMarked = true
    var level = player.level
    try {
      CuriosVfx.shockwave(level, player.position().add(0, 0.1, 0), {
        radius: 1.8,
        color: 0x67E8F9,
        coreColor: 0xFFFFFF,
        alpha: 0.72,
        duration: 14,
        fadeOut: 8,
        emissive: true
      })
      level.sendParticles(ParticleTypes.CLOUD, player.getX(), player.getY() + 0.1, player.getZ(), 8, 0.35, 0.1, 0.35, 0.04)
    } catch (eVfx) {}
    playSound(level, player.getX(), player.getY(), player.getZ(), safeSound('PHANTOM_FLAP'), 0.45, 1.55)
  }

  function handleActivate(ctx) {
    var player = ctx.entity()
    if (!isServerPlayer(player)) return
    var st = getCurioStatus(player)
    if (st.ender < 2) return
    var uuid = entityUuid(player)
    var now = playerNow(player)
    // 同 tick 去重（避免同时佩戴双门镯与融合翼重复触发）
    if (lastActivateTick.get(uuid) === now) return
    lastActivateTick.set(uuid, now)

    var level = player.level
    var server = level.getServer()
    var curDim = dimId(level)

    var vfxHandle = null
    try { vfxHandle = ctx.vfx() } catch (eVh) {}

    // 潜行 + [V]：关闭当前门，不重置 10 秒冷却
    if (player.isShiftKeyDown()) {
      if (PORTAL_PAIRS.has(uuid)) {
        closePair(uuid, server, level, vfxHandle)
        playSound(level, player.getX(), player.getY() + 1.0, player.getZ(), safeSound('AMETHYST_BLOCK_CHIME'), 0.55, 0.75)
        sendActionBar(player, '已关闭星云双门', 0x94A3B8)
        syncClient(player)
      }
      return
    }

    var pair = PORTAL_PAIRS.get(uuid)
    // 若 A 门在不同维度，自动作废重新放 A 门
    if (pair != null && !pair.active && pair.dim !== curDim) {
      closePair(uuid, server, level, vfxHandle)
      pair = null
    }

    if (pair == null || pair.active) {
      var ready = portalCdReadyAt.get(uuid) || 0
      if (now < ready) {
        sendActionBar(player, '星云双门冷却中：' + ((ready - now) / 20.0).toFixed(1) + ' 秒', 0xFBBF24)
        return
      }
      closePair(uuid, server, level, vfxHandle)
      var posA = findSafePortalPos(player)
      var pairId = nextPairSeq
      nextPairSeq = nextPairSeq + 1
      var vfxA = spawnPortalVfx(level, posA, 0xC026D3, 0xF5D0FE, 'tt_portal_' + pairId + '_a', -getPitchYaw(player).yaw, 'tt:textures/vfx/nebula_portal_a.png')
      PORTAL_PAIRS.set(uuid, {
        pairId: pairId,
        ownerUuid: uuid,
        dim: curDim,
        posA: posA,
        posB: null,
        vfxA: vfxA,
        vfxB: null,
        active: false,
        expireAt: now + PORTAL_LIFE,
        placedATick: now
      })
      playSound(level, posA.x(), posA.y() + 1.0, posA.z(), safeSound('RESPAWN_ANCHOR_CHARGE'), 0.65, 1.4)
      sendActionBar(player, '已放置 A 门（紫红），再按 [V] 放置 B 门', 0xE879F9)
      syncClient(player)
      return
    }

    // 第 2 次按：放置 B 门并激活
    if (now - pair.placedATick < PORTAL_DEBOUNCE) return
    var posB = findSafePortalPos(player)
    if (posB.distanceTo(pair.posA) < PORTAL_MIN_DIST) {
      sendActionBar(player, 'B 门距离 A 门过近（至少 2.5 格）', 0xFBBF24)
      return
    }
    var vfxB = spawnPortalVfx(level, posB, 0x06B6D4, 0xCFFAFE, 'tt_portal_' + pair.pairId + '_b', -getPitchYaw(player).yaw, 'tt:textures/vfx/nebula_portal_b.png')
    pair.posB = posB
    pair.vfxB = vfxB
    pair.active = true
    pair.expireAt = now + PORTAL_LIFE
    portalCdReadyAt.set(uuid, now + PORTAL_CD)
    playSound(level, posB.x(), posB.y() + 1.0, posB.z(), safeSound('BEACON_ACTIVATE'), 0.6, 1.55)
    sendActionBar(player, '星云双门已贯通（持续 120 秒 · 冷却 10 秒）', 0x67E8F9)
    syncClient(player)
  }

  function applyLowFlightCap(player, status, now) {
    var uuid = entityUuid(player)
    var abil = player.getAbilities()
    if (abil == null || !Boolean(abil.flying)) {
      voidGlideStart.delete(uuid)
      return
    }
    if (hasExternalTrueFlight(player, status)) {
      voidGlideStart.delete(uuid)
      return
    }

    var level = player.level
    var pos = player.position()
    var minY = Number(level.getMinY())

    // 融合翼飞行青蓝+紫红尾迹
    if (status.upfall >= 3 && now % 6 === 0) {
      try {
        level.sendParticles(ParticleTypes.END_ROD, pos.x(), pos.y() + 0.5, pos.z(), 1, 0.25, 0.15, 0.25, 0.01)
        level.sendParticles(ParticleTypes.PORTAL, pos.x(), pos.y() + 0.4, pos.z(), 2, 0.28, 0.2, 0.28, 0.05)
      } catch (eP) {}
    }

    var vel = player.getDeltaMovement()
    var isAscending = vel.y() > 0.01
    var startRay = new Vec3(pos.x(), pos.y() + 0.05, pos.z())
    var end14 = new Vec3(pos.x(), Math.max(minY, pos.y() - 14.0), pos.z())
    var hit = null
    try {
      hit = level.clip(new ClipContext(startRay, end14, ClipBlock.COLLIDER, ClipFluid.ANY, player))
    } catch (eC) {}

    // 速度限制由客户端 tt_mainline_client.js 以实时水平速度执行（避免服务端旧 vel.x/z 发包造成全向减速）
    if (hit != null && hit.getType() === HitResultType.BLOCK) {
      voidGlideStart.delete(uuid)
      var dist = pos.y() - hit.getLocation().y()
      if (dist > 10.0 && isAscending) {
        if (now % 6 === 0) {
          try { level.sendParticles(ParticleTypes.SNOWFLAKE, pos.x(), pos.y() + 0.1, pos.z(), 4, 0.35, 0.05, 0.35, 0.01) } catch (eS) {}
        }
        if (now >= (capWarnAt.get(uuid) || 0)) {
          capWarnAt.set(uuid, now + 40)
          sendActionBar(player, '风托上限：离地 10 格', 0x67E8F9)
        }
      }
      return
    }

    // 14 格内未命中地面 → 继续向下探至世界底部区分高空/真虚空
    var endBottom = new Vec3(pos.x(), minY, pos.z())
    var deepHit = null
    try {
      deepHit = level.clip(new ClipContext(startRay, endBottom, ClipBlock.COLLIDER, ClipFluid.ANY, player))
    } catch (eD) {}

    if (deepHit != null && deepHit.getType() === HitResultType.BLOCK) {
      voidGlideStart.delete(uuid)
      if (isAscending && now >= (capWarnAt.get(uuid) || 0)) {
        capWarnAt.set(uuid, now + 40)
        sendActionBar(player, '风托上限：离地 10 格', 0x67E8F9)
      }
      return
    }

    // 真虚空上方：水平滑翔缓冲提示（折空履 2s / 融合翼 4s）
    var gStart = voidGlideStart.get(uuid)
    if (gStart === undefined) {
      gStart = now
      voidGlideStart.set(uuid, gStart)
    }
    var bufTicks = status.upfall >= 3 ? 80 : 40
    if (now - gStart <= bufTicks) {
      if (now >= (capWarnAt.get(uuid) || 0)) {
        capWarnAt.set(uuid, now + 20)
        sendActionBar(player, '虚空风托缓冲：' + Math.max(0, (bufTicks - (now - gStart)) / 20.0).toFixed(1) + ' 秒', 0x67E8F9)
      }
    }
  }

  // ===== 事件监听 =====

  NativeEvents.onEvent(EventPriority.HIGHEST, LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    var src = event.getSource()
    if (src == null) return
    var msgId = sourceMsgIdOf(src)
    var typeId = sourceTypeIdOf(src)
    if (msgId === 'generic_kill' || typeId === 'minecraft:generic_kill') return
    if (msgId !== 'out_of_world' && typeId.indexOf('out_of_world') < 0) return

    var st = getCurioStatus(target)
    if (st.ender < 1 || st.finale) return
    var uuid = entityUuid(target)
    var now = playerNow(target)
    if (now >= (voidRescueReadyAt.get(uuid) || 0)) {
      event.setCanceled(true)
      triggerVoidRescue(target, now)
    }
  })

  NativeEvents.onEvent(EventPriority.HIGH, LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    var src = event.getSource()
    if (src == null) return
    var st = getCurioStatus(target)
    if (st.upfall < 1 && st.ender < 1) return

    var msgId = sourceMsgIdOf(src)
    var typeId = sourceTypeIdOf(src)
    var isFall = false
    try { isFall = Boolean(src[IS_TAG_SIG](DamageTypeTags.IS_FALL)) } catch (eF) {}

    // 上界免摔
    if (st.upfall >= 1 && isFall) {
      event.setCanceled(true)
      return
    }
    // 末影珍珠落伤免疫
    if (st.ender >= 1) {
      if (msgId === 'ender_pearl' || typeId.indexOf('ender_pearl') >= 0) {
        event.setCanceled(true)
        return
      }
    }
  })

  NativeEvents.onEvent(EventPriority.NORMAL, LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    var src = event.getSource()
    if (src == null) return
    var msgId = sourceMsgIdOf(src)
    var typeId = sourceTypeIdOf(src)
    if (msgId.indexOf('veil_gas') < 0 && typeId.indexOf('veil_gas') < 0) return
    var st = getCurioStatus(target)
    if (st.upfall < 1) return
    var uuid = entityUuid(target)
    var now = playerNow(target)
    var nextAt = veilGasNextAt.get(uuid) || 0
    if (now < nextAt) {
      event.setCanceled(true)
    } else {
      veilGasNextAt.set(uuid, now + VEIL_GAS_ICD)
    }
  })

  // 末影珍珠冷却减半（10 tick，原版 20 tick）
  NativeEvents.onEvent(EntityJoinLevelEvent, function (event) {
    var e = event.getEntity()
    if (!(e instanceof ThrownEnderpearl)) return
    var lvl = event.getLevel()
    if (lvl == null || Boolean(lvl.isClientSide())) return
    var owner = null
    try { owner = e.getOwner() } catch (eO) {}
    if (!(owner instanceof ServerPlayer) || owner.isRemoved()) return
    var st = getCurioStatus(owner)
    if (st.ender < 1) return
    var uuid = entityUuid(owner)
    var now = playerNow(owner)
    pendingPearlCd.push({ uuid: uuid, tick: now + 1 })
  })

  NativeEvents.onEvent(PlayerChangedDimEvent, function (event) {
    var p = event.getEntity()
    if (!isServerPlayer(p)) return
    var uuid = entityUuid(p)
    voidGlideStart.delete(uuid)
    closePair(uuid, p.level.getServer(), p.level, null)
    syncClient(p)
  })

  NativeEvents.onEvent(PlayerLoggedInEvent, function (event) {
    var p = event.getEntity()
    if (!isServerPlayer(p)) return
    var st = getCurioStatus(p)
    if (st.upfall > 0 || st.ender > 0) {
      activeWearers.set(entityUuid(p), true)
      syncClient(p)
    }
  })

  NativeEvents.onEvent(PlayerLoggedOutEvent, function (event) {
    var p = event.getEntity()
    var uuid = entityUuid(p)
    if (!uuid) return
    activeWearers.delete(uuid)
    airJumpedSet.delete(uuid)
    veilGasNextAt.delete(uuid)
    voidGlideStart.delete(uuid)
    capWarnAt.delete(uuid)
    lastSafePos.delete(uuid)
    var nowOut = (p != null && p.level != null) ? playerNow(p) : 0
    if ((voidRescueReadyAt.get(uuid) || 0) <= nowOut) voidRescueReadyAt.delete(uuid)
    if ((portalCdReadyAt.get(uuid) || 0) <= nowOut) portalCdReadyAt.delete(uuid)
    travelCdUntil.delete(uuid)
    lastActivateTick.delete(uuid)
    if (p != null && p.level != null) closePair(uuid, p.level.getServer(), p.level, null)
  })

  NativeEvents.onEvent(ServerStoppingEvent, function (event) {
    var srv = event.getServer()
    var keys = mapKeys(PORTAL_PAIRS)
    var i
    for (i = 0; i < keys.length; i++) closePair(keys[i], srv, null, null)
    activeWearers.clear()
    airJumpedSet.clear()
    veilGasNextAt.clear()
    voidGlideStart.clear()
    capWarnAt.clear()
    lastSafePos.clear()
    voidRescueReadyAt.clear()
    portalCdReadyAt.clear()
    travelCdUntil.clear()
    lastActivateTick.clear()
    pendingPearlCd = []
  })

  NativeEvents.onEvent(ServerTickPostEvent, function (event) {
    var server = event.getServer()
    if (server == null) return
    var now = overworldNow(server)

    // 处理 1 tick 后置的末影珍珠冷却减半
    if (pendingPearlCd.length > 0) {
      var remain = []
      var pi
      var pItem
      var pl
      for (pi = 0; pi < pendingPearlCd.length; pi++) {
        pItem = pendingPearlCd[pi]
        if (now >= pItem.tick) {
          pl = findPlayerByUuid(server, pItem.uuid)
          if (pl != null && isServerPlayer(pl)) {
            try { pl.getCooldowns().addCooldown(Items.ENDER_PEARL.getDefaultInstance(), 10) } catch (eCd) {
              logErr('pearlCd', '设置珍珠冷却失败: ' + eCd)
            }
          }
        } else {
          remain.push(pItem)
        }
      }
      pendingPearlCd = remain
    }

    if (now % 2 !== 0) return

    // 1. 穿戴者物理判定（每 2 tick）
    if (activeWearers.size > 0) {
      var wKeys = mapKeys(activeWearers)
      var wi
      var wUuid
      var wp
      var st
      for (wi = 0; wi < wKeys.length; wi++) {
        wUuid = wKeys[wi]
        wp = findPlayerByUuid(server, wUuid)
        if (wp == null || !isServerPlayer(wp)) {
          activeWearers.delete(wUuid)
          continue
        }
        st = getCurioStatus(wp)
        if (st.upfall === 0 && st.ender === 0) {
          activeWearers.delete(wUuid)
          voidGlideStart.delete(wUuid)
          continue
        }

        if (wp.onGround() || wp.isInWater()) airJumpedSet.delete(wUuid)

        // 上界柔缓下落（潜行下降）
        if (st.upfall >= 1 && !wp.onGround() && !wp.isInWater() && wp.isShiftKeyDown()) {
          var ab = wp.getAbilities()
          if (ab == null || !Boolean(ab.flying)) {
            var mv = wp.getDeltaMovement()
            if (mv.y() < -0.32) {
              wp.setDeltaMovement(new Vec3(mv.x(), -0.32, mv.z()))
              wp.resetFallDistance()
              wp.hurtMarked = true
            }
          }
        }

        // 低空飞行封顶（离地 10 格 + 虚空风托缓冲）
        if (st.upfall >= 2) {
          applyLowFlightCap(wp, st, now)
        }

        // 末影线：安全立足点记录（每 10 tick）& 虚空自动拉回
        if (st.ender >= 1) {
          if (now % 10 === 0 && wp.onGround() && !wp.isInWater()) {
            var bx = Math.floor(Number(wp.getX()))
            var by = Math.floor(Number(wp.getY()))
            var bz = Math.floor(Number(wp.getZ()))
            if (isSolidSupport(wp.level, bx, by - 1, bz) && isClearForBody(wp.level, bx, by, bz)) {
              lastSafePos.set(wUuid, { dim: dimId(wp.level), x: Number(wp.getX()), y: Number(wp.getY()), z: Number(wp.getZ()) })
            }
          }
          if (!st.finale && Number(wp.getY()) < Number(wp.level.getMinY()) - 4.0) {
            if (now >= (voidRescueReadyAt.get(wUuid) || 0)) {
              triggerVoidRescue(wp, now)
            }
          }
        }
      }
    }

    // 2. 双门过期清理与所有玩家穿门检测（每 2 tick）
    if (PORTAL_PAIRS.size > 0) {
      var pKeys = mapKeys(PORTAL_PAIRS)
      var activeList = []
      var ki
      var pair
      for (ki = 0; ki < pKeys.length; ki++) {
        pair = PORTAL_PAIRS.get(pKeys[ki])
        if (pair == null) continue
        if (now >= pair.expireAt) {
          closePair(pKeys[ki], server, null, null)
        } else if (pair.active && pair.posA != null && pair.posB != null) {
          activeList.push(pair)
        }
      }

      if (activeList.length > 0) {
        var allPlayers = server.getPlayerList().getPlayers()
        var j
        var ap
        var apUuid
        var apDim
        var bestD2
        var bestExit
        var bestEntry
        var li
        var pr
        var dA
        var dB
        for (j = 0; j < allPlayers.size(); j++) {
          ap = allPlayers.get(j)
          if (!isServerPlayer(ap) || ap.isSpectator() || !ap.isAlive() || ap.isPassenger()) continue
          apUuid = entityUuid(ap)
          if (now < (travelCdUntil.get(apUuid) || 0)) continue
          apDim = dimId(ap.level)
          bestD2 = PORTAL_TRIGGER_R2 + 0.01
          bestExit = null
          bestEntry = null
          for (li = 0; li < activeList.length; li++) {
            pr = activeList[li]
            if (pr.dim !== apDim) continue
            dA = ap.distanceToSqr(pr.posA.x(), pr.posA.y(), pr.posA.z())
            if (dA <= PORTAL_TRIGGER_R2 && dA < bestD2) {
              bestD2 = dA
              bestEntry = pr.posA
              bestExit = pr.posB
            }
            dB = ap.distanceToSqr(pr.posB.x(), pr.posB.y(), pr.posB.z())
            if (dB <= PORTAL_TRIGGER_R2 && dB < bestD2) {
              bestD2 = dB
              bestEntry = pr.posB
              bestExit = pr.posA
            }
          }
          if (bestExit != null) {
            travelCdUntil.set(apUuid, now + PORTAL_TRAVEL_CD)
            var apLvl = ap.level
            ap.resetFallDistance()
            ap.setDeltaMovement(new Vec3(0, 0, 0))
            ap.hurtMarked = true
            var pyExit = getPitchYaw(ap)
            try { ap.teleportTo(apLvl, bestExit.x(), bestExit.y(), bestExit.z(), new Set(), pyExit.yaw, pyExit.pitch, false) } catch (eTp) {
              try { ap.teleportTo(bestExit.x(), bestExit.y(), bestExit.z()) } catch (eTp2) {}
            }
            // 空中门无免摔时给予 3 秒缓降
            var exX = Math.floor(bestExit.x())
            var exY = Math.floor(bestExit.y())
            var exZ = Math.floor(bestExit.z())
            if (!isSolidSupport(apLvl, exX, exY - 1, exZ) && !isSolidSupport(apLvl, exX, exY - 2, exZ)) {
              var apSt = getCurioStatus(ap)
              var apAb = ap.getAbilities()
              if (apSt.upfall < 1 && (apAb == null || !Boolean(apAb.flying))) {
                try { ap.addEffect(new MobEffectInstance(MobEffects.SLOW_FALLING, 60, 0, false, true, true)) } catch (eSf) {}
              }
            }
            try {
              CuriosVfx.shockwave(apLvl, bestEntry.add(0, 0.9, 0), { radius: 1.6, color: 0xC026D3, coreColor: 0xFFFFFF, alpha: 0.75, duration: 16, fadeOut: 10, emissive: true })
              CuriosVfx.shockwave(apLvl, bestExit.add(0, 0.9, 0), { radius: 1.8, color: 0x06B6D4, coreColor: 0xFFFFFF, alpha: 0.85, duration: 18, fadeOut: 12, emissive: true })
            } catch (ePv) {}
            playSound(apLvl, bestExit.x(), bestExit.y() + 1.0, bestExit.z(), safeSound('ENDERMAN_TELEPORT'), 0.75, 1.25)
          }
        }
      }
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
    getClientState: function () { return clientState },
    setClientState: function (tag, player) {
      if (tag == null) {
        clientState = null
        return
      }
      var recv = 0
      try { if (player != null && player.level != null) recv = Number(player.level.getLevelData().getGameTime()) } catch (e) {}
      clientState = {
        voidRescueRem: Number(tag.getIntOr('voidRescueRem', 0)),
        portalCdRem: Number(tag.getIntOr('portalCdRem', 0)),
        portalStage: Number(tag.getIntOr('portalStage', 0)),
        recvTick: recv
      }
    },
    onEquip: safeHook('onEquip', function (e) {
      if (!isServerPlayer(e)) return
      activeWearers.set(entityUuid(e), true)
      syncClient(e)
    }),
    onUnequip: safeHook('onUnequip', function (e) {
      if (!isServerPlayer(e)) return
      var st = getCurioStatus(e)
      if (st.ender < 2) closePair(entityUuid(e), e.level.getServer(), e.level, null)
      if (st.upfall === 0 && st.ender === 0) activeWearers.delete(entityUuid(e))
      syncClient(e)
    }),
    onTick: safeHook('onTick', function (ctx) {
      var e = ctx.entity()
      if (!isServerPlayer(e)) return
      activeWearers.set(entityUuid(e), true)
    }),
    onActivate: safeHook('onActivate', handleActivate),
    handleZephyrJump: safeHook('handleZephyrJump', handleZephyrJump),
    clampCooldowns: safeHook('clampCooldowns', function (player, maxTicks) {
      if (!isServerPlayer(player)) return
      var uuid = entityUuid(player)
      var now = playerNow(player)
      var changed = false
      var vr = voidRescueReadyAt.get(uuid) || 0
      if (vr - now > maxTicks) {
        voidRescueReadyAt.set(uuid, now + maxTicks)
        changed = true
      }
      var pc = portalCdReadyAt.get(uuid) || 0
      if (pc - now > maxTicks) {
        portalCdReadyAt.set(uuid, now + maxTicks)
        changed = true
      }
      if (changed) syncClient(player)
    })
  }

  global.ttMainlineAct3 = apiObj
  try { if (typeof global.put === 'function') global.put('ttMainlineAct3', apiObj) } catch (e) {}
  console.info('[tt_mainline_act3] 第三幕上界/末影之景/星穹折跃翼核心运行时已就绪')
})()
