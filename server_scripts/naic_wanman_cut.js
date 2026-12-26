// naic_wanman_cut.js — 运之具现 · 圆满 / 巨剪「缀」的裁痕辅助
// 裁痕：每层目标护甲 -8%（5层 -40%）+ 满5层额外 -1 护甲；每层受到所有来源伤害 +4%。
// 只做数值/属性层，不碰目标的 MobEffect / 正面效果（避免药水来源、时长、Boss 免疫等 bug）。
(function () {
  const $CutIdentifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $CutAttrs = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $CutRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $CutAttrModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $CutAttrOp = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $CutLiving = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $CutPlayer = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $CutMobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $CutEffect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')

  const CUT_MAX = 5
  const CUT_TICKS = 160            // 8 秒
  const CUT_ARMOR_PCT = -0.08      // 每层 -8% 护甲（ADD_MULTIPLIED_TOTAL）
  const CUT_ARMOR_FLAT = -1.0      // 满 5 层额外 -1 护甲
  const CUT_VULN = 0.04            // 每层目标受到所有来源伤害 +4%
  const CUT_PCT_ID = $CutIdentifier.parse('naic:wanman_cut_pct')
  const CUT_FLAT_ID = $CutIdentifier.parse('naic:wanman_cut_flat')
  const CUT_PCT_OFF = new $CutAttrModifier(CUT_PCT_ID, 0.0, $CutAttrOp.ADD_MULTIPLIED_TOTAL)
  const CUT_FLAT_OFF = new $CutAttrModifier(CUT_FLAT_ID, 0.0, $CutAttrOp.ADD_VALUE)

  var CUT = {}
  var cutTick = 0

  function cutArmorAttr(entity) {
    try {
      var a = $CutRegistries.ATTRIBUTE.getValue($CutIdentifier.parse('minecraft:armor'))
      if (a === null) return null
      return entity.getAttribute($CutRegistries.ATTRIBUTE.wrapAsHolder(a))
    } catch (e) {
      return null
    }
  }

  function cutApplyMods(entity, n) {
    try {
      var inst = cutArmorAttr(entity)
      if (inst === null) return
      if (n <= 0) {
        inst.addOrUpdateTransientModifier(CUT_PCT_OFF)
        inst.addOrUpdateTransientModifier(CUT_FLAT_OFF)
        return
      }
      inst.addOrUpdateTransientModifier(new $CutAttrModifier(CUT_PCT_ID, CUT_ARMOR_PCT * n, $CutAttrOp.ADD_MULTIPLIED_TOTAL))
      inst.addOrUpdateTransientModifier(new $CutAttrModifier(CUT_FLAT_ID, n >= CUT_MAX ? CUT_ARMOR_FLAT : 0.0, $CutAttrOp.ADD_VALUE))
    } catch (e) {}
  }

  function cutClear(key) {
    var c = CUT[key]
    if (!c) return
    try { cutApplyMods(c.entity, 0) } catch (e) {}
    delete CUT[key]
  }

  // Called from the curio startup onHit when a 圆满 巨剪 deals damage.
  function cutAdd(target, add) {
    try {
      if (!(target instanceof $CutLiving)) return
      if (!target.isAlive()) return
      var key = String(target.uuid)
      var c = CUT[key]
      if (!c) c = { entity: target, n: 0, expire: 0 }
      c.n = Math.min(CUT_MAX, c.n + (add || 1))
      c.expire = cutTick + CUT_TICKS
      CUT[key] = c
      cutApplyMods(target, c.n)
    } catch (e) {}
  }

  // Startup 的 global 不是 server 可写 Map：把函数挂到 startup 创建的可变 API 对象上。
  var cutApi = null
  try {
    if (typeof global !== 'undefined' && global) {
      if (global.naicWanmanCutApi) cutApi = global.naicWanmanCutApi
      else if (typeof global.get === 'function') cutApi = global.get('naicWanmanCutApi')
    }
  } catch (eApi) {}
  if (cutApi) {
    cutApi.add = cutAdd
    cutApi.reset = function () { CUT = {} }
  }

  EntityEvents.beforeHurt(event => {
    try {
      var target = event.entity
      if (!(target instanceof $CutLiving)) return
      var c = CUT[String(target.uuid)]
      if (!c) return
      var d = Number(event.getDamage())
      if (d > 0) event.setDamage(d * (1.0 + CUT_VULN * c.n))
    } catch (e) {}
  })

  // 缝补：击杀 ≥3 层裁痕的目标 → 8 格内玩家回 2 血 + 吸收 2 点（吸收药水 I 给 4 点，这里直接只给 2 点吸收值）
  EntityEvents.death(event => {
    try {
      var target = event.entity
      if (!(target instanceof $CutLiving)) return
      var key = String(target.uuid)
      var c = CUT[key]
      if (!c || c.n < 3) return
      var src = null
      try { src = event.source.getEntity() } catch (e1) {}
      if (!(src instanceof $CutPlayer)) return
      var list = target.level.getEntities(null, src.getBoundingBox().inflate(8.0), e => e instanceof $CutPlayer && e.isAlive())
      var i
      for (i = 0; i < list.size(); i++) {
        var p = list.get(i)
        try { p.heal(2.0) } catch (e2) {}
        try { p.setAbsorptionAmount(Math.max(p.getAbsorptionAmount(), 2.0)) } catch (e3) {}
      }
      cutClear(key)
    } catch (e) {}
  })

  ServerEvents.tick(event => {
    cutTick = event.server.tickCount
    if (cutTick % 20 !== 0) return
    Object.keys(CUT).forEach(function (key) {
      var c = CUT[key]
      if (!c) return
      if (!c.entity || c.entity.isRemoved() || !c.entity.isAlive() || cutTick >= c.expire) cutClear(key)
    })
  })

})()
