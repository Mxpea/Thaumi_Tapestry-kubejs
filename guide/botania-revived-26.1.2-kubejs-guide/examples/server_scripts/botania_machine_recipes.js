// 放置路径: kubejs/server_scripts/botania_machine_recipes.js
// 适用版本: Minecraft 26.1.2 / NeoForge + Botania-Revived + KubeJS
// 功能: 演示 BotaniaEvents.server 支持的全部 7 种机器配方与辅助方法

BotaniaEvents.server(event => {
  // 1. 符文祭坛 (Runic Altar)
  // 必选: .mana(int >= 0) | 可选: .returnRunes(boolean, 默认 true), .id(id)
  event.runicAltar('2x kubejs:rune_arcane', [
    '#botania:mana_dusts',
    '#botania:manasteel_ingots',
    'minecraft:amethyst_shard',
    'botania:rune_mana'
  ])
    .mana(12000)
    .returnRunes(true)
    .id('kubejs:runic_altar/rune_arcane')

  // 2. 花药台 (Petal Apothecary)
  // 可选: .reagent(ingredient), .id(id)
  event.petalApothecary('botania:endoflame', [
    '#botania:petals/brown',
    '#botania:petals/brown',
    '#botania:petals/red',
    '#botania:petals/light_gray'
  ])
    .reagent('#botania:seed_apothecary_reagent')
    .id('kubejs:petal_apothecary/custom_endoflame')

  // 3. 魔力池灌注 (Mana Infusion)
  // 必选: .mana(int) | 可选: .catalyst(stateIngredient), .group(string), .id(id)
  event.manaInfusion('minecraft:diamond', 'minecraft:coal_block')
    .mana(25000)
    .id('kubejs:mana_infusion/coal_block_to_diamond')

  event.manaInfusion('2x minecraft:glowstone_dust', 'minecraft:redstone')
    .mana(1500)
    .catalyst('botania:alchemy_catalyst')
    .group('kubejs:dust_transmutation')
    .id('kubejs:mana_infusion/redstone_to_glowstone')

  // 4. 精灵交易 (Elven Trade)
  // 可选: .id(id)
  event.elvenTrade(
    ['botania:dragonstone', '2x minecraft:amethyst_shard'],
    ['#botania:mana_diamond_gems', 'minecraft:quartz']
  ).id('kubejs:elven_trade/dragonstone_with_amethyst')

  // 5. 泰拉凝聚板 (Terrestrial Agglomeration Plate)
  // 必选: .mana(int) | 可选: .id(id)
  event.terraPlate('minecraft:nether_star', [
    'botania:terrasteel_ingot',
    'botania:gaia_ingot',
    'minecraft:wither_skeleton_skull'
  ])
    .mana(500000)
    .id('kubejs:terra_plate/nether_star')

  // 6. 植物酿造台 (Botanical Brewery)
  // 可选: .id(id)
  event.brew('botania:absorption', [
    'minecraft:nether_wart',
    'minecraft:golden_carrot',
    'minecraft:honey_bottle'
  ]).id('kubejs:brew/custom_absorption')

  // 7. 白雏菊 (Pure Daisy) —— 注意参数顺序为 (input, output)
  // 可选: .time(int >= 0), .id(id)
  event.pureDaisy('minecraft:obsidian', 'minecraft:crying_obsidian')
    .time(200)
    .id('kubejs:pure_daisy/crying_obsidian')

  // 辅助方法演示: 检查配方 ID 是否存在
  if (!event.exists('kubejs:mana_infusion/optional_pearl')) {
    event.manaInfusion('botania:mana_pearl', 'minecraft:ender_pearl')
      .mana(6000)
      .id('kubejs:mana_infusion/optional_pearl')
  }

  console.info(`[Botania KubeJS] 当前已通过脚本排队添加 ${event.getAdded()} 条机器配方`)
})
