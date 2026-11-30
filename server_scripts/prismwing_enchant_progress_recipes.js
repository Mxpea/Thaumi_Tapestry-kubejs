ServerEvents.recipes(event => {
  const thaum = event.recipes.thaumaturge
  const crystal = 'prismwing:enchant_progress_crystal'
  const star = 'prismwing:enchant_progress_star'

  thaum.arcane_workbench_shaped(crystal, ['GEG', 'SMS', 'GPG'], {
    M: 'minecraft:emerald',
    G: 'minecraft:gold_nugget',
    S: 'thaumaturge:salis_mundus',
    E: 'minecraft:experience_bottle',
    P: 'botania:mana_powder'
  }, 25, {
    'thaumaturge:ordo': 1,
    'thaumaturge:aqua': 1
  }).id(crystal)

  thaum.infusion(star, crystal, [
    crystal, 'enderscape:nebulite', 'enderscape:nebulite',
    'thaumaturge:ingot_thaumium', 'thaumaturge:ingot_thaumium'
  ], {
    'thaumaturge:praecantatio': 32,
    'thaumaturge:cognitio': 16,
    'thaumaturge:ordo': 16
  }).instability(3).id(star)
})
