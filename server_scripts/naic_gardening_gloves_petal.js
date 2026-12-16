// naic_gardening_gloves_petal.js — 园艺护手被动
// 破坏 16 色神秘花（botania:*_mystical_flower）时，佩戴者额外获得 1 片同色花瓣
(function () {

  const $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')

  const ITEM_ID = 'naic:gardening_gloves'
  const PREFIX = 'botania:'
  const SUFFIX = '_mystical_flower'

  function wearing(p) {
    try {
      var inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      var item = $BuiltInRegistries.ITEM.getValue($Identifier.parse(ITEM_ID))
      return item != null && inv.get().isEquipped(item)
    } catch (e0) {
      return false
    }
  }

  function blockIdOf(block) {
    try { return String(block.id) } catch (e1) {}
    try { return String($BuiltInRegistries.BLOCK.getKey(block.getBlockState().getBlock())) } catch (e2) {}
    return ''
  }

  BlockEvents.broken(event => {
    try {
      var bid = blockIdOf(event.block)
      if (!bid.startsWith(PREFIX) || !bid.endsWith(SUFFIX)) return
      var p = event.entity
      if (!p) return
      if (!wearing(p)) return
      var color = bid.substring(PREFIX.length, bid.length - SUFFIX.length)
      event.block.popItem(Item.of('botania:' + color + '_petal'))
    } catch (e3) {}
  })

})()
