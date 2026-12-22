// Visit the wiki for more info - https://kubejs.com/
console.info('Hello, World! (Loaded server example script)')

ServerEvents.recipes(event => {
     event.remove({output: 'minecraft:totem_of_undying'});
     event.remove({ id: 'anvilcraft:jewel_crafting/totem_of_undying' });
})