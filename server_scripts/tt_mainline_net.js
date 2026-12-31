// 《秘术织锦》主线饰品 — 服务端网络包接收（第三幕上界风托二段跳）
(function () {
  NetworkEvents.dataReceived('tt:mainline_zephyr_jump', function (event) {
    var player = event.getPlayer()
    var api = (typeof global !== 'undefined' && global && (global.ttMainlineAct3 || (typeof global.get === 'function' ? global.get('ttMainlineAct3') : null))) || null
    if (api && typeof api.handleZephyrJump === 'function') {
      api.handleZephyrJump(player)
    }
  })
})()
