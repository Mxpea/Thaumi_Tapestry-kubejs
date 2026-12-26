// naic_dead_tome.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵知识手册「借阅」 —— （naic 命名空间）
// 常态：细胞再生（2 秒 1 颗心，吃饱和/饱食度）
// 濒死：假死（锁 1 点生命 10 秒，免常规伤害，怕岩浆/爆炸/虚空/饥饿）
// 代价：亏欠伤害按 饱和 → 饱食度 → 最大生命 抵扣，最大生命保底 1，
//       扣掉的最大生命持久化存入 naicTomeScar 并挂永久修饰符，只有真死重生才还。
// 假死倒计时收尾与残留 HOLD_ID 清理统一由 server_scripts/naic_dead_tome_rebirth.js 负责。
(function () {
  var $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  var $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  var $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  var $Id = Java.loadClass('net.minecraft.resources.Identifier')
  var $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  var $Lore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
  var $List = Java.loadClass('java.util.ArrayList')
  var $Dc = Java.loadClass('net.minecraft.core.component.DataComponents')
  var $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  var $DTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  var $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var $RK = Java.loadClass('net.minecraft.resources.ResourceKey')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var $PotionEffect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')

  var ID = 'naic:dead_tome'
  // 免死走 KubeCurios 1.3.7 的统一优先级：手册 20，比双生低，比怀表高。
  var COOLDOWN = 90 * 20
  var FEIGN_TICKS = 10 * 20
  var REGEN_INTERVAL = 40
  var REGEN_HEAL = 2
  var REGEN_COST = 1
  var REGEN_MIN_FOOD = 3
  var STARVE_INTERVAL = 40
  var STARVE_DAMAGE = 2
  var SCAR_ID = $Id.parse('naic:dead_tome_scar')
  var HOLD_ID = $Id.parse('naic:dead_tome_hold')

  var KEY_FEIGN_UNTIL = 'naicFeignUntil'
  var KEY_CD_UNTIL = 'naicTomeCdUntil'
  var KEY_SCAR = 'naicTomeScar'
  var KEY_LAST_DMG = 'naicTomeLastDmg'
  var KEY_LAST_DMG_TICK = 'naicTomeLastDmgTick'
  var KEY_REGEN_REM = 'naicTomeRegenRem'

  // 仅保留与佩戴期间周期相关的轻量计数（不再存放 scar / cd / feign / died）
  var STATES = new Map()

  var DEBUG = false
  function dbg(msg) { if (DEBUG) console.info('[naic_tome] ' + msg) }

  function st(p) {
    var key = p.uuid.toString()
    var s = STATES.get(key)
    if (!s) {
      s = { regen: 0, starve: 0 }
      STATES.set(key, s)
    }
    return s
  }

  function gameTickNow(p) {
    if (!p) return -1
    try {
      var lvl = typeof p.level === 'function' ? p.level() : p.level
      if (lvl != null) {
        var ld = lvl.getLevelData()
        if (ld != null && typeof ld.getGameTime === 'function') return Number(ld.getGameTime())
      }
    } catch (e) {}
    try {
      var srv = typeof p.getServer === 'function' ? p.getServer() : null
      if (srv != null && srv.overworld() != null) {
        var old = srv.overworld().getLevelData()
        if (old != null && typeof old.getGameTime === 'function') return Number(old.getGameTime())
      }
    } catch (e2) {}
    return -1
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

  var LAVA = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:lava'))
  var OUT_OF_WORLD = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:out_of_world'))
  var STARVE = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:starve'))

  // 这四类能穿透假死：爆炸（标签）、岩浆、虚空、饥饿分解
  function fatalSource(src) {
    try {
      if (src.is($DTags.IS_EXPLOSION)) return true
      return src.is(LAVA) || src.is(OUT_OF_WORLD) || src.is(STARVE)
    } catch (e) {
      console.warn('[naic_tome] fatalSource 判定失败：' + e)
      return false
    }
  }

  function scarApply(p, amount) {
    try {
      var inst = p.getAttribute($Attr.MAX_HEALTH)
      if (inst == null) return
      if (amount > 0) {
        inst.addOrReplacePermanentModifier(new $Func(SCAR_ID, -amount, $Op.ADD_VALUE))
        var maxHp = p.getMaxHealth()
        if (p.getHealth() > maxHp) p.setHealth(maxHp)
      } else {
        removeModifierSafe(inst, SCAR_ID)
      }
    } catch (e) {
      console.warn('[naic_tome] 伤痕修饰符失败：' + e)
    }
  }

  StartupEvents.registry('item', function (event) {
    var lore = new $List()
    lore.add($Comp.literal('你把它背在身上，会感觉那些东西也爬到你的身上。').withColor(0xb9b3ce))
    lore.add($Comp.literal('常态：每 2 秒回复 1 颗心，吃饱和与饱食度。').withColor(0xb9b3ce))
    lore.add($Comp.literal('濒死：锁 1 点生命 10 秒，免常规伤害；怕岩浆、爆炸、虚空。').withColor(0xb9b3ce))
    lore.add($Comp.literal('欠账按饱和、饱食、最大生命抵扣，只有重生才归还。').withColor(0xb9b3ce))

    event.create(ID, 'kubecurios:curio')
      .slot('back')
      .displayName('死灵知识手册 · 借阅')
      .texture('minecraft:item/book')
      .component($Dc.RARITY, $Rarity.RARE)
      .component($Dc.LORE, new $Lore(lore))
      // 统一免死：优先级 20（双生 30 > 手册 20 > 鳞片 10 > 怀表 5），冷却与假死冷却一致
      .fatalDamagePriority(20)
      .fatalDamageCooldown(COOLDOWN)
      .script(ID)
  })

  CurioScripts.define(ID, {
    modifyIncomingDamage: function (ctx) {
      var p = ctx.entity()
      if (!p) return
      var src = ctx.damageSource()
      // naic:clock_stop 这类「必死」伤害不接受任何免死，直接放行
      if (src.is($DTags.BYPASSES_INVULNERABILITY)) return

      var dmg = Number(ctx.damage())
      var nowMs = Date.now()
      var feignUntil = readLong(p, KEY_FEIGN_UNTIL)
      dbg('受击 dmg=' + dmg + ' hp=' + p.getHealth() + ' feignLeft=' + Math.max(0, feignUntil - nowMs))

      if (feignUntil > nowMs) {
        if (fatalSource(src)) {
          dbg('假死中遇到岩浆/爆炸/虚空/饥饿，放行致死')
          return undefined
        }
        dbg('假死中，常规伤害归零')
        return CurioEffects.multiplyDamage(0)
      }

      var tickNow = gameTickNow(p)
      try {
        p.persistentData.putFloat(KEY_LAST_DMG, dmg)
        p.persistentData.putLong(KEY_LAST_DMG_TICK, tickNow)
      } catch (e0b) {}
      dbg('非致死？dmg=' + dmg + ' hp=' + p.getHealth() + ' tick=' + tickNow)
      if (dmg < p.getHealth()) return

      // 致死这一下不在这里拦：交给 onFatalDamage，由框架按 fatalDamagePriority 决定谁接
      return
    },

    // 免死：框架按 fatalDamagePriority 从高到低问，返回要恢复的血量；null 表示让路
    onFatalDamage: function (ctx) {
      var p = ctx.entity()
      if (!p) return null
      var src = ctx.damageSource()

      // 读取并立即消费暂存的致死伤害，避免跨 tick 读到过期小额伤害
      var hasCtxDmg = false
      var dmgVal = 0
      try {
        if (typeof ctx.damage === 'function') {
          dmgVal = Number(ctx.damage())
          hasCtxDmg = dmgVal > 0
        }
      } catch (eCtx) {}

      var tickNow = gameTickNow(p)
      if (!hasCtxDmg) {
        var savedDmg = readFloat(p, KEY_LAST_DMG)
        var savedTick = readLong(p, KEY_LAST_DMG_TICK)
        if (savedDmg > 0 && tickNow >= 0 && savedTick === tickNow) {
          dmgVal = savedDmg
        }
      }
      try {
        p.persistentData.putFloat(KEY_LAST_DMG, 0)
        p.persistentData.putLong(KEY_LAST_DMG_TICK, -1)
      } catch (eClr) {}

      if (fatalSource(src)) {
        return null
      }

      // 假死冷却：以时间戳判定，摘下饰品不会停表（框架侧亦有 fatalDamageCooldown 双保险）
      var nowMs = Date.now()
      var cdUntil = readLong(p, KEY_CD_UNTIL)
      if (cdUntil > nowMs) return null

      if (!(dmgVal > 0)) dmgVal = Number(p.getMaxHealth())

      // 先判断扣不扣得起：扣不起就让路，不产生任何副作用
      var food = p.getFoodData()
      var sat = Number(food.getSaturationLevel())
      var foodLvl = Number(food.getFoodLevel())
      var maxHp = Number(p.getMaxHealth())
      var avail = sat + foodLvl + Math.max(0, maxHp - 1)
      if (avail < dmgVal) {
        console.info('[naic_tome] 亏欠 ' + dmgVal + ' 超过可抵扣 ' + avail + '，直接死')
        return null
      }

      // 使用局部变量捕获本次伤害，杜绝多人服同 tick 下模块级共享对象竞态
      var capturedDmg = dmgVal

      // 1.3.7：副作用进成功回调，只有免死真正生效才扣债、挂伤痕、写冷却与假死窗口
      return CurioEffects.preventDeath(1, function (after) {
        var target = after.entity()
        if (!target) return
        var tFood = target.getFoodData()
        var tSat = Number(tFood.getSaturationLevel())
        var tLvl = Number(tFood.getFoodLevel())
        var debt = capturedDmg

        var takeSat = Math.min(tSat, debt)
        debt = debt - takeSat
        tFood.setSaturation(Math.max(0, tSat - takeSat))

        var takeFood = Math.min(tLvl, Math.floor(debt))
        debt = debt - takeFood
        if (debt > 0 && debt < 1 && (tLvl - takeFood) > 0) {
          // 剩余小数债不足 1 点且仍有饱食度时，多扣 1 点整数饱食度结清，避免转成细碎伤痕
          takeFood = takeFood + 1
          debt = 0
        }
        tFood.setFoodLevel(Math.max(0, tLvl - takeFood))

        var newScar = readFloat(target, KEY_SCAR)
        if (debt > 0) {
          newScar = newScar + debt
          try { target.persistentData.putFloat(KEY_SCAR, newScar) } catch (eScar) {
            console.warn('[naic_tome] 写入伤痕持久化失败：' + eScar)
          }
          scarApply(target, newScar)
        }

        var triggerMs = Date.now()
        try {
          target.persistentData.putLong(KEY_FEIGN_UNTIL, triggerMs + FEIGN_TICKS * 50)
          target.persistentData.putLong(KEY_CD_UNTIL, triggerMs + COOLDOWN * 50)
        } catch (eTime) {
          console.warn('[naic_tome] 写假死/冷却时间窗失败：' + eTime)
        }
        try {
          target.getAttribute($Attr.MOVEMENT_SPEED).addOrUpdateTransientModifier(
            new $Func(HOLD_ID, -1.0, $Op.ADD_MULTIPLIED_TOTAL))
        } catch (e3) {
          console.warn('[naic_tome] 定身修饰符失败：' + e3)
        }
        try {
          target.addEffect(new $PotionEffect($MobEffects.SLOWNESS, FEIGN_TICKS + 20, 6))
          target.addEffect(new $PotionEffect($MobEffects.BLINDNESS, FEIGN_TICKS + 20, 0))
          target.addEffect(new $PotionEffect($MobEffects.WEAKNESS, FEIGN_TICKS + 20, 0))
        } catch (e4) {
          console.warn('[naic_tome] 假死效果施加失败：' + e4)
        }
        try {
          target.sendOverlayMessage($Comp.literal('你倒下了，身体正在再生（10 秒）').withColor(0xAA0000))
        } catch (e5) {}
        dbg('进入假死 亏欠=' + capturedDmg + ' 伤痕=' + newScar)
      })
    },

    onTick: function (ctx) {
      var p = ctx.entity()
      if (!p) return
      var s = st(p)

      // 假死倒计时提示与到期解除（含摘下饰品情况）已统一由 server_scripts/naic_dead_tome_rebirth.js 接管
      if (readLong(p, KEY_FEIGN_UNTIL) > 0) {
        return
      }

      var food = p.getFoodData()
      var foodLvl = Number(food.getFoodLevel())

      if (foodLvl <= 0) {
        s.starve = s.starve + 20
        if (s.starve >= STARVE_INTERVAL) {
          s.starve = 0
          dbg('分解 -' + STARVE_DAMAGE + '（饱食 0）')
          try { p.hurtServer(p.level, p.damageSources().starve(), STARVE_DAMAGE) } catch (e) {}
        }
        return
      }
      s.starve = 0

      if (foodLvl < REGEN_MIN_FOOD) return
      s.regen = s.regen + 20
      if (s.regen >= REGEN_INTERVAL) {
        s.regen = 0
        if (p.getHealth() < p.getMaxHealth()) {
          dbg('再生 +' + REGEN_HEAL + ' 饱食=' + foodLvl)
          p.heal(REGEN_HEAL)
          // 代价：先扣饱和；饱和不足时清零饱和并平滑累计小数余数，仅满整数时扣饱食度
          var sat = Number(food.getSaturationLevel())
          if (sat >= REGEN_COST) {
            food.setSaturation(sat - REGEN_COST)
          } else {
            var shortfall = REGEN_COST - sat
            food.setSaturation(0)
            var rem = readFloat(p, KEY_REGEN_REM)
            var total = rem + shortfall
            var whole = Math.floor(total)
            if (whole > 0) {
              food.setFoodLevel(Math.max(0, Number(food.getFoodLevel()) - whole))
              total = total - whole
            }
            try { p.persistentData.putFloat(KEY_REGEN_REM, total) } catch (eRem) {}
          }
        }
      }
    }
  })
})()

})()
