// 放置路径: kubejs/server_scripts/botania_custom_and_remove.js
// 适用版本: Minecraft 26.1.2 / NeoForge + Botania-Revived + KubeJS
// 功能: 删除原版植物魔法配方，以及用 event.custom 添加凝矿兰/地狱凝矿兰/海晶兰配方

ServerEvents.recipes(event => {
  // === 1. 删除配方示例（按需取消注释） ===
  // 按配方 ID 删除
  // event.remove({ id: 'botania:terra_plate/terrasteel_ingot' })

  // 按配方类型 + 输出删除
  // event.remove({ type: 'botania:mana_infusion', output: 'botania:manasteel_ingot' })

  // === 2. 凝矿兰 (botania:orechid) ===
  event.custom({
    type: 'botania:orechid',
    input: { type: 'block', block: 'minecraft:stone' },
    output: { type: 'block', block: 'minecraft:emerald_ore' },
    weight: 1200
  }).id('kubejs:orechid/emerald_ore')

  // === 3. 地狱凝矿兰 (botania:orechid_ignem) ===
  event.custom({
    type: 'botania:orechid_ignem',
    input: { type: 'block', block: 'minecraft:netherrack' },
    output: { type: 'block', block: 'minecraft:ancient_debris' },
    weight: 148
  }).id('kubejs:orechid_ignem/ancient_debris_custom')

  // === 4. 海晶兰 (botania:marimorphosis) ===
  event.custom({
    type: 'botania:marimorphosis',
    input: { type: 'tag', tag: 'botania:marimorphosis_convertable' },
    output: { type: 'block', block: 'botania:metamorphic_desert_stone' },
    weight: 1,
    biome_bonus: 11,
    biome_bonus_tag: 'botania:marimorphosis_desert_bonus'
  }).id('kubejs:marimorphosis/desert_stone_custom')
})
