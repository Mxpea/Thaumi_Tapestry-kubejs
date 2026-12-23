// 守夜人提灯三阶系列（gy:）— 客户端状态同步（用于联机/专服动态 Tooltip）
(function () {
  function getSetter() {
    var api = typeof global !== 'undefined' && global
      ? (global.gyLantern || (typeof global.get === 'function' ? global.get('gyLantern') : null))
      : null
    if (api && typeof api.setClientState === 'function') return api.setClientState
    return null
  }

  NetworkEvents.dataReceived('gy:sync', function (event) {
    var setter = getSetter()
    if (typeof setter === 'function') {
      setter(event.getData(), event.getPlayer())
    }
  })

  ClientEvents.loggedOut(function () {
    var setter = getSetter()
    if (typeof setter === 'function') {
      setter(null, null)
    }
  })
})()
