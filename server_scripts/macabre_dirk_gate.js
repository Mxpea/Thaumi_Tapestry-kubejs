// Macabre 献祭短剑阶段门控（服务端拦截）
// 防止玩家在解锁 macabre_pit_unlocked 阶段前使用献祭短剑进入最终维度。
(function () {
  var ALLOW_CREATIVE_BYPASS = true
  var REQUIRED_STAGE = 'macabre_pit_unlocked'
  var DENY_MESSAGE = '它正在拒绝你的使用，或许时机未到'
  var WARN_COOLDOWN_TICKS = 10

  var DIRK_IDS = {
    'macabre:sacrificial_dirk': true,
    'macabre:sac_dir_2': true,
    'macabre:sac_dir_3': true,
    'macabre:sac_dir_4': true,
    'macabre:crystalized_blood': true
  }

  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var lastWarnTick = {}

  function itemIdOf(stack) {
    if (!stack) return ''
    try {
      if (typeof stack.isEmpty === 'function' && stack.isEmpty()) return ''
    } catch (e) { }
    try {
      if (stack.id) return String(stack.id)
    } catch (e2) { }
    try {
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      if (key != null) return String(key)
    } catch (e3) { }
    return ''
  }

  function isDirk(stack) {
    var id = itemIdOf(stack)
    return id !== '' && DIRK_IDS[id] === true
  }

  function getUuidStr(player) {
    try {
      if (typeof player.getUuid === 'function') return String(player.getUuid())
    } catch (e) { }
    try {
      if (typeof player.getUUID === 'function') return String(player.getUUID())
    } catch (e2) { }
    return ''
  }

  function getGameTime(level) {
    if (!level) return 0
    try {
      var ld = level.getLevelData()
      if (ld != null && typeof ld.getGameTime === 'function') {
        return Number(ld.getGameTime())
      }
    } catch (e) { }
    return 0
  }

  function isUnlocked(player) {
    if (!player) return false
    try {
      if (ALLOW_CREATIVE_BYPASS && typeof player.isCreative === 'function' && player.isCreative()) {
        return true
      }
    } catch (e) { }
    try {
      if (player.stages && typeof player.stages.has === 'function' && player.stages.has(REQUIRED_STAGE)) {
        return true
      }
    } catch (e2) { }
    return false
  }

  function sendDenyMessage(player) {
    var msg
    try {
      msg = $Component.literal(DENY_MESSAGE).darkRed().italic()
    } catch (e) {
      msg = $Component.literal(DENY_MESSAGE).withColor(0xAA0000)
    }
    try {
      if (typeof player.sendOverlayMessage === 'function') {
        player.sendOverlayMessage(msg)
        return
      }
    } catch (e2) { }
    try {
      if (typeof player.setStatusMessage === 'function') {
        player.setStatusMessage(msg)
      }
    } catch (e3) { }
  }

  function checkAndBlock(event) {
    var player = event.player
    if (!player) return

    var triggered = isDirk(event.item)
    var mainHit = false
    var offHit = false
    try { mainHit = isDirk(player.getMainHandItem()) } catch (e) { }
    try { offHit = isDirk(player.getOffHandItem()) } catch (e2) { }
    if (!triggered && !mainHit && !offHit) return

    if (isUnlocked(player)) return

    event.cancel()

    // 轻量防刷屏：同一次右键可能同时触发 BlockEvents / ItemEvents 或主副手
    var handName = ''
    try {
      if (event.hand != null) handName = String(event.hand)
    } catch (e3) { }
    if (handName === 'OFF_HAND' && mainHit) return

    var uid = getUuidStr(player)
    var now = getGameTime(player.level)
    var last = lastWarnTick[uid]
    if (last !== undefined && now >= last && now - last < WARN_COOLDOWN_TICKS) return
    lastWarnTick[uid] = now

    sendDenyMessage(player)
  }

  // HIGH 优先级抢先拦截，防止 MacabreDimensionItems.onRightClick (NORMAL) 先行触发 crystalized_blood 传送
  function onNativeRightClick(event) {
    var player = event.getEntity()
    if (!player || !player.level || player.level.isClientSide()) return

    var triggered = isDirk(event.getItemStack())
    var mainHit = false
    var offHit = false
    try { mainHit = isDirk(player.getMainHandItem()) } catch (e) { }
    try { offHit = isDirk(player.getOffHandItem()) } catch (e2) { }
    if (!triggered && !mainHit && !offHit) return

    if (isUnlocked(player)) return

    event.setCanceled(true)
    try { event.setCancellationResult($InteractionResult.FAIL) } catch (e3) { }

    var handName = ''
    try {
      if (event.getHand() != null) handName = String(event.getHand())
    } catch (e4) { }
    if (handName === 'OFF_HAND' && mainHit) return

    var uid = getUuidStr(player)
    var now = getGameTime(player.level)
    var last = lastWarnTick[uid]
    if (last !== undefined && now >= last && now - last < WARN_COOLDOWN_TICKS) return
    lastWarnTick[uid] = now

    sendDenyMessage(player)
  }

  NativeEvents.onEvent($EventPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem', onNativeRightClick)
  NativeEvents.onEvent($EventPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', onNativeRightClick)

  ItemEvents.rightClicked(checkAndBlock)
  BlockEvents.rightClicked(checkAndBlock)

  PlayerEvents.loggedOut(function (event) {
    if (!event.player) return
    var uid = getUuidStr(event.player)
    if (uid) delete lastWarnTick[uid]
  })
})()
