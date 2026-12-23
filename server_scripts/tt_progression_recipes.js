// 秘术织锦 — 主线六幕进度软锁配方魔改
// 放置路径：kubejs/server_scripts/tt_progression_recipes.js
// 依赖标签：tt_progression_tags.js（#tt:act2_weave_catalyst / #tt:act3_void_catalyst / #tt:act4_celestial_catalyst）
// 原则：前期自动化与中阶日常玩法全放开，仅在跨幕质变节点与星界入口处进行配方耦合。

// ===========================================================================
// 1a & 1b. 铁砧工艺（AnvilCraft）浮霜 / 余烬金属（全部 16 个 time_warp 变体）
// 说明：AnvilCraftKubeJS 的 time_warp schema 对空 heat_data[] 校验有 bug，
// 直接用 event.custom 会报错；改用 ServerEvents.generateData('after_mods')
// 以原生数据包 JSON 原地覆盖原版配方，绕过该 schema 校验且零报错。
// ===========================================================================
ServerEvents.generateData('after_mods', event => {
  // 浮霜金属锭（4 变体）
  const frostIngotVariants = [
    { suffix: '0', extra: null, outCount: 1 },
    { suffix: '1', extra: { items: '#c:ingots/iron' }, outCount: 2 },
    { suffix: '2', extra: { items: '#c:ingots/silver' }, outCount: 4 },
    { suffix: '3', extra: { items: '#c:ingots/titanium' }, outCount: 8 }
  ]
  frostIngotVariants.forEach(v => {
    const ingredients = [
      { count: 3, items: 'anvilcraft:royal_steel_ingot' },
      { items: '#tt:act2_weave_catalyst' }
    ]
    if (v.extra) ingredients.push(v.extra)
    event.json(`anvilcraft:recipe/time_warp/frost_metal_ingot_${v.suffix}`, {
      type: 'anvilcraft:time_warp',
      consume: 1000,
      fluid: 'minecraft:powder_snow',
      ingredients: ingredients,
      results: [{ count: v.outCount, id: 'anvilcraft:frost_metal_ingot' }]
    })
  })

  // 浮霜金属块（4 变体，批量享 4 个催化剂折扣）
  const frostBlockVariants = [
    { suffix: '0', extra: null, outCount: 1 },
    { suffix: '1', extra: { items: '#c:storage_blocks/iron' }, outCount: 2 },
    { suffix: '2', extra: { items: '#c:storage_blocks/silver' }, outCount: 4 },
    { suffix: '3', extra: { items: '#c:storage_blocks/titanium' }, outCount: 8 }
  ]
  frostBlockVariants.forEach(v => {
    const ingredients = [
      { count: 3, items: 'anvilcraft:royal_steel_block' },
      { count: 4, items: '#tt:act2_weave_catalyst' }
    ]
    if (v.extra) ingredients.push(v.extra)
    event.json(`anvilcraft:recipe/time_warp/frost_metal_block_${v.suffix}`, {
      type: 'anvilcraft:time_warp',
      consume: 9000,
      fluid: 'minecraft:powder_snow',
      ingredients: ingredients,
      results: [{ count: v.outCount, id: 'anvilcraft:frost_metal_block' }]
    })
  })

  // 余烬金属锭 & 块（8 变体）
  const emberCounts = [
    { suffix: '0', shardCount: 0, outCount: 3 },
    { suffix: '1', shardCount: 1, outCount: 4 },
    { suffix: '2', shardCount: 2, outCount: 5 },
    { suffix: '3', shardCount: 3, outCount: 6 }
  ]
  emberCounts.forEach(v => {
    const ingotIngredients = [
      { items: '#anvilcraft:netherite_block' },
      { items: '#tt:act2_weave_catalyst' }
    ]
    if (v.shardCount > 0) {
      ingotIngredients.push({ count: v.shardCount, items: 'anvilcraft:earth_core_shard' })
    }
    event.json(`anvilcraft:recipe/time_warp/ember_metal_ingot_${v.suffix}`, {
      type: 'anvilcraft:time_warp',
      consume: 1000,
      fluid: 'anvilcraft:oil',
      ignited: true,
      ingredients: ingotIngredients,
      results: [{ count: v.outCount, id: 'anvilcraft:ember_metal_ingot' }]
    })

    const blockIngredients = [
      { count: 9, items: '#anvilcraft:netherite_block' },
      { count: 4, items: '#tt:act2_weave_catalyst' }
    ]
    if (v.shardCount > 0) {
      blockIngredients.push({ count: v.shardCount, items: '#c:storage_blocks/earth_core_shard' })
    }
    event.json(`anvilcraft:recipe/time_warp/ember_metal_block_${v.suffix}`, {
      type: 'anvilcraft:time_warp',
      consume: 9000,
      fluid: 'anvilcraft:oil',
      ignited: true,
      ingredients: blockIngredients,
      results: [{ count: v.outCount, id: 'anvilcraft:ember_metal_block' }]
    })
  })
})

ServerEvents.recipes(event => {
  // =========================================================================
  // 1c & 1d. 铁砧工艺（AnvilCraft）中后期质变节点
  // =========================================================================

  // 1c. 稳定中子锭（卡在第 3 幕后：深暗虚空 Boss 核心）
  event.remove({ id: 'anvilcraft:stable_neutronium_ingot' })
  event.shapeless('anvilcraft:stable_neutronium_ingot', [
    'anvilcraft:neutronium_ingot',
    'anvilcraft:levitation_powder',
    '#tt:act3_void_catalyst'
  ]).id('tt:progression/stable_neutronium_ingot')

  // 1d. 多相超限物（卡在第 4 幕后：Upfall/星界终局核心，直连超限铁砧与终局超限工具）
  event.remove({ id: 'anvilcraft:multiphase_transcendium' })
  event.shaped('anvilcraft:multiphase_transcendium', [
    'NCN',
    'NMN',
    'NNN'
  ], {
    N: '#c:nuggets/transcendium',
    M: 'anvilcraft:multiphase_matter',
    C: '#tt:act4_celestial_catalyst'
  }).id('tt:progression/multiphase_transcendium')

  // =========================================================================
  // 2. 植物魔法（Botania Revived）
  //    放开：产能/功能花、魔力钢、泰拉钢
  //    软锁：自然水晶（第2幕后）、盖亚水晶（第3幕后）、盖亚魂锭（第4幕后）
  // =========================================================================

  // 2a. 自然水晶（开启亚尔夫海姆精灵门）
  event.remove({ id: 'botania:natura_pylon' })
  event.shaped('botania:natura_pylon', [
    ' T ',
    'TPT',
    ' C '
  ], {
    T: '#botania:terrasteel_nuggets',
    P: 'botania:mana_pylon',
    C: '#tt:act2_weave_catalyst'
  }).id('tt:progression/natura_pylon')

  // 2b. 盖亚水晶（召唤盖亚守护者一阶）
  event.remove({ id: 'botania:gaia_pylon' })
  event.shaped('botania:gaia_pylon', [
    ' D ',
    'EPE',
    ' C '
  ], {
    D: 'botania:pixie_dust',
    E: '#botania:elementium_ingots',
    P: 'botania:mana_pylon',
    C: '#tt:act3_void_catalyst'
  }).id('tt:progression/gaia_pylon')

  // 2c. 盖亚魂锭（召唤盖亚守护者二阶 / 命运骰子）
  event.remove({ id: 'botania:gaia_ingot' })
  event.shaped('botania:gaia_ingot', [
    ' S ',
    'SIS',
    ' C '
  ], {
    S: 'botania:life_essence',
    I: '#botania:terrasteel_ingots',
    C: '#tt:act4_celestial_catalyst'
  }).id('tt:progression/gaia_ingot')

  // =========================================================================
  // 3. 神秘时代 & 神秘工匠（Thaumaturge & Thaumaturge Tinkers）
  //    放开：魔导手册、坩埚、神秘锭、注魔祭坛、虚空锭
  //    软锁：邪术之眼（第3幕后）、神圣灵液（第4幕后）
  // =========================================================================

  try {
    // 3a. 邪术之眼（原版配方 ID: thaumaturge:infusion/eldritch_eye）
    event.remove({ id: 'thaumaturge:infusion/eldritch_eye' })
    event.custom({
      type: 'thaumaturge:infusion',
      catalyst: 'minecraft:ender_eye',
      components: [
        'thaumaturge:void_seed',
        '#c:ingots/gold',
        '#tt:act3_void_catalyst',
        'enderscape:nebulite'
      ],
      aspects: [
        { aspect: 'thaumaturge:alienis', amount: 64 },
        { aspect: 'thaumaturge:vacuos', amount: 16 },
        { aspect: 'thaumaturge:tenebrae', amount: 16 },
        { aspect: 'thaumaturge:motus', amount: 16 }
      ],
      instability: 5,
      research: { entry: 'thaumaturge:oculus' },
      result: { id: 'thaumaturge:eldritch_eye' }
    }).id('tt:progression/eldritch_eye')

    // 3b. 神圣灵液（原版配方 ID: thaumaturgetinker:ichor，保留 kami_enabled 条件与 8 个产出）
    event.remove({ id: 'thaumaturgetinker:ichor' })
    event.custom({
      type: 'thaumaturge:infusion',
      catalyst: 'minecraft:nether_star',
      components: [
        'minecraft:diamond',
        'thaumaturgetinker:ender_shard',
        'minecraft:ender_eye',
        'thaumaturgetinker:nether_shard',
        '#tt:act4_celestial_catalyst',
        'botania:life_essence'
      ],
      aspects: [
        { aspect: 'thaumaturge:humanus', amount: 32 },
        { aspect: 'thaumaturge:lux', amount: 32 },
        { aspect: 'thaumaturge:spiritus', amount: 64 }
      ],
      instability: 7,
      research: { entry: 'thaumaturgetinker:ichor' },
      result: { id: 'thaumaturgetinker:ichor', count: 8 },
      'neoforge:conditions': [
        { type: 'thaumaturgetinker:kami_enabled' }
      ]
    }).id('tt:progression/ichor')
  } catch (error) {
    console.error('[tt_progression] 神秘时代/神秘工匠软锁配方注册失败: ' + error)
  }

  // =========================================================================
  // 4. 星界维度（Astral Dimension）
  //    堵住原版“萤石粉+铁锭”即可偷渡进星界的漏洞；同时串联第 3 幕双线（深暗虚空核心 + 末影之景星云宝石）
  // =========================================================================

  event.remove({ id: 'astral_dimension:dustandsteelrecipe' })
  event.shaped('astral_dimension:astral_dimension', [
    ' G ',
    'VFN',
    ' G '
  ], {
    G: 'minecraft:glowstone_dust',
    V: '#tt:act3_void_catalyst',
    F: 'minecraft:flint_and_steel',
    N: 'enderscape:nebulite'
  }).id('tt:progression/astral_dimension_igniter')
})