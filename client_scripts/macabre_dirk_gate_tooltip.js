// Macabre 献祭短剑动态 Tooltip 与客户端交互拦截
// 未解锁 macabre_pit_unlocked 阶段时：
// 1. 动态追加暗红斜体拒绝提示；解锁后无需重载自动消失。
// 2. 在客户端同步拦截右键（空气与方块），避免播放本地挥手/音效等“被使用了”的表现。
(function () {
  var ALLOW_CREATIVE_BYPASS = true
  var REQUIRED_STAGE = 'macabre_pit_unlocked'
  var TOOLTIP_KEY = 'tt:macabre_dirk_gate'
  var DENY_TEXT = '它正在拒绝你的使用，或许时机未到'
  var WARN_COOLDOWN_TICKS = 10

  var DIRK_IDS = [
    'macabre:sacrificial_dirk',
    'macabre:sac_dir_2',
    'macabre:sac_dir_3',
    'macabre:sac_dir_4',
    'macabre:crystalized_blood'
  ]

  var DIRK_SET = {
    'macabre:sacrificial_dirk': true,
    'macabre:sac_dir_2': true,
    'macabre:sac_dir_3': true,
    'macabre:sac_dir_4': true,
    'macabre:crystalized_blood': true
  }

  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $Minecraft = Java.loadClass('net.minecraft.client.Minecraft')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var lastClientWarnTick = -1

  function getClientPlayer() {
    try {
      if (typeof Client !== 'undefined' && Client && Client.player) return Client.player
    } catch (e) { }
    try {
      var mc = $Minecraft.getInstance()
      if (mc != null && mc.player != null) return mc.player
    } catch (e2) { }
    return null
  }

  function hasStageUnlocked(player) {
    if (!player) return false
    try {
      if (player.stages && typeof player.stages.has === 'function') {
        return player.stages.has(REQUIRED_STAGE) === true
      }
    } catch (e) { }
    return false
  }

  function canUseClient(player) {
    if (!player) return false
    try {
      if (ALLOW_CREATIVE_BYPASS && typeof player.isCreative === 'function' && player.isCreative()) {
        return true
      }
    } catch (e) { }
    return hasStageUnlocked(player)
  }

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
    return id !== '' && DIRK_SET[id] === true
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

  function makeDenyLine() {
    try {
      return $Component.literal(DENY_TEXT).darkRed().italic()
    } catch (e) {
      return $Component.literal(DENY_TEXT).withColor(0xAA0000)
    }
  }

  function showClientDeny(player) {
    var now = getGameTime(player.level)
    if (lastClientWarnTick >= 0 && now >= lastClientWarnTick && now - lastClientWarnTick < WARN_COOLDOWN_TICKS) return
    lastClientWarnTick = now
    var msg = makeDenyLine()
    try {
      if (typeof player.sendOverlayMessage === 'function') {
        player.sendOverlayMessage(msg)
        return
      }
    } catch (e) { }
    try {
      if (typeof player.setStatusMessage === 'function') {
        player.setStatusMessage(msg)
        return
      }
    } catch (e2) { }
    try {
      player.displayClientMessage(msg, true)
    } catch (e3) { }
  }

  function shouldBlockInteract(player, itemStack) {
    if (!player) return false
    var mainHit = false
    var offHit = false
    try { mainHit = isDirk(player.getMainHandItem()) } catch (e) { }
    try { offHit = isDirk(player.getOffHandItem()) } catch (e2) { }
    if (!isDirk(itemStack) && !mainHit && !offHit) return false
    return !canUseClient(player)
  }

  ItemEvents.modifyTooltips(function (event) {
    var i
    for (i = 0; i < DIRK_IDS.length; i++) {
      event.modify(DIRK_IDS[i], function (tooltip) {
        tooltip.dynamic(TOOLTIP_KEY)
      })
    }
  })

  ItemEvents.dynamicTooltips(TOOLTIP_KEY, function (event) {
    var player = getClientPlayer()
    if (!player) return
    if (hasStageUnlocked(player)) return
    event.add([makeDenyLine()])
  })

  // 客户端右键空气拦截（阻止本地挥手、音效等预测表现）
  ItemEvents.rightClicked(function (event) {
    var player = event.player || getClientPlayer()
    if (!player || !player.level || !player.level.isClientSide()) return
    if (!shouldBlockInteract(player, event.item)) return
    try {
      event.cancel($InteractionResult.FAIL)
    } catch (e) {
      event.cancel()
    }
    showClientDeny(player)
  })

  // 客户端右键方块/空气底层事件拦截（补齐 BlockEvents.rightClicked 仅在服务端触发的缺口）
  try {
    if (typeof NativeEvents !== 'undefined' && NativeEvents && typeof NativeEvents.onEvent === 'function') {
      var onNativeRightClick = function (event) {
        var player = event.getEntity()
        if (!player || !player.level || !player.level.isClientSide()) return
        if (!shouldBlockInteract(player, event.getItemStack())) return
        event.setCanceled(true)
        try { event.setCancellationResult($InteractionResult.FAIL) } catch (e) { }
        showClientDeny(player)
      }
      NativeEvents.onEvent($EventPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem', onNativeRightClick)
      NativeEvents.onEvent($EventPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', onNativeRightClick)
    }
  } catch (e) { }
})()
