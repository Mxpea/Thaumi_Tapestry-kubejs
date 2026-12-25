// 秘术织锦 — 维度软限制（不拦截传送与 /tpa，进入未解锁维度后触发位面排斥压制）
// 事件优先级：LivingIncomingDamageEvent @ EventPriority.NORMAL（位于虚空枪回调 HIGH 之后、Boss 伤害额度 LOW 之前）
(function () {
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var $LivingHealEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingHealEvent')
  var $LivingDropsEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDropsEvent')
  var $LivingExperienceDropEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingExperienceDropEvent')
  var $FinalizeSpawnEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.FinalizeSpawnEvent')
  var $PlayerChangedDimensionEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerChangedDimensionEvent')
  var $PlayerLoggedInEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedInEvent')
  var $PlayerRespawnEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerRespawnEvent')
  var $PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
  var $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var $TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  var $OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var $Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')

  var MOD_MAX_HEALTH_ID = $Identifier.parse('tt:dim_gate_max_health')
  var MOD_MOVE_SPEED_ID = $Identifier.parse('tt:dim_gate_move_speed')
  var ZERO_HEALTH_MOD = new $AttributeModifier(MOD_MAX_HEALTH_ID, 0.0, $Operation.ADD_MULTIPLIED_TOTAL)
  var ZERO_SPEED_MOD = new $AttributeModifier(MOD_MOVE_SPEED_ID, 0.0, $Operation.ADD_MULTIPLIED_TOTAL)

  var ATTACK_WARN_COOLDOWN_TICKS = 600 // 30s
  var DROP_WARN_COOLDOWN_TICKS = 160   // 8s

  // 主世界「虚空诱饵」自然生成阶段门控参数
  var ABDUCTOR_ENTITY_ID = 'the_deep_void:abductor'
  var ABDUCTOR_REQUIRED_STAGE = 'deep_void_unlocked'
  var ABDUCTOR_GATE_DIM = 'minecraft:overworld'
  var ABDUCTOR_CHECK_RADIUS_SQ = 128 * 128
  var GATED_SPAWN_REASONS = {
    'NATURAL': true,
    'CHUNK_GENERATION': true
  }

  // 豁免维度（原版三界 + 暮色森林）
  var EXEMPT_DIMENSIONS = {
    'minecraft:overworld': true,
    'minecraft:the_nether': true,
    'minecraft:the_end': true,
    'twilightforest:twilight_forest': true
  }

  // 受限维度配置表（上界第二幕收官解锁；深暗虚空、星界、逆境第三幕收官解锁；亡神深渊第四幕收官解锁）
  var GATED_DIMENSIONS = {
    'the_deep_void:deep_void': {
      stage: 'deep_void_unlocked',
      playerDamageMult: 0.35,
      mobDamageMult: 1.50,
      maxHealthMod: -0.40,
      moveSpeedMod: 0,
      healMult: 1.00,
      enterChat: '§5虚空的凝视压垮了你...这里不欢迎你（或许你需要什么东西帮助你抵御？）',
      enterActionbar: '§7[位面排斥] 伤害与生命受限且无法获取战利品，完成主线第三幕后解除'
    },
    'upfall:the_upfall': {
      stage: 'upfall_unlocked',
      playerDamageMult: 0.45,
      mobDamageMult: 1.35,
      maxHealthMod: -0.30,
      moveSpeedMod: -0.15,
      healMult: 1.00,
      enterChat: '§b高空的风暴正在排斥外来者，起码现在你还未能学会如何在云层之上行走',
      enterActionbar: '§7[位面排斥] 伤害与生命受限且无法获取战利品，完成主线第二幕后解除'
    },
    'astral_dimension:astral_dimension': {
      stage: 'astral_unlocked',
      playerDamageMult: 0.35,
      mobDamageMult: 1.50,
      maxHealthMod: -0.40,
      moveSpeedMod: 0,
      healMult: 0.50,
      enterChat: '§d紊乱的灵气让你很不舒服，你似乎并没有做好准备',
      enterActionbar: '§7[位面排斥] 伤害与生命受限且无法获取战利品，完成主线第三幕后解除'
    },
    'astral_dimension:setback': {
      stage: 'astral_unlocked',
      playerDamageMult: 0.25,
      mobDamageMult: 1.75,
      maxHealthMod: -0.50,
      moveSpeedMod: 0,
      healMult: 0.30,
      enterChat: '§4逆境的恶意爬上了你的脊梁，你还没有面对它的能力',
      enterActionbar: '§7[位面排斥] 伤害与生命受限且无法获取战利品，完成主线第三幕后解除'
    },
    'macabre:the_pit': {
      stage: 'macabre_pit_unlocked',
      playerDamageMult: 0.20,
      mobDamageMult: 2.00,
      maxHealthMod: -0.50,
      moveSpeedMod: 0,
      healMult: 0.25,
      enterChat: '§4亡神嗤笑着，戏谑的看着你在此受难',
      enterActionbar: '§7[位面排斥] 伤害与生命受限且无法获取战利品，完成主线第四幕后解除'
    }
  }

  // 环境伤害 msgId 保护表（严禁对摔落、虚空、窒息、溺水等环境伤害增伤）
  var ENV_MSG_IDS = {
    'fall': true,
    'outofworld': true,
    'out_of_world': true,
    'inwall': true,
    'in_wall': true,
    'drown': true,
    'suffocate': true,
    'starve': true,
    'cramming': true,
    'freeze': true,
    'hotfloor': true,
    'hot_floor': true,
    'onfire': true,
    'on_fire': true,
    'infire': true,
    'in_fire': true,
    'lava': true,
    'cactus': true,
    'sweetberrybush': true,
    'sweet_berry_bush': true,
    'flyintowall': true,
    'fly_into_wall': true,
    'stalagmite': true,
    'fallingblock': true,
    'falling_block': true,
    'fallinganvil': true,
    'falling_anvil': true,
    'anvil': true,
    'lightningbolt': true,
    'lightning_bolt': true,
    'campfire': true,
    'dryout': true,
    'dry_out': true,
    'generickill': true,
    'generic_kill': true
  }

  var lastStateKey = {}
  var attackWarnTick = {}
  var attackWarnedEntry = {}
  var dropWarnTick = {}
  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_dim_gate] ' + msg)
  }

  function getAttrHolder(idStr) {
    try {
      var attr = $BuiltInRegistries.ATTRIBUTE.getValue($Identifier.parse(idStr))
      if (attr == null) return null
      return $BuiltInRegistries.ATTRIBUTE.wrapAsHolder(attr)
    } catch (e) {
      return null
    }
  }

  var MAX_HEALTH_HOLDER = getAttrHolder('minecraft:max_health')
  var MOVE_SPEED_HOLDER = getAttrHolder('minecraft:movement_speed')

  function uuidOf(player) {
    if (player == null) return ''
    // KubeJS 8 EntityMixin 将 getStringUUID/getUUID 重命名为 getStringUuid/getUuid
    try {
      if (typeof player.getStringUuid === 'function') return String(player.getStringUuid())
    } catch (e) { }
    try {
      if (typeof player.getUuid === 'function') return String(player.getUuid())
    } catch (e2) { }
    try {
      if (typeof player.getStringUUID === 'function') return String(player.getStringUUID())
    } catch (e3) { }
    try {
      if (typeof player.getUUID === 'function') return String(player.getUUID())
    } catch (e4) { }
    return ''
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
    // KubeJS 8 的 LevelKJS.kjs$getDimension() 会以 getter 属性 dimension 遮蔽 Level.dimension() 方法，
    // 因此优先调用 getDimension()，再兼容属性与原版方法。
    try {
      if (typeof lvl.getDimension === 'function') {
        var d = lvl.getDimension()
        if (d != null) return normalizeDimStr(d)
      }
    } catch (e) {
      warnOnce('getDimension', '调用 lvl.getDimension() 失败: ' + e)
    }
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
    } catch (e3) {
      warnOnce('dimensionFn', '调用 lvl.dimension() 失败: ' + e3)
    }
    return ''
  }

  function dimIdFromResourceKey(key) {
    if (key == null) return ''
    try {
      if (typeof key.identifier === 'function') return String(key.identifier())
    } catch (e) { }
    return normalizeDimStr(key)
  }

  function isExemptMode(player) {
    if (player == null) return true
    try {
      if (typeof player.isCreative === 'function' && Boolean(player.isCreative())) return true
    } catch (e) {
      warnOnce('isCreative', '读取 isCreative 失败: ' + e)
    }
    try {
      if (typeof player.isSpectator === 'function' && Boolean(player.isSpectator())) return true
    } catch (e2) {
      warnOnce('isSpectator', '读取 isSpectator 失败: ' + e2)
    }
    return false
  }

  function hasStage(player, stage) {
    if (player == null || !stage) return false
    try {
      if (player.stages && typeof player.stages.has === 'function') {
        return Boolean(player.stages.has(stage))
      }
    } catch (e) {
      warnOnce('stagesHas', '读取 player.stages.has 失败: ' + e)
    }
    return false
  }

  function getPenaltyConfigForDim(player, dimId) {
    if (player == null || !dimId) return null
    if (EXEMPT_DIMENSIONS[dimId] === true) return null
    var cfg = GATED_DIMENSIONS[dimId]
    if (!cfg) return null
    if (isExemptMode(player)) return null
    if (hasStage(player, cfg.stage)) return null
    return cfg
  }

  function getActivePenaltyConfig(player) {
    return getPenaltyConfigForDim(player, dimIdOf(levelOf(player)))
  }

  function sendChat(player, text) {
    if (!text || player == null) return
    var comp = $Component.literal(text)
    try {
      if (typeof player.sendSystemMessage === 'function') {
        player.sendSystemMessage(comp)
        return
      }
    } catch (e) {
      warnOnce('sendSystemMessage', '调用 sendSystemMessage 失败: ' + e)
    }
    try {
      if (typeof player.tell === 'function') {
        player.tell(comp)
      }
    } catch (e2) {
      warnOnce('tell', '调用 player.tell 失败: ' + e2)
    }
  }

  function sendActionbar(player, text) {
    if (!text || player == null) return
    var comp = $Component.literal(text)
    try {
      if (typeof player.sendOverlayMessage === 'function') {
        player.sendOverlayMessage(comp)
      }
    } catch (e) {
      warnOnce('sendOverlayMessage', '调用 sendOverlayMessage 失败: ' + e)
    }
  }

  function removeModifierSafe(inst, modId, zeroMod) {
    if (inst == null) return
    var removed = false
    try {
      inst['removeModifier(net.minecraft.resources.Identifier)'](modId)
      removed = true
    } catch (e) { }
    if (!removed) {
      try {
        inst.addOrUpdateTransientModifier(zeroMod)
      } catch (e2) { }
    }
  }

  function applyModifierValue(player, holder, modId, zeroMod, amount) {
    if (player == null || holder == null) {
      warnOnce('attrHolder', '属性 Holder 为空，无法同步修饰符')
      return
    }
    var inst = null
    try {
      inst = player.getAttribute(holder)
    } catch (e) {
      warnOnce('getAttribute', '调用 getAttribute 失败: ' + e)
    }
    if (inst == null) return

    if (!amount || amount === 0) {
      try {
        var curOff = inst.getModifier(modId)
        if (curOff != null) removeModifierSafe(inst, modId, zeroMod)
      } catch (e2) {
        warnOnce('rmMod', '移除属性修饰符失败: ' + e2)
      }
      return
    }

    try {
      var cur = inst.getModifier(modId)
      if (cur != null && Math.abs(Number(cur.amount()) - amount) < 1e-9) return
      if (cur != null) removeModifierSafe(inst, modId, zeroMod)
      inst.addTransientModifier(new $AttributeModifier(modId, amount, $Operation.ADD_MULTIPLIED_TOTAL))
    } catch (e3) {
      try {
        inst.addOrUpdateTransientModifier(new $AttributeModifier(modId, amount, $Operation.ADD_MULTIPLIED_TOTAL))
      } catch (e4) {
        warnOnce('addMod', '添加属性修饰符失败: ' + e4)
      }
    }
  }

  function syncPlayerModifiers(player, forceApply, dimOverride) {
    if (player == null) return null
    var lvl = levelOf(player)
    if (isClientLevel(lvl)) return null

    var dimId = dimOverride || dimIdOf(lvl)
    var exempt = isExemptMode(player)
    var cfg = getPenaltyConfigForDim(player, dimId)
    var uid = uuidOf(player)
    var prevState = uid ? lastStateKey[uid] : undefined
    var stateKey = dimId + '|' + (exempt ? 'E' : 'N') + '|' + (cfg != null ? 'L' : 'U')

    if (!forceApply && uid && prevState === stateKey) {
      return cfg
    }
    if (uid) lastStateKey[uid] = stateKey

    var hpMod = cfg != null ? cfg.maxHealthMod : 0
    var spdMod = cfg != null ? cfg.moveSpeedMod : 0

    applyModifierValue(player, MAX_HEALTH_HOLDER, MOD_MAX_HEALTH_ID, ZERO_HEALTH_MOD, hpMod)
    applyModifierValue(player, MOVE_SPEED_HOLDER, MOD_MOVE_SPEED_ID, ZERO_SPEED_MOD, spdMod)

    if (hpMod < 0) {
      try {
        var maxHp = Number(player.getMaxHealth())
        if (Number(player.getHealth()) > maxHp) {
          player.setHealth(maxHp)
        }
      } catch (e) {
        warnOnce('clampHp', '钳制生命上限失败: ' + e)
      }
    }

    // 在受限维度内从创造/旁观切回生存时，同步提示一次排斥信息
    if (!forceApply && cfg != null && prevState === (dimId + '|E|U')) {
      notifyDimensionEntry(player, cfg)
    }

    return cfg
  }

  function notifyDimensionEntry(player, cfg) {
    if (player == null || cfg == null) return
    var uid = uuidOf(player)
    if (uid) delete attackWarnedEntry[uid]
    sendChat(player, cfg.enterChat)
    sendActionbar(player, cfg.enterActionbar)
  }

  // 维度切换（覆盖传送门、/tpa、/tp、模组传送）
  NativeEvents.onEvent($PlayerChangedDimensionEvent, function (event) {
    var player = event.getEntity()
    if (player == null || isClientLevel(levelOf(player))) return
    var uid = uuidOf(player)
    if (uid) delete attackWarnedEntry[uid]
    var toDim = ''
    try { toDim = dimIdFromResourceKey(event.getTo()) } catch (e) { }
    var cfg = syncPlayerModifiers(player, true, toDim)
    if (cfg != null) notifyDimensionEntry(player, cfg)
  })

  // 登录（若直接登录进未解锁维度，同步修饰符并提示一次）
  NativeEvents.onEvent($PlayerLoggedInEvent, function (event) {
    var player = event.getEntity()
    if (player == null || isClientLevel(levelOf(player))) return
    var cfg = syncPlayerModifiers(player, true)
    if (cfg != null) notifyDimensionEntry(player, cfg)
  })

  // 死亡重生（同步属性，避免残留或漏加）
  NativeEvents.onEvent($PlayerRespawnEvent, function (event) {
    var player = event.getEntity()
    if (player == null || isClientLevel(levelOf(player))) return
    syncPlayerModifiers(player, true)
  })

  // 登出清理缓存
  NativeEvents.onEvent($PlayerLoggedOutEvent, function (event) {
    var player = event.getEntity()
    if (player == null) return
    var uid = uuidOf(player)
    if (!uid) return
    delete lastStateKey[uid]
    delete attackWarnTick[uid]
    delete attackWarnedEntry[uid]
    delete dropWarnTick[uid]
  })

  // 降频巡检（每秒一次）：阶段在维度内解锁或游戏模式切换时 1s 内恢复/应用
  PlayerEvents.tick(function (event) {
    var player = event.player
    if (player == null || player.tickCount % 20 !== 0) return
    if (isClientLevel(levelOf(player))) return
    syncPlayerModifiers(player, false)
  })

  function sourceEntityOf(source) {
    if (source == null) return null
    try {
      if (typeof source.getActual === 'function') return source.getActual()
    } catch (e) { }
    try {
      if (typeof source.getEntity === 'function') return source.getEntity()
    } catch (e2) { }
    return null
  }

  function sourceMsgIdOf(source) {
    if (source == null) return ''
    try {
      if (typeof source.getType === 'function') return String(source.getType() || '').toLowerCase()
    } catch (e) { }
    try {
      if (typeof source.getMsgId === 'function') return String(source.getMsgId() || '').toLowerCase()
    } catch (e2) { }
    return ''
  }

  // 输出压制 & 怪物增伤（EventPriority.NORMAL）
  NativeEvents.onEvent($EventPriority.NORMAL, $LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var lvl = levelOf(target)
    if (isClientLevel(lvl)) return

    var source = event.getSource()
    if (source == null) return
    var amount = Number(event.getAmount())
    if (amount <= 0) return

    var attacker = sourceEntityOf(source)

    // 1. 玩家输出压制（含直接攻击与投射物/召唤物归属 source.getActual()）
    if (attacker instanceof $Player && !(target instanceof $Player)) {
      var atkCfg = getActivePenaltyConfig(attacker)
      if (atkCfg != null && atkCfg.playerDamageMult < 1.0) {
        event.setAmount(amount * atkCfg.playerDamageMult)
        var uid = uuidOf(attacker)
        var now = getGameTime(lvl)
        var last = uid ? attackWarnTick[uid] : undefined
        var warnedThisEntry = uid ? attackWarnedEntry[uid] === true : false
        if (!warnedThisEntry || last === undefined || now < last || now - last >= ATTACK_WARN_COOLDOWN_TICKS) {
          if (uid) {
            attackWarnTick[uid] = now
            attackWarnedEntry[uid] = true
          }
          sendActionbar(attacker, '§7你的攻势在位面排斥下显得微弱无力……')
        }
      }
      return
    }

    // 2. 维度内非玩家生物对未解锁玩家增伤（保护环境伤害不被放大）
    if (target instanceof $Player) {
      var defCfg = getActivePenaltyConfig(target)
      if (defCfg != null && defCfg.mobDamageMult > 1.0) {
        if (!(attacker instanceof $LivingEntity) || (attacker instanceof $Player)) return
        var msgId = sourceMsgIdOf(source)
        if (ENV_MSG_IDS[msgId] === true) return
        event.setAmount(amount * defCfg.mobDamageMult)
      }
    }
  })

  // 治疗削弱
  NativeEvents.onEvent($LivingHealEvent, function (event) {
    var entity = event.getEntity()
    if (!(entity instanceof $Player)) return
    if (isClientLevel(levelOf(entity))) return
    var cfg = getActivePenaltyConfig(entity)
    if (cfg != null && cfg.healMult < 1.0) {
      event.setAmount(Number(event.getAmount()) * cfg.healMult)
    }
  })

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

  function resolveKiller(target, source) {
    var direct = sourceEntityOf(source)
    // 若直接击杀者是玩家或其召唤物/宠物，优先以其为准（保障联机已解锁玩家击杀不误清）
    var directPlayer = resolvePlayerOwner(direct)
    if (directPlayer != null) return directPlayer
    // 兜底：处理火焰、药水、DOT、摔落等 source.getActual() 为空的间接击杀
    try {
      if (target != null && typeof target.getLastHurtByPlayer === 'function') {
        var lastP = target.getLastHurtByPlayer()
        if (lastP instanceof $Player) return lastP
      }
    } catch (e2) { }
    try {
      if (target != null && typeof target.getKillCredit === 'function') {
        var kc = target.getKillCredit()
        if (kc instanceof $Player) return kc
      }
    } catch (e3) { }
    return null
  }

  // 击杀无掉落（HIGHEST + cancel：阻断后续监听器追加/直刷掉落，同时兼容联机已解锁玩家）
  NativeEvents.onEvent($EventPriority.HIGHEST, $LivingDropsEvent, function (event) {
    var target = event.getEntity()
    if (target == null || target instanceof $Player) return
    var lvl = levelOf(target)
    if (isClientLevel(lvl)) return

    var dimId = dimIdOf(lvl)
    if (!GATED_DIMENSIONS[dimId]) return

    var killer = resolveKiller(target, event.getSource())
    if (killer == null) return
    if (getPenaltyConfigForDim(killer, dimId) == null) return

    try {
      event.getDrops().clear()
    } catch (e) {
      warnOnce('clearDrops', '清空掉落物列表失败: ' + e)
    }
    try {
      event.setCanceled(true)
    } catch (e2) {
      warnOnce('cancelDrops', '取消 LivingDropsEvent 失败: ' + e2)
    }

    var uid = uuidOf(killer)
    var now = getGameTime(lvl)
    var last = uid ? dropWarnTick[uid] : undefined
    if (last === undefined || now < last || now - last >= DROP_WARN_COOLDOWN_TICKS) {
      if (uid) dropWarnTick[uid] = now
      sendActionbar(killer, '§c是错觉吗...不，你当前还没有能力留住它们...')
    }
  })

  // 同步清空未解锁玩家在受限维度的经验掉落
  NativeEvents.onEvent($EventPriority.HIGHEST, $LivingExperienceDropEvent, function (event) {
    var target = event.getEntity()
    if (target == null || target instanceof $Player) return
    var lvl = levelOf(target)
    if (isClientLevel(lvl)) return

    var dimId = dimIdOf(lvl)
    if (!GATED_DIMENSIONS[dimId]) return

    var killer = null
    try { killer = event.getAttackingPlayer() } catch (e) { }
    if (!(killer instanceof $Player)) {
      killer = resolveKiller(target, null)
    }
    if (killer == null) return
    if (getPenaltyConfigForDim(killer, dimId) == null) return

    try {
      event.setDroppedExperience(0)
    } catch (e2) {
      warnOnce('zeroXp', '清零经验掉落失败: ' + e2)
    }
    try {
      event.setCanceled(true)
    } catch (e3) {
      warnOnce('cancelXp', '取消 LivingExperienceDropEvent 失败: ' + e3)
    }
  })

  // 主世界「虚空诱饵（the_deep_void:abductor）」自然生成阶段门控
  function entityTypeIdOf(entity) {
    if (entity == null) return ''
    try {
      if (typeof entity.getEntityType === 'function') {
        var key = $BuiltInRegistries.ENTITY_TYPE.getKey(entity.getEntityType())
        if (key != null) return String(key)
      }
    } catch (e) { }
    // KubeJS 8 EntityKJS.kjs$getType() 暴露为 entity.getType()，直接返回字符串 ID
    try {
      if (typeof entity.getType === 'function') {
        var s = entity.getType()
        if (s != null) return String(s)
      }
    } catch (e2) { }
    return ''
  }

  function hasUnlockedPlayerNear(lvl, dimId, x, y, z, radiusSq, stage) {
    var players = null
    try {
      var srv = lvl.getServer()
      if (srv != null && srv.getPlayerList() != null) {
        players = srv.getPlayerList().getPlayers()
      }
    } catch (e) { }
    if (players == null) {
      try {
        players = typeof lvl.players === 'function' ? lvl.players() : lvl.players
      } catch (e2) { }
    }
    if (players == null) return false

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
      try { if (Boolean(p.isSpectator())) continue } catch (e3) { }
      if (dimIdOf(levelOf(p)) !== dimId) continue
      try {
        dx = Number(p.getX()) - x
        dy = Number(p.getY()) - y
        dz = Number(p.getZ()) - z
        if (dx * dx + dy * dy + dz * dz <= radiusSq && hasStage(p, stage)) {
          return true
        }
      } catch (e4) { }
    }
    return false
  }

  NativeEvents.onEvent($EventPriority.HIGH, $FinalizeSpawnEvent, function (event) {
    var entity = event.getEntity()
    if (entity == null) return
    if (entityTypeIdOf(entity) !== ABDUCTOR_ENTITY_ID) return

    var spawnReason = ''
    var gotReason = false
    var reasonErr = null
    try {
      if (typeof event.getSpawnType === 'function') {
        var rt = event.getSpawnType()
        if (rt != null) spawnReason = String(rt)
        gotReason = true
      }
    } catch (e) {
      reasonErr = e
    }
    if (!gotReason) {
      try {
        if (typeof event.getSpawnReason === 'function') {
          var rr = event.getSpawnReason()
          if (rr != null) spawnReason = String(rr)
          gotReason = true
        }
      } catch (e1) {
        reasonErr = e1
      }
    }
    if (!gotReason) {
      warnOnce('abductorReason', '读取 FinalizeSpawnEvent 生成原因失败: ' + reasonErr)
      return
    }
    if (GATED_SPAWN_REASONS[spawnReason] !== true) return

    var sla = null
    try { sla = event.getLevel() } catch (e2) { }
    if (sla == null) return
    var lvl = null
    try {
      lvl = typeof sla.getLevel === 'function' ? sla.getLevel() : sla
    } catch (e3) {
      lvl = sla
    }
    if (isClientLevel(lvl)) return
    if (dimIdOf(lvl) !== ABDUCTOR_GATE_DIM) return

    var x = 0
    var y = 0
    var z = 0
    try {
      x = Number(event.getX())
      y = Number(event.getY())
      z = Number(event.getZ())
    } catch (e4) { }

    if (hasUnlockedPlayerNear(lvl, ABDUCTOR_GATE_DIM, x, y, z, ABDUCTOR_CHECK_RADIUS_SQ, ABDUCTOR_REQUIRED_STAGE)) {
      return
    }

    try {
      event.setSpawnCancelled(true)
    } catch (e5) {
      warnOnce('cancelAbductor', '取消虚空诱饵自然生成失败: ' + e5)
    }
  })
})()
