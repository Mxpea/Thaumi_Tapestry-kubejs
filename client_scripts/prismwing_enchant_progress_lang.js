const $PrismwingProgressText = Java.loadClass('net.minecraft.network.chat.Component')

ClientEvents.lang('zh_cn', event => {
  event.add('itemGroup.prismwing.enchant_progress', '附魔进度')
  event.add('item.prismwing.enchant_progress_crystal', '附魔进度微晶')
  event.add('item.prismwing.enchant_progress_star', '附魔进度巨星')
  event.add('tooltip.prismwing.enchant_progress_crystal.use', '右键使用：为副手物品的附魔增加 25 点进度')
  event.add('tooltip.prismwing.enchant_progress_star.use', '右键使用：为副手物品的附魔增加 100 点进度')
  event.add('tooltip.prismwing.enchant_progress.no_change', '副手为空或附魔进度未变化时不会消耗')
})

ClientEvents.lang('en_us', event => {
  event.add('itemGroup.prismwing.enchant_progress', 'Enchantment Progress')
  event.add('item.prismwing.enchant_progress_crystal', 'Enchantment Progress Crystal')
  event.add('item.prismwing.enchant_progress_star', 'Enchantment Progress Star')
  event.add('tooltip.prismwing.enchant_progress_crystal.use', 'Right-click to add 25 enchantment progress to the off-hand item.')
  event.add('tooltip.prismwing.enchant_progress_star.use', 'Right-click to add 100 enchantment progress to the off-hand item.')
  event.add('tooltip.prismwing.enchant_progress.no_change', 'Not consumed if the off hand is empty or progress does not change.')
})

ItemEvents.modifyTooltips(event => {
  const noChange = $PrismwingProgressText.translatable('tooltip.prismwing.enchant_progress.no_change')
  event.add('prismwing:enchant_progress_crystal', [
    $PrismwingProgressText.translatable('tooltip.prismwing.enchant_progress_crystal.use'), noChange
  ])
  event.add('prismwing:enchant_progress_star', [
    $PrismwingProgressText.translatable('tooltip.prismwing.enchant_progress_star.use'), noChange
  ])
})
