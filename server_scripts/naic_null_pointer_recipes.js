// naic_null_pointer_recipes.js — 空指针：真正的空指针引用
//   指针（需去过末地）→ 铁砧改名 null → 错误方块 → 铁砧高速砸 → 空方块 → 指针右键空方块 → 空指针戒指
(function () {
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  const $SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  const $InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')

  var $FTBChunksAPI = null
  var $FTBProtection = null
  try {
    $FTBChunksAPI = Java.loadClass('dev.ftb.mods.ftbchunks.api.FTBChunksAPI')
    $FTBProtection = Java.loadClass('dev.ftb.mods.ftbchunks.api.Protection')
  } catch (eFtbLoad) { console.warn('[naic-nullptr] 未加载 FTB Chunks API: ' + eFtbLoad) }

  // 原版交互权限 + FTB Chunks 领地保护；异常时默认拒绝（fail-closed）
  function canModifyBlock(pl, pos) {
    try { if (pl.level.mayInteract && !pl.level.mayInteract(pl, pos)) return false } catch (eMay) {}
    if ($FTBChunksAPI && $FTBProtection) {
      try {
        var api = $FTBChunksAPI.api()
        if (api && api.isManagerLoaded()) {
          var mgr = api.getManager()
          if (mgr && mgr.shouldPreventInteraction(pl, $InteractionHand.MAIN_HAND, pos, $FTBProtection.EDIT_BLOCK, null)) return false
        }
      } catch (eFtb) { return false }
    }
    return true
  }

  // 铁砧落地没有“使用者”，取附近 64 格内最近的玩家做权限校验；没人/无权 -> 不转化
  function nearestPlayer(level, pos, maxDist) {
    try {
      var arr = level.players
      var isJava = arr.size !== undefined
      var n = isJava ? arr.size() : arr.length
      var best = null
      var bestD = maxDist * maxDist
      for (var i = 0; i < n; i++) {
        var pl = isJava ? arr.get(i) : arr[i]
        var dx = pl.x - (pos.getX() + 0.5)
        var dy = pl.y - (pos.getY() + 0.5)
        var dz = pl.z - (pos.getZ() + 0.5)
        var d2 = dx * dx + dy * dy + dz * dz
        if (d2 <= bestD) { bestD = d2; best = pl }
      }
      return best
    } catch (eNear) { return null }
  }

  function itemIdOf(stack) {
    try { return String($BuiltInRegistries.ITEM.getKey(stack.getItem())) } catch (e0) { return '' }
  }
  function blockIdOf(state) {
    try { return String($BuiltInRegistries.BLOCK.getKey(state.getBlock())) } catch (e0) { return '' }
  }

  // 指针：有序合成，石英块在龙息的上/左/右三侧，紫珀块在下方做尾。
  // 得下过末地：龙息（打末影龙拿）+ 紫珀块（紫颂果）。
  // 一次出 1 根；一枚戒指要 2 根（一根改名 null 去换错误方块，一根留着对空方块解引用）。
  ServerEvents.recipes(event => {
    event.shaped('naic:pointer', [
      ' Q ',
      'QDQ',
      ' P '
    ], {
      Q: 'minecraft:quartz_block',
      D: 'minecraft:dragon_breath',
      P: 'minecraft:purpur_block'
    }).id('naic:pointer')
  })

  // ① 铁砧改名：把「指针」改名为 null → 变成「错误方块」
  NativeEvents.onEvent('net.neoforged.neoforge.event.AnvilUpdateEvent', event => {
    try {
      var left = event.getLeft()
      if (!left || left.isEmpty()) return
      if (left.getCount() !== 1) return
      if (itemIdOf(left) !== 'naic:pointer') return
      var right = event.getRight()
      if (right && !right.isEmpty()) return
      var name = event.getName()
      if (name == null) return
      if (String(name).trim().toLowerCase() !== 'null') return
      event.setOutput(Item.of('biomesoplenty:anomaly'))
      event.setXpCost(5)
      event.setMaterialCost(0)
    } catch (e0) {}
  })

  // ② 铁砧从 ≥5 格高砸「错误方块」→ 变成「空方块」
  NativeEvents.onEvent('dev.dubhe.anvilcraft.api.event.AnvilEvent$OnLand', event => {
    try {
      var level = event.getLevel()
      var pos = event.getPos()
      if (!(event.getFallDistance() >= 5.0)) return
      var hitPos = pos.below()
      if (blockIdOf(level.getBlockState(hitPos)) !== 'biomesoplenty:anomaly') return
      var actor = nearestPlayer(level, hitPos, 64)
      if (!actor) return
      if (!canModifyBlock(actor, hitPos)) return
      var nb = $BuiltInRegistries.BLOCK.getValue($Identifier.parse('biomesoplenty:null_block'))
      if (!nb) return
      level.setBlockAndUpdate(hitPos, nb.defaultBlockState())
      try {
        level.playSound(null, hitPos.getX() + 0.5, hitPos.getY() + 0.5, hitPos.getZ() + 0.5,
          $SoundEvents.GLASS_BREAK.value(), $SoundSource.BLOCKS, 1.0, 0.5)
      } catch (e1) {}
    } catch (e0) {}
  })

  // ③ 「指针指空方块」：拿着指针对「空方块」右键 → 解引用 → 空指针戒指
  BlockEvents.rightClicked(event => {
    try {
      var pl = event.player
      if (!pl) return
      if (pl.level.isClientSide()) return
      if (event.hand != null && String(event.hand) !== 'MAIN_HAND') return
      if (String(event.block.id) !== 'biomesoplenty:null_block') return
      var item = event.item
      if (!item || item.isEmpty()) return
      if (itemIdOf(item) !== 'naic:pointer') return
      if (!canModifyBlock(pl, event.block.pos)) return

      item.shrink(1)
      pl.give(Item.of('naic:null_pointer'))
      try { pl.tell('§e§l⚠ 警告：§r§c空指针解引用成功，恭喜你拿到了一枚不该存在的戒指。') } catch (e1) {}
      try {
        pl.level.playSound(null, pl.x, pl.y, pl.z, $SoundEvents.GLASS_BREAK.value(), $SoundSource.PLAYERS, 0.8, 0.6)
      } catch (e2) {}
    } catch (e0) {}
  })
})()