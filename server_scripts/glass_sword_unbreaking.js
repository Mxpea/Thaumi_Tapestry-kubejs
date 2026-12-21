(function () {
  const items = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').ITEM
  const registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const enchantments = Java.loadClass('net.minecraft.world.item.enchantment.Enchantments')
  const helper = Java.loadClass('net.minecraft.world.item.enchantment.EnchantmentHelper')
  const MutableEnchantments = Java.loadClass('net.minecraft.world.item.enchantment.ItemEnchantments$Mutable')

  function downgrade(stack, level) {
    if (stack.isEmpty() || String(items.getKey(stack.getItem())) !== 'twilightforest:glass_sword') return

    const unbreaking = level.registryAccess().lookupOrThrow(registries.ENCHANTMENT).getOrThrow(enchantments.UNBREAKING)
    const current = helper.getEnchantmentsForCrafting(stack)
    if (current.getLevel(unbreaking) < 5) return

    const updated = new MutableEnchantments(current)
    updated.set(unbreaking, 4)
    helper.setEnchantments(stack, updated.toImmutable())
  }

  PlayerEvents.tick(event => {
    const player = event.getPlayer()
    if (player.tickCount % 20 !== 0) return
    const level = player.level
    if (level.isClientSide()) return
    downgrade(player.getMainHandItem(), level)
    downgrade(player.getOffhandItem(), level)
  })
})()
