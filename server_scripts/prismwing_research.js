ThaumaturgeEvents.research(event => {
  const category = 'prismwing:hall_of_colors'
  const intro = 'prismwing:prismwing_intro'
  const firstShed = 'prismwing:first_shed_scale'
  const frostWing = 'prismwing:frozenwing_aegis'

  event.category(category)
    .style('thaumaturge:infusion')
    .background('prismwing:textures/gui/research/hall_of_colors.png')
    .overlay('prismwing:textures/gui/research/hall_of_colors_overlay.png')
    .itemIcon('prismwing:prismwing_radiant_scale')
    .index(35)
    .formula('thaumaturge:gelum', 2)
    .formula('thaumaturge:lux', 1)
    .noRequiredResearch()

  event.create(intro)
    .category(category)
    .title('research.prismwing.prismwing_intro')
    .position(0, 0)
    .icon('anvilcraft:sapphire')
    .stage(stage => {
      stage.text('research.prismwing.prismwing_intro.stage.0')
      stage.requireResearch('thaumaturge:scanned/aspect/thaumaturge/gelum')
      stage.requireResearch('thaumaturge:scanned/aspect/thaumaturge/lux')
    })
    .stage(stage => stage.text('research.prismwing.prismwing_intro.stage.1'))

  event.create(firstShed)
    .category(category)
    .title('research.prismwing.first_shed_scale')
    .position(2, 0)
    .parent(intro)
    .icon('prismwing:first_shed_frost_scale')
    .stage(stage => {
      stage.text('research.prismwing.first_shed_scale.stage.0')
      stage.obtain('anvilcraft:sapphire', 1)
      stage.obtain('thaumaturge:salis_mundus', 1)
    })
    .stage(stage => {
      stage.text('research.prismwing.first_shed_scale.stage.1')
      stage.recipe('prismwing:first_shed_frost_scale')
    })

  event.create('prismwing:mirror_lake_ring')
    .category(category)
    .title('research.prismwing.mirror_lake_ring')
    .position(4, -2)
    .parent(firstShed)
    .icon('prismwing:mirror_lake_ring')
    .stage(stage => {
      stage.text('research.prismwing.mirror_lake_ring.stage.0')
      stage.obtain('anvilcraft:lens', 1)
    })
    .stage(stage => {
      stage.text('research.prismwing.mirror_lake_ring.stage.1')
      stage.recipe('prismwing:mirror_lake_ring')
    })

  event.create('prismwing:memory_crystal_pendant')
    .category(category)
    .title('research.prismwing.memory_crystal_pendant')
    .position(4, 2)
    .parent(firstShed)
    .icon('prismwing:memory_crystal_pendant')
    .stage(stage => {
      stage.text('research.prismwing.memory_crystal_pendant.stage.0')
      stage.obtain('botania:mana_diamond', 1)
    })
    .stage(stage => {
      stage.text('research.prismwing.memory_crystal_pendant.stage.1')
      stage.recipe('prismwing:memory_crystal_pendant')
    })

  event.create(frostWing)
    .category(category)
    .title('research.prismwing.frozenwing_aegis')
    .position(4, 0)
    .parent(firstShed)
    .icon('prismwing:frozenwing_aegis')
    .stage(stage => {
      stage.text('research.prismwing.frozenwing_aegis.stage.0')
      stage.craft('prismwing:first_shed_frost_scale')
      stage.obtain('anvilcraft:frost_metal_ingot', 1)
    })
    .stage(stage => {
      stage.text('research.prismwing.frozenwing_aegis.stage.1')
      stage.recipe('prismwing:frozenwing_aegis')
    })

  event.create('prismwing:prismwing_radiant_scale')
    .category(category)
    .title('research.prismwing.prismwing_radiant_scale')
    .position(6, 0)
    .parent(frostWing)
    .icon('prismwing:prismwing_radiant_scale')
    .stage(stage => {
      stage.text('research.prismwing.prismwing_radiant_scale.stage.0')
      stage.craft('prismwing:frozenwing_aegis')
      stage.requireResearch('thaumaturge:m_endoftheworld')
    })
    .stage(stage => {
      stage.text('research.prismwing.prismwing_radiant_scale.stage.1')
      stage.recipe('prismwing:prismwing_radiant_scale')
    })
})
