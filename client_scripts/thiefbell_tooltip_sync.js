// 盗铃者之戒 — 客户端冷却/状态同步（用于 HUD 角标、进度条与动态 Tooltip）
(function () {
  NetworkEvents.dataReceived('thiefbell:sync', function (event) {
    var setter = typeof global.thiefbellSetClientState === 'function'
      ? global.thiefbellSetClientState
      : (typeof global.get === 'function' ? global.get('thiefbellSetClientState') : null)
    if (typeof setter === 'function') {
      setter(event.getData(), event.getPlayer())
    }
  })

  ClientEvents.loggedOut(function () {
    var setter = typeof global.thiefbellSetClientState === 'function'
      ? global.thiefbellSetClientState
      : (typeof global.get === 'function' ? global.get('thiefbellSetClientState') : null)
    if (typeof setter === 'function') {
      setter(null, null)
    }
  })
})()
