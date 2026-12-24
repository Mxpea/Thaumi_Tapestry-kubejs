// 三阶主线毕业武器《霜虹巨弓》— 高难度纯魔法合成配方（全部 ID 已从对应 mod jar 与 prismwing_recipes.js 核验）
// 注：奥术工作台 PRIMAL_ASPECTS_CODEC 仅接受六大基础要素水晶，因此 I 阶以水/风/火/秩序基础水晶代替复合要素。
(function () {
  ServerEvents.recipes(function (event) {
    var thaum = event.recipes.thaumaturge

    // I 阶：霜虹雏弓（高阶奥术工作台，100 vis，对齐 Prism 一/二阶门槛并提前引入龙石与虚空锭）
    thaum.arcane_workbench_shaped('prismwing:frost_rainbow_bow_t1', [
      'FLF',
      'DBD',
      'TVT'
    ], {
      B: 'minecraft:bow',
      F: 'anvilcraft:frost_metal_ingot',
      L: 'anvilcraft:lens',
      D: 'botania:dragonstone',
      T: 'thaumaturge:ingot_thaumium',
      V: 'thaumaturge:ingot_void'
    }, 100, {
      'thaumaturge:aqua': 5,
      'thaumaturge:aer': 5,
      'thaumaturge:ignis': 3,
      'thaumaturge:ordo': 5
    }).id('prismwing:frost_rainbow_bow_t1')

    // II 阶：霜虹长弓（高阶注魔祭坛，16 件对称台座，不稳定度 8）
    thaum.infusion('prismwing:frost_rainbow_bow_t2', 'prismwing:frost_rainbow_bow_t1', [
      'anvilcraft:frost_metal_block', 'anvilcraft:frost_metal_block',
      'anvilcraft:lens', 'anvilcraft:lens',
      'twilightforest:alpha_yeti_fur', 'twilightforest:alpha_yeti_fur',
      'botania:terrasteel_ingot', 'botania:terrasteel_ingot',
      'thaumaturge:ingot_void', 'thaumaturge:ingot_void',
      'minecraft:dragon_breath', 'minecraft:dragon_breath',
      'enderscape:nebulite', 'enderscape:nebulite',
      'upfall:nimbusite_ingot',
      'upfall:mistglow_crystal'
    ], {
      'thaumaturge:gelum': 96,
      'thaumaturge:lux': 80,
      'thaumaturge:praecantatio': 80,
      'thaumaturge:alienis': 48,
      'thaumaturge:aer': 48,
      'thaumaturge:vitreus': 32
    }).instability(8).id('prismwing:frost_rainbow_bow_t2')

    // III 阶：霜虹巨弓（终局注魔祭坛，16 件台座，不稳定度 11；以 macabre:dead_god_egg 作为最终材料）
    thaum.infusion('prismwing:frost_rainbow_bow_t3', 'prismwing:frost_rainbow_bow_t2', [
      'macabre:dead_god_egg',
      'thaumaturge:primordial_pearl',
      'thaumaturgetinker:ichorium', 'thaumaturgetinker:ichorium',
      'thaumaturgetinker:sky_pearl', 'thaumaturgetinker:sky_pearl',
      'anvilcraft:frost_metal_block', 'anvilcraft:frost_metal_block',
      'anvilcraft:singularity_crystal', 'anvilcraft:singularity_crystal',
      'botania:gaia_ingot', 'botania:gaia_ingot',
      'botania:rune_winter',
      'minecraft:dragon_head',
      'upfall:levitite_ingot',
      'upfall:fold_heart'
    ], {
      'thaumaturge:gelum': 192,
      'thaumaturge:lux': 192,
      'thaumaturge:praecantatio': 160,
      'thaumaturge:alienis': 128,
      'thaumaturge:ordo': 96,
      'thaumaturge:auram': 64
    }).instability(11).id('prismwing:frost_rainbow_bow_t3')
  })
})()
