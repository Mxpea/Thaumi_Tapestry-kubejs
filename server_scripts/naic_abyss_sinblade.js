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
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  const $SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')

  const K_NAILS = 'naicSinNails'
  const K_BLEED_AT = 'naicSinBleedAt'
  const K_DEATH_AT = 'naicSinDeathAt'
  const K_NEXT_AT = 'naicSinNextAt'
  const K_WARD_UNTIL = 'naicSinWardUntil'
  const K_AID_UNTIL = 'naicSinAidUntil'

  const BLOOD_LOSS_KEY = $ResourceKey.create($Registries.DAMAGE_TYPE, $Identifier.parse('naic:blood_loss'))
  const VISION_SOURCE = 'naic:sinblade_vision'
  const VISION_RGB = 0xffd678
  const VISION_LIFE = 40
  const VISION_REFRESH = 5
  const AID_RADIUS = 16.0
  const NAIL_GAP = 20   // 三钉之间各间隔 1 秒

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

  function overlay(p, msg, color) {
    try { p.sendOverlayMessage($Component.literal(msg).withColor(color)) } catch (e) {}
  }
  function nailSound(p, n) {
    try { p.level.playSound(null, p.getX(), p.getY(), p.getZ(), $SoundEvents.NOTE_BLOCK_BASEDRUM.value(), $SoundSource.PLAYERS, 0.9, 0.55 + n * 0.12) } catch (e1) {}
    try { p.level.playSound(null, p.getX(), p.getY(), p.getZ(), $SoundEvents.NOTE_BLOCK_BELL.value(), $SoundSource.PLAYERS, 0.45, 0.7 - n * 0.08) } catch (e2) {}
  }

  function applyNailStage(p, n, now) {
    var pd = p.persistentData
    if (n === 1) {
      var hp = p.getHealth()
      try { p.setHealth(hp * 0.34) } catch (eHp1) {}
      overlay(p, '第一钉入肉。 1/3', 0xff8f8f)
    } else if (n === 2) {
      pd.putLong(K_BLEED_AT, now + 100)
      try { p.addEffect(new $MobEffectInstance($MobEffects.BLINDNESS, 200, 0, true, false, false)) } catch (eBl) {}
      overlay(p, '第二钉入眼。 2/3', 0xff8f8f)
    } else if (n === 3) {
      pd.putLong(K_DEATH_AT, now + 900)
      pd.putLong(K_WARD_UNTIL, now + 300)  // 锁 1 血只在前 15 秒；45 秒倒计时仍会必死
      var allies = p.level.getEntities(p, p.getBoundingBox().inflate(AID_RADIUS), e => e instanceof $Player && e !== p)
      for (var ai = 0; ai < allies.size(); ai++) {
        try { allies.get(ai).persistentData.putLong(K_AID_UNTIL, now + 300) } catch (eAid) {}
      }
      overlay(p, '第三钉入足。 3/3', 0xff8f8f)
    }
    nailSound(p, n)
    try { console.info('[naic][sinblade] nail ' + n + '/3 applied to ' + String(p.uuid) + ' at ' + now) } catch (eL) {}
  }

  function resetState(p) {
    try {
      var pd = p.persistentData
      pd.putInt(K_NAILS, 0)
      pd.putLong(K_BLEED_AT, 0)
      pd.putLong(K_DEATH_AT, 0)
      pd.putLong(K_NEXT_AT, 0)
      pd.putLong(K_WARD_UNTIL, 0)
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
        if (vn >= 3 && nowTicks(victim) < getLong(victim, K_WARD_UNTIL)) {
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
      var now = nowTicks(p)
      var nextAt = getLong(p, K_NEXT_AT)
      if (n <= 0 && nextAt <= 0) {
        if (VISION_LAST.has(key)) clearVision(p, key)
        continue
      }
      if (!p.isAlive()) continue

      // 一次主动后自动依次钉三枚：每 20 tick 落一钉；旧存档 n=1/2 但无 nextAt 时按主动可继续。
      if (nextAt > 0 && now >= nextAt) {
        if (n < 3) {
          n = n + 1
          try { p.persistentData.putInt(K_NAILS, n) } catch (eN1) {}
          try { applyNailStage(p, n, now) } catch (eN2) {}
          try { p.persistentData.putLong(K_NEXT_AT, n < 3 ? now + NAIL_GAP : 0) } catch (eN3) {}
        } else {
          try { p.persistentData.putLong(K_NEXT_AT, 0) } catch (eN4) {}
        }
      }
      if (n <= 0) continue

      if (n >= 2) {
        if (now % 20 === 0) try { p.addEffect(new $MobEffectInstance($MobEffects.BLINDNESS, 30, 0, true, false, false)) } catch (eBl) {}
        var bleedAt = getLong(p, K_BLEED_AT)
        if (bleedAt <= 0) {
          bleedAt = now + 100
          try { p.persistentData.putLong(K_BLEED_AT, bleedAt) } catch (eB0) {}
        }
        if (now >= bleedAt) {
          try {
            var nh = Number(p.getHealth()) * 0.95
            if (n >= 3 && now < getLong(p, K_WARD_UNTIL) && nh < 1) nh = 1
            if (!isNaN(nh) && nh > 0) p.setHealth(nh)
            p.persistentData.putLong(K_BLEED_AT, now + 100)
          } catch (eBleed) {}
        }
        if (clock % VISION_REFRESH === 0) refreshVision(p, key)
      } else if (VISION_LAST.has(key)) {
        clearVision(p, key)
      }

      if (n >= 3) {
        if (now % 10 === 0) slowMod(p, -0.40)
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
