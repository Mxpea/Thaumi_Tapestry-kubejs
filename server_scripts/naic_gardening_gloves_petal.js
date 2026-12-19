// naic_gardening_gloves_petal.js — 园艺护手被动
// 破坏 16 色神秘花（botania:*_mystical_flower）时，佩戴者额外获得 1 片同色花瓣
// 玩家亲手放下的花（BlockEvents.placed 记录）不触发，防止「种下再挖」无限刷花瓣
(function () {

  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

  const ITEM_ID = 'naic:gardening_gloves'
  const ON_KEY = 'naicGlovesOn'
  const STORE_KEY = 'naicPlacedMysticalFlowers'
  const PREFIX = 'botania:'
  const SUFFIX = '_mystical_flower'

  // 内存热缓存（配合 server.persistentData 持久化，防止重启/重载后刷花瓣）
  const PLACED = new Set()

  function serverOf(event, block) {
    try { if (event && event.server) return event.server } catch (eS1) {}
    try { if (block && block.getLevel && block.getLevel().getServer) return block.getLevel().getServer() } catch (eS2) {}
    return null
  }

  function markPlaced(server, k) {
    PLACED.add(k)
    try {
      if (!server) return
      var root = server.persistentData
      if (!root) return
      var tag = root.getCompoundOrEmpty(STORE_KEY)
      tag.putByte(k, 1)
      root.put(STORE_KEY, tag)
    } catch (eMk) {}
  }

  function consumePlaced(server, k) {
    var found = PLACED.has(k)
    PLACED.delete(k)
    try {
      if (!server) return found
      var root = server.persistentData
      if (!root) return found
      var tag = root.getCompoundOrEmpty(STORE_KEY)
      if (tag.contains(k)) {
        found = true
        tag.remove(k)
        root.put(STORE_KEY, tag)
      }
    } catch (eCs) {}
    return found
  }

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
      if (k) markPlaced(serverOf(event, block), k)
    } catch (e5) {}
  })

  BlockEvents.broken(event => {
    try {
      var block = event.block
      var bid = blockIdOf(block)
      if (!isMystical(bid)) return
      var k = posKey(block)
      var wasPlaced = k ? consumePlaced(serverOf(event, block), k) : false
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
