// 放置路径: kubejs/startup_scripts/botania_runes.js
// 适用版本: Minecraft 26.1.2 / NeoForge + Botania-Revived + KubeJS
// 功能: 注册自定义植物魔法符文物品

BotaniaEvents.registry(event => {
  // 仅写路径时，默认归属 kubejs 命名空间 -> kubejs:rune_arcane
  event.rune('rune_arcane')

  // 也可以显式指定命名空间
  event.rune('kubejs:rune_void')
})
