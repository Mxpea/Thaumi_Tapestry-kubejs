// naic_stray_cleanup.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 清理残留凝武：没戴护符却还留着巨剪/镰刀时，按 1 秒一次的频率清掉
(function () {
  var $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  var $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var WEAPONS = ['naic:jujian', 'naic:shouqi', 'naic:jujian_wanman', 'naic:shouqi_wanman']

  function emptyStack() {
    return Item.getEmpty()
  }

  function wearingCharm(p) {
    try {
      var inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      var item = $Registries.ITEM.getValue($Identifier.parse('naic:yunjuxian'))
      var itemW = $Registries.ITEM.getValue($Identifier.parse('naic:yunjuxian_wanman'))
      return (item != null && inv.get().isEquipped(item)) || (itemW != null && inv.get().isEquipped(itemW))
    } catch (e) {
      return true
    }
  }

  ServerEvents.tick(event => {
    if (event.server.tickCount % 20 !== 0) return
    var scPlayers = event.server.players
    for (var i = 0; i < scPlayers.size(); i++) {
      var scP = scPlayers.get(i)
      if (!scP || wearingCharm(scP)) continue
      var scWiped = false
      try {
        var scInv = scP.inventory
        for (var s = 0; s < scInv.getSlots(); s++) {
          var scStack = scInv.getStackInSlot(s)
          if (!scStack || scStack.isEmpty()) continue
          if (WEAPONS.indexOf(CuriosUtils.itemId(scStack)) >= 0) {
            scInv.setStackInSlot(s, emptyStack())
            scWiped = true
          }
        }
      } catch (e) {}
      if (scWiped) console.info('[naic] 清掉残留凝武（未戴护符）')
    }
  })
})()

})()
