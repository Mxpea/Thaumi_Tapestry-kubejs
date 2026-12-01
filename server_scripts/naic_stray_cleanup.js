// naic_stray_cleanup.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 清理残留凝武：没戴护符却还留着巨剪/镰刀时，按 1 秒一次的频率清掉
(function () {
  const $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  const $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const WEAPONS = ['naic:jujian', 'naic:shouqi']

  function emptyStack() {
    return Item.getEmpty()
  }

  function wearingCharm(p) {
    try {
      const inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      const item = $Registries.ITEM.getValue($Identifier.parse('naic:yunjuxian'))
      return item != null && inv.get().isEquipped(item)
    } catch (e) {
      return true
    }
  }

  ServerEvents.tick(event => {
    if (event.server.tickCount % 20 !== 0) return
    const players = event.server.players
    for (let i = 0; i < players.size(); i++) {
      const p = players.get(i)
      if (!p || wearingCharm(p)) continue
      let wiped = false
      try {
        const inv = p.inventory
        for (let s = 0; s < inv.getSlots(); s++) {
          const stack = inv.getStackInSlot(s)
          if (!stack || stack.isEmpty()) continue
          if (WEAPONS.indexOf(CuriosUtils.itemId(stack)) >= 0) {
            inv.setStackInSlot(s, emptyStack())
            wiped = true
          }
        }
      } catch (e) {}
      if (wiped) console.info('[naic] 清掉残留凝武（未戴护符）')
    }
  })
})()

})()
