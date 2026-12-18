// naic_gardening_gloves_petal.js — 园艺护手被动
// 破坏 16 色神秘花（botania:*_mystical_flower）时，佩戴者额外获得 1 片同色花瓣
// 玩家亲手放下的花（BlockEvents.placed 记录）不触发，防止「种下再挖」无限刷花瓣
(function () {

  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

  const ITEM_ID = 'naic:gardening_gloves'
  const ON_KEY = 'naicGlovesOn'
  const PREFIX = 'botania:'
  const SUFFIX = '_mystical_flower'

  // 本局游戏里玩家放下的神秘花：dimension|posLong
  const PLACED = new Set()

  function wearing(p) {
    try {
      var on = p.persistentData.getLong(ON_KEY).orElse(0)
      return on > 0 && Date.now() - on <= 2500
    } catch (e0) { return false }
  }

  function blockIdOf(block) {
    try { return String(block.id) } catch (e1) {}
    try { return String($BuiltInRegistries.BLOCK.getKey(block.getBlockState().getBlock())) } catch (e2) {}
    return ''
  }

  function isMystical(bid) {
    return bid.startsWith(PREFIX) && bid.endsWith(SUFFIX)
  }

  function posKey(block) {
    try { return String(block.getDimension()) + '|' + block.getPos().asLong() } catch (e3) {}
    try { return String(block.getLevel().dimension()) + '|' + block.getPos().asLong() } catch (e4) {}
    return ''
  }

  BlockEvents.placed(event => {
    try {
      var block = event.block
      if (!isMystical(blockIdOf(block))) return
      var k = posKey(block)
      if (k) PLACED.add(k)
    } catch (e5) {}
  })

  BlockEvents.broken(event => {
    try {
      var block = event.block
      var bid = blockIdOf(block)
      if (!isMystical(bid)) return
      var k = posKey(block)
      var wasPlaced = k ? PLACED.has(k) : false
      if (k) PLACED.delete(k)
      if (wasPlaced) return   // 玩家放下的花：不额外掉花瓣
      var p = event.entity
      if (!p) return
      if (!wearing(p)) return
      var color = bid.substring(PREFIX.length, bid.length - SUFFIX.length)
      block.popItem(Item.of('botania:' + color + '_petal'))
    } catch (e6) {}
  })

  ServerEvents.unloaded(event => {
    try { PLACED.clear() } catch (e7) {}
  })

})()
