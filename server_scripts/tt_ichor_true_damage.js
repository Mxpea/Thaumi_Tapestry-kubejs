// 秘术织锦 — 神秘工匠灵液/灵宝武器真实伤害（无视所有目标护甲、保留玩家来源、完整吃附魔与饰品加成）
// 采用「保留原版 player_attack / spear 伤害源 + 护甲后恢复伤害」方案：
//   1. LivingIncomingDamageEvent @ LOWEST 记录经附魔/暴击/Apothic/维度软限制/Boss额度结算后的护甲前伤害；
//   2. LivingDamageEvent$Pre @ HIGHEST 恢复至扣除盾挡后的护甲前数值（跳过护甲/韧性/保护/抗性减伤，保留抗性 V 免疫）；
//   3. LivingDamageEvent$Pre @ NORMAL 兜底防止 KamiArmor（灵布甲 85% 额外减伤）削减灵液真伤，仍位于 KubeCurios 与 tt_dnd_core @ LOW 增伤之前。
(function () {
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var $LivingDamagePreEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Pre')
  var $ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

  var ICHOR_WEAPONS = {
    'thaumaturgetinker:ichor_sword': true,
    'thaumaturgetinker:ichor_sword_gem': true,
    'thaumaturgetinker:ichor_spear': true,
    'thaumaturgetinker:ichor_spear_gem': true,
    'thaumaturgetinker:ichor_axe': true,
    'thaumaturgetinker:ichor_axe_gem': true
  }

  var ICHOR_SPEARS = {
    'thaumaturgetinker:ichor_spear': true,
    'thaumaturgetinker:ichor_spear_gem': true
  }

  var KAMI_ARMOR_PREFIX = 'thaumaturgetinker:ichorcloth_'
  var ARMOR_SLOTS = [
    $EquipmentSlot.HEAD,
    $EquipmentSlot.CHEST,
    $EquipmentSlot.LEGS,
    $EquipmentSlot.FEET
  ]

  var STALE_TICKS = 40
  var pendingTrueDmg = new Map()
  var pendingKamiGuard = new Map()
  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_ichor_true_damage] ' + msg)
  }

  function sourceEntityOf(src) {
    if (src == null) return null
    try {
      if (typeof src.getActual === 'function') return src.getActual()
    } catch (e) {}
    try {
      if (typeof src.getEntity === 'function') return src.getEntity()
    } catch (e2) {}
    return null
  }

  function directEntityOf(src) {
    if (src == null) return null
    try {
      if (typeof src.getImmediate === 'function') return src.getImmediate()
    } catch (e) {}
    try {
      if (typeof src.getDirectEntity === 'function') return src.getDirectEntity()
    } catch (e2) {}
    return null
  }

  function itemIdOf(stack) {
    if (stack == null) return ''
    try {
      if (stack.isEmpty()) return ''
      var item = stack.getItem()
      if (item == null) return ''
      var key = $BuiltInRegistries.ITEM.getKey(item)
      return key == null ? '' : String(key)
    } catch (e) {
      warnOnce('itemId', '读取物品 ID 失败: ' + e)
      return ''
    }
  }

  function getGameTime(level) {
    if (level == null) return 0
    try {
      var ld = level.getLevelData()
      if (ld != null && typeof ld.getGameTime === 'function') {
        return Number(ld.getGameTime())
      }
    } catch (e) {}
    try {
      if (typeof level.getGameTime === 'function') {
        return Number(level.getGameTime())
      }
    } catch (e2) {}
    return 0
  }

  function isClientLevel(level) {
    if (level == null) return false
    try {
      return Boolean(level.isClientSide())
    } catch (e) {
      return false
    }
  }

  function isIchorWeaponHit(source, attacker) {
    if (source == null || !(attacker instanceof $Player)) return false
    if (directEntityOf(source) !== attacker) return false
    var isPlayerAtk = false
    try {
      isPlayerAtk = Boolean(source.is($DamageTypeTags.IS_PLAYER_ATTACK))
    } catch (e) {
      warnOnce('isPlayerAtk', '判定 IS_PLAYER_ATTACK 失败: ' + e)
      return false
    }
    if (!isPlayerAtk) return false

    var msgId = ''
    try {
      msgId = String(source.getMsgId())
    } catch (e2) {}

    if (msgId === 'spear') {
      try {
        if (attacker.isUsingItem() && ICHOR_SPEARS[itemIdOf(attacker.getUseItem())] === true) {
          return true
        }
      } catch (e3) {}
    }
    try {
      return ICHOR_WEAPONS[itemIdOf(attacker.getMainHandItem())] === true
    } catch (e4) {
      return false
    }
  }

  function isWearingKamiArmor(entity) {
    if (entity == null) return false
    var i
    var stack
    var id
    for (i = 0; i < ARMOR_SLOTS.length; i++) {
      try {
        stack = entity.getItemBySlot(ARMOR_SLOTS[i])
        id = itemIdOf(stack)
        if (id.indexOf(KAMI_ARMOR_PREFIX) === 0) return true
      } catch (e) {}
    }
    return false
  }

  function shieldBlockedOf(event) {
    try {
      var container = event.getContainer()
      if (container != null && typeof container.getShieldDamage === 'function') {
        var blocked = Number(container.getShieldDamage())
        return blocked > 0 ? blocked : 0
      }
    } catch (e) {
      warnOnce('shieldDmg', '读取 getShieldDamage 失败: ' + e)
    }
    return 0
  }

  function hasInvulnerableResistance(entity) {
    if (entity == null) return false
    try {
      var eff = entity.getEffect($MobEffects.RESISTANCE)
      return eff != null && Number(eff.getAmplifier()) >= 4
    } catch (e) {
      return false
    }
  }

  function pruneStale(map, nowTick) {
    if (map.size === 0) return
    var stale = []
    map.forEach(function (val, key) {
      if (val == null || nowTick < val.tick || nowTick - val.tick > STALE_TICKS) {
        stale.push(key)
      }
    })
    var i
    for (i = 0; i < stale.length; i++) {
      map.delete(stale[i])
    }
  }

  // 1. 记录护甲前已结算外部修正（附魔/暴击/Apothic/维度软限制/Boss额度/移位斗篷）的伤害
  NativeEvents.onEvent($EventPriority.LOWEST, $LivingIncomingDamageEvent, function (event) {
    if (event.isCanceled()) return
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    var level = null
    try { level = target.level() } catch (e) { return }
    if (level == null || isClientLevel(level)) return

    var amount = Number(event.getAmount())
    if (!(amount > 0)) return

    var source = event.getSource()
    var attacker = sourceEntityOf(source)
    if (!isIchorWeaponHit(source, attacker)) return

    // 若 PvP 目标佩戴终章吊坠（-99% 减伤），不记录真伤以免覆盖其减伤
    if (target instanceof $Player) {
      try {
        var act5 = (typeof global !== 'undefined' && global && (global.ttMainlineAct5 || (typeof global.get === 'function' ? global.get('ttMainlineAct5') : null))) || null
        if (act5 && typeof act5.isWearingFinale === 'function' && act5.isWearingFinale(target)) {
          return
        }
      } catch (eFin) {}
    }

    var nowTick = getGameTime(level)
    if (pendingTrueDmg.size > 16) pruneStale(pendingTrueDmg, nowTick)
    pendingTrueDmg.set(target.getId(), {
      source: source,
      amount: amount,
      tick: nowTick
    })
  })

  // 2. 在护甲/韧性/保护/抗性结算后、KubeCurios 与 tt_dnd_core 饰品增伤前恢复真实伤害
  NativeEvents.onEvent($EventPriority.HIGHEST, $LivingDamagePreEvent, function (event) {
    if (pendingTrueDmg.size === 0) return
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    var tid = target.getId()
    var entry = pendingTrueDmg.get(tid)
    if (entry === undefined) return

    var level = null
    try { level = target.level() } catch (e) {}
    var nowTick = getGameTime(level)
    if (entry.source !== event.getSource() || nowTick < entry.tick || nowTick - entry.tick > 2) {
      if (nowTick < entry.tick || nowTick - entry.tick > 2) pendingTrueDmg.delete(tid)
      return
    }
    pendingTrueDmg.delete(tid)

    var curDmg = Number(event.getNewDamage())
    if (curDmg <= 0 && hasInvulnerableResistance(target)) return

    var shieldBlocked = shieldBlockedOf(event)
    var trueDmg = Math.max(0, entry.amount - shieldBlocked)
    if (trueDmg > curDmg) {
      event.setNewDamage(trueDmg)
    }

    if (trueDmg > 0 && isWearingKamiArmor(target)) {
      if (pendingKamiGuard.size > 16) pruneStale(pendingKamiGuard, nowTick)
      pendingKamiGuard.set(tid, {
        source: entry.source,
        minDmg: trueDmg,
        tick: nowTick
      })
    }
  })

  // 3. 兜底防止 KamiArmor.onLivingDamage (@ NORMAL) 的额外 85% 减伤削减灵液真伤
  NativeEvents.onEvent($EventPriority.NORMAL, $LivingDamagePreEvent, function (event) {
    if (pendingKamiGuard.size === 0) return
    var target = event.getEntity()
    if (!(target instanceof $LivingEntity)) return
    var tid = target.getId()
    var entry = pendingKamiGuard.get(tid)
    if (entry === undefined) return
    pendingKamiGuard.delete(tid)

    var level = null
    try { level = target.level() } catch (e) {}
    var nowTick = getGameTime(level)
    if (entry.source !== event.getSource() || nowTick < entry.tick || nowTick - entry.tick > 2) {
      return
    }

    if (Number(event.getNewDamage()) < entry.minDmg) {
      event.setNewDamage(entry.minDmg)
    }
  })

  // 停服清理缓存
  NativeEvents.onEvent($ServerStoppingEvent, function () {
    pendingTrueDmg.clear()
    pendingKamiGuard.clear()
  })
})()
