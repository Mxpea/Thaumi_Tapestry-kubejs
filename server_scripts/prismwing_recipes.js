ServerEvents.recipes(event => {
  const thaum = event.recipes.thaumaturge

  thaum.crucible('prismwing:first_shed_frost_scale', 'anvilcraft:sapphire', {
    'thaumaturge:gelum': 16,
    'thaumaturge:praecantatio': 8
  }).id('prismwing:first_shed_frost_scale')
    .research('prismwing:first_shed_scale')

  thaum.infusion('prismwing:frozenwing_aegis', 'prismwing:first_shed_frost_scale', [
    'anvilcraft:frost_metal_ingot', 'anvilcraft:frost_metal_ingot',
    'thaumaturge:crystal_aqua', 'thaumaturge:crystal_aer',
    'botania:dragonstone', 'twilightforest:alpha_yeti_fur', 'anvilcraft:lens', 'anvilcraft:lens'
  ], {
    'thaumaturge:gelum': 64,
    'thaumaturge:aer': 32,
    'thaumaturge:praecantatio': 32
  }).instability(4).id('prismwing:frozenwing_aegis')
    .research('prismwing:frozenwing_aegis')

  thaum.infusion('prismwing:prismwing_radiant_scale', 'prismwing:frozenwing_aegis', [
    'thaumaturge:primordial_pearl', 'thaumaturgetinker:ichorium', 'thaumaturgetinker:ichorium',
    'anvilcraft:frost_metal_block', 'anvilcraft:singularity_crystal', 'anvilcraft:singularity_crystal',
    'botania:gaia_ingot', 'thaumaturgetinker:sky_pearl'
  ], {
    'thaumaturge:lux': 128,
    'thaumaturge:gelum': 128,
    'thaumaturge:praecantatio': 128,
    'thaumaturge:alienis': 64,
    'thaumaturge:auram': 64
  }).instability(9).id('prismwing:prismwing_radiant_scale')
    .research('prismwing:prismwing_radiant_scale')

  thaum.infusion('prismwing:mirror_lake_ring', 'thaumaturge:ingot_thaumium', [
    'thaumaturge:crystal_ordo', 'thaumaturge:crystal_ordo', 'anvilcraft:lens', 'anvilcraft:lens',
    'enderscape:nebulite', 'enderscape:nebulite'
  ], {
    'thaumaturge:ordo': 48,
    'thaumaturge:lux': 32,
    'thaumaturge:alienis': 32
  }).instability(4).id('prismwing:mirror_lake_ring')
    .research('prismwing:mirror_lake_ring')

  thaum.infusion('prismwing:memory_crystal_pendant', 'botania:mana_diamond', [
    'thaumaturge:curio_knowledge', 'thaumaturge:curio_knowledge',
    'thaumaturge:curio_ancient', 'thaumaturge:curio_ancient', 'thaumaturge:ingot_void', 'thaumaturge:ingot_void'
  ], {
    'thaumaturge:cognitio': 64,
    'thaumaturge:praecantatio': 48,
    'thaumaturge:alienis': 32
  }).instability(6).id('prismwing:memory_crystal_pendant')
    .research('prismwing:memory_crystal_pendant')
})
