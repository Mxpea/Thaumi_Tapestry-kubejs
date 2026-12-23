// naic_terrastar_boots_tick.js — 泰拉星靴：脚下铺活木/活石，伪飞行升力
// 水面上铺活木、岩浆上铺活石，跨格时铺脚下那层 3x3，8 秒后还原成原始流体状态。
// 魔力直接向身上的魔力物品扣（Botania ManaItemHandler），每铺一块 1 点。
// 26.1.2 拿不到 Level#getGameTime，全部用 Date.now()；函数内部一律 var。

(function () {

  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  const $Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
  const $ManaItemHandler = Java.loadClass('velrondevs.botania.api.mana.ManaItemHandler')

  var $FTBChunksAPI = null
  var $FTBProtection = null
  var ftbWarned = false
  try {
    $FTBChunksAPI = Java.loadClass('dev.ftb.mods.ftbchunks.api.FTBChunksAPI')
    $FTBProtection = Java.loadClass('dev.ftb.mods.ftbchunks.api.Protection')
  } catch (eFtbLoad) {
    console.warn('[naic-boots] 未加载 FTB Chunks API，仅使用原版 mayInteract 校验: ' + eFtbLoad)
  }

  const FLY_PER_TICK = 3.0
  const FRESH_MS = 2000
  const REVERT_MS = 8000
  const BLOCK_COST = 1
  const BOOTS_ID = 'naic:terrastar_boots'
  const WOOD_ID = 'naic:temp_livingwood'
  const ROCK_ID = 'naic:temp_livingrock'

  var warned = false
  var blockWarned = false
  // 已铺的方块：key -> { x, y, z, fluid, until }
  const PLACED = new Map()
  var revertTick = 0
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
  // key 必须带维度：不同维度同坐标不能互相覆盖，还原时也不能用「第一个玩家的世界」
  function dimOf(level) {
    if (!level) return '?'
    try { return String(level.dimension().identifier()) } catch (e2) { try { return String(level.dimension()) } catch (e3) { return '?' } }
  }
  function keyOf(level, pos) {
    return dimOf(level) + '|' + pos.getX() + ',' + pos.getY() + ',' + pos.getZ()
  }

  // 校验原版交互权限与 FTB Chunks 领地保护；异常时默认拒绝（fail-closed）
  function canModifyBlock(pl, pos) {
    try {
      if (pl.level.mayInteract && !pl.level.mayInteract(pl, pos)) return false
    } catch (eMay) {}
    if ($FTBChunksAPI && $FTBProtection) {
      try {
        var api = $FTBChunksAPI.api()
        if (api && api.isManagerLoaded()) {
          var mgr = api.getManager()
          if (mgr) {
            if (mgr.shouldPreventInteraction(pl, $InteractionHand.MAIN_HAND, pos, $FTBProtection.EDIT_BLOCK, null)) return false
            if (mgr.shouldPreventInteraction(pl, $InteractionHand.MAIN_HAND, pos, $FTBProtection.EDIT_FLUID, null)) return false
          }
        }
      } catch (eFtb) {
        if (!ftbWarned) { ftbWarned = true; console.warn('[naic-boots] FTB Chunks 权限校验异常，已拒绝修改: ' + eFtb) }
        return false
      }
    }
    return true
  }

  // 跨格时铺脚下那层 3x3：
  //   站在水面上（上方是空气）-> 铺脚下这一格，人会被顶上来
  //   完全在水下 -> 铺脚下一层，给个落脚点
  function pave(pl, fluidId, solid, solidId, now) {
    if (!solid) return
    var feet = pl.blockPosition()
    var aboveId = blockIdOf(pl.level.getBlockState(new $BlockPos(feet.getX(), feet.getY() + 1, feet.getZ())))
    var y = feet.getY()
    if (!(isFluidBlock(pl.level.getBlockState(feet), fluidId) && aboveId === 'block.minecraft.air')) {
      y = feet.getY() - 1
    }
    var ox
    var oz
    for (ox = -1; ox <= 1; ox++) {
      for (oz = -1; oz <= 1; oz++) {
        try {
          tryPlace(pl, new $BlockPos(feet.getX() + ox, y, feet.getZ() + oz), fluidId, solid, solidId, now)
        } catch (e) {
          if (!blockWarned) { blockWarned = true; console.warn('[naic-boots] 铺失败: ' + e) }
        }
      }
    }
  }
  // 这一格是流体、上方能站人、还没铺过 -> 铺上
  function tryPlace(pl, p, fluidId, solid, solidId, now) {
    if (!isFluidBlock(pl.level.getBlockState(p), fluidId)) return false
    var above = new $BlockPos(p.getX(), p.getY() + 1, p.getZ())
    var up = pl.level.getBlockState(above)
    var upId = blockIdOf(up)
    if (!(upId === 'block.minecraft.air' || upId === 'block.minecraft.water' || upId === 'block.minecraft.lava')) return false
    var k = keyOf(pl.level, p)
    if (PLACED.has(k)) return false
    if (!canModifyBlock(pl, p)) return false
    if (!pay(pl, BLOCK_COST)) return false
    // 记下原始状态（流动水/岩浆的 level 也要留住），还原时原样放回，不能一律放成源头
    var orig = pl.level.getBlockState(p)
    pl.level.setBlockAndUpdate(p, solid.defaultBlockState())
    PLACED.set(k, {
      dim: dimOf(pl.level),
      x: p.getX(), y: p.getY(), z: p.getZ(),
      fluidId: fluidId, solidId: solidId,
      orig: orig, until: now + REVERT_MS, lvl: pl.level
    })
    return true
  }

  function revertKey(k, noNeighborUpdate) {
    var rec = PLACED.get(k)
    if (!rec) return
    PLACED.delete(k)
    try {
      var bp = new $BlockPos(rec.x, rec.y, rec.z)
      var cur = rec.lvl.getBlockState(bp)
      // 玩家挖掉后放了别的东西：不动它，避免无条件覆盖成流体
      if (blockIdOf(cur) !== rec.solidId) return
      var state = rec.orig ? rec.orig : (rec.fluidId === 'block.minecraft.lava' ? $Blocks.LAVA : $Blocks.WATER).defaultBlockState()
      if (noNeighborUpdate) {
        rec.lvl.setBlock(bp, state, 2)
      } else {
        rec.lvl.setBlockAndUpdate(bp, state)
      }
    } catch (e2) {}
  }

  // 到点还原成流体：一律用记录里的那个世界，绝不借用「当前第一个玩家」的世界
  function revert(now, all) {
    var list = []
    PLACED.forEach(function (v, k) {
      if (all || now >= v.until) list.push(k)
    })
    var i
    for (i = 0; i < list.length; i++) {
      revertKey(list[i], false)
    }
  }

  // 临时方块是专用的不可破坏方块（naic:temp_*），无需再监听破坏/掉落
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
      // 只在跨格时铺水与岩浆两条：每 tick 只比一次坐标，站桩/挂机不做任何方块读取
      var hereKey = pl.blockPosition().getX() + ',' + pl.blockPosition().getY() + ',' + pl.blockPosition().getZ()
      if (!pl.isShiftKeyDown() && lastPos.get(String(pl.uuid)) !== hereKey) {
        lastPos.set(String(pl.uuid), hereKey)
        pave(pl, 'block.minecraft.water', WOOD, 'block.naic.temp_livingwood', now)
        pave(pl, 'block.minecraft.lava', ROCK, 'block.naic.temp_livingrock', now)
      }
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

    // 到点还原：每条记录自带世界引用，不依赖有没有玩家在线
    // 还原不必每 tick 扫：每 5 tick 处理一次足够（迟到最多 0.25 秒）
    revertTick = (revertTick + 1) % 5
    if (revertTick === 0 && PLACED.size > 0) revert(now, false)
  })

  // 区块卸载前立即还原其中的临时方块，避免未到期就被写盘永久残留
  NativeEvents.onEvent('net.neoforged.neoforge.event.level.ChunkEvent$Unload', event => {
    if (PLACED.size === 0) return
    try {
      var lvl = event.getLevel()
      var chunk = event.getChunk()
      var cpos = chunk.getPos()
      var cx = typeof cpos.x === 'function' ? cpos.x() : cpos.x
      var cz = typeof cpos.z === 'function' ? cpos.z() : cpos.z
      var dim = dimOf(lvl)
      var keys = []
      PLACED.forEach(function (v, k) {
        if (v.dim === dim && (v.x >> 4) === cx && (v.z >> 4) === cz) keys.push(k)
      })
      var i
      for (i = 0; i < keys.length; i++) {
        revertKey(keys[i], true)
      }
    } catch (eChunk) {}
  })

  // 崩溃后若残留未登记的不可破坏临时方块，允许有权限的玩家左键安全清除为空气
  BlockEvents.leftClicked(event => {
    try {
      var pl = event.player
      if (!pl) return
      var pos = event.block.pos
      var state = pl.level.getBlockState(pos)
      var bid = blockIdOf(state)
      if (bid !== 'block.naic.temp_livingwood' && bid !== 'block.naic.temp_livingrock') return
      var k = keyOf(pl.level, pos)
      if (PLACED.has(k)) return
      if (!canModifyBlock(pl, pos)) return
      pl.level.setBlockAndUpdate(pos, $Blocks.AIR.defaultBlockState())
    } catch (eLeft) {}
  })

  PlayerEvents.loggedOut(event => {
    try { if (event.player) lastPos.delete(String(event.player.uuid)) } catch (eOut) {}
  })

  // 卸载前把没到点的活木/活石全部还原：否则重启后它们会永久留在世界里
  ServerEvents.unloaded(event => {
    try { revert(Date.now(), true) } catch (e) { console.warn('[naic-boots] 卸载还原失败：' + e) }
    PLACED.clear()
    lastPos.clear()
  })

})()
