// 《秘术织锦》主线饰品 — 第五/六幕终局核心：未织之梭 + 秘术织锦 · 终章吊坠（7 条半神级词条）
// 兼容基线：MC 26.1.2 / NeoForge 26.1.2.130 / KubeJS 8.0.8 / Rhino 2101.2.8 / KubeCurios 1.5.0
(function () {
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  var OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
  var ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var MobEffectCategory = Java.loadClass('net.minecraft.world.effect.MobEffectCategory')
  var DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var UUID = Java.loadClass('java.util.UUID')
  var HashSet = Java.loadClass('java.util.HashSet')
  var JavaString = Java.loadClass('java.lang.String')

  var EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var LivingChangeTargetEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent')
  var LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var MobEffectApplicableEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable')
  var EffectResult = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')
  var LivingDeathEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDeathEvent')
  var PlayerLoggedInEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedInEvent')
  var PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
  var ServerTickPostEvent = Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Post')
  var ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  var CurioActiveSkill = Java.loadClass('com.aurelith.kubecurios.script.CurioActiveSkill')

  var ID_UNWOVEN = 'tt:finale_unwoven_pendant'
  var ID_FINALE = 'tt:finale_thaumic_tapestry_pendant'
  var CD_CAP_TICKS = 60 // 3 seconds
  var PROVOKE_TICKS = 600 // 30 seconds of retaliation after player hits a mob
  var REWARD_RADIUS_SQ = 64 * 64
  var IS_TAG_SIG = 'is(net.minecraft.tags.TagKey)'
  var PLAY_SOUND_SIG = 'playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'

  var THREAD_NAMES = {
    'tt:thread_origin': '初源之线',
    'tt:thread_twilight': '黄昏之线',
    'tt:thread_sky': '苍穹之线',
    'tt:thread_abyss_astral': '渊星之线'
  }

  var BOSS_THREAD_MAP = {
    // 初源之线
    'minecraft:ender_dragon': 'tt:thread_origin',
    'minecraft:wither': 'tt:thread_origin',
    // 黄昏之线
    'twilightforest:hydra': 'tt:thread_twilight',
    'twilightforest:ur_ghast': 'tt:thread_twilight',
    'twilightforest:snow_queen': 'tt:thread_twilight',
    'graveyard:lich': 'tt:thread_twilight',
    // 苍穹之线
    'upfall:fold_warden': 'tt:thread_sky',
    // 渊星之线（深暗虚空 + 星界维度终局 Boss）
    'the_deep_void:apostle_boss': 'tt:thread_abyss_astral',
    'the_deep_void:weaver_of_souls_boss': 'tt:thread_abyss_astral',
    'the_deep_void:primordial_bone_crawler': 'tt:thread_abyss_astral',
    'the_deep_void:misanthropic_hivemind': 'tt:thread_abyss_astral',
    'the_deep_void:harbinger_of_cataclysm': 'tt:thread_abyss_astral',
    'the_deep_void:sage_of_wrath': 'tt:thread_abyss_astral',
    'the_deep_void:false_hydra': 'tt:thread_abyss_astral',
    'astral_dimension:void_titan': 'tt:thread_abyss_astral',
    'astral_dimension:void_giant': 'tt:thread_abyss_astral',
    'astral_dimension:void_visage': 'tt:thread_abyss_astral',
    'astral_dimension:angel_boss': 'tt:thread_abyss_astral',
    'astral_dimension:tower_of_malice': 'tt:thread_abyss_astral',
    'astral_dimension:anomal': 'tt:thread_abyss_astral',
    'astral_dimension:jailor': 'tt:thread_abyss_astral'
  }

  var ENV_KEYWORDS = [
    'fall', 'fire', 'lava', 'hot_floor', 'campfire', 'drown', 'in_wall',
    'cramming', 'freeze', 'lightning', 'cactus', 'sweet_berry', 'stalactite',
    'stalagmite', 'starve', 'wither', 'poison', 'bleed', 'bleeding', 'corrupt',
    'taint', 'veil_gas', 'rot', 'void_sickness', 'ichor_burn', 'blood_boil',
    'abyssal_burn', 'dry_out', 'fly_into_wall', 'out_of_world'
  ]

  var activeWearers = {}     // uuid -> true (wearing finale pendant)
  var rewardedBossUuids = {} // bossUuid -> true (dedup between quota hook & fallback death event)
  var rewardedCount = 0
  var vanillaCdStart = {}    // playerUuid|itemId -> firstSeenTick
  var provokedBy = {}        // mobUuid|playerUuid -> expireTick
  var provokedCount = 0
  var errCount = {}

  function logErr(key, msg) {
    var n = (errCount[key] || 0) + 1
    errCount[key] = n
    if (n <= 5) console.error('[tt_mainline_act5] ' + msg + ' (#' + n + ')')
  }

  function getPitchYaw(entity) {
    if (entity == null) return { pitch: 0.0, yaw: 0.0 }
    try {
      var rot = entity.getRotationVector()
      if (rot != null) return { pitch: Number(rot.x), yaw: Number(rot.y) }
    } catch (e) {}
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

  function hasCurioInSlot(player, slot, targetId) {
    if (player == null || player.isSpectator() || player.isRemoved()) return false
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return false
    var handler = inv.getCurios().get(slot)
    if (handler == null) return false
    var stacks = handler.getStacks()
    var i
    var st
    for (i = 0; i < stacks.getSlots(); i++) {
      if (!inv.isSlotActive(slot, i)) continue
      st = stacks.getStackInSlot(i)
      if (st == null || st.isEmpty()) continue
      if (CuriosUtils.itemId(st) === targetId) return true
    }
    return false
  }

  function isWearingFinale(player) {
    return hasCurioInSlot(player, 'necklace', ID_FINALE)
  }

  function isWearingUnwoven(player) {
    return hasCurioInSlot(player, 'necklace', ID_UNWOVEN)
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

  function giveItemOrDrop(player, itemIdStr) {
    try {
      var item = BuiltInRegistries.ITEM.getValue(Identifier.parse(itemIdStr))
      if (item == null) return false
      var st = new ItemStack(item, 1)
      var added = Boolean(player.getInventory().add(st))
      if (!added && !st.isEmpty()) {
        var ie = new ItemEntity(player.level, Number(player.getX()), Number(player.getY()) + 0.4, Number(player.getZ()), st)
        ie.setPickUpDelay(0)
        player.level.addFreshEntity(ie)
      }
      return true
    } catch (e) {
      logErr('giveItem', '发放奖励失败 (' + itemIdStr + '): ' + e)
      return false
    }
  }

  function playSound(level, x, y, z, sound, vol, pitch) {
    if (sound == null || level == null) return
    var ev = typeof sound.value === 'function' ? sound.value() : sound
    if (ev == null) return
    try { level[PLAY_SOUND_SIG](null, x, y, z, ev, SoundSource.PLAYERS, vol, pitch) } catch (e) {}
  }

  function isHarmfulEffectHolder(holder) {
    if (holder == null) return false
    try {
      var eff = typeof holder.value === 'function' ? holder.value() : holder
      return eff != null && eff.getCategory() === MobEffectCategory.HARMFUL
    } catch (e) {
      return false
    }
  }

  function clearHarmfulEffects(player) {
    if (player == null) return
    try {
      var active = player.getActiveEffects()
      if (active == null || active.isEmpty()) return
      var toRemove = []
      var it = active.iterator()
      var inst
      var holder
      while (it.hasNext()) {
        inst = it.next()
        if (inst == null) continue
        holder = inst.getEffect()
        if (isHarmfulEffectHolder(holder)) toRemove.push(holder)
      }
      var i
      for (i = 0; i < toRemove.length; i++) {
        player.removeEffect(toRemove[i])
      }
    } catch (e) {}
  }

  function markProvoked(mob, player, now) {
    if (mob == null || player == null) return
    var mUuid = entityUuid(mob)
    var pUuid = entityUuid(player)
    if (!mUuid || !pUuid) return
    var key = mUuid + '|' + pUuid
    if (provokedBy[key] === undefined) {
      if (provokedCount > 2048) {
        var allKeys = Object.keys(provokedBy)
        var i
        for (i = 0; i < allKeys.length; i++) {
          if (provokedBy[allKeys[i]] <= now) {
            delete provokedBy[allKeys[i]]
            provokedCount = provokedCount - 1
          }
        }
        if (provokedCount > 2048) {
          provokedBy = {}
          provokedCount = 0
        }
      }
      provokedCount = provokedCount + 1
    }
    provokedBy[key] = now + PROVOKE_TICKS
  }

  function isProvoked(mob, player, now) {
    if (mob == null || player == null) return false
    try {
      if (mob.getLastHurtByMob() === player) return true
    } catch (e) {}
    var mUuid = entityUuid(mob)
    var pUuid = entityUuid(player)
    if (!mUuid || !pUuid) return false
    var key = mUuid + '|' + pUuid
    var exp = provokedBy[key]
    if (exp === undefined) return false
    if (now < exp) return true
    delete provokedBy[key]
    if (provokedCount > 0) provokedCount = provokedCount - 1
    return false
  }

  function clearNearbyAggro(player, radius) {
    var level = player.level
    var srv = level != null ? level.getServer() : null
    var now = srv != null ? overworldNow(srv) : 0
    var mobs = level.getEntitiesOfClass(Mob, player.getBoundingBox().inflate(radius))
    var i
    var m
    for (i = 0; i < mobs.size(); i++) {
      m = mobs.get(i)
      if (m == null) continue
      if (isProvoked(m, player, now)) continue
      try {
        if (m.getTarget() === player) m.setTarget(null)
        CuriosUtils.clearAggro(m, player)
      } catch (e) {}
    }
  }

  function liftOutOfVoid(player) {
    var level = player.level
    var safeY = Math.max(Number(level.getMinY()) + 32, 64)
    player.resetFallDistance()
    player.setDeltaMovement(new Vec3(0, 0.25, 0))
    player.hurtMarked = true
    var pyVoid = getPitchYaw(player)
    try {
      player.teleportTo(level, Number(player.getX()), safeY, Number(player.getZ()), new HashSet(), pyVoid.yaw, pyVoid.pitch, false)
    } catch (e) {
      try { player.teleportTo(Number(player.getX()), safeY, Number(player.getZ())) } catch (e2) {}
    }
    try {
      var ab = player.getAbilities()
      if (ab != null && Boolean(ab.mayfly) && !Boolean(ab.flying)) {
        ab.flying = true
        player.onUpdateAbilities()
      }
    } catch (eFl) {}
  }

  function isEnvDamage(src, msgId, typeId) {
    try {
      if (Boolean(src[IS_TAG_SIG](DamageTypeTags.IS_FALL)) ||
          Boolean(src[IS_TAG_SIG](DamageTypeTags.IS_FIRE)) ||
          Boolean(src[IS_TAG_SIG](DamageTypeTags.IS_DROWNING)) ||
          Boolean(src[IS_TAG_SIG](DamageTypeTags.IS_FREEZING)) ||
          Boolean(src[IS_TAG_SIG](DamageTypeTags.IS_LIGHTNING))) {
        return true
      }
    } catch (e) {}
    var i
    var kw
    for (i = 0; i < ENV_KEYWORDS.length; i++) {
      kw = ENV_KEYWORDS[i]
      if (msgId && msgId.indexOf(kw) >= 0) return true
      if (typeId && typeId.indexOf(kw) >= 0) return true
    }
    return false
  }

  function handleBossKilled(boss, bossId, contribMap) {
    if (boss == null || !bossId) return
    var isDeadGod = bossId === 'macabre:dead_god'
    var threadId = BOSS_THREAD_MAP[bossId] || null
    if (!isDeadGod && !threadId) return

    var bossUuid = entityUuid(boss)
    if (bossUuid) {
      if (rewardedBossUuids[bossUuid] === true) return
      if (rewardedCount > 1024) { rewardedBossUuids = {}; rewardedCount = 0 }
      rewardedBossUuids[bossUuid] = true
      rewardedCount = rewardedCount + 1
    }

    var level = boss.level
    var server = level != null ? level.getServer() : null
    if (server == null) return
    var bossDim = dimId(level)
    var bx = Number(boss.getX())
    var by = Number(boss.getY())
    var bz = Number(boss.getZ())

    var eligibleMap = {}
    var plList = server.getPlayerList()
    var k
    var foundP
    if (contribMap != null) {
      var cKeys = Object.keys(contribMap)
      for (k = 0; k < cKeys.length; k++) {
        if (Number(contribMap[cKeys[k]]) > 0) {
          foundP = findPlayerByUuid(server, cKeys[k])
          if (foundP != null && isServerPlayer(foundP)) {
            eligibleMap[cKeys[k]] = foundP
          }
        }
      }
    }

    var allPlayers = plList.getPlayers()
    var i
    var p
    var dx
    var dy
    var dz
    for (i = 0; i < allPlayers.size(); i++) {
      p = allPlayers.get(i)
      if (!isServerPlayer(p) || p.isSpectator() || !p.isAlive()) continue
      if (dimId(p.level) !== bossDim) continue
      dx = Number(p.getX()) - bx
      dy = Number(p.getY()) - by
      dz = Number(p.getZ()) - bz
      if (dx * dx + dy * dy + dz * dz <= REWARD_RADIUS_SQ) {
        eligibleMap[entityUuid(p)] = p
      }
    }

    var eKeys = Object.keys(eligibleMap)
    if (isDeadGod) {
      for (i = 0; i < eKeys.length; i++) {
        p = eligibleMap[eKeys[i]]
        if (giveItemOrDrop(p, ID_UNWOVEN)) {
          playSound(p.level, p.getX(), p.getY() + 1.0, p.getZ(), SoundEvents.UI_TOAST_CHALLENGE_COMPLETE, 0.9, 1.1)
        }
      }
      if (eKeys.length > 0) {
        try {
          plList.broadcastSystemMessage(Component.literal('✦ 亡神陨落！所有参战者获得了「未织之梭」，凯旋巡礼现已开启！').withColor(0xFDE047), false)
        } catch (eBc) {}
      }
      return
    }

    if (threadId != null) {
      var tName = THREAD_NAMES[threadId] || threadId
      for (i = 0; i < eKeys.length; i++) {
        p = eligibleMap[eKeys[i]]
        if (!isWearingUnwoven(p)) continue
        if (giveItemOrDrop(p, threadId)) {
          playSound(p.level, p.getX(), p.getY() + 1.0, p.getZ(), SoundEvents.UI_TOAST_CHALLENGE_COMPLETE, 0.75, 1.35)
          try {
            p.tell(Component.literal('✦ 凯旋巡礼：你织得了「' + tName + '」！').withColor(0xE879F9))
          } catch (eT) {}
        }
      }
    }
  }

  function clampAllCurioCooldowns(player, now) {
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return
    var pUuid = entityUuid(player)
    var cds = player.getCooldowns()
    var seenKeys = {}
    var map = inv.getCurios()
    var slotIt = map.keySet().iterator()
    var slotName
    var handler
    var stacks
    var i
    var st
    var id
    var remAct
    var remFat
    var vKey
    var startTick
    while (slotIt.hasNext()) {
      slotName = slotIt.next()
      handler = map.get(slotName)
      if (handler == null) continue
      stacks = handler.getStacks()
      for (i = 0; i < stacks.getSlots(); i++) {
        if (!inv.isSlotActive(slotName, i)) continue
        st = stacks.getStackInSlot(i)
        if (st == null || st.isEmpty()) continue
        id = CuriosUtils.itemId(st)
        if (!id) continue
        // 1. KubeCurios 主动技能冷却钳制 <= 60 tick (3s)
        try {
          remAct = Number(CurioActiveSkill.remainingTicks(player, id))
          if (remAct > CD_CAP_TICKS) {
            CuriosUtils.setActiveSkillCooldownSeconds(player, id, 3.0)
          }
        } catch (eAct) {}
        // 2. KubeCurios 免死冷却钳制 <= 60 tick (3s)
        try {
          remFat = Number(CuriosUtils.fatalDamageCooldownRemaining(player, id))
          if (remFat > CD_CAP_TICKS) {
            CuriosUtils.setFatalDamageCooldown(player, id, CD_CAP_TICKS)
          }
        } catch (eFat) {}
        // 3. 原版物品冷却（零反射：记录首次见到冷却的 tick，满 60 tick 后立即清除）
        try {
          if (cds != null && Boolean(cds.isOnCooldown(st))) {
            vKey = pUuid + '|' + id
            seenKeys[vKey] = true
            startTick = vanillaCdStart[vKey]
            if (startTick === undefined) {
              vanillaCdStart[vKey] = now
            } else if (now - startTick >= CD_CAP_TICKS) {
              var grp = cds.getCooldownGroup(st)
              if (grp != null) cds.removeCooldown(grp)
              delete vanillaCdStart[vKey]
            }
          }
        } catch (eVan) {}
      }
    }

    // 清理该玩家已结束的原版冷却跟踪键
    var prefix = pUuid + '|'
    var allV = Object.keys(vanillaCdStart)
    for (i = 0; i < allV.length; i++) {
      vKey = allV[i]
      if (vKey.indexOf(prefix) === 0 && seenKeys[vKey] !== true) {
        delete vanillaCdStart[vKey]
      }
    }

    // 4. 通知本仓库自定义服务端冷却表同步钳制至 60 tick
    var customApis = ['ttTwilight', 'ttMainlineAct2', 'ttMainlineAct3']
    var apiObj
    for (i = 0; i < customApis.length; i++) {
      try {
        apiObj = typeof global !== 'undefined' && global ? (global[customApis[i]] || (typeof global.get === 'function' ? global.get(customApis[i]) : null)) : null
        if (apiObj && typeof apiObj.clampCooldowns === 'function') {
          apiObj.clampCooldowns(player, CD_CAP_TICKS)
        }
      } catch (eCust) {}
    }
  }

  // ===== 7 条半神级词条事件 =====

  // 词条 1：所有敌对生物对你中立（不主动攻击，但被你攻击后会还手）
  NativeEvents.onEvent(EventPriority.HIGHEST, LivingChangeTargetEvent, function (event) {
    var newTarget = event.getNewAboutToBeSetTarget()
    if (!(newTarget instanceof ServerPlayer) || newTarget.isRemoved()) return
    if (!isWearingFinale(newTarget)) return
    var mob = event.getEntity()
    var srv = (newTarget.level != null) ? newTarget.level.getServer() : null
    var now = srv != null ? overworldNow(srv) : 0
    if (isProvoked(mob, newTarget, now)) return
    event.setNewAboutToBeSetTarget(null)
    try { event.setCanceled(true) } catch (eCancel) {}
  })

  // 词条 8：免疫所有负面效果（拦截施加 + 定时清理已有负面状态）
  NativeEvents.onEvent(EventPriority.HIGHEST, MobEffectApplicableEvent, function (event) {
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    if (!isWearingFinale(target)) return
    var inst = event.getEffectInstance()
    if (inst == null) return
    if (isHarmfulEffectHolder(inst.getEffect())) {
      event.setResult(EffectResult.DO_NOT_APPLY)
    }
  })

  // 词条 5 & 6：免疫所有环境伤害 + 无视所有无来源伤害（仅豁免 /kill）
  NativeEvents.onEvent(EventPriority.HIGHEST, LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    if (!isWearingFinale(target)) return
    var src = event.getSource()
    if (src == null) return

    var msgId = sourceMsgIdOf(src)
    var typeId = sourceTypeIdOf(src)
    if (msgId === 'generic_kill' || typeId === 'minecraft:generic_kill') return

    // 词条 6：无来源伤害全免疫（虚空顺手托起）
    if (sourceEntityOf(src) == null && directEntityOf(src) == null) {
      event.setCanceled(true)
      if (msgId === 'out_of_world' || typeId.indexOf('out_of_world') >= 0) {
        liftOutOfVoid(target)
      }
      return
    }

    // 词条 5：环境伤害全免疫
    if (isEnvDamage(src, msgId, typeId)) {
      event.setCanceled(true)
      try { if (Number(target.getRemainingFireTicks()) > 0) target.clearFire() } catch (eF) {}
      try { if (Number(target.getTicksFrozen()) > 0) target.setTicksFrozen(0) } catch (eFr) {}
    }
  })

  // 词条 2：所有伤害 +800%（×9.0；Boss 破限在 tt_boss_damage_quota.js 联动放行）
  NativeEvents.onEvent(EventPriority.HIGH, LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var src = event.getSource()
    if (src == null) return
    var owner = resolvePlayerOwner(sourceEntityOf(src))
    if (!(owner instanceof ServerPlayer) || owner === target) return
    if (!isWearingFinale(owner)) return
    var amt = Number(event.getAmount())
    if (amt > 0) {
      event.setAmount(amt * 9.0)
      if (target instanceof Mob) {
        var srvAtk = (owner.level != null) ? owner.level.getServer() : null
        markProvoked(target, owner, srvAtk != null ? overworldNow(srvAtk) : 0)
      }
    }
  })

  // 词条 3：受到的所有伤害 -99%（×0.01）
  NativeEvents.onEvent(EventPriority.LOWEST, LivingIncomingDamageEvent, function (event) {
    if (event.isCanceled && event.isCanceled()) return
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    if (!isWearingFinale(target)) return
    var src = event.getSource()
    if (src != null) {
      var msgId = sourceMsgIdOf(src)
      var typeId = sourceTypeIdOf(src)
      if (msgId === 'generic_kill' || typeId === 'minecraft:generic_kill') return
    }
    var amt = Number(event.getAmount())
    if (amt > 0) event.setAmount(amt * 0.01)
  })

  function entityTypeIdOf(entity) {
    if (entity == null) return ''
    try {
      if (typeof entity.getType === 'function') {
        var t = entity.getType()
        if (t != null) {
          if (typeof t === 'string' || t instanceof JavaString) return String(t)
          var k1 = BuiltInRegistries.ENTITY_TYPE.getKey(t)
          if (k1 != null) return String(k1)
        }
      }
    } catch (e1) {}
    try {
      if (typeof entity.getEntityType === 'function') {
        var et = entity.getEntityType()
        if (et != null) {
          var k2 = BuiltInRegistries.ENTITY_TYPE.getKey(et)
          if (k2 != null) return String(k2)
        }
      }
    } catch (e2) {}
    return ''
  }

  // 兜底 Boss 死亡监听（与 tt_boss_damage_quota.js 钩子按 bossUuid 去重）
  NativeEvents.onEvent(EventPriority.LOW, LivingDeathEvent, function (event) {
    var dead = event.getEntity()
    if (dead == null || dead instanceof Player) return
    var id = entityTypeIdOf(dead)
    if (!id) return
    if (id === 'macabre:dead_god' || BOSS_THREAD_MAP[id] !== undefined) {
      handleBossKilled(dead, id, null)
    }
  })

  NativeEvents.onEvent(PlayerLoggedInEvent, function (event) {
    var p = event.getEntity()
    if (isServerPlayer(p) && isWearingFinale(p)) {
      activeWearers[entityUuid(p)] = true
    }
  })

  NativeEvents.onEvent(PlayerLoggedOutEvent, function (event) {
    var uuid = entityUuid(event.getEntity())
    if (!uuid) return
    delete activeWearers[uuid]
    var prefix = uuid + '|'
    var keys = Object.keys(vanillaCdStart)
    var i
    for (i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(prefix) === 0) delete vanillaCdStart[keys[i]]
    }
    var suffix = '|' + uuid
    var pKeys = Object.keys(provokedBy)
    for (i = 0; i < pKeys.length; i++) {
      if (pKeys[i].indexOf(suffix) === pKeys[i].length - suffix.length) {
        delete provokedBy[pKeys[i]]
        if (provokedCount > 0) provokedCount = provokedCount - 1
      }
    }
  })

  NativeEvents.onEvent(ServerStoppingEvent, function () {
    activeWearers = {}
    rewardedBossUuids = {}
    rewardedCount = 0
    vanillaCdStart = {}
    provokedBy = {}
    provokedCount = 0
  })

  NativeEvents.onEvent(ServerTickPostEvent, function (event) {
    var server = event.getServer()
    if (server == null) return
    var now = overworldNow(server)
    if (now % 5 !== 0) return

    var keys = Object.keys(activeWearers)
    if (keys.length === 0) return
    var i
    var uuid
    var p
    for (i = 0; i < keys.length; i++) {
      uuid = keys[i]
      p = findPlayerByUuid(server, uuid)
      if (p == null || !isServerPlayer(p) || !isWearingFinale(p)) {
        delete activeWearers[uuid]
        continue
      }
      // 词条 8：清理任何绕过事件写入的负面效果
      clearHarmfulEffects(p)
      // 词条 6：防卡虚空自动托起
      if (Number(p.getY()) < Number(p.level.getMinY()) - 8) {
        liftOutOfVoid(p)
      }
      // 词条 7：所有已佩戴饰品冷却钳制至最高 3 秒
      clampAllCurioCooldowns(p, now)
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
    ID_UNWOVEN: ID_UNWOVEN,
    ID_FINALE: ID_FINALE,
    isWearingFinale: function (player) { return isWearingFinale(player) },
    onBossKilled: safeHook('onBossKilled', handleBossKilled),
    onEquip: safeHook('onEquip', function (e) {
      if (!isServerPlayer(e)) return
      activeWearers[entityUuid(e)] = true
      clearHarmfulEffects(e)
      clearNearbyAggro(e, 24.0)
    }),
    onUnequip: safeHook('onUnequip', function (e) {
      if (!isServerPlayer(e)) return
      if (!isWearingFinale(e)) delete activeWearers[entityUuid(e)]
    }),
    onTick: safeHook('onTick', function (ctx) {
      var e = ctx.entity()
      if (!isServerPlayer(e)) return
      activeWearers[entityUuid(e)] = true
    })
  }

  global.ttMainlineAct5 = apiObj
  try { if (typeof global.put === 'function') global.put('ttMainlineAct5', apiObj) } catch (e) {}
  console.info('[tt_mainline_act5] 第五/六幕终局核心运行时已就绪')
})()
