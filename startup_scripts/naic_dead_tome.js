// naic_dead_tome.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵知识手册「借阅」 —— 初版（naic 命名空间）
// 常态：细胞再生（2 秒 1 颗心，吃饱和/饱食度）
// 濒死：假死（锁 1 点生命 10 秒，免常规伤害，怕岩浆/爆炸/虚空）
// 代价：亏欠伤害按 饱和 → 饱食度 → 最大生命 抵扣，最大生命保底 1，
//       扣掉的最大生命挂持久修饰符，只有重生成功才还。
(function () {
  const $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $Id = Java.loadClass('net.minecraft.resources.Identifier')
  const $Stack = Java.loadClass('net.minecraft.world.item.ItemStack')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $Lore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
  const $List = Java.loadClass('java.util.ArrayList')
  const $Dc = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $RK = Java.loadClass('net.minecraft.resources.ResourceKey')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $PotionEffect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')

  const ID = 'naic:dead_tome'
  // 免死走 KubeCurios 1.3.7 的统一优先级：手册 20，比双生低，比怀表高。
  const COOLDOWN = 90 * 20
  const FEIGN_TICKS = 10 * 20
  const REGEN_INTERVAL = 40
  const REGEN_HEAL = 2
  const REGEN_COST = 1
  const REGEN_MIN_FOOD = 3
  const STARVE_INTERVAL = 40
  const STARVE_DAMAGE = 2
  const SCAR_ID = $Id.parse('naic:dead_tome_scar')
  const HOLD_ID = $Id.parse('naic:dead_tome_hold')

  const W = {}
  const STATES = new Map()

  const DEBUG = false
  function dbg(msg) { if (DEBUG) console.info('[naic_tome] ' + msg) }

  function st(p) {
    const key = p.uuid.toString()
    let s = STATES.get(key)
    if (!s) {
      s = { feign: 0, cd: 0, scar: 0, regen: 0, starve: 0, died: false }
      STATES.set(key, s)
    }
    return s
  }

  const LAVA = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:lava'))
  const OUT_OF_WORLD = $RK.create($Registries.DAMAGE_TYPE, $Identifier.parse('minecraft:out_of_world'))

  // 只有这三类能穿透假死：爆炸（标签）、岩浆、虚空
  function fatalSource(src) {
    try {
      if (src.is($DTags.IS_EXPLOSION)) return true
      return src.is(LAVA) || src.is(OUT_OF_WORLD)
    } catch (e) {
      console.warn('[naic_tome] fatalSource 判定失败：' + e)
      return false
    }
  }

  function scarApply(p, amount) {
    try {
      p.getAttribute($Attr.MAX_HEALTH).addOrUpdateTransientModifier(
        new $Func(SCAR_ID, -amount, $Op.ADD_VALUE))
    } catch (e) {
      console.warn('[naic_tome] 伤痕修饰符失败：' + e)
    }
  }

  StartupEvents.registry('item', event => {
    const lore = new $List()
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
    modifyIncomingDamage(ctx) {
      W.p = ctx.entity()
      W.s = st(W.p)
      // naic:clock_stop 这类「必死」伤害不接受任何免死，直接放行
      if (ctx.damageSource().is($DTags.BYPASSES_INVULNERABILITY)) return
      dbg('受击 dmg=' + ctx.damage() + ' hp=' + W.p.getHealth() + ' feign=' + W.s.feign + ' cd=' + W.s.cd)
      if (W.s.feign > 0) {
        if (fatalSource(ctx.damageSource())) {
          dbg('假死中遇到岩浆/爆炸/虚空，放行致死')
          W.s.died = true
          return undefined
        }
        dbg('假死中，常规伤害归零')
        return CurioEffects.multiplyDamage(0)
      }
      W.src = ctx.damageSource()
      W.dmg = ctx.damage()
      try { W.p.persistentData.putFloat('naicTomeLastDmg', W.dmg) } catch (e0b) {}
      dbg('非致死？dmg=' + W.dmg + ' hp=' + W.p.getHealth())
      if (W.dmg < W.p.getHealth()) return

      // 致死这一下不在这里拦：交给 onFatalDamage，由框架按 fatalDamagePriority 决定谁接
      return
    },

  // 免死：框架按 fatalDamagePriority 从高到低问，返回要恢复的血量；null 表示让路
  onFatalDamage(ctx) {
    var p = ctx.entity()
    if (!p) return null
    W.p = p
    W.s = st(p)
    W.src = ctx.damageSource()

    if (fatalSource(W.src)) {
      W.s.died = true
      return null
    }
    // 假死冷却：90 秒内不再接第二次致命伤（框架侧也有冷却，这里是双保险）
    if (W.s.cd > 0) return null

    W.dmg = p.persistentData.getFloat('naicTomeLastDmg').orElse(0)
    if (!(W.dmg > 0)) W.dmg = p.getMaxHealth()

    // 先判断扣不扣得起：扣不起就让路，不产生任何副作用
    W.food = p.getFoodData()
    W.sat = W.food.getSaturationLevel()
    W.lvl = W.food.getFoodLevel()
    W.max = p.getMaxHealth()
    W.avail = W.sat + W.lvl + Math.max(0, W.max - 1)
    if (W.avail < W.dmg) {
      console.info('[naic_tome] 亏欠 ' + W.dmg + ' 超过可抵扣 ' + W.avail + '，直接死')
      W.s.died = true
      return null
    }

    // 1.3.7：副作用进成功回调，只有免死真正生效才扣债、挂伤痕、写冷却
    return CurioEffects.preventDeath(1, after => {
      var target = after.entity()
      if (!target) return
      var food = target.getFoodData()
      var sat = food.getSaturationLevel()
      var lvl = food.getFoodLevel()
      var debt = W.dmg
      var take = Math.min(sat, debt)
      debt = debt - take
      food.setSaturation(sat - take)
      var take2 = Math.min(lvl, debt)
      debt = debt - take2
      food.setFoodLevel(lvl - take2)
      if (debt > 0) {
        W.s.scar = W.s.scar + debt
        scarApply(target, W.s.scar)
      }

      W.s.feign = FEIGN_TICKS
      W.s.cd = COOLDOWN
      try {
        target.persistentData.putLong('naicFeignUntil', Date.now() + FEIGN_TICKS * 50)
      } catch (e) {
        console.warn('[naic_tome] 写假死窗口失败：' + e)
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
      dbg('进入假死 亏欠=' + W.dmg + ' 伤痕=' + W.s.scar)
    })
  },
    onTick(ctx) {
      W.p = ctx.entity()
      W.s = st(W.p)
      // 真死过（s.died）且已经活着，就清假死与冷却
      // 死亡重置：内存标记 + 重生脚本写的持久标记，两个都认
      var diedFlag = false
      try { diedFlag = W.p.persistentData.getBoolean('naicTomeDied').orElse(false) } catch (e0) {}
      if ((W.s.died || diedFlag) && W.p.isAlive()) {
        try { W.p.persistentData.putBoolean('naicTomeDied', false) } catch (e1) {}
        W.s.died = false
        W.s.feign = 0
        W.s.cd = 0
        // 伤痕已由重生脚本清掉，内存里的累计也要归零，否则下次会重复叠
        W.s.scar = 0
        dbg('复活后清零：假死、冷却、伤痕计数')
      }

      if (W.s.cd > 0) {
        W.s.cd = W.s.cd - 20
      }
      // 给别的免死件读：假死冷却（<=0 表示可接）

      if (W.s.feign > 0) {
        W.s.feign = W.s.feign - 20
        dbg('假死倒计时 剩=' + W.s.feign + ' 饱食=' + W.p.getFoodData().getFoodLevel())
        try {
          if (W.s.feign > 0) {
            W.p.sendOverlayMessage($Comp.literal('再生中 ' + Math.ceil(W.s.feign / 20) + ' 秒').withColor(0xAAAAAA))
          }
        } catch (e) {}
        if (W.s.feign <= 0) {
          // 假死结束：回“抵扣后剩余最大生命的一半”，回血但不还伤痕。
          try {
            W.p.setHealth(Math.max(1, W.p.getMaxHealth() * 0.5))
            dbg('假死结束回到一半生命：' + W.p.getHealth() + '/' + W.p.getMaxHealth())
          } catch (e) {}
          // 饱食度垫到 6，否则刚爬起来就被饿死。
          try {
            if (W.p.getFoodData().getFoodLevel() < 6) {
              W.p.getFoodData().setFoodLevel(6)
              dbg('假死结束时饱食度过低，垫到 6')
            }
          } catch (e) {}
          try {
            W.p.getAttribute($Attr.MOVEMENT_SPEED).addOrUpdateTransientModifier(
              new $Func(HOLD_ID, 0, $Op.ADD_MULTIPLIED_TOTAL))
            W.p.removeEffect($MobEffects.SLOWNESS)
            W.p.removeEffect($MobEffects.BLINDNESS)
            W.p.removeEffect($MobEffects.WEAKNESS)
            W.p.sendOverlayMessage($Comp.literal('你能动了，但账还欠着').withColor(0xAA0000))
          } catch (e) {
            console.warn('[naic_tome] 解除假死状态失败：' + e)
          }
          dbg('假死结束（未重生），伤痕=' + W.s.scar)
        }
        return
      }

      W.food = W.p.getFoodData()
      W.lvl = W.food.getFoodLevel()

      if (W.lvl <= 0) {
        W.s.starve = W.s.starve + 20
        if (W.s.starve >= STARVE_INTERVAL) {
          W.s.starve = 0
          dbg('分解 -' + STARVE_DAMAGE + '（饱食 0）')
          try { W.p.hurtServer(W.p.level, W.p.damageSources().starve(), STARVE_DAMAGE) } catch (e) {}
        }
        return
      }
      W.s.starve = 0

      if (W.lvl < REGEN_MIN_FOOD) return
      W.s.regen = W.s.regen + 20
      if (W.s.regen >= REGEN_INTERVAL) {
        W.s.regen = 0
        if (W.p.getHealth() < W.p.getMaxHealth()) {
          dbg('再生 +' + REGEN_HEAL + ' 饱食=' + W.lvl)
          W.p.heal(REGEN_HEAL)
          // 代价：先扣饱和，饱和不够就扣饱食度。
          W.sat = W.food.getSaturationLevel()
          if (W.sat >= REGEN_COST) {
            W.food.setSaturation(W.sat - REGEN_COST)
          } else {
            W.food.setSaturation(0)
            W.food.setFoodLevel(Math.max(0, W.food.getFoodLevel() - (REGEN_COST - W.sat)))
          }
        }
      }
    }
  })
})()

})()
