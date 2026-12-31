// 暮色森林三阶成长型功能饰品（tt:）— 客户端冷却同步
(function () {
  NetworkEvents.dataReceived('tt:twilight_sync', function (event) {
    if (typeof global.ttTwilightSetClientState === 'function') {
      global.ttTwilightSetClientState(event.getData(), event.getPlayer())
    }
  })

  ClientEvents.loggedOut(function () {
    if (typeof global.ttTwilightSetClientState === 'function') {
      global.ttTwilightSetClientState(null, null)
    }
  })
})()
