// 守夜人提灯三阶系列（gy:）— 服务端事件桥接
// KubeJS 8 中 server_scripts 的 global 为只读 Map，运行时托管在 startup_scripts/gy_graveyard_curios_core.js。
(function () {
  function api() {
    if (typeof global !== 'undefined' && global) {
      if (global.gyLantern) return global.gyLantern
      if (typeof global.get === 'function') return global.get('gyLantern')
    }
    return null
  }

  EntityEvents.death(function (event) {
    var a = api()
    if (a && a.onEntityDeath) a.onEntityDeath(event)
  })

  PlayerEvents.tick(function (event) {
    var player = event.getPlayer()
    if (player.tickCount % 20 !== 0) return
    var a = api()
    if (a && a.onPlayerTick) a.onPlayerTick(player)
  })
})()
