// naic_no_enchant.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 凝武不进附魔台 / 铁砧 / 砂轮 / 锻造台 —— 纯脚本，无 mixin
//
// 两层：
//   1. NeoForge 原生事件（NativeEvents）：铁砧结算、砂轮出结果、附魔台等级，遇到凝武就掐掉；
//   2. 兜底：玩家开着这类菜单时，把误放进输入槽的凝武直接塞回背包（覆盖自定义 GUI 的 mod 机器）。
//
// 原生事件在 KubeJS 8 里通过 NativeEvents 暴露，事件对象是 NeoForge 的原始对象，
// 所以属性名就是 Java 的 getter：getLeft → left、getTopItem → topItem、getItem → item。

const $NebRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $NebItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const $NebInventory = Java.loadClass('net.minecraft.world.entity.player.Inventory')
const $NebResultSlot = Java.loadClass('net.minecraft.world.inventory.ResultSlot')

const NEB_BLOCKED = ['naic:jujian', 'naic:shouqi', 'naic:yunjuxian', 'naic:jujian_wanman', 'naic:shouqi_wanman', 'naic:yunjuxian_wanman']
// 只认审计过的菜单：关键词匹配会把凝武从任何带 anvil / enchant 字样的 GUI 里拽出来（铁砧工艺整个命名空间都带 anvil），
// 和别的机器的交互容易打架，所以改成显式白名单 + 只认菜单路径本身。
const NEB_MENUS = [
  'minecraft:anvil',
  'minecraft:grindstone',
  'minecraft:enchantment',
  'minecraft:smithing',
  'thaumaturge:arcane_grindstone',
  'anvilcraft:royal_grindstone',
  'anvilcraft:ember_grindstone',
  'anvilcraft:frost_grindstone',
  'anvilcraft:transcendence_grindstone'
]
const NEB_SCAN_INTERVAL = 5    // 每 5 tick 扫一次打开的菜单（自定义砂轮不是原版 GrindstoneMenu，只能靠这个兜底）

function nebId(stack) {
  if (stack === null || stack.isEmpty()) return ''
  try {
    const key = $NebRegistries.ITEM.getKey(stack.getItem())
    return key !== null ? String(key) : ''
  } catch (e) {
    return ''
  }
}

function nebBlocked(stack) {
  const id = nebId(stack)
  if (id === '') return false
  return NEB_BLOCKED.indexOf(id) >= 0
}

// ---- 第一层：原生事件 ----

NativeEvents.onEvent('net.neoforged.neoforge.event.AnvilUpdateEvent', event => {
  if (nebBlocked(event.left) || nebBlocked(event.right)) {
    event.setCanceled(true)
  }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.GrindstoneEvent$OnPlaceItem', event => {
  if (nebBlocked(event.topItem) || nebBlocked(event.bottomItem)) {
    event.setOutput($NebItemStack.EMPTY)
    event.setCanceled(true)
  }
})

// 砂轮取走会按附魔数量给经验，凝武是免费召出来的，不拦就是刷经验机
NativeEvents.onEvent('net.neoforged.neoforge.event.GrindstoneEvent$OnTakeItem', event => {
  if (nebBlocked(event.topItem) || nebBlocked(event.bottomItem)) {
    // 光 setCanceled 不一定能挡住经验结算，这里直接把经验清零、产物清空
    event.setXp(0)
    event.setNewTopItem($NebItemStack.EMPTY)
    event.setNewBottomItem($NebItemStack.EMPTY)
    event.setCanceled(true)
  }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.enchanting.EnchantmentLevelSetEvent', event => {
  if (nebBlocked(event.item)) {
    event.setEnchantLevel(0)
  }
})

// ---- 第二层：菜单兜底（每 10 tick）----

let nebTick = 0
let nebPlayers = null
let nebP = null
let nebMenu = null
let nebSlots = null
let nebSlot = null
let nebStack = null
let nebCopy = null
let nebKicked = false

function nebMenuKey(menu) {
  try {
    const type = menu.getType()
    const key = $NebRegistries.MENU.getKey(type)
    if (key !== null) return String(key)
  } catch (e) {}
  try {
    return String(menu.getClass().getName())
  } catch (e) {
    return ''
  }
}

function nebWanted(key) {
  const lower = key.toLowerCase()
  if (NEB_MENUS.indexOf(lower) >= 0) return true
  // 兜底：只看菜单路径后缀，不看命名空间（不再因为 mod 叫 anvilcraft 就把所有界面都算上）
  const tail = lower.substring(lower.indexOf(':') + 1)
  return tail === 'grindstone' || tail === 'anvil' || tail === 'enchantment' || tail === 'smithing'
}

ServerEvents.tick(event => {
  nebTick = nebTick + 1
  if (nebTick % NEB_SCAN_INTERVAL !== 0) return

  nebPlayers = event.server.players
  for (let p = 0; p < nebPlayers.size(); p++) {
    nebP = nebPlayers.get(p)
    if (nebP === null) continue
    nebMenu = nebP.containerMenu
    if (nebMenu === null || nebMenu === nebP.inventoryMenu) continue
    if (!nebWanted(nebMenuKey(nebMenu))) continue

    nebKicked = false
    nebSlots = nebMenu.slots
    for (let i = 0; i < nebSlots.size(); i++) {
      nebSlot = nebSlots.get(i)
      if (nebSlot === null) continue
      // 背包格子跳过，只看容器/机器自己的槽位
      try {
        if (nebSlot.container instanceof $NebInventory) continue
      } catch (e) {}
      nebStack = nebSlot.getItem()
      if (!nebBlocked(nebStack)) continue
      // 结果格不碰：那是合法产物，清掉等于吞物品
      try { if (nebSlot instanceof $NebResultSlot) continue } catch (e) {}
      nebCopy = nebStack.copy()
      try {
        nebSlot.setByPlayer($NebItemStack.EMPTY)
      } catch (e) {
        // 没清掉就不要另发一份，否则就是复制
        continue
      }
      try {
        if (!nebP.addItem(nebCopy)) {
          nebP.drop(nebCopy, false)
        }
      } catch (e) {
        try { nebP.drop(nebCopy, false) } catch (e2) {}
      }
      nebKicked = true
    }
    if (nebKicked) {
      try { nebMenu.broadcastChanges() } catch (e) {}
    }
  }
})

})()
