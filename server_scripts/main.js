// Visit the wiki for more info - https://kubejs.com/
console.info('Hello, World! (Loaded server example script)')

ServerEvents.recipes(event => {
     event.remove({output: 'minecraft:totem_of_undying'});
     event.remove({ id: 'anvilcraft:jewel_crafting/totem_of_undying' });
     // 禁用植物魔法「创造多媒体火花」合成配方
     event.remove({ output: 'botania:corporea_spark_creative' });
     event.remove({ id: 'botania:creative/terra_plate/creative_corporea_spark' });
     event.remove({ id: 'botania:creative/creative_corporea_spark_extreme' });
});

// 禁止非创造模式玩家放置/使用已存在的「创造多媒体火花」
(function () {
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var BANNED_ID = 'botania:corporea_spark_creative'

  function isBanned(stack) {
    if (stack == null) return false
    try {
      if (stack.isEmpty()) return false
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      return key != null && String(key) === BANNED_ID
    } catch (e) {
      return false
    }
  }

  function blockCreativeSpark(event) {
    var player = event.getEntity()
    if (!player || !player.level || player.level.isClientSide()) return
    if (player.isCreative()) return
    if (!isBanned(event.getItemStack())) return
    event.setCanceled(true)
    try { event.setCancellationResult($InteractionResult.FAIL) } catch (e) {}
    try {
      player.sendOverlayMessage($Component.literal('创造多媒体火花已被禁用').withColor(0xF87171))
    } catch (e2) {}
  }

  NativeEvents.onEvent($EventPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem', blockCreativeSpark)
  NativeEvents.onEvent($EventPriority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', blockCreativeSpark)
})()