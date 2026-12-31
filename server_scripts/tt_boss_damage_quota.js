// 秘术织锦 — Boss 集中限伤：灾变式「伤害额度（令牌桶）」机制（护甲前结算，零 Tick 轮询）
// 事件优先级：LivingIncomingDamageEvent @ EventPriority.LOW（位于虚空枪回调 HIGH 与维度软限制 NORMAL 之后）
(function () {
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var $LivingDamagePostEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post')
  var $LivingDeathEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDeathEvent')
  var $EntityLeaveLevelEvent = Java.loadClass('net.neoforged.neoforge.event.entity.EntityLeaveLevelEvent')
  var $PlayerCloneEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$Clone')
  var $ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var $UUID = Java.loadClass('java.util.UUID')
  var $JavaString = Java.loadClass('java.lang.String')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  var $OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')

  // 默认不做按最大生命值自动判定 Boss 的兜底（避免误伤高血量精英怪）
  var ENABLE_HP_FALLBACK = false
  var HP_FALLBACK_THRESHOLD = 300

  // 已击杀 Boss 限伤放宽参数
  var KILLED_BOSSES_KEY = 'tt_killed_bosses'
  var CONTRIB_THRESHOLD_RATIO = 0.10
  var VETERAN_CHECK_RADIUS_SQ = 64 * 64
  var VETERAN_CHECK_INTERVAL_TICKS = 20
  var VETERAN_QUOTA_MULT = 2.0
  var PLAYER_DEATH_BOSS_HEAL_RADIUS = 64
  var PLAYER_DEATH_BOSS_HEAL_RADIUS_SQ = PLAYER_DEATH_BOSS_HEAL_RADIUS * PLAYER_DEATH_BOSS_HEAL_RADIUS
  var PLAYER_DEATH_BOSS_HEAL_RATIO = 0.10

  var BOSS_TAG_C_ID = $Identifier.parse('c:bosses')
  var BOSS_TAG_MC_ID = $Identifier.parse('minecraft:bosses')
  var BOSS_TAG_DEEP_VOID_ID = $Identifier.parse('the_deep_void:boss')
  var BYPASS_DMG_ID = $Identifier.parse('tt:bypasses_boss_quota')
  var BYPASS_DMG_TAG = $TagKey.create($Registries.DAMAGE_TYPE, BYPASS_DMG_ID)
  var BYPASS_WEAPON_ID = $Identifier.parse('tt:boss_cap_bypass')
  var RELAXED_WEAPON_ID = $Identifier.parse('tt:boss_cap_relaxed')

  // 显式 Boss 白名单 / 额度覆写表（例：'mod:boss_id': { singleHitCap: 120, dpsCap: 80 }）
  var BOSS_OVERRIDES = {
  }

  // 其他未加入 #c:bosses / #the_deep_void:boss 的模组 Boss（使用默认公式）
  var EXTRA_BOSS_IDS = {
    // Graveyard
    'graveyard:lich': true,
    // Upfall
    'upfall:fold_warden': true,
    // Astral Dimension
    'astral_dimension:anomal': true,
    'astral_dimension:jailor': true,
    'astral_dimension:tower_of_malice': true,
    'astral_dimension:void_giant': true,
    'astral_dimension:void_titan': true,
    'astral_dimension:void_visage': true,
    'astral_dimension:angel_boss': true,
    // Macabre
    'macabre:baal': true,
    'macabre:gargamaw': true,
    'macabre:gomoria': true,
    'macabre:morphegor': true,
    'macabre:morphegor_split': true,
    'macabre:the_hollow_man': true,
    'macabre:valamon': true,
    'macabre:dead_god': true,
    'macabre:meshuggeneh': true,
    // Thaumaturge（与 forgottenrelics:relic_bosses 及 BossBar 实体对齐）
    'thaumaturge:cultist_leader': true,
    'thaumaturge:cultist_portal_greater': true,
    'thaumaturge:eldritch_golem': true,
    'thaumaturge:eldritch_warden': true,
    'thaumaturge:eldritch_hierophant': true,
    'thaumaturge:taintacle_giant': true,
    // The Deep Void（#the_deep_void:boss 之外补充带 Boss 血条的实体）
    'the_deep_void:sage_of_wrath': true
  }

  // 显式 Boss 黑名单（强制排除）
  var BOSS_BLACKLIST = {
  }

  // 创造秒杀 / 指令类直接放行
  var INSTANT_KILL_IDS = {
    'generic_kill': true,
    'generickill': true,
    'out_of_world': true,
    'outofworld': true,
    'kill': true
  }

  // 持续性异常伤害关键词（仅匹配 DOT 类，不误豁免普通物理/弹射物伤害）
  var DOT_KEYWORDS = [
    'wither',
    'poison',
    'on_fire',
    'onfire',
    'in_fire',
    'infire',
    'hot_floor',
    'campfire',
    'bleed',
    'ichor_burn',
    'blood_boil',
    'abyssal_burn',
    'rotten',
    'parasite',
    'void_sickness',
    'taint',
    'veil_gas',
    'starve',
    'freeze'
  ]

  // 分桶存储：bucketsByBoss[bossUUID][attackerKey] = { quota, lastTick }
  // 逻辑键等效于 attackerKey + ':' + bossUUID，按 bossUUID 归组便于死亡/卸载时 O(1) 清理
  var bucketsByBoss = {}
  // 同场参战伤害贡献：bossDamageContrib[bossUUID][playerUUID] = 累计有效伤害
  var bossDamageContrib = {}
  // 本条命对 Boss 造成的伤害：bossLifeDamage[bossUUID][playerUUID] = 累计有效伤害（玩家真死后清零）
  var bossLifeDamage = {}
  // 全员已击杀判定缓存：veteranCacheByBoss[bossUUID] = { empty, allKilled, lastCheckTick }
  var veteranCacheByBoss = {}
  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_boss_quota] ' + msg)
  }

  function clamp(v, lo, hi) {
    if (v < lo) return lo
    if (v > hi) return hi
    return v
  }

  function levelOf(entity) {
    if (entity == null) return null
    try {
      if (typeof entity.level === 'function') return entity.level()
    } catch (e) { }
    try {
      if (entity.level) return entity.level
    } catch (e2) { }
    return null
  }

  function isClientLevel(lvl) {
    if (lvl == null) return true
    try {
      if (typeof lvl.isClientSide === 'function') return Boolean(lvl.isClientSide())
      return Boolean(lvl.isClientSide)
    } catch (e) {
      warnOnce('isClientSide', '读取 isClientSide 失败: ' + e)
      return true
    }
  }

  function sourceEntityOf(source) {
    if (source == null) return null
    try {
      if (typeof source.getActual === 'function') {
        var actual = source.getActual()
        if (actual != null) return actual
      }
    } catch (e) { }
    try {
      if (typeof source.getEntity === 'function') return source.getEntity()
    } catch (e2) { }
    return null
  }

  function sourceMsgIdOf(source) {
    if (source == null) return ''
    try {
      if (typeof source.getMsgId === 'function') {
        var msgId = source.getMsgId()
        if (msgId != null && String(msgId)) return String(msgId).toLowerCase()
      }
    } catch (e) { }
    try {
      if (typeof source.getType === 'function') return String(source.getType() || '').toLowerCase()
    } catch (e2) { }
    return ''
  }

  function getGameTime(lvl) {
    if (lvl != null) {
      try {
        var ld = lvl.getLevelData()
        if (ld != null && typeof ld.getGameTime === 'function') {
          return Number(ld.getGameTime())
        }
      } catch (e) { }
      try {
        var srv = lvl.getServer()
        if (srv != null && srv.overworld() != null) {
          var old = srv.overworld().getLevelData()
          if (old != null && typeof old.getGameTime === 'function') {
            return Number(old.getGameTime())
          }
        }
      } catch (e2) { }
    }
    return 0
  }

  function uuidOf(entity) {
    if (entity == null) return ''
    // KubeJS 8 EntityMixin 将 getStringUUID/getUUID 重命名为 getStringUuid/getUuid
    try {
      if (typeof entity.getStringUuid === 'function') return String(entity.getStringUuid())
    } catch (e) { }
    try {
      if (typeof entity.getUuid === 'function') return String(entity.getUuid())
    } catch (e2) { }
    try {
      if (typeof entity.getStringUUID === 'function') return String(entity.getStringUUID())
    } catch (e3) { }
    try {
      if (typeof entity.getUUID === 'function') return String(entity.getUUID())
    } catch (e4) { }
    return ''
  }

  function entityTypeOf(entity) {
    if (entity == null) return null
    try {
      if (typeof entity.getEntityType === 'function') return entity.getEntityType()
    } catch (e) { }
    try {
      if (typeof entity.getType === 'function') {
        var t = entity.getType()
        if (t != null && typeof t !== 'string' && !(t instanceof $JavaString)) {
          return t
        }
      }
    } catch (e2) { }
    return null
  }

  function entityTypeIdOf(entity) {
    if (entity == null) return ''
    var et = entityTypeOf(entity)
    if (et != null) {
      try {
        var key = $BuiltInRegistries.ENTITY_TYPE.getKey(et)
        if (key != null) return String(key)
      } catch (e) { }
    }
    // KubeJS 8 EntityKJS.kjs$getType() 暴露为 entity.getType()，直接返回字符串 ID
    try {
      if (typeof entity.getType === 'function') {
        var s = entity.getType()
        if (s != null) return String(s)
      }
    } catch (e2) { }
    return ''
  }

  function isTamed(entity) {
    try {
      if (entity instanceof $TamableAnimal && entity.isTame()) return true
    } catch (e) { }
    try {
      if (entity instanceof $OwnableEntity && entity.getOwner() != null) return true
    } catch (e2) { }
    return false
  }

  function isBossEntity(entity, entityId) {
    if (entity == null || entity instanceof $Player) return false
    if (isTamed(entity)) return false
    if (entityId && BOSS_BLACKLIST[entityId] === true) return false
    if (entityId && BOSS_OVERRIDES[entityId] !== undefined) return true
    if (entityId && EXTRA_BOSS_IDS[entityId] === true) return true

    // KubeJS 8 中 Holder.is(TagKey) 为 @HideFromJS，需走 EntityType.hasTag(Identifier) 或 Holder.isTag(Identifier)
    var et = entityTypeOf(entity)
    if (et != null) {
      try {
        if (typeof et.hasTag === 'function' && (
          Boolean(et.hasTag(BOSS_TAG_C_ID)) ||
          Boolean(et.hasTag(BOSS_TAG_MC_ID)) ||
          Boolean(et.hasTag(BOSS_TAG_DEEP_VOID_ID))
        )) return true
      } catch (e) {
        warnOnce('entityTypeHasTag', 'entityType.hasTag(Identifier) 失败: ' + e)
      }
    }

    try {
      var holder = entity.typeHolder()
      if (holder != null && typeof holder.isTag === 'function' && (
        Boolean(holder.isTag(BOSS_TAG_C_ID)) ||
        Boolean(holder.isTag(BOSS_TAG_MC_ID)) ||
        Boolean(holder.isTag(BOSS_TAG_DEEP_VOID_ID))
      )) return true
    } catch (e2) {
      warnOnce('entityHolderIsTag', 'entity.typeHolder().isTag(Identifier) 失败: ' + e2)
    }

    if (ENABLE_HP_FALLBACK) {
      try {
        if (Number(entity.getMaxHealth()) >= HP_FALLBACK_THRESHOLD) return true
      } catch (e3) { }
    }

    return false
  }

  function isExemptDamageSource(source) {
    var srcEntity = sourceEntityOf(source)

    var msgId = sourceMsgIdOf(source)
    if (srcEntity == null && msgId && INSTANT_KILL_IDS[msgId] === true) return true

    var typeId = ''
    var th = null
    try {
      th = source.typeHolder()
      if (th != null) {
        var optKey = th.unwrapKey()
        if (optKey != null && optKey.isPresent()) {
          typeId = String(optKey.get().identifier()).toLowerCase()
        }
      }
    } catch (e2) { }

    var path = typeId
    var colon = path.indexOf(':')
    if (colon >= 0) path = path.substring(colon + 1)
    if (srcEntity == null && path && INSTANT_KILL_IDS[path] === true) return true

    try {
      if (th != null && typeof th.isTag === 'function' && Boolean(th.isTag(BYPASS_DMG_ID))) return true
    } catch (eTag) {
      warnOnce('sourceHolderIsTag', 'source.typeHolder().isTag(Identifier) 失败: ' + eTag)
    }

    try {
      if (Boolean(source['is(net.minecraft.tags.TagKey)'](BYPASS_DMG_TAG))) return true
    } catch (e3) {
      warnOnce('sourceIs', 'source.is(TagKey) 失败: ' + e3)
    }

    var i
    var kw
    for (i = 0; i < DOT_KEYWORDS.length; i++) {
      kw = DOT_KEYWORDS[i]
      if (msgId && msgId.indexOf(kw) >= 0) return true
      if (path && path.indexOf(kw) >= 0) return true
    }

    return false
  }

  function hasItemTag(stack, tagId) {
    if (stack == null) return false
    try {
      if (stack.isEmpty()) return false
    } catch (e) {
      return false
    }
    // KubeJS 8 中 ItemStack.typeHolder() 与 Holder.is(TagKey) 均为 @HideFromJS
    try {
      if (typeof stack.hasTag === 'function') {
        return Boolean(stack.hasTag(tagId))
      }
    } catch (e2) {
      warnOnce('itemHasTag', 'stack.hasTag(Identifier) 失败: ' + e2)
    }
    try {
      if (typeof stack.asHolder === 'function') {
        var holder = stack.asHolder()
        if (holder != null && typeof holder.isTag === 'function') {
          return Boolean(holder.isTag(tagId))
        }
      }
    } catch (e3) {
      warnOnce('itemHolderIsTag', 'stack.asHolder().isTag(Identifier) 失败: ' + e3)
    }
    return false
  }

  function getWeaponTier(attacker) {
    if (attacker == null) return 0
    // 秘术织锦 · 终章吊坠：全维度无视 Boss 伤害额度限制
    try {
      var owner = resolvePlayerOwner(attacker)
      var act5 = (typeof global !== 'undefined' && global && (global.ttMainlineAct5 || (typeof global.get === 'function' ? global.get('ttMainlineAct5') : null))) || null
      if (owner != null && act5 && typeof act5.isWearingFinale === 'function' && act5.isWearingFinale(owner)) {
        return 2
      }
    } catch (eFin) {}

    var mainStack = null
    try { mainStack = attacker.getMainHandItem() } catch (e) { }

    // 仅判定主手，防止副手挂载破限/准破限武器替其他武器破限
    if (hasItemTag(mainStack, BYPASS_WEAPON_ID)) {
      return 2 // 完全破限
    }
    if (hasItemTag(mainStack, RELAXED_WEAPON_ID)) {
      return 1 // 准破限（+50%）
    }
    return 0
  }

  function normalizeDimStr(raw) {
    var s = String(raw || '')
    var idx = s.indexOf(' / ')
    if (idx >= 0) {
      s = s.substring(idx + 3)
      if (s.charAt(s.length - 1) === ']') s = s.substring(0, s.length - 1)
    }
    return s
  }

  function dimIdOf(lvl) {
    if (lvl == null) return ''
    try {
      if (typeof lvl.getDimension === 'function') {
        var d = lvl.getDimension()
        if (d != null) return normalizeDimStr(d)
      }
    } catch (e) { }
    try {
      var dProp = lvl.dimension
      if (dProp != null && typeof dProp !== 'function') {
        if (typeof dProp.identifier === 'function') return String(dProp.identifier())
        return normalizeDimStr(dProp)
      }
    } catch (e2) { }
    try {
      if (typeof lvl.dimension === 'function') {
        var dk = lvl.dimension()
        if (dk != null) {
          if (typeof dk.identifier === 'function') return String(dk.identifier())
          return normalizeDimStr(dk)
        }
      }
    } catch (e3) { }
    return ''
  }

  function resolvePlayerOwner(entity) {
    if (entity == null) return null
    if (entity instanceof $Player) return entity
    try {
      if (entity instanceof $TamableAnimal && entity.isTame()) {
        var tOwner = entity.getOwner()
        if (tOwner instanceof $Player) return tOwner
      }
    } catch (e) { }
    try {
      if (entity instanceof $OwnableEntity) {
        var oOwner = entity.getOwner()
        if (oOwner instanceof $Player) return oOwner
      }
    } catch (e2) { }
    return null
  }

  function hasKilledBoss(player, bossTypeId) {
    if (player == null || !bossTypeId) return false
    try {
      var pd = player.persistentData
      if (pd == null) return false
      var map = pd.getCompoundOrEmpty(KILLED_BOSSES_KEY)
      if (map == null) return false
      return Boolean(map.getBooleanOr(bossTypeId, false))
    } catch (e) {
      warnOnce('readKilled', '读取 tt_killed_bosses 失败: ' + e)
      return false
    }
  }

  function recordKilledBoss(player, bossTypeId) {
    if (player == null || !bossTypeId) return
    try {
      var pd = player.persistentData
      if (pd == null) return
      var map = Boolean(pd.contains(KILLED_BOSSES_KEY))
        ? pd.getCompoundOrEmpty(KILLED_BOSSES_KEY).copy()
        : new $CompoundTag()
      map.putBoolean(bossTypeId, true)
      pd.put(KILLED_BOSSES_KEY, map)
    } catch (e) {
      warnOnce('writeKilled', '写入 tt_killed_bosses 失败: ' + e)
    }
  }

  function isVeteranFight(boss, lvl, bossUUID, bossId, attacker, nowTick) {
    var cached = veteranCacheByBoss[bossUUID]
    if (cached === undefined || nowTick < cached.lastCheckTick || nowTick - cached.lastCheckTick >= VETERAN_CHECK_INTERVAL_TICKS) {
      var bossDim = dimIdOf(lvl)
      var bx = 0
      var by = 0
      var bz = 0
      try {
        bx = Number(boss.getX())
        by = Number(boss.getY())
        bz = Number(boss.getZ())
      } catch (ePos) { }

      var players = null
      try {
        var srv = lvl.getServer()
        if (srv != null && srv.getPlayerList() != null) {
          players = srv.getPlayerList().getPlayers()
        }
      } catch (eSrv) { }
      if (players == null) {
        try {
          players = typeof lvl.players === 'function' ? lvl.players() : lvl.players
        } catch (ePl) { }
      }

      var validCount = 0
      var allKilled = true
      if (players != null) {
        var isJavaList = players.size !== undefined
        var count = isJavaList ? Number(players.size()) : players.length
        var i
        var p
        var dx
        var dy
        var dz
        for (i = 0; i < count; i++) {
          p = isJavaList ? players.get(i) : players[i]
          if (p == null) continue
          try {
            if (Boolean(p.isCreative()) || Boolean(p.isSpectator()) || !Boolean(p.isAlive())) continue
          } catch (eMode) {
            continue
          }
          if (bossDim && dimIdOf(levelOf(p)) !== bossDim) continue
          try {
            dx = Number(p.getX()) - bx
            dy = Number(p.getY()) - by
            dz = Number(p.getZ()) - bz
            if (dx * dx + dy * dy + dz * dz > VETERAN_CHECK_RADIUS_SQ) continue
          } catch (eDist) {
            continue
          }
          validCount++
          if (!hasKilledBoss(p, bossId)) {
            allKilled = false
            break
          }
        }
      }

      cached = {
        empty: validCount === 0,
        allKilled: validCount > 0 && allKilled,
        lastCheckTick: nowTick
      }
      veteranCacheByBoss[bossUUID] = cached
    }

    // 64 格内无有效玩家（如超远狙击）：严禁默认放行，改为检查本次攻击者本人（含召唤物/宠物主人）
    if (cached.empty) {
      var owner = resolvePlayerOwner(attacker)
      return owner != null && hasKilledBoss(owner, bossId)
    }
    return cached.allKilled === true
  }

  function clearBossState(entity) {
    if (entity == null) return
    var uid = uuidOf(entity)
    if (!uid) return
    if (bucketsByBoss[uid] !== undefined) delete bucketsByBoss[uid]
    if (bossDamageContrib[uid] !== undefined) delete bossDamageContrib[uid]
    if (bossLifeDamage[uid] !== undefined) delete bossLifeDamage[uid]
    if (veteranCacheByBoss[uid] !== undefined) delete veteranCacheByBoss[uid]
  }

  function creditKilledParticipants(boss) {
    if (boss == null) return
    var lvl = levelOf(boss)
    if (isClientLevel(lvl)) return

    var bossId = entityTypeIdOf(boss)
    if (!isBossEntity(boss, bossId)) return

    var bossUUID = uuidOf(boss)
    if (!bossUUID) return
    var contribMap = bossDamageContrib[bossUUID]
    if (contribMap === undefined) return

    var maxHP = 0
    try { maxHP = Number(boss.getMaxHealth()) } catch (e2) { }
    if (maxHP <= 0) return
    var threshold = maxHP * CONTRIB_THRESHOLD_RATIO

    var srv = null
    var playerList = null
    try {
      srv = lvl.getServer()
      if (srv != null) playerList = srv.getPlayerList()
    } catch (e3) { }
    if (playerList == null) return

    var keys = Object.keys(contribMap)
    var i
    var pUid
    var dealt
    var player
    for (i = 0; i < keys.length; i++) {
      pUid = keys[i]
      dealt = Number(contribMap[pUid])
      if (!(dealt > threshold)) continue
      player = null
      try {
        player = playerList['getPlayer(java.util.UUID)']($UUID.fromString(pUid))
      } catch (e4) {
        try {
          player = playerList.getPlayer(pUid)
        } catch (e5) { }
      }
      if (player != null) {
        recordKilledBoss(player, bossId)
      }
    }
  }

  NativeEvents.onEvent($EventPriority.LOW, $LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var lvl = levelOf(target)
    if (isClientLevel(lvl)) return

    var rawDmg = Number(event.getAmount())
    if (rawDmg <= 0) return

    var bossId = entityTypeIdOf(target)
    if (!isBossEntity(target, bossId)) return

    var source = event.getSource()
    if (source == null) return
    if (isExemptDamageSource(source)) return

    var attacker = sourceEntityOf(source)
    var weaponTier = getWeaponTier(attacker)
    if (weaponTier === 2) return // #tt:boss_cap_bypass：完全跳过单次上限与额度限制

    var override = BOSS_OVERRIDES[bossId]
    var maxHP = 20
    try { maxHP = Number(target.getMaxHealth()) } catch (e3) { }

    // 默认额度按原公式（0.08 / [25,160]、0.055 / [18,110]）统一收紧至 75%
    var singleHitCap = (override && typeof override.singleHitCap === 'number')
      ? override.singleHitCap
      : clamp(maxHP * 0.06, 18.75, 120)
    var dpsCap = (override && typeof override.dpsCap === 'number')
      ? override.dpsCap
      : clamp(maxHP * 0.04125, 13.5, 82.5)

    var bossUUID = uuidOf(target)
    if (!bossUUID) return
    var nowTick = getGameTime(lvl)

    if (isVeteranFight(target, lvl, bossUUID, bossId, attacker, nowTick)) {
      singleHitCap = singleHitCap * VETERAN_QUOTA_MULT
      dpsCap = dpsCap * VETERAN_QUOTA_MULT
    }

    if (weaponTier === 1) {
      singleHitCap = singleHitCap * 1.5
      dpsCap = dpsCap * 1.5
    }

    var ownerPlayer = resolvePlayerOwner(attacker)
    var attackerKey = ownerPlayer != null ? uuidOf(ownerPlayer) : 'env'
    if (!attackerKey) attackerKey = 'env'

    var bossMap = bucketsByBoss[bossUUID]
    if (bossMap === undefined) {
      bossMap = {}
      bucketsByBoss[bossUUID] = bossMap
    }

    var bucket = bossMap[attackerKey]
    if (bucket === undefined) {
      bucket = { quota: singleHitCap, lastTick: nowTick }
      bossMap[attackerKey] = bucket
    } else {
      var dt = Math.max(0, nowTick - bucket.lastTick)
      bucket.quota = Math.min(singleHitCap, bucket.quota + dt * (dpsCap / 20.0))
      bucket.lastTick = nowTick
    }

    var dmg = Math.min(rawDmg, singleHitCap)
    var actual
    if (bucket.quota <= 0) {
      // 空桶 0.1 地板每 20 tick 仅放行一次，防止高频多段武器绕过 dpsCap
      if (bucket.lastFloorTick !== undefined && nowTick >= bucket.lastFloorTick && nowTick - bucket.lastFloorTick < 20) {
        event.setAmount(0)
        return
      }
      bucket.lastFloorTick = nowTick
      actual = 0.1
    } else if (dmg > bucket.quota) {
      actual = bucket.quota
      bucket.quota = 0
    } else {
      actual = dmg
      bucket.quota = bucket.quota - dmg
    }

    event.setAmount(actual)
  })

  // 同场参战伤害贡献统计（护甲与限伤结算后的真实造成伤害；含近战、投射物与召唤物/宠物）
  NativeEvents.onEvent($LivingDamagePostEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var lvl = levelOf(target)
    if (isClientLevel(lvl)) return

    var bossId = entityTypeIdOf(target)
    if (!isBossEntity(target, bossId)) return

    var dealt = 0
    var anyOk = false
    var lastErr = null
    try {
      if (typeof event.getHealthDamage === 'function') {
        dealt = Number(event.getHealthDamage())
        anyOk = true
      }
    } catch (e1) {
      lastErr = e1
    }
    if (!anyOk) {
      try {
        if (typeof event.getNewDamage === 'function') {
          dealt = Number(event.getNewDamage())
          anyOk = true
        }
      } catch (e2) {
        lastErr = e2
      }
    }
    if (!anyOk) {
      try {
        if (typeof event.getInflictedDamage === 'function') {
          dealt = Number(event.getInflictedDamage())
          anyOk = true
        }
      } catch (e3) {
        lastErr = e3
      }
    }
    if (!anyOk) {
      warnOnce('postDamage', '读取 LivingDamageEvent$Post 伤害失败: ' + lastErr)
      return
    }
    if (!(dealt > 0)) return

    var source = event.getSource()
    if (source == null) return
    var directAttacker = sourceEntityOf(source)
    var ownerPlayer = resolvePlayerOwner(directAttacker)
    if (ownerPlayer == null) return

    var bossUUID = uuidOf(target)
    var playerUUID = uuidOf(ownerPlayer)
    if (!bossUUID || !playerUUID) return

    var contribMap = bossDamageContrib[bossUUID]
    if (contribMap === undefined) {
      contribMap = {}
      bossDamageContrib[bossUUID] = contribMap
    }
    contribMap[playerUUID] = (Number(contribMap[playerUUID]) || 0) + dealt

    var lifeMap = bossLifeDamage[bossUUID]
    if (lifeMap === undefined) {
      lifeMap = {}
      bossLifeDamage[bossUUID] = lifeMap
    }
    lifeMap[playerUUID] = (Number(lifeMap[playerUUID]) || 0) + dealt
  })

  // 死亡重生 / 末地传送门返回时保留 tt_killed_bosses
  NativeEvents.onEvent($PlayerCloneEvent, function (event) {
    try {
      var oldPlayer = event.getOriginal()
      var newPlayer = event.getEntity()
      if (oldPlayer == null || newPlayer == null) return
      var oldPd = oldPlayer.persistentData
      var newPd = newPlayer.persistentData
      if (oldPd == null || newPd == null) return
      if (!Boolean(oldPd.contains(KILLED_BOSSES_KEY))) return
      var oldMap = oldPd.getCompoundOrEmpty(KILLED_BOSSES_KEY)
      if (oldMap != null) {
        newPd.put(KILLED_BOSSES_KEY, oldMap.copy())
      }
    } catch (e) {
      warnOnce('cloneKilled', 'PlayerEvent$Clone 复制 tt_killed_bosses 失败: ' + e)
    }
  })

  // 击杀结算 & 内存清理：Boss 死亡、卸载或服务器关闭时清理对应桶、贡献表与范围缓存
  NativeEvents.onEvent($LivingDeathEvent, function (event) {
    var entity = event.getEntity()
    creditKilledParticipants(entity)
    try {
      var act5 = (typeof global !== 'undefined' && global && (global.ttMainlineAct5 || (typeof global.get === 'function' ? global.get('ttMainlineAct5') : null))) || null
      if (act5 && typeof act5.onBossKilled === 'function') {
        var bId = entityTypeIdOf(entity)
        var bUid = uuidOf(entity)
        act5.onBossKilled(entity, bId, bUid ? (bossDamageContrib[bUid] || null) : null)
      }
    } catch (eAct5) {
      warnOnce('act5BossKill', '通知 ttMainlineAct5.onBossKilled 失败: ' + eAct5)
    }
    clearBossState(entity)
  })

  // 玩家真正死亡后（LOWEST，跳过已被免死/图腾取消的死亡），按其本条命对 64 格内 Boss 造成的实际伤害回血，上限为 Boss 最大生命值的 10%
  NativeEvents.onEvent($EventPriority.LOWEST, $LivingDeathEvent, function (event) {
    if (event.isCanceled && event.isCanceled()) return
    var player = event.getEntity()
    if (!(player instanceof $Player) || player.isSpectator()) return
    var lvl = levelOf(player)
    if (lvl == null || isClientLevel(lvl)) return
    var deadPlayerUUID = uuidOf(player)
    if (!deadPlayerUUID) return

    var candidates = null
    try {
      candidates = lvl.getEntitiesOfClass($LivingEntity, player.getBoundingBox().inflate(PLAYER_DEATH_BOSS_HEAL_RADIUS))
    } catch (eList) {
      warnOnce('deathHealScan', '扫描附近 Boss 失败: ' + eList)
    }

    var px = Number(player.getX())
    var py = Number(player.getY())
    var pz = Number(player.getZ())
    var healedCount = 0
    var firstHealed = 0
    var firstMaxHp = 0
    var i
    var cand
    var dx
    var dy
    var dz
    var curHp
    var maxHp
    var candId
    var candUUID
    var lifeMap
    var dealtThisLife
    var cap
    var healAmt
    var actualHeal

    if (candidates != null) {
      for (i = 0; i < candidates.size(); i++) {
        cand = candidates.get(i)
        if (cand == null || cand === player || !cand.isAlive() || cand.isRemoved()) continue
        dx = Number(cand.getX()) - px
        dy = Number(cand.getY()) - py
        dz = Number(cand.getZ()) - pz
        if (dx * dx + dy * dy + dz * dz > PLAYER_DEATH_BOSS_HEAL_RADIUS_SQ) continue
        candId = entityTypeIdOf(cand)
        if (!isBossEntity(cand, candId)) continue
        candUUID = uuidOf(cand)
        if (!candUUID) continue
        lifeMap = bossLifeDamage[candUUID]
        dealtThisLife = lifeMap ? (Number(lifeMap[deadPlayerUUID]) || 0) : 0
        if (!(dealtThisLife > 0)) continue
        try {
          curHp = Number(cand.getHealth())
          maxHp = Number(cand.getMaxHealth())
          if (curHp > 0 && maxHp > 0 && curHp < maxHp) {
            cap = maxHp * PLAYER_DEATH_BOSS_HEAL_RATIO
            healAmt = Math.min(dealtThisLife, cap)
            if (healAmt > 0) {
              cand.heal(healAmt)
              actualHeal = Math.max(0, Number(cand.getHealth()) - curHp)
              if (actualHeal > 0) {
                if (healedCount === 0) {
                  firstHealed = actualHeal
                  firstMaxHp = maxHp
                }
                healedCount = healedCount + 1
              }
            }
          }
        } catch (eHeal) {
          warnOnce('deathHealApply', 'Boss 死亡回血失败: ' + eHeal)
        }
      }
    }

    // 玩家死亡后清空其所有 Boss 的“本条命伤害”记录（不影响 bossDamageContrib 击杀贡献）
    var bKey
    var bMap
    for (bKey in bossLifeDamage) {
      bMap = bossLifeDamage[bKey]
      if (bMap && bMap[deadPlayerUUID] !== undefined) {
        delete bMap[deadPlayerUUID]
      }
    }

    if (healedCount === 1) {
      try {
        var pctText = firstMaxHp > 0 ? ((firstHealed / firstMaxHp) * 100).toFixed(1) + '%' : '0%'
        player.tell($Component.literal('你的死亡为boss回复了' + pctText + '的血量').withColor(0xF87171))
      } catch (eMsg) { }
    } else if (healedCount > 1) {
      try {
        player.tell($Component.literal('你的死亡为 ' + healedCount + ' 个boss回复了血量').withColor(0xF87171))
      } catch (eMsg2) { }
    }
  })

  NativeEvents.onEvent($EntityLeaveLevelEvent, function (event) {
    var lvl = null
    try { lvl = event.getLevel() } catch (e) { }
    if (isClientLevel(lvl)) return
    clearBossState(event.getEntity())
  })

  NativeEvents.onEvent($ServerStoppingEvent, function () {
    bucketsByBoss = {}
    bossDamageContrib = {}
    bossLifeDamage = {}
    veteranCacheByBoss = {}
  })
})()
