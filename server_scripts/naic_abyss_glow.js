// naic_abyss_glow.js — 深暗虚空 · 通用 charm 线：16 格（其他维度 8 格）内全部生物描边
// 与「子弹」「双生」同一套：CuriosUtils.setEntityGlow 每 5 tick 续 40 tick，
// 逐玩家记录上一次的目标并在离开范围时 clearEntityGlow。
(function () {
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')

  const TIER_KEY = 'naicAbyssTier'
  const GLOW_SOURCE = 'naic:abyss_glow'
  const GLOW_RGB = 0x49e6d0
  const GLOW_LIFE = 40
  const REFRESH_TICKS = 5

  const LAST = new Map()   // 玩家 UUID -> Set<生物实体 id>
  let clock = 0
  let warned = false

  function inDeep(p) {
    try { return String(p.level.dimension.getNamespace()) === 'the_deep_void' } catch (e) { return false }
  }

  function clearPlayer(p, key) {
    var ids = LAST.get(key)
    if (!ids) return
    ids.forEach(function (id) {
      var e = null
      try { e = p.level.getEntity(id) } catch (eGet) {}
      if (e != null) {
        try { CuriosUtils.clearEntityGlow(p, e, GLOW_SOURCE) } catch (eClear) {}
      }
    })
    LAST.delete(key)
  }

  function refresh(p) {
    var key = String(p.uuid)
    var tier = 0
    try { tier = p.persistentData.getInt(TIER_KEY).orElse(0) } catch (eTier) {}
    if (tier <= 0) {
      clearPlayer(p, key)
      return
    }

    var radius = inDeep(p) ? 16 : 8
    var list
    try {
      list = p.level.getEntities(p, p.getBoundingBox().inflate(radius), e => e instanceof $LivingEntity && e !== p)
    } catch (eList) {
      return
    }

    var next = new Set()
    for (var i = 0; i < list.size(); i++) {
      var e = list.get(i)
      if (e == null || e.isRemoved() || !e.isAlive()) continue
      next.add(e.id)
      try {
        CuriosUtils.setEntityGlow(p, e, GLOW_RGB, GLOW_LIFE, GLOW_SOURCE)
      } catch (eGlow) {
        if (!warned) {
          warned = true
          try { console.warn('[naic][abyss] glow (all living) failed: ' + eGlow) } catch (eLog) {}
        }
        return
      }
    }

    var prev = LAST.get(key)
    if (prev) {
      prev.forEach(function (id) {
        if (next.has(id)) return
        var e = null
        try { e = p.level.getEntity(id) } catch (eGet2) {}
        if (e != null && !e.isRemoved()) {
          try { CuriosUtils.clearEntityGlow(p, e, GLOW_SOURCE) } catch (eClear2) {}
        }
      })
    }
    LAST.set(key, next)
  }

  ServerEvents.tick(event => {
    clock = (clock + 1) % 2147483647
    if (clock % REFRESH_TICKS !== 0) return
    var arr
    try { arr = event.server.players } catch (e0) { return }
    for (var i = 0; i < arr.size(); i++) {
      try { refresh(arr.get(i)) } catch (e1) {}
    }
  })

  PlayerEvents.loggedOut(event => {
    try {
      var p = event.player
      if (p) clearPlayer(p, String(p.uuid))
    } catch (e2) {}
  })

  ServerEvents.unloaded(event => {
    LAST.clear()
  })
})()
