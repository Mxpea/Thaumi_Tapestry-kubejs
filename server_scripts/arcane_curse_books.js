ServerEvents.recipes(event => {
  const thaum = event.recipes.thaumaturge

  thaum.arcane_workbench_shapeless(
    Item.of('minecraft:enchanted_book[minecraft:stored_enchantments={"minecraft:binding_curse":1}]'),
    ['minecraft:book', 'graveyard:corruption', 'minecraft:iron_chain', 'minecraft:iron_chain', 'minecraft:cobweb'],
    20,
    { 'thaumaturge:perditio': 2, 'thaumaturge:terra': 1 }
  ).id('kubejs:arcane_workbench/binding_curse_book')

  thaum.arcane_workbench_shapeless(
    Item.of('minecraft:enchanted_book[minecraft:stored_enchantments={"minecraft:vanishing_curse":1}]'),
    ['minecraft:book', 'graveyard:corruption', 'minecraft:ender_pearl', 'minecraft:ender_pearl', 'minecraft:phantom_membrane'],
    20,
    { 'thaumaturge:perditio': 2, 'thaumaturge:aer': 1 }
  ).id('kubejs:arcane_workbench/vanishing_curse_book')
})
