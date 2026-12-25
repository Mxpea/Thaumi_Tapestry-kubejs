// D&D 主题饰品（tt:）— LootJS 26.1.2-neoforge-4.0.0 宝箱独立附加池
// 注意：LootJS 4.0.0 (MC 26.1.2) 中避免使用 Item.of(...)，改为直接传入注册表 Item 实例；概率条件直接传入纯数字。
(function () {
  var Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var Items = Java.loadClass('net.minecraft.world.item.Items')

  var ENTRIES = [
    {
      key: 'portent_die',
      item: 'tt:portent_die',
      chance: 0.00875, // 原 0.07 的 1/8
      tables: [
        'minecraft:chests/simple_dungeon',
        'minecraft:chests/desert_pyramid',
        'minecraft:chests/ruined_portal',
        'thaumaturge:chests/treasure_common',
        'twilightforest:chests/hill_1'
      ]
    },
    {
      key: 'concentration_amulet',
      item: 'tt:concentration_amulet',
      chance: 0.00625, // 原 0.05 的 1/8
      tables: [
        'minecraft:chests/stronghold_library',
        'minecraft:chests/woodland_mansion',
        'minecraft:chests/ancient_city',
        'thaumaturge:chests/treasure_rare',
        'thaumaturge:chests/treasure_library',
        'twilightforest:chests/tower_library',
        'twilightforest:chests/aurora_cache'
      ]
    },
    {
      key: 'wild_magic_ring',
      item: 'tt:wild_magic_ring',
      chance: 0.00625, // 原 0.05 的 1/8
      tables: [
        'minecraft:chests/ruined_portal',
        'minecraft:chests/nether_bridge',
        'minecraft:chests/stronghold_corridor',
        'thaumaturge:chests/treasure_uncommon',
        'twilightforest:chests/hill_3',
        'twilightforest:chests/tower_room'
      ]
    },
    {
      key: 'vicious_mockery_plume',
      item: 'tt:vicious_mockery_plume',
      chance: 0.01, // 原 0.08 的 1/8
      tables: [
        'minecraft:chests/pillager_outpost',
        'minecraft:chests/woodland_mansion',
        'minecraft:chests/simple_dungeon',
        'minecraft:chests/abandoned_mineshaft',
        'twilightforest:chests/hedge_cloth'
      ]
    },
    {
      key: 'immovable_buckle',
      item: 'tt:immovable_buckle',
      chance: 0.00875, // 原 0.07 的 1/8
      tables: [
        'minecraft:chests/abandoned_mineshaft',
        'minecraft:chests/jungle_temple',
        'minecraft:chests/simple_dungeon',
        'minecraft:chests/stronghold_corridor',
        'twilightforest:chests/stronghold_cache'
      ]
    },
    {
      key: 'gilded_treasure_bangle',
      item: 'tt:gilded_treasure_bangle',
      chance: 0.0075, // 原 0.06 的 1/8
      tables: [
        'minecraft:chests/buried_treasure',
        'minecraft:chests/shipwreck_treasure',
        'minecraft:chests/desert_pyramid',
        'minecraft:chests/bastion_treasure',
        'graveyard:chests/crypt_loot',
        'graveyard:chests/great_crypt_loot',
        'thaumaturge:chests/treasure_uncommon'
      ]
    }
  ]

  function addBonusPool(event, tableId, poolName, item, chance) {
    var tid = Identifier.parse(tableId)
    if (!event.hasLootTable(tid)) {
      console.warn('[tt_dnd] 跳过不存在的战利品表: ' + tableId)
      return false
    }
    event.getLootTable(tid).createPool(pool => {
      pool.name(poolName)
      pool.when(c => {
        c.randomChance(chance)
      })
      pool.addEntry(LootEntry.of(item))
    })
    return true
  }

  LootJS.lootTables(event => {
    var injected = 0
    var i
    var j
    var entry
    var item
    var tableId
    var poolName
    for (i = 0; i < ENTRIES.length; i++) {
      entry = ENTRIES[i]
      item = BuiltInRegistries.ITEM.getValue(Identifier.parse(entry.item))
      if (item == null || item === Items.AIR) {
        console.error('[tt_dnd] 战利品注入找不到物品: ' + entry.item)
        continue
      }
      for (j = 0; j < entry.tables.length; j++) {
        tableId = entry.tables[j]
        poolName = 'tt_dnd_' + entry.key + '_' + j
        try {
          if (addBonusPool(event, tableId, poolName, item, entry.chance)) {
            injected++
          }
        } catch (e) {
          console.error('[tt_dnd] 注入战利品表失败 ' + tableId + ' (' + entry.item + '): ' + e)
        }
      }
    }
    console.info('[tt_dnd] LootJS 已注入 ' + injected + ' 个独立宝箱附加池')
  })
})()
