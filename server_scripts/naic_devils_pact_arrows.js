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

  const ITEM_ID = 'naic:devils_pact'
  const COUNT_KEY = 'naicPactCount'
  const RANGE = 32.0
  const GLOW_KEY = 'naic:devils_pact'
  const GLOW_RGB = 0xff3333
  const GLOW_LIFE = 40   // 与双生同款配置：每次续 2 秒，跟随追踪刷新，避免掉帧闪

  // 箭 UUID -> { arrow, owner, seventh, target }
  const TRACK = new Map()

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
    } catch (e7) {}
  })

  ServerEvents.tick(event => {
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
  })

})()
