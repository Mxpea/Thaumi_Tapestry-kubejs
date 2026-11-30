const $PrismwingProgressPermission = Java.loadClass('net.minecraft.server.permissions.LevelBasedPermissionSet')
const $PrismwingProgressStack = Java.loadClass('net.minecraft.world.item.ItemStack')

function prismwingUseEnchantProgress(event, points) {
  if (String(event.getHand()) !== 'MAIN_HAND') return

  const player = event.getPlayer()
  const level = player.level
  if (level.isClientSide()) return

  const offhand = player.getOffhandItem()
  if (offhand.isEmpty()) return

  const consumable = event.getItem()
  const cooldowns = player.getCooldowns()
  if (cooldowns.isOnCooldown(consumable)) return

  const before = offhand.copy()
  const commands = level.getServer().getCommands()
  // Only these fixed commands get a temporary permission override; @s is the user.
  const source = player.createCommandSourceStack()
    .withPermission($PrismwingProgressPermission.GAMEMASTER)
    .withSuppressedOutput()
  let applied = false
  commands.performPrefixedCommand(source.withCallback((success, result) => {
    applied = success && result > 0
  }), 'penchant add_progress entity @s weapon.offhand ' + points)

  // Penchant can return 1 even when no enchantment's progress changed.
  if (!applied) return
  const after = player.getOffhandItem()
  // NeoForge also accepts ItemStackTemplate here, so select the stack overload explicitly.
  if ($PrismwingProgressStack['isSameItemSameComponents(net.minecraft.world.item.ItemStack,net.minecraft.world.item.ItemStack)'](before, after)) return

  cooldowns['addCooldown(net.minecraft.world.item.ItemStack,int)'](consumable, 5)
  if (!player.isCreative()) consumable.shrink(1)
  commands.performPrefixedCommand(source, 'playsound minecraft:entity.experience_orb.pickup player @s')
}

ItemEvents.rightClicked('prismwing:enchant_progress_crystal', event => prismwingUseEnchantProgress(event, 25))
ItemEvents.rightClicked('prismwing:enchant_progress_star', event => prismwingUseEnchantProgress(event, 100))
