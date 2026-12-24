// 守夜人提灯三阶系列（gy:）— 服务端机制实现
// 严格遵循：IIFE 包裹、无客户端类、PlayerEvents.tick 20 tick 节流、Rhino 循环内不用 const、仅影响非玩家敌对生物。
(function () {
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var $Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var $Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  var $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  var $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var $AttributeOp = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var $EntityTypeTags = Java.loadClass('net.minecraft.tags.EntityTypeTags')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var $ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var $DustParticleOptions = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var $CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  var SYNC_CHANNEL = 'gy:sync'

  var UNDEAD_TAG = $EntityTypeTags.UNDEAD
  var BOSS_TAG = $TagKey.create($Registries.ENTITY_TYPE, $Identifier.parse('c:bosses'))

  var PERSIST_KEY = 'PlayerPersisted'
  var KEY_SOUL = 'gy:soul_stacks'
  var KEY_ACTIVE_CD = 'gy:active_ready_at'
  var KEY_SHROUD_CD = 'gy:shroud_ready_at'
  var KEY_PACT_IDX = 'gy:pact_color_idx'

  var TIER_IDS = [
    'gy:dark_iron_lantern',
    'gy:blood_bound_brazier',
    'gy:keepers_soul_lantern'
  ]

  var MOD_LEGION_SPEED = $Identifier.parse('gy:legion_speed')
  var MOD_LEGION_ARMOR = $Identifier.parse('gy:legion_armor')
  var MOD_UNDEAD_DETECT = $Identifier.parse('gy:undead_detect_reduce')

  // 五色古尔之契轮转颜色：白 / 黑 / 青 / 紫 / 红
  var PACT_COLORS = [0xF5F5F5, 0x262626, 0x22D3EE, 0xA855F7, 0xEF4444]

  var SOUL_BUFF_TICKS = 60 // 3 秒魂火状态窗口

  // 内存运行时状态（按玩家 UUID 字符串）
  var lastCombatAt = {}      // 上次战斗/击杀时间（用于脱战消退）
  var lastDecayAt = {}       // 上次魂火消退时间
  var soulBuffUntil = {}     // 魂火攻击状态截止时间（gameTime）
  var lastKillHealAt = {}    // 击杀回血冷却截止时间
  var lastDim = {}           // 上次维度 ID（切维检测）
  var lastShroudCheck = {}   // 上次生命值 >=35% 标记（用于“首次跌破 35%”）
  var reducedMobs = {}       // mobUuid -> { mob, ownerId }（三阶亡灵索敌缩短）
  var lastSyncState = {}     // wearerUuid -> 上次下发的客户端快照，避免无变化发包
  var clientSnap = { stacks: 0, activeRem: 0, shroudRem: 0, gameTime: 0 } // 仅客户端读取，由 gy:sync 网络包更新

  // ---- 工具函数 ----

  function getPersisted(player) {
    var root = player.getPersistentData()
    return root.getCompoundOrEmpty(PERSIST_KEY)
  }

  function savePersisted(player, tag) {
    player.getPersistentData().put(PERSIST_KEY, tag)
  }

  function getSoulStacks(player) {
    return getPersisted(player).getIntOr(KEY_SOUL, 0)
  }

  function setSoulStacks(player, value) {
    if (value < 0) value = 0
    var tag = getPersisted(player)
    tag.putInt(KEY_SOUL, value)
    savePersisted(player, tag)
  }

  function getReadyAt(player, key) {
    return getPersisted(player).getLongOr(key, 0)
  }

  function setReadyAt(player, key, tick) {
    var tag = getPersisted(player)
    tag.putLong(key, tick)
    savePersisted(player, tag)
  }

  function getUuidStr(entity) {
    if (!entity) return ''
    try {
      if (typeof entity.getUuid === 'function') return String(entity.getUuid())
    } catch (e) { }
    try {
      if (typeof entity.getUUID === 'function') return String(entity.getUUID())
    } catch (e) { }
    return ''
  }

  function getUuidObj(entity) {
    if (!entity) return null
    try {
      if (typeof entity.getUuid === 'function') return entity.getUuid()
    } catch (e) { }
    try {
      if (typeof entity.getUUID === 'function') return entity.getUUID()
    } catch (e) { }
    return null
  }

  function dealMagicDamage(level, target, source, amount) {
    try {
      if (typeof target.hurtServer === 'function') {
        target.hurtServer(level, source, amount)
        return
      }
    } catch (e) { }
    try {
      target.hurt(source, amount)
    } catch (e2) { }
  }

  var REMOVE_MOD_SIG = 'removeModifier(net.minecraft.resources.Identifier)'

  function safeRemoveModifier(inst, id) {
    if (inst == null) return
    try {
      inst[REMOVE_MOD_SIG](id)
      return
    } catch (e) { }
    try { inst.removeModifier(id) } catch (e2) { }
  }

  function getGameTime(level) {
    if (level == null) return 0
    try {
      var ld = level.getLevelData()
      if (ld != null && typeof ld.getGameTime === 'function') {
        return Number(ld.getGameTime())
      }
    } catch (e) { }
    try {
      if (typeof level.getGameTime === 'function') return Number(level.getGameTime())
    } catch (e2) { }
    return 0
  }

  function getSourceEntity(source) {
    if (source == null) return null
    try {
      if (typeof source.getActual === 'function') return source.getActual()
    } catch (e) { }
    try {
      if (typeof source.getEntity === 'function') return source.getEntity()
    } catch (e2) { }
    return null
  }

  function isNightTime(level) {
    try {
      var ld = level.getLevelData()
      if (ld != null && typeof ld.getDayTime === 'function') {
        var tod = Number(ld.getDayTime()) % 24000
        return tod >= 13000 && tod <= 23000
      }
    } catch (e) { }
    try {
      var tod2 = Number(level.getDayTime()) % 24000
      return tod2 >= 13000 && tod2 <= 23000
    } catch (e2) { }
    try { return !level.isDay() } catch (e3) { }
    return false
  }

  function notify(player, key, args, color) {
    try {
      var comp
      var a = args || []
      if (a.length === 0) {
        comp = $Component.translatable(key)
      } else if (a.length === 1) {
        comp = $Component.translatable(key, String(a[0]))
      } else if (a.length === 2) {
        comp = $Component.translatable(key, String(a[0]), String(a[1]))
      } else {
        comp = $Component.translatable(key, String(a[0]), String(a[1]), String(a[2]))
      }
      comp = comp.withColor(color)
      if (typeof player.sendOverlayMessage === 'function') {
        player.sendOverlayMessage(comp)
      } else {
        player.displayClientMessage(comp, true)
      }
    } catch (e) {
      console.warn('[gy] notify failed for ' + key + ': ' + e)
    }
  }

  function entityTypeObj(entity) {
    if (!entity) return null
    try {
      if (typeof entity.getEntityType === 'function') return entity.getEntityType()
    } catch (e) { }
    try {
      if (typeof entity.getType === 'function') return entity.getType()
    } catch (e) { }
    return null
  }

  function entityTypeId(entity) {
    if (!entity) return ''
    try {
      var et = entityTypeObj(entity)
      if (et != null) {
        var k = $BuiltInRegistries.ENTITY_TYPE.getKey(et)
        if (k != null) return String(k)
      }
    } catch (e) { }
    return ''
  }

  function hasEntityTag(entity, tag) {
    if (!entity) return false
    var et = entityTypeObj(entity)
    if (et != null) {
      try {
        if (typeof et.builtInRegistryHolder === 'function' && et.builtInRegistryHolder().is(tag)) return true
      } catch (e) { }
      try {
        if (typeof et.is === 'function' && et.is(tag)) return true
      } catch (e2) { }
    }
    try {
      if (typeof entity.typeHolder === 'function' && entity.typeHolder().is(tag)) return true
    } catch (e3) { }
    return false
  }

  function isBoss(entity) {
    if (!entity) return false
    try {
      if (entity.getMaxHealth() > 101) return true
    } catch (e) { }
    return hasEntityTag(entity, BOSS_TAG)
  }

  function isUndead(entity) {
    if (!entity || (entity instanceof $Player)) return false
    try {
      if (typeof entity.isInvertedHealAndHarm === 'function' && entity.isInvertedHealAndHarm()) return true
    } catch (e) { }
    if (hasEntityTag(entity, UNDEAD_TAG)) return true
    var id = entityTypeId(entity)
    if (id.indexOf('graveyard:') === 0 && (entity instanceof $Enemy)) return true
    if (id.indexOf('zombie') >= 0 || id.indexOf('skeleton') >= 0 || id.indexOf('wither') >= 0 ||
        id.indexOf('phantom') >= 0 || id.indexOf('drowned') >= 0 || id.indexOf('husk') >= 0 ||
        id.indexOf('stray') >= 0 || id.indexOf('bogged') >= 0 || id.indexOf('zoglin') >= 0 ||
        id.indexOf('ghoul') >= 0 || id.indexOf('revenant') >= 0 || id.indexOf('wraith') >= 0 ||
        id.indexOf('reaper') >= 0 || id.indexOf('lich') >= 0) {
      return true
    }
    return false
  }

  function isHostileNonPlayer(entity) {
    if (!entity || !(entity instanceof $LivingEntity)) return false
    if (entity instanceof $Player) return false
    if (entity.isRemoved() || !entity.isAlive()) return false
    if (entity instanceof $Enemy) return true
    return entityTypeId(entity).indexOf('graveyard:') === 0
  }

  function isOwnedGhouling(entity, player) {
    if (!entity || entity.isRemoved() || !entity.isAlive()) return false
    if (entityTypeId(entity) !== 'graveyard:ghouling') return false
    try {
      if (typeof entity.isOwner === 'function' && entity.isOwner(player)) return true
    } catch (e) { }
    try {
      if (typeof entity.getOwnerUuid === 'function') {
        var ou = entity.getOwnerUuid()
        var pu = getUuidObj(player)
        if (ou != null && pu != null && ou.equals(pu)) return true
      }
    } catch (e) { }
    try {
      if (typeof entity.getOwner === 'function') {
        var ow = entity.getOwner()
        if (ow != null && ow.equals(player)) return true
      }
    } catch (e) { }
    return false
  }

  function getEquippedTier(player) {
    if (!player || player.isRemoved() || player.isSpectator()) return 0
    try {
      var inv = player.getCapability($CuriosCapability.INVENTORY)
      if (inv == null) return 0
      var handler = inv.getCurios().get('charm')
      if (handler == null) return 0
      var stacks = handler.getStacks()
      var highest = 0
      var i
      var id
      var idx
      for (i = 0; i < stacks.getSlots(); i++) {
        if (!inv.isSlotActive('charm', i)) continue
        id = String(CuriosUtils.itemId(stacks.getStackInSlot(i)))
        idx = TIER_IDS.indexOf(id)
        if (idx >= 0 && idx + 1 > highest) highest = idx + 1
      }
      return highest
    } catch (e) {
      return 0
    }
  }

  function maxSoulForTier(tier) {
    if (tier === 2) return 5
    if (tier >= 3) return 10
    return 0
  }

  function applyEffect(entity, effect, ticks, amp) {
    try {
      entity.addEffect(new $MobEffectInstance(effect, ticks, amp, false, false))
    } catch (e) { }
  }

  function removeTransient(player, attr, id) {
    try {
      var inst = player.getAttribute(attr)
      safeRemoveModifier(inst, id)
    } catch (e) { }
  }

  function setTransient(player, attr, id, amount, op) {
    try {
      var inst = player.getAttribute(attr)
      if (inst == null) return
      inst.addOrUpdateTransientModifier(new $AttributeModifier(id, amount, op))
    } catch (e) { }
  }

  function clearLegionModifiers(player) {
    removeTransient(player, $Attributes.MOVEMENT_SPEED, MOD_LEGION_SPEED)
    removeTransient(player, $Attributes.ARMOR, MOD_LEGION_ARMOR)
  }

  function restoreUndeadForOwner(ownerId) {
    var key
    var entry
    for (key in reducedMobs) {
      entry = reducedMobs[key]
      if (entry != null && entry.ownerId === ownerId) {
        try {
          var inst = entry.mob.getAttribute($Attributes.FOLLOW_RANGE)
          safeRemoveModifier(inst, MOD_UNDEAD_DETECT)
        } catch (e) { }
        delete reducedMobs[key]
      }
    }
  }

  function knockbackAway(target, cx, cz, strength) {
    var dx = target.getX() - cx
    var dz = target.getZ() - cz
    var dist = Math.sqrt(dx * dx + dz * dz)
    if (dist < 0.01) {
      dx = 1
      dz = 0
      dist = 1
    }
    try {
      target.knockback(strength, -(dx / dist), -(dz / dist))
    } catch (e) {
      try { target.push((dx / dist) * strength * 0.5, 0.2, (dz / dist) * strength * 0.5) } catch (e2) { }
    }
  }

  function spawnRing(level, cx, cy, cz, radius, colorHex) {
    try {
      var dust = new $DustParticleOptions(colorHex, 1.35)
      var count = Math.max(20, Math.floor(radius * 6))
      var i
      var ang
      var px
      var pz
      for (i = 0; i < count; i++) {
        ang = (Math.PI * 2 * i) / count
        px = cx + Math.cos(ang) * radius
        pz = cz + Math.sin(ang) * radius
        level.sendParticles(dust, px, cy + 0.6, pz, 1, 0.04, 0.08, 0.04, 0.0)
      }
    } catch (e) { }
  }

  function spawnSoulFireRing(level, cx, cy, cz, radius) {
    try {
      var count = Math.max(24, Math.floor(radius * 7))
      var i
      var ang
      var px
      var pz
      for (i = 0; i < count; i++) {
        ang = (Math.PI * 2 * i) / count
        px = cx + Math.cos(ang) * radius
        pz = cz + Math.sin(ang) * radius
        level.sendParticles($ParticleTypes.SOUL_FIRE_FLAME, px, cy + 0.5, pz, 1, 0.05, 0.12, 0.05, 0.02)
      }
    } catch (e) { }
  }

  function syncClientSnap(player, now, force) {
    if (!(player instanceof $ServerPlayer)) return
    var uid = getUuidStr(player)
    if (!uid) return
    var stacks = getSoulStacks(player)
    var activeRem = Math.max(0, Math.round(getReadyAt(player, KEY_ACTIVE_CD) - now))
    var shroudRem = Math.max(0, Math.round(getReadyAt(player, KEY_SHROUD_CD) - now))
    var prev = lastSyncState[uid]
    if (!force && prev != null) {
      var changed = prev.stacks !== stacks ||
        (prev.activeRem > 0) !== (activeRem > 0) ||
        (prev.shroudRem > 0) !== (shroudRem > 0)
      var activeDrift = (activeRem > 0 || shroudRem > 0) && (now - prev.gameTime >= 40)
      if (!changed && !activeDrift) return
    }
    lastSyncState[uid] = { stacks: stacks, activeRem: activeRem, shroudRem: shroudRem, gameTime: now }
    try {
      var tag = new $CompoundTag()
      tag.putInt('stacks', stacks)
      tag.putInt('activeRem', activeRem)
      tag.putInt('shroudRem', shroudRem)
      tag.putLong('gameTime', now)
      player.sendData(SYNC_CHANNEL, tag)
    } catch (e) { }
  }

  // ---- 核心机制实现 ----

  function handleClearWither(player) {
    try {
      if (player.hasEffect($MobEffects.WITHER)) {
        player.removeEffect($MobEffects.WITHER)
      }
    } catch (e) { }
  }

  function handleCurioTick(player, tier) {
    if (!(player instanceof $ServerPlayer) || !player.isAlive()) return
    var level = player.level
    var now = getGameTime(level)
    var uid = getUuidStr(player)

    // 维度切换检测：二阶/三阶开始魂火消退，并清理旧维度索敌修正
    var dimId = ''
    try { dimId = String(level.dimension().identifier()) } catch (e) {
      try { dimId = String(level.dimension().location()) } catch (e2) { }
    }
    if (lastDim[uid] && lastDim[uid] !== dimId) {
      restoreUndeadForOwner(uid)
      if (tier >= 2 && getSoulStacks(player) > 0) {
        lastCombatAt[uid] = now - 600 // 切维后立即进入消退
      }
    }
    lastDim[uid] = dimId

    // 凋零免疫
    handleClearWither(player)

    // 魂火脱战消退（二阶 20s / 三阶 30s）
    var stacks = getSoulStacks(player)
    var maxStacks = maxSoulForTier(tier)
    if (stacks > maxStacks) {
      stacks = maxStacks
      setSoulStacks(player, stacks)
    }
    if (tier >= 2 && stacks > 0) {
      var decayDelay = tier >= 3 ? 600 : 400
      var lastC = lastCombatAt[uid] || 0
      var lastD = lastDecayAt[uid] || 0
      if (now - lastC >= decayDelay && now - lastD >= 60) {
        lastDecayAt[uid] = now
        setSoulStacks(player, stacks - 1)
      }
    }

    // 三阶：非 Boss 亡灵主动索敌距离缩短 50%（受击后正常反击）与食尸鬼军团共鸣
    if (tier >= 3) {
      var detectRadius = 24
      var near = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(detectRadius))
      var px = player.getX()
      var py = player.getY()
      var pz = player.getZ()
      var rSq = detectRadius * detectRadius
      var i
      var target
      var mobKey
      for (i = 0; i < near.size(); i++) {
        target = near.get(i)
        if (!isHostileNonPlayer(target)) continue
        if (target.distanceToSqr(px, py, pz) > rSq) continue
        if ((target instanceof $Mob) && isUndead(target) && !isBoss(target)) {
          try {
            mobKey = getUuidStr(target)
            var alreadyHit = target.getLastHurtByPlayer() != null && target.getLastHurtByPlayer().equals(player)
            if (alreadyHit) {
              if (reducedMobs[mobKey] != null) {
                try { safeRemoveModifier(target.getAttribute($Attributes.FOLLOW_RANGE), MOD_UNDEAD_DETECT) } catch (eRm) { }
                delete reducedMobs[mobKey]
              }
            } else if (reducedMobs[mobKey] == null) {
              var fr = target.getAttribute($Attributes.FOLLOW_RANGE)
              if (fr != null) {
                fr.addOrUpdateTransientModifier(new $AttributeModifier(MOD_UNDEAD_DETECT, -0.5, $AttributeOp.ADD_MULTIPLIED_TOTAL))
                reducedMobs[mobKey] = { mob: target, ownerId: uid }
              }
            }
          } catch (e) { }
        }
      }

      // 清理三阶已离开范围或已死亡的亡灵索敌修正
      var rk
      var rentry
      for (rk in reducedMobs) {
        rentry = reducedMobs[rk]
        if (rentry == null || rentry.ownerId !== uid) continue
        if (rentry.mob.isRemoved() || !rentry.mob.isAlive() || rentry.mob.distanceToSqr(px, py, pz) > 32 * 32) {
          try {
            var rInst = rentry.mob.getAttribute($Attributes.FOLLOW_RANGE)
            safeRemoveModifier(rInst, MOD_UNDEAD_DETECT)
          } catch (e) { }
          delete reducedMobs[rk]
        }
      }

      // 三阶：食尸鬼军团共鸣（28 格内属于当前玩家的存活食尸鬼从者）
      var ghouls = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(28))
      var ghoulCount = 0
      var g
      var doHeal = (player.tickCount % 80 === 0)
      for (i = 0; i < ghouls.size(); i++) {
        g = ghouls.get(i)
        if (!isOwnedGhouling(g, player)) continue
        if (g.distanceToSqr(px, py, pz) > 28 * 28) continue
        ghoulCount++
        if (doHeal && g.getHealth() < g.getMaxHealth()) {
          g.heal(2.0)
        }
      }
      if (ghoulCount > 0) {
        setTransient(player, $Attributes.MOVEMENT_SPEED, MOD_LEGION_SPEED, 0.08, $AttributeOp.ADD_MULTIPLIED_TOTAL)
        var bonusArmor = Math.min(2.0, ghoulCount * 0.5)
        setTransient(player, $Attributes.ARMOR, MOD_LEGION_ARMOR, bonusArmor, $AttributeOp.ADD_VALUE)
      } else {
        clearLegionModifiers(player)
      }

      // 三阶：坟冢护幕（生命值首次跌破最大生命 35%，冷却 75s）
      var maxHp = player.getMaxHealth()
      var hp = player.getHealth()
      var threshold = maxHp * 0.35
      var wasAbove = lastShroudCheck[uid] !== false
      if (hp >= threshold) {
        lastShroudCheck[uid] = true
      } else if (wasAbove) {
        lastShroudCheck[uid] = false
        triggerGraveShroud(player, now)
      }
    } else {
      clearLegionModifiers(player)
      restoreUndeadForOwner(uid)
    }

    syncClientSnap(player, now, false)
  }

  function triggerGraveShroud(player, now) {
    var readyAt = getReadyAt(player, KEY_SHROUD_CD)
    if (now < readyAt) return

    setReadyAt(player, KEY_SHROUD_CD, now + 1500) // 75s
    var cur = getSoulStacks(player)
    var used = Math.min(5, cur)
    if (used > 0) setSoulStacks(player, cur - used)

    // 清除失明、黑暗、缓慢
    try { player.removeEffect($MobEffects.BLINDNESS) } catch (e) { }
    try { player.removeEffect($MobEffects.DARKNESS) } catch (e) { }
    try { player.removeEffect($MobEffects.SLOWNESS) } catch (e) { }

    // 击退贴脸敌对生物
    var level = player.level
    var close = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(4.5))
    var i
    var t
    for (i = 0; i < close.size(); i++) {
      t = close.get(i)
      if (!isHostileNonPlayer(t)) continue
      knockbackAway(t, player.getX(), player.getZ(), 0.75)
    }

    // 给予 6s 伤害吸收（基础 8 + 每层 2，上限 18）与 4s 速度 II
    var absorbAmount = Math.min(18, 8 + used * 2)
    try {
      player.setAbsorptionAmount(Math.max(player.getAbsorptionAmount(), absorbAmount))
    } catch (e) {
      var amp = Math.max(0, Math.floor(absorbAmount / 4) - 1)
      applyEffect(player, $MobEffects.ABSORPTION, 120, amp)
    }
    applyEffect(player, $MobEffects.SPEED, 80, 1)
    spawnSoulFireRing(level, player.getX(), player.getY(), player.getZ(), 4.5)
    syncClientSnap(player, now, true)
    notify(player, 'msg.gy.shroud_trigger', [String(absorbAmount)], 0x45E3FF)
  }

  function onModifyIncoming(player, source, tier) {
    if (!(player instanceof $ServerPlayer)) return 1
    handleClearWither(player)
    if (tier < 2 || source == null) return 1
    var attacker = getSourceEntity(source)
    if (attacker != null && isUndead(attacker)) {
      return tier >= 3 ? 0.75 : 0.90
    }
    return 1
  }

  function onCurioHit(player, target, tier) {
    if (!(player instanceof $ServerPlayer) || !player.isAlive()) return
    if (!isHostileNonPlayer(target)) return
    var now = getGameTime(player.level)
    var uid = getUuidStr(player)
    lastCombatAt[uid] = now

    // 受击后立即恢复亡灵原本的索敌距离，正常反击
    var hitKey = getUuidStr(target)
    if (reducedMobs[hitKey] != null) {
      try { safeRemoveModifier(target.getAttribute($Attributes.FOLLOW_RANGE), MOD_UNDEAD_DETECT) } catch (eRm) { }
      delete reducedMobs[hitKey]
    }

    if (tier < 2) return
    if (!isUndead(target)) return

    var buffActive = now < (soulBuffUntil[uid] || 0)
    if (!buffActive) {
      var stacks = getSoulStacks(player)
      if (stacks <= 0) return
      var nextStacks = stacks - 1
      setSoulStacks(player, nextStacks)
      soulBuffUntil[uid] = now + SOUL_BUFF_TICKS
      syncClientSnap(player, now, true)
      notify(player, 'msg.gy.soul_buff', [String(nextStacks), String(maxSoulForTier(tier))], 0x7DD3FC)
    }

    dealMagicDamage(player.level, target, player.level.damageSources().magic(), 1.5)
    applyEffect(target, $MobEffects.SLOWNESS, 60, 0)
  }

  function onActiveSkill(player, tier) {
    if (!(player instanceof $ServerPlayer) || !player.isAlive()) return
    if (tier < 2) return

    var level = player.level
    var now = getGameTime(level)
    var readyAt = getReadyAt(player, KEY_ACTIVE_CD)
    if (now < readyAt) {
      var remSec = ((readyAt - now) / 20).toFixed(1)
      notify(player, 'msg.gy.active_cd', [remSec], 0xFBBF24)
      return
    }

    var stacks = getSoulStacks(player)
    var px = player.getX()
    var py = player.getY()
    var pz = player.getZ()
    var i
    var t
    var radius
    var dmg
    var targets

    if (tier === 2) {
      if (stacks < 1) {
        notify(player, 'msg.gy.need_soul', [], 0xF87171)
        return
      }
      setSoulStacks(player, 0)
      setReadyAt(player, KEY_ACTIVE_CD, now + 600) // 30s
      radius = 4 + stacks * 0.5
      dmg = 2 + stacks * 2
      targets = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(radius))
      for (i = 0; i < targets.size(); i++) {
        t = targets.get(i)
        if (!isHostileNonPlayer(t)) continue
        if (t.distanceToSqr(px, py, pz) > radius * radius) continue
        dealMagicDamage(level, t, level.damageSources().indirectMagic(player, player), dmg)
        knockbackAway(t, px, pz, 0.45)
      }
      applyEffect(player, $MobEffects.REGENERATION, 120, 0)
      spawnSoulFireRing(level, px, py, pz, radius)
      syncClientSnap(player, now, true)
      notify(player, 'msg.gy.t2_cast', [String(stacks)], 0x7DD3FC)
      return
    }

    // 三阶：五契号令（冷却 22s，跨死亡保留）
    setReadyAt(player, KEY_ACTIVE_CD, now + 440)
    if (stacks <= 0) {
      // 0 层保底
      radius = 6
      dmg = 6
      targets = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(radius))
      for (i = 0; i < targets.size(); i++) {
        t = targets.get(i)
        if (!isHostileNonPlayer(t)) continue
        if (t.distanceToSqr(px, py, pz) > radius * radius) continue
        dealMagicDamage(level, t, level.damageSources().indirectMagic(player, player), dmg)
        knockbackAway(t, px, pz, 0.65)
      }
      applyEffect(player, $MobEffects.SPEED, 100, 0)
      spawnSoulFireRing(level, px, py, pz, radius)
      syncClientSnap(player, now, true)
      notify(player, 'msg.gy.t3_cast_zero', [], 0xC8D3E0)
      return
    }

    // 1–10 层
    setSoulStacks(player, 0)
    radius = 6 + stacks * 0.5
    dmg = 6 + stacks * 2.5
    targets = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(radius))
    for (i = 0; i < targets.size(); i++) {
      t = targets.get(i)
      if (!isHostileNonPlayer(t)) continue
      if (t.distanceToSqr(px, py, pz) > radius * radius) continue
      dealMagicDamage(level, t, level.damageSources().indirectMagic(player, player), dmg)
      knockbackAway(t, px, pz, 0.6)
      if (isUndead(t) && !isBoss(t)) {
        applyEffect(t, $MobEffects.WEAKNESS, 100, 1)
        applyEffect(t, $MobEffects.SLOWNESS, 100, 1)
      }
    }

    // 强化 28 格内属于当前玩家的食尸鬼从者 10s（力量 II + 生命恢复 II + 速度 I）
    var ghouls = level.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(28))
    var g
    for (i = 0; i < ghouls.size(); i++) {
      g = ghouls.get(i)
      if (!isOwnedGhouling(g, player)) continue
      if (g.distanceToSqr(px, py, pz) > 28 * 28) continue
      applyEffect(g, $MobEffects.STRENGTH, 200, 1)
      applyEffect(g, $MobEffects.REGENERATION, 200, 1)
      applyEffect(g, $MobEffects.SPEED, 200, 0)
    }

    // 满层释放轮换展示五色粒子环（纯视觉）
    if (stacks >= 10) {
      var p = getPersisted(player)
      var idx = p.getIntOr(KEY_PACT_IDX, 0) % PACT_COLORS.length
      spawnRing(level, px, py, pz, radius, PACT_COLORS[idx])
      p.putInt(KEY_PACT_IDX, (idx + 1) % PACT_COLORS.length)
      savePersisted(player, p)
    } else {
      spawnSoulFireRing(level, px, py, pz, radius)
    }
    syncClientSnap(player, now, true)
    notify(player, 'msg.gy.t3_cast', [String(stacks)], 0xD8B4FE)
  }

  function onUnequip(player, tier) {
    if (!player) return
    var uid = getUuidStr(player)
    clearLegionModifiers(player)
    restoreUndeadForOwner(uid)
    delete soulBuffUntil[uid]
  }

  // ---- 事件处理（由 KubeCurios onKill 与 server_scripts 转发） ----

  var lastKillTargetUuid = {} // wearerUuid -> { targetUuid, tick } 防重复结算

  function onCurioKill(attacker, dead, tier) {
    if (!(attacker instanceof $ServerPlayer) || !attacker.isAlive()) return
    if (!dead || tier <= 0) return
    if (!isUndead(dead)) return

    var level = attacker.level
    var now = getGameTime(level)
    var uid = getUuidStr(attacker)
    var deadUid = getUuidStr(dead)
    var prev = lastKillTargetUuid[uid]
    if (prev && prev.targetUuid === deadUid && now - prev.tick <= 2) return
    lastKillTargetUuid[uid] = { targetUuid: deadUid, tick: now }

    lastCombatAt[uid] = now

    // 一阶需光照 <= 7 或夜晚
    if (tier === 1) {
      var light = 15
      try { light = level.getMaxLocalRawBrightness(attacker.blockPosition()) } catch (e) { }
      var isNight = isNightTime(level)
      if (light > 7 && !isNight) return
    }

    // 击杀回血冷却：4s / 3s / 2s，回复：1 / 2 / 3
    var healCd = tier === 1 ? 80 : (tier === 2 ? 60 : 40)
    var healAmt = tier === 1 ? 1.0 : (tier === 2 ? 2.0 : 3.0)
    if (now >= (lastKillHealAt[uid] || 0)) {
      lastKillHealAt[uid] = now + healCd
      if (attacker.getHealth() < attacker.getMaxHealth()) {
        attacker.heal(healAmt)
      }
    }

    // 二/三阶积攒魂火（击杀亡灵 +3）
    if (tier >= 2) {
      var cur = getSoulStacks(attacker)
      var maxS = maxSoulForTier(tier)
      var next = Math.min(maxS, cur + 3)
      if (next > cur) {
        setSoulStacks(attacker, next)
        syncClientSnap(attacker, now, true)
        notify(attacker, 'msg.gy.soul_gain', [String(next), String(maxS)], 0x7DD3FC)
      } else {
        syncClientSnap(attacker, now, true)
      }
    }
  }

  // 击杀亡灵回血 + 积攒魂火（兼顾玩家死亡瞬态清理与 onKill 兜底）
  function onEntityDeath(event) {
    var dead = event.getEntity()
    if (!dead) return

    // 玩家死亡时清理瞬态状态（冷却与魂火保留在 PlayerPersisted）
    if (dead instanceof $ServerPlayer) {
      var deadUid = getUuidStr(dead)
      clearLegionModifiers(dead)
      restoreUndeadForOwner(deadUid)
      delete lastShroudCheck[deadUid]
      delete lastKillTargetUuid[deadUid]
      delete soulBuffUntil[deadUid]
      return
    }

    if (!isUndead(dead)) return
    var source = event.getSource()
    if (!source) return
    var attacker = getSourceEntity(source)
    if (!(attacker instanceof $ServerPlayer) || !attacker.isAlive()) return

    var tier = getEquippedTier(attacker)
    if (tier <= 0) return
    onCurioKill(attacker, dead, tier)
  }

  // 20 tick 节流保险（处理魂火同步及未走 onTick 的兜底清理）
  function onPlayerTick(player) {
    if (player.level.isClientSide()) return
    var tier = getEquippedTier(player)
    if (tier === 0) {
      var uid = getUuidStr(player)
      clearLegionModifiers(player)
      restoreUndeadForOwner(uid)
      return
    }
    handleClearWither(player)
  }

  // 挂载到 startup 可写 global，供 startup_scripts 与 server_scripts 只读调用
  global.gyLantern = {
    onCurioTick: handleCurioTick,
    modifyIncoming: onModifyIncoming,
    onCurioHit: onCurioHit,
    onCurioKill: onCurioKill,
    onActiveSkill: onActiveSkill,
    onUnequip: onUnequip,
    onEntityDeath: onEntityDeath,
    onPlayerTick: onPlayerTick,
    setClientState: function (tag, player) {
      if (tag == null) {
        clientSnap = { stacks: 0, activeRem: 0, shroudRem: 0, gameTime: 0 }
        return
      }
      var recv = 0
      try {
        if (player != null && player.level != null) recv = getGameTime(player.level)
      } catch (e) { }
      clientSnap = {
        stacks: Number(tag.getIntOr('stacks', 0)),
        activeRem: Number(tag.getIntOr('activeRem', 0)),
        shroudRem: Number(tag.getIntOr('shroudRem', 0)),
        gameTime: recv > 0 ? recv : Number(tag.getLongOr('gameTime', 0))
      }
    },
    getClientStacks: function () { return clientSnap.stacks },
    getClientCooldown: function (player, key) {
      if (!player || !player.level) return 0
      var elapsed = Math.max(0, getGameTime(player.level) - clientSnap.gameTime)
      if (key === KEY_ACTIVE_CD) return Math.max(0, clientSnap.activeRem - elapsed)
      if (key === KEY_SHROUD_CD) return Math.max(0, clientSnap.shroudRem - elapsed)
      return 0
    }
  }

  // 玩家登出时清理无需跨重登保留的内存表项，避免长期运行内存累积
  try {
    var $PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
    NativeEvents.onEvent($PlayerLoggedOutEvent, function (event) {
      try {
        var player = event.getEntity()
        if (!player) return
        var uid = getUuidStr(player)
        if (!uid) return
        restoreUndeadForOwner(uid)
        delete lastCombatAt[uid]
        delete lastDecayAt[uid]
        delete soulBuffUntil[uid]
        delete lastKillHealAt[uid]
        delete lastDim[uid]
        delete lastShroudCheck[uid]
        delete lastKillTargetUuid[uid]
        delete lastSyncState[uid]
      } catch (e) { }
    })
  } catch (e) { }
})()
