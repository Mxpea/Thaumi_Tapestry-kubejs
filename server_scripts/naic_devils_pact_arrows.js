// naic_devils_pact_arrows.js — 与恶魔的盟约：箭矢循环计数、追踪与自伤
// 每 7 发一轮（计数跨摘戴保留，射出第 7 发后归零）：
//   第 1~6 发：速度 -15%，箭伤 +20%，自动锁定准星最近的生物（只对射手高亮）
//   第 7 发：锁定射手本人，命中 500% 箭伤（至少 12 点）
//   目标中途死亡/移除：该箭改而锁定射手（保持 +20%）
// 佩戴判断用 curio onTick 写入 persistentData 的时间戳（naicPactOn），不依赖 CuriosApi 查询
(function () {

  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $AbstractArrow = Java.loadClass('net.minecraft.world.entity.projectile.arrow.AbstractArrow')
  const $ThrownTrident = Java.loadClass('net.minecraft.world.entity.projectile.arrow.ThrownTrident')
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const $BowItem = Java.loadClass('net.minecraft.world.item.BowItem')
  const $CrossbowItem = Java.loadClass('net.minecraft.world.item.CrossbowItem')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  const $ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  const $ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  const $HitType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')

  const ITEM_ID = 'naic:devils_pact'
  const COUNT_KEY = 'naicPactCount'
  const ON_KEY = 'naicPactOn'
  const RANGE = 32.0
  const GLOW_KEY = 'naic:devils_pact'
  const PREVIEW_KEY = 'naic:devils_pact_preview'
  const GLOW_RGB = 0xff3333
  const GLOW_LIFE = 40   // 与双生同款配置：每次续 2 秒，持续刷新避免掉帧闪

  // 箭 UUID -> { arrow, owner, seventh, target, mult, speed }
  const TRACK = new Map()
  // 齐射：射手 UUID -> { tick, n, target }（同一 tick 的多支箭算一次射击）
  const VOLLEY = new Map()
  // 拉弓预览：玩家 UUID -> { entity, id }
  const PREVIEW = new Map()
  const PREVIEW_SELF = new Set()
  var tickClock = 0   // 自己的世界 tick 计数（26.1.2 的 Level 没有 getGameTime）

  function wearing(p) {
    try {
      var on = p.persistentData.getLong(ON_KEY).orElse(0)
      return on > 0 && Date.now() - on <= 2500
    } catch (e0) { return false }
  }

  function glow(owner, target) {
    try { CuriosUtils.setEntityGlow(owner, target, GLOW_RGB, GLOW_LIFE, GLOW_KEY) } catch (e1) {}
  }
  function unglow(owner, target) {
    try { CuriosUtils.clearEntityGlow(owner, target, GLOW_KEY) } catch (e2) {}
  }
  function clearPreviewGlow(owner, target) {
    try { CuriosUtils.clearEntityGlow(owner, target, PREVIEW_KEY) } catch (e2b) {}
  }
  // 26.1 的 DamageSource 直接来源方法叫 getImmediate；留 getDirectEntity 作为旧名兜底
  function directEntityOf(src) {
    if (!src) return null
    try {
      if (typeof src.getImmediate === 'function') {
        var r = src.getImmediate()
        if (r) return r
      }
    } catch (eDe0) {}
    try {
      if (typeof src.getDirectEntity === 'function') {
        var r2 = src.getDirectEntity()
        if (r2) return r2
      }
    } catch (eDe1) {}
    try { return src.getEntity() } catch (eDe2) {}
    return null
  }

  function dimId(level) {
    if (!level) return ''
    try { return String(level.dimension().identifier()) } catch (e0) {}
    try { return String(level.dimension()) } catch (e1) {}
    return ''
  }

  function notifySeventhMissed(st) {
    if (!st || !st.seventh || st.hitOwner) return
    if (st.volley) {
      if (st.volley.settled || st.volley.missedNotified) return
      st.volley.missedNotified = true
    }
    sendBar(st.owner, '第 7 发未命中你 · 计数保持 6/7')
  }

  function sendBar(pl, text) {
    try { pl.sendOverlayMessage($Component.literal(text)) } catch (e2c) {}
  }

  // 离准星最近的非玩家生物：到准星射线垂距最小；并列取离玩家更近的
  function pickTarget(pl) {
    try {
      var level = pl.level
      var eye = pl.getEyePosition()
      var look = pl.getLookAngle().normalize()
      var box = pl.getBoundingBox().inflate(RANGE)
      var list = level.getEntities(pl, box, function (e) {
        return e instanceof $LivingEntity && !(e instanceof $Player) && e.isAlive() && !e.isSpectator()
      })
      var best = null
      var bestPerp = 1e18
      var bestDist = 1e18
      for (var i = 0; i < list.size(); i++) {
        var e = list.get(i)
        var c = e.getBoundingBox().getCenter()
        var v = c.subtract(eye)
        var t = v.dot(look)
        if (!(t > 0)) continue
        // 视线被方块挡住的目标不算（平射不会隔墙锁人）
        var sight = level.clip(new $ClipContext(eye, c, $ClipBlock.COLLIDER, $ClipFluid.NONE, pl))
        if (sight.getType() !== $HitType.MISS) continue
        var perp = v.subtract(look.scale(t)).length()
        var dist = v.length()
        if (perp < bestPerp - 1e-6 || (Math.abs(perp - bestPerp) <= 1e-6 && dist < bestDist)) {
          best = e
          bestPerp = perp
          bestDist = dist
        }
      }
      return best
    } catch (e3) { return null }
  }

  function steer(arrow, target, speed) {
    try {
      var c = target.getBoundingBox().getCenter()
      var p = new $Vec3(arrow.getX(), arrow.getY(), arrow.getZ())
      var d = c.subtract(p)
      var dist = d.length()
      if (!(dist > 0.001)) return
      var sp = speed
      if (!(sp > 0.05)) sp = 0.5
      // 预判：按飞行时间把目标当前速度算进去（最多提前 10 tick，系数 0.9）
      var tv = target.getDeltaMovement()
      var t = dist / sp
      if (t > 10) t = 10
      var aim = c.add(tv.scale(t * 0.9))
      var dd = aim.subtract(p)
      var len = dd.length()
      if (!(len > 0.001)) dd = d
      arrow.setDeltaMovement(dd.scale(sp / len))
    } catch (e4) {}
  }

  // 拉弓（弓/弩蓄力）时的目标预览：每 5 tick 重新按准星算一次，只给射手本人高亮
  function previewOne(pl) {
    try {
      var key = String(pl.uuid)
      var old = PREVIEW.get(key)

      var drawing = false
      try {
        if (pl.isUsingItem()) {
          var it = pl.getUseItem().getItem()
          drawing = (it instanceof $BowItem) || (it instanceof $CrossbowItem)
        }
      } catch (e11) {}

      var isWearing = false
      try { isWearing = wearing(pl) } catch (e10b) {}

      if (!drawing || !isWearing) {
        if (old) {
          clearPreviewGlow(pl, old.entity)
          PREVIEW.delete(key)
        }
        PREVIEW_SELF.delete(key)
        return
      }

      var nextCount = 0
      try { nextCount = (pl.persistentData.getInt(COUNT_KEY).orElse(0) + 1) % 7 } catch (e12) {}

      if (nextCount === 0) {
        // 下一发是第 7 发：锁定自己
        if (old) {
          clearPreviewGlow(pl, old.entity)
          PREVIEW.delete(key)
        }
        if (!PREVIEW_SELF.has(key)) {
          PREVIEW_SELF.add(key)
          sendBar(pl, '下一发：锁定你自己')
        }
        return
      }
      PREVIEW_SELF.delete(key)

      var t = pickTarget(pl)
      if (!t) {
        if (old) {
          clearPreviewGlow(pl, old.entity)
          PREVIEW.delete(key)
        }
        return
      }
      var tid = String(t.uuid)
      if (!old || old.id !== tid) {
        if (old) clearPreviewGlow(pl, old.entity)
        PREVIEW.set(key, { entity: t, id: tid })
        sendBar(pl, '锁定：' + t.getDisplayName().getString())
      }
      try { CuriosUtils.setEntityGlow(pl, t, GLOW_RGB, GLOW_LIFE, PREVIEW_KEY) } catch (e13) {}
    } catch (e14) {}
  }

  EntityEvents.spawned(event => {
    try {
      var e = event.entity
      if (!(e instanceof $AbstractArrow)) return
      if (e instanceof $ThrownTrident) return   // 三叉戟不算
      var owner = e.getOwner()
      if (!(owner instanceof $Player)) return
      if (!wearing(owner)) return

      // 同一 tick 内同一射手连续生成的箭算「一次齐射」：一次扳机只推进 1 格，所有箭共用这一发的效果与目标
      var nowTick = tickClock
      var okey = String(owner.uuid)
      var vol = VOLLEY.get(okey)
      if (!vol || vol.tick !== nowTick) {
        var prevN = 0
        try { prevN = owner.persistentData.getInt(COUNT_KEY).orElse(0) } catch (e5) {}
        if (prevN < 0) prevN = 0
        var nn
        if (prevN >= 6) {
          // 第 7 发：生成时不归零，实际命中射手本人造成伤害后才归零，防止射地/射墙/格挡洗掉反噬
          nn = 0
          vol = { tick: nowTick, n: 0, target: null, settled: false, missedNotified: false }
          VOLLEY.set(okey, vol)
          sendBar(owner, '盟约 7/7 · 锁定你自己（命中后归零）')
        } else {
          nn = prevN + 1
          try { owner.persistentData.putInt(COUNT_KEY, nn) } catch (e6) {}
          vol = { tick: nowTick, n: nn, target: pickTarget(owner), settled: false, missedNotified: false }
          VOLLEY.set(okey, vol)
          sendBar(owner, '盟约 ' + nn + '/7 · 下一发：' + (nn === 6 ? '锁定自己' : '追踪'))
        }
      }
      var n = vol.n

      var key = String(e.uuid)
      var baseSpeed = e.getDeltaMovement().length()
      if (n === 0) {
        // 第 7 发：锁定射手本人（不减速）；清掉 owner 让这箭能命中射手
        try { e.setOwner(null) } catch (eOwn) {}
        TRACK.set(key, { arrow: e, owner: owner, seventh: true, target: owner, mult: 5.0, speed: baseSpeed, volley: vol, hitOwner: false })
      } else {
        // 第 1~6 发：速度 -15%，箭伤 +20%，追踪目标（同一齐射共用同一个目标）
        e.setDeltaMovement(e.getDeltaMovement().scale(0.85))
        var t = vol.target
        TRACK.set(key, { arrow: e, owner: owner, seventh: false, target: t, mult: 1.2, speed: baseSpeed * 0.85 })
        if (t) glow(owner, t)
      }

    } catch (e7) {}
  })

  ServerEvents.tick(event => {
    tickClock = (tickClock + 1) % 2147483647
    if (TRACK.size === 0) return
    TRACK.forEach(function (st, key) {
      try {
        var arrow = st.arrow
        if (!arrow || arrow.isRemoved() || !arrow.isAlive()) {
          if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
          notifySeventhMissed(st)
          TRACK.delete(key)
          return
        }
        // 跨维度 / 追踪超时（200 tick）兜底：停止追踪并清掉高亮
        try {
          if (dimId(arrow.level) !== dimId(st.owner.level) || arrow.tickCount > 200) {
            if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
            notifySeventhMissed(st)
            TRACK.delete(key)
            return
          }
        } catch (eLvl) {}
        // 插进方块后速度被清空：停止追踪并清掉高亮
        if (arrow.tickCount > 2 && arrow.getDeltaMovement().lengthSqr() < 1e-4) {
          if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
          notifySeventhMissed(st)
          TRACK.delete(key)
          return
        }
        // 目标死亡 / 被移除 -> 改为锁定射手本人
        if (st.target) {
          if (st.target !== st.owner && (!st.target.isAlive() || st.target.isRemoved())) {
            unglow(st.owner, st.target)
            st.target = st.owner
            // 改追射手时也要清掉 owner，否则原版归属保护会让箭穿身打不到射手
            try { arrow.setOwner(null) } catch (eOwn2) {}
          }
          steer(arrow, st.target, st.speed)
          // 每 5 tick 续一次高亮（跟双生一样的刷新节奏）
          if (st.target !== st.owner && arrow.tickCount % 5 === 0) glow(st.owner, st.target)
        }
      } catch (e8) {}
    })
  })

  // 每个服务端玩家每 tick 触发：按玩家自己的 tickCount 每 10 tick 算一次拉弓预览
  PlayerEvents.tick(event => {
    var pl = event.player
    if (!pl) return
    if (pl.tickCount % 10 !== 0) return
    previewOne(pl)
  })

  // 箭伤倍率：第 1~6 发 +20%；第 7 发只对射手本人 500%（保底 12 点，防低蓄力洗掉反噬）
  EntityEvents.beforeHurt(event => {
    try {
      var de = directEntityOf(event.source)
      if (!(de instanceof $AbstractArrow)) return
      var st = TRACK.get(String(de.uuid))
      if (!st) return
      var dmg = Number(event.getDamage())
      if (st.seventh) {
        if (String(event.entity.uuid) !== String(st.owner.uuid)) return
        var selfDmg = dmg * 5
        if (selfDmg < 12) selfDmg = 12
        event.setDamage(selfDmg)
      } else {
        event.setDamage(dmg * 1.2)
      }
    } catch (e9) {}
  })

  // 第 7 发实际对射手本人造成伤害后才将计数归零，防止射地/射墙/格挡洗掉反噬
  EntityEvents.afterHurt(event => {
    try {
      var de = directEntityOf(event.source)
      if (!(de instanceof $AbstractArrow)) return
      var st = TRACK.get(String(de.uuid))
      if (!st || !st.seventh) return
      if (String(event.entity.uuid) !== String(st.owner.uuid)) return
      var actual = typeof event.getDamage === 'function' ? Number(event.getDamage()) : Number(event.damage)
      if (!(actual > 0)) return
      st.hitOwner = true
      if (!st.volley || !st.volley.settled) {
        if (st.volley) st.volley.settled = true
        try { st.owner.persistentData.putInt(COUNT_KEY, 0) } catch (eReset) {}
        sendBar(st.owner, '盟约已履约 · 计数归零')
      }
    } catch (eAfter) {}
  })

  PlayerEvents.loggedOut(event => {
    try {
      var pl = event.player
      if (!pl) return
      var key = String(pl.uuid)
      VOLLEY.delete(key)
      var old = PREVIEW.get(key)
      if (old) {
        clearPreviewGlow(pl, old.entity)
        PREVIEW.delete(key)
      }
      PREVIEW_SELF.delete(key)
      TRACK.forEach(function (st, tkey) {
        if (st.owner && String(st.owner.uuid) === key) {
          if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
          TRACK.delete(tkey)
        }
      })
    } catch (eOut) {}
  })

  ServerEvents.unloaded(event => {
    try {
      TRACK.forEach(function (st) {
        if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
      })
    } catch (e10) {}
    TRACK.clear()
    VOLLEY.clear()
    PREVIEW.clear()
    PREVIEW_SELF.clear()
  })

})()
