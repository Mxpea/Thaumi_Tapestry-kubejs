// naic_terrastar_boots_tick.js — 泰拉星靴：脚下铺活木/活石，伪飞行升力
// 水面上铺活木、岩浆上铺活石，走一步铺一片，8 秒后还原成流体。
// 魔力直接向身上的魔力物品扣（Botania ManaItemHandler），每铺一块 1 点。
// 26.1.2 拿不到 Level#getGameTime，全部用 Date.now()；函数内部一律 var。

(function () {

  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  const $Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $ManaItemHandler = Java.loadClass('velrondevs.botania.api.mana.ManaItemHandler')

  const FLY_PER_TICK = 3.0
  const FRESH_MS = 2000
  const REVERT_MS = 4000
  const BLOCK_COST = 1
  const BOOTS_ID = 'naic:terrastar_boots'
  const WOOD_ID = 'botania:livingwood'
  const ROCK_ID = 'botania:livingrock'

  var warned = false
  var diagAt = 0
  var blockWarned = false
  // 已铺的方块：key -> { x, y, z, fluid, until }
  const PLACED = new Map()
  // 每人上次所在的方块坐标：用来判断是否跨格
  const lastPos = new Map()

  var WOOD = null
  var ROCK = null
  try {
    WOOD = $BuiltInRegistries.BLOCK.getValue($Identifier.parse(WOOD_ID))
    ROCK = $BuiltInRegistries.BLOCK.getValue($Identifier.parse(ROCK_ID))
  } catch (e) {
    if (!blockWarned) { blockWarned = true; console.warn('[naic-boots] 取活木/活石失败: ' + e) }
  }

  function pay(pl, amount) {
    var frac = pl.persistentData.getFloat('naicManaFrac').orElse(0)
    if (!(frac >= 0) || frac > 100) frac = 0
    frac += amount

    var need = Math.floor(frac)
    var ok = true
    if (need > 0) {
      try {
        ok = $ManaItemHandler.instance().requestManaExact(Item.of(BOOTS_ID), pl, need, true)
      } catch (e) {
        if (!warned) { warned = true; console.warn('[naic-boots] 请求魔力失败: ' + e) }
        ok = false
      }
      if (ok) frac -= need
    }
    if (!ok) frac = Math.min(frac, 0.99)
    pl.persistentData.putFloat('naicManaFrac', frac)
    return ok
  }

  // Rhino 解析不了 BlockState#is(Block) 的泛型重载，用方块 id 字符串比
  function blockIdOf(state) {
    try { return String(state.getBlock().getDescriptionId()) } catch (e) { return '' }
  }
  function isFluidBlock(state, id) { return blockIdOf(state) === id }
  function isAirBlock(state) { return blockIdOf(state) === 'block.minecraft.air' }
  function keyOf(pos) {
    return pos.getX() + ',' + pos.getY() + ',' + pos.getZ()
  }

  // 水面/水下/岩浆面通用：
  //   站在我们自己的方块上 -> 只补正前方一格，不再扩大面积
  //   水面上（上方是空气） -> 铺脚下这一层，人会被顶上来
  //   完全在水下         -> 铺脚下一层，给个落脚点
  // 跨格时铺：4 格半径（9x9 太贵，取 5x5）+ 前进方向 3 格，照顾极限移速
  // 跨格时只铺脚下那一格：脚下是水面就铺脚下，水面在自己这一格就铺这一格
  // 跨格时铺 3 格：脚下那格 + 前进方向 2 格
  // 跨格时铺 3x3（脚下那层）
  function pave(pl, fluidId, solid, solidId, now) {
    if (!solid) return
    var feet = pl.blockPosition()
    var aboveId = blockIdOf(pl.level.getBlockState(new $BlockPos(feet.getX(), feet.getY() + 1, feet.getZ())))
    var y = feet.getY()
    if (!(isFluidBlock(pl.level.getBlockState(feet), fluidId) && aboveId === 'block.minecraft.air')) {
      y = feet.getY() - 1
    }
    var before = PLACED.size
    var ox
    var oz
    for (ox = -1; ox <= 1; ox++) {
      for (oz = -1; oz <= 1; oz++) {
        try {
          tryPlace(pl, new $BlockPos(feet.getX() + ox, y, feet.getZ() + oz), fluidId, solid, now)
        } catch (e) {
          if (!blockWarned) { blockWarned = true; console.warn('[naic-boots] 铺失败: ' + e) }
        }
      }
    }
    return PLACED.size - before
  }
  // 这一格是流体、上方能站人、还没铺过 -> 铺上
  function tryPlace(pl, p, fluidId, solid, now) {
    if (!isFluidBlock(pl.level.getBlockState(p), fluidId)) return false
    var above = new $BlockPos(p.getX(), p.getY() + 1, p.getZ())
    var up = pl.level.getBlockState(above)
    var upId = blockIdOf(up)
    if (!(upId === 'block.minecraft.air' || upId === 'block.minecraft.water' || upId === 'block.minecraft.lava')) return false
    if (PLACED.has(keyOf(p))) return false
    if (!pay(pl, BLOCK_COST)) return false
    pl.level.setBlockAndUpdate(p, solid.defaultBlockState())
    PLACED.set(keyOf(p), { x: p.getX(), y: p.getY(), z: p.getZ(), fluidId: fluidId, until: now + REVERT_MS })
    return true
  }

  // 到点还原成流体
  function revert(level, now) {
    var list = []
    PLACED.forEach(function (v, k) {
      if (now >= v.until) list.push(k)
    })
    var i
    var rec
    for (i = 0; i < list.length; i++) {
      rec = PLACED.get(list[i])
      PLACED.delete(list[i])
      try {
        level.setBlockAndUpdate(new $BlockPos(rec.x, rec.y, rec.z), (rec.fluidId === 'block.minecraft.lava' ? $Blocks.LAVA : $Blocks.WATER).defaultBlockState())
      } catch (e2) {}
    }
  }

  ServerEvents.tick(event => {
    var srv = event.server
    var arr = srv.players
    var isJava = arr.size !== undefined
    var len = isJava ? arr.size() : arr.length
    var now = Date.now()
    var i
    var pl
    var on
    var canFly
    var jump
    var dmF

    for (i = 0; i < len; i++) {
      pl = isJava ? arr.get(i) : arr[i]
      on = pl.persistentData.getLong('naicBootsOn').orElse(0)
      if (!(on > 0)) continue
      if (!(now - on <= FRESH_MS)) continue

      // 水面 / 岩浆面：铺方块
      // 只在跨格时铺：每 tick 只比一次坐标，站桩/挂机不做任何摆放
      var hereKey = pl.blockPosition().getX() + ',' + pl.blockPosition().getY() + ',' + pl.blockPosition().getZ()
      if (!pl.isShiftKeyDown() && lastPos.get(String(pl.uuid)) !== hereKey) {
        lastPos.set(String(pl.uuid), hereKey)
        var before = PLACED.size
        pave(pl, 'block.minecraft.water', WOOD, 'block.botania.livingwood', now)
        if (PLACED.size === before && now - diagAt > 3000) {
          diagAt = now
          var fp = pl.blockPosition()
          var here = pl.level.getBlockState(fp)
          var below = pl.level.getBlockState(new $BlockPos(fp.getX(), fp.getY() - 1, fp.getZ()))
          console.info('[naic-boots] 水中但没铺：脚=' + String(here) + ' 脚下=' + String(below) + ' 活木=' + String(WOOD))
        }
      }
      pave(pl, 'block.minecraft.lava', ROCK, 'block.botania.livingrock', now)
      if (pl.isInLava()) {
        try { pl.clearFire() } catch (e) {}
      }

      // 伪飞行
      canFly = !pl.onGround() && !pl.isInWater() && !pl.isInLava() && !pl.isFallFlying()
      try { canFly = canFly && !pl.getAbilities().flying } catch (e) {}
      if (canFly) {
        jump = false
        try { jump = pl.getLastClientInput().jump() } catch (e) {}
        if (jump && pay(pl, FLY_PER_TICK)) {
          dmF = pl.getDeltaMovement()
          pl.setDeltaMovement(new $Vec3(dmF.x(), Math.min(dmF.y() + 0.08, 0.4), dmF.z()))
          pl.hurtMarked = true
          pl.resetFallDistance()
        }
      }
    }

    // 全局还原（用第一个玩家的世界即可）
    if (PLACED.size > 0 && len > 0) {
      var any = isJava ? arr.get(0) : arr[0]
      revert(any.level, now)
    }
  })

  ServerEvents.unloaded(event => {
    PLACED.clear()
  })

})()
