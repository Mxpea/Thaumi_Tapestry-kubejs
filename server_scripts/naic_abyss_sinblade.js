// naic_abyss_sinblade.js — Ⅴ「叛教者罪刃」主动「三钉自钉」的服务端 tick 与战斗结算。
// 每枚钉的状态写在玩家 persistentData：naicSinNails 0..3，直到死亡/重生才清空。
(function () {
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')

  const K_NAILS = 'naicSinNails'
  const K_BLEED_AT = 'naicSinBleedAt'
  const K_DEATH_AT = 'naicSinDeathAt'
  const K_AID_UNTIL = 'naicSinAidUntil'

  const BLOOD_LOSS_KEY = $ResourceKey.create($Registries.DAMAGE_TYPE, $Identifier.parse('naic:blood_loss'))
  const VISION_SOURCE = 'naic:sinblade_vision'
  const VISION_RGB = 0xffd678
  const VISION_LIFE = 40
  const VISION_REFRESH = 5
  const AID_RADIUS = 16.0

  const VISION_LAST = new Map()
  let clock = 0
  let warned = false

  function num(v, fallback) {
    try { var n = Number(v); return isNaN(n) ? fallback : n } catch (e) { return fallback }
  }
  function getInt(p, key) {
    try { return p.persistentData.getInt(key).orElse(0) } catch (e) { return 0 }
  }
  function getLong(p, key) {
    try { return p.persistentData.getLong(key).orElse(0) } catch (e) { return 0 }
  }
  function nowTicks(p) {
    try { return Number(p.level.getLevelData().getGameTime()) } catch (e) { return Math.floor(Date.now() / 50) }
  }
  function nailsOf(p) {
    var n = getInt(p, K_NAILS)
    if (n < 0) n = 0
    if (n > 3) n = 3
    return n
  }
  function sourceKey(src) {
    if (!src) return ''
    try {
      var opt = src.typeHolder().unwrapKey()
      if (opt.isPresent()) {
        var rk = opt.get()
        try { return String(rk.identifier()) } catch (eA) { return String(rk.location()) }
      }
    } catch (eB) {}
    try { return String(src.getMsgId()) } catch (eC) {}
    return ''
  }
  function attackerOf(src) {
    if (!src) return null
    try {
      var e = src.getEntity()
      if (e instanceof $Player) return e
      var d = src.getDirectEntity()
      if (d instanceof $Player) return d
      if (d != null) { var o = d.getOwner(); if (o instanceof $Player) return o }
      if (e != null) { var o2 = e.getOwner(); if (o2 instanceof $Player) return o2 }
    } catch (e0) {}
    return null
  }
  function slowMod(p, amount) {
    try {
      var inst = p.getAttribute($Attributes.MOVEMENT_SPEED)
      if (inst == null) return
      inst.addOrUpdateTransientModifier(new $AttributeModifier($Identifier.parse('naic:sinblade_nail_weight'), amount, $Operation.ADD_MULTIPLIED_BASE))
    } catch (e) {}
  }

  function clearVision(p, key) {
    var ids = VISION_LAST.get(key)
    if (!ids) return
    ids.forEach(function (id) {
      var e = null
      try { e = p.level.getEntity(id) } catch (eGet) {}
      if (e != null) {
        try { CuriosUtils.clearEntityGlow(p, e, VISION_SOURCE) } catch (eClear) {}
      }
    })
    VISION_LAST.delete(key)
  }

  function refreshVision(p, key) {
    var list
    try {
      list = p.level.getEntities(p, p.getBoundingBox().inflate(50.0), e => e instanceof $LivingEntity && e !== p)
    } catch (eList) { return }
    var next = new Set()
    for (var i = 0; i < list.size(); i++) {
      var e = list.get(i)
      if (e == null || e.isRemoved() || !e.isAlive()) continue
      next.add(e.id)
      try {
        CuriosUtils.setEntityGlow(p, e, VISION_RGB, VISION_LIFE, VISION_SOURCE)
      } catch (eGlow) {
        if (!warned) {
          warned = true
          try { console.warn('[naic][sinblade] vision glow failed: ' + eGlow) } catch (eLog) {}
        }
        return
      }
    }
    var prev = VISION_LAST.get(key)
    if (prev) {
      prev.forEach(function (id) {
        if (next.has(id)) return
        var e = null
        try { e = p.level.getEntity(id) } catch (eGet2) {}
        if (e != null && !e.isRemoved()) {
          try { CuriosUtils.clearEntityGlow(p, e, VISION_SOURCE) } catch (eClear2) {}
        }
      })
    }
    VISION_LAST.set(key, next)
  }

  function resetState(p) {
    try {
      var pd = p.persistentData
      pd.putInt(K_NAILS, 0)
      pd.putLong(K_BLEED_AT, 0)
      pd.putLong(K_DEATH_AT, 0)
      pd.putLong(K_AID_UNTIL, 0)
      slowMod(p, 0.0)
      clearVision(p, String(p.uuid))
    } catch (e) {}
  }

  EntityEvents.beforeHurt(event => {
    try {
      var src = event.source
      if (!src) return
      if (sourceKey(src) === 'naic:blood_loss') return
      var victim = event.entity
      var dmg = num(event.getDamage(), 0)
      if (!(dmg > 0)) return

      // 第一钉 · 减伤 25%；第二钉给的盟友祝福 10% 减伤 15 秒。
      if (victim instanceof $Player) {
        var vn = nailsOf(victim)
        if (vn >= 1) dmg = dmg * 0.75
        var aidUntil = getLong(victim, K_AID_UNTIL)
        if (aidUntil > 0 && nowTicks(victim) < aidUntil) dmg = dmg * 0.90
        // 第三钉 · 生命无法低于 1（只是钉刑期间；血流尽结算用 naic:blood_loss，已在此前跳过）。
        if (vn >= 3) {
          var cap = Math.max(0, victim.getHealth() - 1)
          if (dmg > cap) dmg = cap
        }
      }

      // 第一钉 · 伤害 +25%；第二钉 · 弹射物伤害再 +25%。
      var attacker = attackerOf(src)
      if (attacker instanceof $Player && attacker !== victim) {
        var an = nailsOf(attacker)
        if (an >= 1) dmg = dmg * 1.25
        if (an >= 2) {
          var direct = null
          try { direct = src.getDirectEntity() } catch (eD) {}
          if (direct != null && direct !== attacker) dmg = dmg * 1.25
        }
      }
      event.setDamage(dmg)
    } catch (e) {}
  })

  ServerEvents.tick(event => {
    clock = (clock + 1) % 2147483647
    var arr
    try { arr = event.server.players } catch (e0) { return }
    for (var i = 0; i < arr.size(); i++) {
      var p = arr.get(i)
      if (p == null) continue
      var n = nailsOf(p)
      var key = String(p.uuid)
      if (n <= 0) {
        if (VISION_LAST.has(key)) clearVision(p, key)
        continue
      }
      if (!p.isAlive()) continue
      var now = nowTicks(p)

      if (n >= 2) {
        try { p.addEffect(new $MobEffectInstance($MobEffects.BLINDNESS, 30, 0, true, false, false)) } catch (eBl) {}
        var bleedAt = getLong(p, K_BLEED_AT)
        if (bleedAt <= 0) {
          bleedAt = now + 100
          try { p.persistentData.putLong(K_BLEED_AT, bleedAt) } catch (eB0) {}
        }
        if (now >= bleedAt) {
          try {
            var nh = Number(p.getHealth()) * 0.95
            if (n >= 3 && nh < 1) nh = 1
            if (!isNaN(nh) && nh > 0) p.setHealth(nh)
            p.persistentData.putLong(K_BLEED_AT, now + 100)
          } catch (eBleed) {}
        }
        if (clock % VISION_REFRESH === 0) refreshVision(p, key)
      } else if (VISION_LAST.has(key)) {
        clearVision(p, key)
      }

      if (n >= 3) {
        slowMod(p, -0.80)
        var deathAt = getLong(p, K_DEATH_AT)
        if (deathAt > 0 && now >= deathAt) {
          clearVision(p, key)
          try { p.hurtServer(p.level, p.damageSources().source(BLOOD_LOSS_KEY), 1000000.0) } catch (eHurt) {}
          if (p.isAlive()) {
            try { p.kill(p.level) } catch (eKill) {}
          }
        }
      }
    }
  })

  EntityEvents.death(event => {
    var p = event.entity
    if (p instanceof $Player) resetState(p)
  })

  PlayerEvents.respawned(event => {
    try { resetState(event.player) } catch (eR) {}
  })

  PlayerEvents.loggedOut(event => {
    try {
      var p = event.player
      if (p) clearVision(p, String(p.uuid))
    } catch (eL) {}
  })

  ServerEvents.unloaded(event => {
    VISION_LAST.clear()
  })
})()
