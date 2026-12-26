// naic_dead_tome_rebirth.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵手册服务端生命周期兜底：
// 1. 登录校准永久伤痕修饰符（naicTomeScar）与异常残留定身修饰符（HOLD_ID）；
// 2. 服务端定时接管假死倒计时收尾（确保假死 10 秒内摘下饰品也不会永久定身或提前白嫖解除）；
// 3. 真死重生（排除末地传送门返回 isEndConquered）清伤痕、清冷却、回满血与饱食度。
(function () {
  var $Id = Java.loadClass('net.minecraft.resources.Identifier')
  var $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  var $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  var $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  var $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  var $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var $PlayerRespawnEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerRespawnEvent')

  var SCAR_ID = $Id.parse('naic:dead_tome_scar')
  var HOLD_ID = $Id.parse('naic:dead_tome_hold')
  var TOME_ID = $Id.parse('naic:dead_tome')

  var KEY_FEIGN_UNTIL = 'naicFeignUntil'
  var KEY_CD_UNTIL = 'naicTomeCdUntil'
  var KEY_SCAR = 'naicTomeScar'
  var KEY_LAST_DMG = 'naicTomeLastDmg'
  var KEY_LAST_DMG_TICK = 'naicTomeLastDmgTick'
  var KEY_REGEN_REM = 'naicTomeRegenRem'
  var KEY_DIED = 'naicTomeDied'

  // 只有「死亡清冷却」设计的两件参与：双生挡灾、手册假死。
  // 卡住的表死亡**不**重置冷却（它只作废债务与借来的时间），所以不在这里清。
  var OUR_ITEMS = ['naic:yunjuxian', 'naic:dead_tome']
  var FCD_KEY = 'kubecurios:fatal_damage_cooldowns'

  // 1.3.7 起有官方接口；1.3.6 没有，退回直接清 PlayerPersisted 里的键
  var $Utils = null
  try { $Utils = Java.loadClass('com.aurelith.kubecurios.MyCuriosUtils') } catch (e) {}

  function isClientSide(p) {
    if (!p) return true
    try {
      var lvl = typeof p.level === 'function' ? p.level() : p.level
      if (lvl == null) return true
      return Boolean(typeof lvl.isClientSide === 'function' ? lvl.isClientSide() : lvl.isClientSide)
    } catch (e) {
      return true
    }
  }

  function readLong(p, key) {
    try { return Number(p.persistentData.getLong(key).orElse(0)) } catch (e) { return 0 }
  }

  function readFloat(p, key) {
    try { return Number(p.persistentData.getFloat(key).orElse(0)) } catch (e) { return 0 }
  }

  function removeModifierSafe(inst, modId) {
    if (inst == null) return
    try {
      inst['removeModifier(net.minecraft.resources.Identifier)'](modId)
    } catch (e) {
      console.warn('[naic_tome] 移除修饰符失败：' + modId + ' -> ' + e)
    }
  }

  function syncScarModifier(p) {
    if (!p) return
    try {
      var inst = p.getAttribute($Attr.MAX_HEALTH)
      if (inst == null) return
      var scar = readFloat(p, KEY_SCAR)
      if (scar > 0) {
        var cur = inst.getModifier(SCAR_ID)
        if (cur == null || Math.abs(Number(cur.amount()) + scar) > 1e-6) {
          inst.addOrReplacePermanentModifier(new $Func(SCAR_ID, -scar, $Op.ADD_VALUE))
        }
        var maxHp = Number(p.getMaxHealth())
        if (Number(p.getHealth()) > maxHp) p.setHealth(maxHp)
      } else {
        if (inst.getModifier(SCAR_ID) != null) removeModifierSafe(inst, SCAR_ID)
      }
    } catch (e) {
      console.warn('[naic_tome] 校准伤痕修饰符失败：' + e)
    }
  }

  function ensureHoldModifier(p, active) {
    if (!p) return
    try {
      var inst = p.getAttribute($Attr.MOVEMENT_SPEED)
      if (inst == null) return
      var cur = inst.getModifier(HOLD_ID)
      if (active) {
        if (cur == null || Number(cur.amount()) !== -1.0) {
          inst.addOrUpdateTransientModifier(new $Func(HOLD_ID, -1.0, $Op.ADD_MULTIPLIED_TOTAL))
        }
      } else {
        if (cur != null) removeModifierSafe(inst, HOLD_ID)
      }
    } catch (e) {
      console.warn('[naic_tome] 同步定身修饰符失败：' + e)
    }
  }

  function finishFeign(p) {
    try { p.persistentData.putLong(KEY_FEIGN_UNTIL, 0) } catch (e0) {}
    // 假死结束：回“抵扣后剩余最大生命的一半”，回血但不还伤痕。
    try {
      p.setHealth(Math.max(1, Number(p.getMaxHealth()) * 0.5))
    } catch (e1) {}
    // 饱食度垫到 6，否则刚爬起来就被饿死。
    try {
      if (Number(p.getFoodData().getFoodLevel()) < 6) {
        p.getFoodData().setFoodLevel(6)
      }
    } catch (e2) {}
    ensureHoldModifier(p, false)
    try {
      p.removeEffect($MobEffects.SLOWNESS)
      p.removeEffect($MobEffects.BLINDNESS)
      p.removeEffect($MobEffects.WEAKNESS)
      p.sendOverlayMessage($Comp.literal('你能动了，但账还欠着').withColor(0xAA0000))
    } catch (e3) {
      console.warn('[naic_tome] 解除假死状态失败：' + e3)
    }
  }

  function wearingTome(p) {
    try {
      var inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      var item = $Registries.ITEM.getValue(TOME_ID)
      return item != null && inv.get().isEquipped(item)
    } catch (e) {
      return false
    }
  }

  function resetOne(p, id) {
    if ($Utils) {
      try { if ($Utils.resetFatalDamageCooldown(p, id)) return } catch (e1) {}
    }
    try {
      var data = p.getPersistentData()
      var store = data.getCompoundOrEmpty('PlayerPersisted')
      var cds = store.getCompoundOrEmpty(FCD_KEY)
      if (cds.isEmpty()) return
      if (!cds.contains(id)) return
      cds.putLong(id, 0)
      store.put(FCD_KEY, cds)
      data.put('PlayerPersisted', store)
    } catch (e2) {}
  }

  function clearFatalCooldowns(p) {
    var i
    for (i = 0; i < OUR_ITEMS.length; i++) resetOne(p, OUR_ITEMS[i])
  }

  // 登录校准：确保永久伤痕一致，并清理异常残留或已到期的假死定身状态
  PlayerEvents.loggedIn(function (event) {
    var p = event.player
    if (!p || isClientSide(p)) return
    syncScarModifier(p)

    var feignUntil = readLong(p, KEY_FEIGN_UNTIL)
    if (feignUntil > 0) {
      if (Date.now() >= feignUntil) {
        if (p.isAlive() && !p.isDeadOrDying()) finishFeign(p)
      } else {
        ensureHoldModifier(p, true)
      }
    } else {
      ensureHoldModifier(p, false)
    }
  })

  // 服务端定时接管假死倒计时与收尾：即便玩家假死期间摘下饰品也不会永久定身或提前解控
  PlayerEvents.tick(function (event) {
    var p = event.player
    if (!p || p.tickCount % 20 !== 0) return
    if (isClientSide(p)) return

    var feignUntil = readLong(p, KEY_FEIGN_UNTIL)
    if (feignUntil <= 0) {
      ensureHoldModifier(p, false)
      return
    }
    if (!p.isAlive() || p.isDeadOrDying()) return

    var nowMs = Date.now()
    if (nowMs >= feignUntil) {
      finishFeign(p)
      return
    }

    ensureHoldModifier(p, true)
    try {
      p.sendOverlayMessage($Comp.literal('再生中 ' + Math.ceil((feignUntil - nowMs) / 1000) + ' 秒').withColor(0xAAAAAA))
    } catch (eMsg) {}
  })

  // 真死重生：改用原生 PlayerRespawnEvent 以排除末地通关返回传送门（isEndConquered()）
  NativeEvents.onEvent($PlayerRespawnEvent, function (event) {
    if (event.isEndConquered()) return
    var p = event.getEntity()
    if (!p || isClientSide(p)) return

    // 死亡就要重置免死冷却——不管这次有没有扣最大生命
    clearFatalCooldowns(p)
    try {
      p.persistentData.putLong(KEY_CD_UNTIL, 0)
      p.persistentData.putLong(KEY_FEIGN_UNTIL, 0)
      p.persistentData.putFloat(KEY_LAST_DMG, 0)
      p.persistentData.putLong(KEY_LAST_DMG_TICK, -1)
      p.persistentData.putFloat(KEY_REGEN_REM, 0)
      p.persistentData.putBoolean(KEY_DIED, true)
    } catch (eClr) {}

    ensureHoldModifier(p, false)

    // 直接依据持久化 naicTomeScar 判断是否欠有伤痕（不依赖新 ServerPlayer 上的修饰符）
    var scarDebt = readFloat(p, KEY_SCAR)
    if (!(scarDebt > 0)) {
      syncScarModifier(p)
      return
    }

    var wearer = wearingTome(p)
    try {
      p.persistentData.putFloat(KEY_SCAR, 0)
      var hpInst = p.getAttribute($Attr.MAX_HEALTH)
      if (hpInst != null) removeModifierSafe(hpInst, SCAR_ID)
      p.setHealth(p.getMaxHealth())
      p.getFoodData().setFoodLevel(20)
      if (wearer) {
        p.tell('重生完成，账还清了')
      }
      console.info('[naic_tome] 真死重生：伤痕清零、回满血、冷却已清零（佩戴=' + wearer + '）')
    } catch (e) {
      console.warn('[naic_tome] 重生处理失败：' + e)
    }
  })
})()

})()
