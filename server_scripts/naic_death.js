// naic_death.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 死亡重置 + 凝武清理
// 饰品脚本状态存在脚本内 Map 里，跨文件访问不到，所以这里只留一个标记，
// 由 naic_yunjuxian.js 在下一帧检查到标记后清零冷却与锁定。
// 凝武（巨剪/镰刀）只活在内存状态里：死亡与重登都把残留物品清掉，避免带出永久武器。

const $DeathItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')

function emptyNaicStack() {
  try { return Item.getEmpty() } catch (e) { return $DeathItemStack.EMPTY }
}

function stripNaicWeapons(player) {
  try {
    var inv = player.inventory
    var size = inv.getSlots()
    for (var i = 0; i < size; i++) {
      var stack = inv.getStackInSlot(i)
      if (!stack || stack.isEmpty()) continue
      var id = CuriosUtils.itemId(stack)
      if (id === 'naic:jujian' || id === 'naic:shouqi' || id === 'naic:jujian_wanman' || id === 'naic:shouqi_wanman') inv.setStackInSlot(i, emptyNaicStack())
    }
  } catch (e) {}
}

EntityEvents.death(event => {
  var entity = event.entity
  if (entity && entity.isPlayer()) {
    entity.persistentData.naicDied = true
    stripNaicWeapons(entity)
  }
})

PlayerEvents.loggedIn(event => {
  stripNaicWeapons(event.player)
})

// 凝武丢不出去：一丢就直接化掉，物品实体删掉，状态由 naic_yunjuxian.js 的 onTick 清
const $DropComponent = Java.loadClass('net.minecraft.network.chat.Component')

ItemEvents.dropped(event => {
  var stack = event.item
  if (!stack) return
  var id = CuriosUtils.itemId(stack)
  if (id !== 'naic:jujian' && id !== 'naic:shouqi' && id !== 'naic:jujian_wanman' && id !== 'naic:shouqi_wanman') return
  try { event.itemEntity.discard() } catch (e) {}
  try { event.entity.tell($DropComponent.literal('运线散了').withColor(0xAAAAAA)) } catch (e) {}
})

})()
