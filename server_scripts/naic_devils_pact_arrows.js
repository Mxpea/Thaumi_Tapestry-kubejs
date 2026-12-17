// naic_devils_pact_arrows.js — 与恶魔的盟约：箭矢循环计数、追踪与自伤
// 每 7 发一轮（戴着时从 0 开始计）：
//   第 1~6 发：速度 -15%，箭伤 +20%，锁定「离准星最近的非玩家生物」，只对射手高亮
//   第 7 发：锁定射手本人；命中射手时造成 200% 箭伤
//   目标中途死亡/移除：该箭改而锁定射手（这类箭仍按原来的 +20% 算）
(function () {

  const $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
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

  const ITEM_ID = 'naic:devils_pact'
  const COUNT_KEY = 'naicPactCount'
  const RANGE = 32.0
  const GLOW_KEY = 'naic:devils_pact'
  const PREVIEW_KEY = 'naic:devils_pact_preview'
  const GLOW_RGB = 0xff3333
  const GLOW_LIFE = 40   // 与双生同款配置：每次续 2 秒，跟随追踪刷新，避免掉帧闪

  // 箭 UUID -> { arrow, owner, seventh, target, mult }
  const TRACK = new Map()
  // 拉弓预览：玩家 UUID -> 当前准星锁定的目标
  const PREVIEW = new Map()
  const PREVIEW_SELF = new Set()
  var previewClock = 0

  function wearing(p) {
    try {
      var inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      var item = $BuiltInRegistries.ITEM.getValue($Identifier.parse(ITEM_ID))
      return item != null && inv.get().isEquipped(item)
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

  function steer(arrow, target) {
    try {
      var c = target.getBoundingBox().getCenter()
      var p = new $Vec3(arrow.getX(), arrow.getY(), arrow.getZ())
      var d = c.subtract(p)
      var len = d.length()
      if (!(len > 0.001)) return
      var sp = arrow.getDeltaMovement().length()
      if (!(sp > 0.05)) sp = 0.5
      arrow.setDeltaMovement(d.scale(sp / len))
    } catch (e4) {}
  }

  // 拉弓（弓/弩蓄力）时的目标预览：每 5 tick 重新按准星算一次，只给射手本人高亮
  function updatePreview(server) {
    try {
      var arr = server.players
      var len = arr.size !== undefined ? arr.size() : arr.length
      var i, pl, key, old, drawing, it, nextCount, t
      for (i = 0; i < len; i++) {
        pl = arr.get ? arr.get(i) : arr[i]
        key = String(pl.getUUID())
        old = PREVIEW.get(key)

        drawing = false
        try {
          if (pl.isUsingItem()) {
            it = pl.getUseItem().getItem()
            drawing = (it instanceof $BowItem) || (it instanceof $CrossbowItem)
          }
        } catch (e11) {}

        if (!drawing || !wearing(pl)) {
          if (old) {
            clearPreviewGlow(pl, old)
            PREVIEW.delete(key)
          }
          PREVIEW_SELF.delete(key)
          continue
        }

        nextCount = 0
        try { nextCount = (pl.persistentData.getInt(COUNT_KEY).orElse(0) + 1) % 7 } catch (e12) {}

        if (nextCount === 0) {
          // 下一发是第 7 发：锁定自己
          if (old) {
            clearPreviewGlow(pl, old)
            PREVIEW.delete(key)
          }
          if (!PREVIEW_SELF.has(key)) {
            PREVIEW_SELF.add(key)
            sendBar(pl, '下一发：锁定你自己')
          }
          continue
        }
        PREVIEW_SELF.delete(key)

        t = pickTarget(pl)
        if (!t) {
          if (old) {
            clearPreviewGlow(pl, old)
            PREVIEW.delete(key)
          }
          continue
        }
        if (old !== t) {
          if (old) clearPreviewGlow(pl, old)
          PREVIEW.set(key, t)
          sendBar(pl, '锁定：' + t.getDisplayName().getString())
        }
        try { CuriosUtils.setEntityGlow(pl, t, GLOW_RGB, GLOW_LIFE, PREVIEW_KEY) } catch (e13) {}
      }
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

      var n = 0
      try { n = owner.persistentData.getInt(COUNT_KEY).orElse(0) } catch (e5) {}
      n = (n + 1) % 7
      try { owner.persistentData.putInt(COUNT_KEY, n) } catch (e6) {}

      var key = String(e.getUUID())
      if (n === 0) {
        // 第 7 发：锁定射手本人（不减速）
        TRACK.set(key, { arrow: e, owner: owner, seventh: true, target: owner, mult: 2.0 })
      } else {
        // 第 1~6 发：速度 -15%，箭伤 +20%，找追踪目标
        var v = e.getDeltaMovement()
        e.setDeltaMovement(v.x() * 0.85, v.y() * 0.85, v.z() * 0.85)
        var t = pickTarget(owner)
        TRACK.set(key, { arrow: e, owner: owner, seventh: false, target: t, mult: 1.2 })
        if (t) glow(owner, t)
      }
      // 每次射击后在动作栏报数
      var shotNo = n === 0 ? 7 : n
      var nextSelf = ((n + 1) % 7) === 0
      sendBar(owner, '盟约 ' + shotNo + '/7 · 下一发：' + (nextSelf ? '锁定自己' : '追踪'))
    } catch (e7) {}
  })

  ServerEvents.tick(event => {
    previewClock = (previewClock + 1) % 5
    if (previewClock === 0) updatePreview(event.server)
    if (TRACK.size === 0) return
    TRACK.forEach(function (st, key) {
      try {
        var arrow = st.arrow
        if (!arrow || arrow.isRemoved() || !arrow.isAlive()) {
          if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
          TRACK.delete(key)
          return
        }
        // 插进方块后速度被清空：停止追踪并清掉高亮
        if (arrow.tickCount > 2 && arrow.getDeltaMovement().lengthSqr() < 1e-4) {
          if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
          TRACK.delete(key)
          return
        }
        // 目标死亡 / 被移除 -> 改为锁定射手本人
        if (st.target) {
          if (st.target !== st.owner && (!st.target.isAlive() || st.target.isRemoved())) {
            unglow(st.owner, st.target)
            st.target = st.owner
          }
          steer(arrow, st.target)
          // 每 5 tick 续一次高亮（跟双生一样的刷新节奏）
          if (st.target !== st.owner && arrow.tickCount % 5 === 0) glow(st.owner, st.target)
        }
      } catch (e8) {}
    })
  })

  // 箭伤倍率：第 1~6 发 +20%；第 7 发只对射手本人 200%
  EntityEvents.beforeHurt(event => {
    try {
      var de = event.source.getDirectEntity()
      if (!(de instanceof $AbstractArrow)) return
      var st = TRACK.get(String(de.getUUID()))
      if (!st) return
      var dmg = Number(event.getDamage())
      if (st.seventh) {
        if (String(event.entity.getUUID()) !== String(st.owner.getUUID())) return
        event.setDamage(dmg * 2)
      } else {
        event.setDamage(dmg * 1.2)
      }
    } catch (e9) {}
  })

  ServerEvents.unloaded(event => {
    try {
      TRACK.forEach(function (st) {
        if (st.target && st.target !== st.owner) unglow(st.owner, st.target)
      })
    } catch (e10) {}
    TRACK.clear()
    // 停服时 KubeCurios 会自行清空描边，这里只清本地状态
    PREVIEW.clear()
    PREVIEW_SELF.clear()
  })

})()
