const prismwingProgressCrystal = 'prismwing:enchant_progress_crystal'
const prismwingProgressStar = 'prismwing:enchant_progress_star'

StartupEvents.registry('item', event => {
  event.create(prismwingProgressCrystal)
    .rarity('uncommon').maxStackSize(64)
    .texture('prismwing:item/enchant_progress_crystal')

  event.create(prismwingProgressStar)
    .rarity('epic').maxStackSize(64)
    .texture('prismwing:item/enchant_progress_star')
})

StartupEvents.registry('creative_mode_tab', event => {
  event.create('prismwing:enchant_progress')
    .translationKey('itemGroup.prismwing.enchant_progress')
    .icon(() => prismwingProgressStar)
    .content(() => [prismwingProgressCrystal, prismwingProgressStar])
})
