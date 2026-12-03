# Botania-Revived (NeoForge 26.1.2) KubeJS 完整使用教程

本教程基于 [`Velron-Devs/Botania-Revived`](https://github.com/Velron-Devs/Botania-Revived/tree/Neo/26.1.2) 仓库 `Neo/26.1.2` 分支的源码整理。仓库 `README.md` 目前仅简要提及 KubeJS 集成而未提供脚本示例，本文对照 [`velrondevs/botania/integration/kubejs`](https://github.com/Velron-Devs/Botania-Revived/tree/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs) 全部源码与 26.1.2 原生配方 JSON，覆盖当前版本支持的**全部 KubeJS 操作**。

---

## 一、核心机制与注意事项

1. **无需第三方附属**：Botania-Revived 已内置 KubeJS 插件（`BotaniaKubeJSPlugin`），装上 KubeJS 即可直接使用。
2. **不要用 `event.recipes.botania.*`**：该插件**没有**注册 KubeJS 的 `RecipeSchema`（未重写 `registerRecipeSchemas`），而是注册了独立的事件组 **`BotaniaEvents`**，包含两个事件：
   - **启动脚本**（`kubejs/startup_scripts/`）：`BotaniaEvents.registry(event => { ... })` —— 注册自定义符文
   - **服务端脚本**（`kubejs/server_scripts/`）：`BotaniaEvents.server(event => { ... })` —— 添加 7 种植物魔法机器配方
3. **删除配方与凝矿兰类配方**：`BotaniaEvents.server` 仅用于添加上述 7 种机器配方。如果需要**删除原版配方**，或添加**凝矿兰（`orechid`）、地狱凝矿兰（`orechid_ignem`）、海晶兰（`marimorphosis`）**配方，需要配合 KubeJS 原生的 `ServerEvents.recipes`（`event.remove` / `event.custom`）。
4. **命名空间不变**：虽然 Java 包名改成了 `velrondevs.botania`，但 Mod ID、物品 ID、配方类型 ID 仍然全部沿用 `botania:`。
5. **如何确认脚本已生效**：在游戏内执行 `/reload` 或启动服务端后，查看日志中是否出现：
   `[Botania] Added <数量> machine recipes from scripts`

---

## 二、Startup 脚本：注册自定义符文（`BotaniaEvents.registry`）

放置路径：`kubejs/startup_scripts/*.js`  
底层事件：`BotaniaEvents.RegisterRunes`（Mod 总线事件）

### 可用方法

| 方法 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `event.rune(id)` | `id`: 字符串或 `Identifier` | `Item`（失败时返回 `null`） | 注册一个新的植物魔法符文物品 |

- `id` 通过 `ID.kjs(id)` 解析：如果只写路径（如 `'rune_arcane'`），会自动归属到 `kubejs:rune_arcane`；也可以显式写完整命名空间（如 `'mypack:rune_void'`）。
- 通过 KubeJS 注册并加入 Botania 创造模式标签页的物品，会显示在 Botania 标签页的 **Misc** 分类中。

### 示例

```js
// kubejs/startup_scripts/botania_runes.js

BotaniaEvents.registry(event => {
  // 注册 kubejs:rune_arcane
  event.rune('rune_arcane')

  // 也可以显式指定命名空间
  event.rune('kubejs:rune_void')
})
```

> 提示：符文的贴图（`assets/<namespace>/textures/item/<name>.png`）、模型和本地化名称（`lang/zh_cn.json`）按常规 KubeJS / 资源包方式补充即可。

---

## 三、Server 脚本：添加机器配方（`BotaniaEvents.server`）

放置路径：`kubejs/server_scripts/*.js`  
底层事件：`BotaniaEvents.RegisterMachineRecipes`（NeoForge 事件总线）

### 3.1 通用方法与辅助工具

- **事件级辅助方法**：
  - `event.exists(id)`：检查指定配方 ID（经 `ID.kjs(id)` 解析）是否已存在，返回 `boolean`。
  - `event.getAdded()`：返回本次脚本中已添加的配方数量（`int`）。
- **配方构建器通用链式方法**：
  - `.id(id)`：所有 7 种配方构建器均继承自 `BotaniaKubeRecipe`，可显式指定配方 ID（例如 `.id('kubejs:botania/my_recipe')`）。若省略，系统会自动生成配方 ID。

---

### 3.2 全部 7 种机器配方详解

#### 1. 符文祭坛（`event.runicAltar`）

- **签名**：`event.runicAltar(output, inputs)`
- **链式方法**：
  - `.mana(int mana)` —— **必选**，魔力消耗（必须 `>= 0`）
  - `.returnRunes(boolean returnRunes)` —— 可选，默认 `true`（合成后是否返还参与合成的符文）
  - `.id(id)` —— 可选，自定义配方 ID

```js
event.runicAltar('2x kubejs:rune_arcane', [
  '#botania:mana_dusts',
  '#botania:manasteel_ingots',
  'minecraft:amethyst_shard',
  'botania:rune_mana'
])
  .mana(12000)
  .returnRunes(true)
  .id('kubejs:runic_altar/rune_arcane')
```

---

#### 2. 花药台（`event.petalApothecary`）

- **签名**：`event.petalApothecary(output, inputs)`
- **链式方法**：
  - `.reagent(reagent)` —— 可选，设置丢入完成合成的催化剂物品或标签（例如 `'#botania:seed_apothecary_reagent'` 或 `'minecraft:wheat_seeds'`）
  - `.id(id)` —— 可选，自定义配方 ID

```js
event.petalApothecary('botania:endoflame', [
  '#botania:petals/brown',
  '#botania:petals/brown',
  '#botania:petals/red',
  '#botania:petals/light_gray'
])
  .reagent('#botania:seed_apothecary_reagent')
  .id('kubejs:petal_apothecary/custom_endoflame')
```

---

#### 3. 魔力池灌注（`event.manaInfusion`）

- **签名**：`event.manaInfusion(output, input)`
- **链式方法**：
  - `.mana(int mana)` —— **必选**，魔力消耗
  - `.catalyst(catalyst)` —— 可选，魔力池下方放置的催化剂方块（支持方块 ID 或 `StateIngredient` 格式，如 `'botania:alchemy_catalyst'`、`'botania:conjuration_catalyst'`）
  - `.group(String group)` —— 可选，配方分组名
  - `.id(id)` —— 可选，自定义配方 ID

```js
// 普通魔力池灌注（无催化剂）
event.manaInfusion('minecraft:diamond', 'minecraft:coal_block')
  .mana(25000)
  .id('kubejs:mana_infusion/coal_block_to_diamond')

// 带炼金催化剂 + 分组
event.manaInfusion('2x minecraft:glowstone_dust', 'minecraft:redstone')
  .mana(1500)
  .catalyst('botania:alchemy_catalyst')
  .group('kubejs:dust_transmutation')
  .id('kubejs:mana_infusion/redstone_to_glowstone')
```

---

#### 4. 精灵交易（`event.elvenTrade`）

- **签名**：`event.elvenTrade(outputs, inputs)`
- **说明**：`outputs` 与 `inputs` 均支持传入数组（支持多输入、多输出）或单个物品。
- **链式方法**：
  - `.id(id)` —— 可选，自定义配方 ID

```js
event.elvenTrade(
  ['botania:dragonstone', '2x minecraft:amethyst_shard'],
  ['#botania:mana_diamond_gems', 'minecraft:quartz']
).id('kubejs:elven_trade/dragonstone_with_amethyst')
```

---

#### 5. 泰拉凝聚板（`event.terraPlate`）

- **签名**：`event.terraPlate(output, inputs)`
- **链式方法**：
  - `.mana(int mana)` —— **必选**，魔力消耗
  - `.id(id)` —— 可选，自定义配方 ID

```js
event.terraPlate('minecraft:nether_star', [
  'botania:terrasteel_ingot',
  'botania:gaia_ingot',
  'minecraft:wither_skeleton_skull'
])
  .mana(500000)
  .id('kubejs:terra_plate/nether_star')
```

---

#### 6. 植物酿造台（`event.brew`）

- **签名**：`event.brew(brew, inputs)`
- **说明**：`brew` 为已注册的植物魔法酿造效果 ID（例如 `'botania:absorption'`、`'botania:speed'`、`'botania:healing'` 等）。
- **链式方法**：
  - `.id(id)` —— 可选，自定义配方 ID

```js
event.brew('botania:absorption', [
  'minecraft:nether_wart',
  'minecraft:golden_carrot',
  'minecraft:honey_bottle'
]).id('kubejs:brew/custom_absorption')
```

---

#### 7. 白雏菊（`event.pureDaisy`）

- **签名**：`event.pureDaisy(input, output)`
- **注意参数顺序**：与其他配方不同，白雏菊是 **先 `input`（输入方块），后 `output`（输出方块）**！
- **链式方法**：
  - `.time(int time)` —— 可选，转化所需时间（单位：tick，必须 `>= 0`，默认使用 `PureDaisyRecipe.DEFAULT_TIME`）
  - `.id(id)` —— 可选，自定义配方 ID

```js
event.pureDaisy('minecraft:obsidian', 'minecraft:crying_obsidian')
  .time(200)
  .id('kubejs:pure_daisy/crying_obsidian')
```

---

## 四、`ServerEvents.recipes` 补充操作

### 4.1 删除植物魔法原版配方

使用 KubeJS 原生的 `ServerEvents.recipes` 即可按配方 ID、配方类型或输出物品删除：

```js
ServerEvents.recipes(event => {
  // 按配方 ID 删除单个配方
  event.remove({ id: 'botania:terra_plate/terrasteel_ingot' })

  // 按配方类型 + 输出删除
  event.remove({ type: 'botania:mana_infusion', output: 'botania:manasteel_ingot' })

  // 清空某类机器的全部配方（谨慎使用）
  // event.remove({ type: 'botania:orechid' })
})
```

### 4.2 添加凝矿兰、地狱凝矿兰与海晶兰配方

这 3 种配方类型已在 `BotaniaRecipeTypes` 中注册，但**未包含在 `BotaniaEvents.server` 中**，需要通过 `ServerEvents.recipes` 里的 `event.custom({...})` 添加。

26.1.2 版本中，它们的 JSON 结构如下（已对照仓库 `src/generated/resources/data/botania/recipe/` 验证）：

#### 1. 凝矿兰（`botania:orechid`）

```js
event.custom({
  type: 'botania:orechid',
  input: { type: 'block', block: 'minecraft:stone' },
  output: { type: 'block', block: 'minecraft:emerald_ore' },
  weight: 1200
}).id('kubejs:orechid/emerald_ore')
```

#### 2. 地狱凝矿兰（`botania:orechid_ignem`）

```js
event.custom({
  type: 'botania:orechid_ignem',
  input: { type: 'block', block: 'minecraft:netherrack' },
  output: { type: 'block', block: 'minecraft:ancient_debris' },
  weight: 148
}).id('kubejs:orechid_ignem/ancient_debris_custom')
```

#### 3. 海晶兰（`botania:marimorphosis`）

```js
event.custom({
  type: 'botania:marimorphosis',
  input: { type: 'tag', tag: 'botania:marimorphosis_convertable' },
  output: { type: 'block', block: 'botania:metamorphic_desert_stone' },
  weight: 1,
  biome_bonus: 11,
  biome_bonus_tag: 'botania:marimorphosis_desert_bonus'
}).id('kubejs:marimorphosis/desert_stone_custom')
```

---

## 五、全部 10 种配方类型 `event.custom()` 字段速查表（26.1.2 格式）

如果你更习惯全部统一用 `ServerEvents.recipes` + `event.custom({...})` 来写（便于与删除配方放在一起管理），26.1.2 遵循 MC 1.21+ 扁平格式（输入为字符串或 `#标签`，物品输出为 `{ id, count }`）：

| 配方类型 (`type`) | 输入字段 | 输出字段 | 关键附加字段 |
| --- | --- | --- | --- |
| `botania:mana_infusion` | `input` (字符串) | `output` (`{ id, count }`) | `mana` (整数), 可选 `catalyst` (`StateIngredient`) |
| `botania:petal_apothecary` | `ingredients` (字符串数组) | `output` (`{ id, count }`) | `reagent` (字符串/标签) |
| `botania:runic_altar` | `ingredients` (字符串数组) | `output` (`{ id, count }`) | `mana` (整数) |
| `botania:terra_plate` | `ingredients` (字符串数组) | **`result`** (`{ id, count }`) | `mana` (整数) — **注意字段名是 `result` 不是 `output`** |
| `botania:elven_trade` | `ingredients` (字符串数组) | `output` (`{ id }` 数组) | 无 |
| `botania:brew` | `ingredients` (字符串数组) | `brew` (酿造 ID 字符串) | 无 |
| `botania:pure_daisy` | `input` (`StateIngredient`) | `output` (`{ name }`) | 可选 `time` (整数) |
| `botania:orechid` | `input` (`StateIngredient`) | `output` (`StateIngredient`) | `weight` (整数) |
| `botania:orechid_ignem` | `input` (`StateIngredient`) | `output` (`StateIngredient`) | `weight` (整数) |
| `botania:marimorphosis` | `input` (`StateIngredient`) | `output` (`StateIngredient`) | `weight`, `biome_bonus`, `biome_bonus_tag` |

> `StateIngredient` 常用写法：`{ type: 'block', block: 'minecraft:stone' }` 或 `{ type: 'tag', tag: 'minecraft:logs' }`。

---

## 六、源码参考链接

- [BotaniaKubeJSPlugin.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs/BotaniaKubeJSPlugin.java)
- [BotaniaKubeEvents.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs/BotaniaKubeEvents.java)
- [BotaniaRegistryKubeEvent.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs/BotaniaRegistryKubeEvent.java)
- [BotaniaMachineRecipesKubeEvent.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs/BotaniaMachineRecipesKubeEvent.java)
- [BotaniaKubeRecipe.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs/BotaniaKubeRecipe.java)
- [BotaniaKubeJSIntegration.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/integration/kubejs/BotaniaKubeJSIntegration.java)
- [BotaniaRecipeTypes.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/registry/BotaniaRecipeTypes.java)
- [BotaniaEvents.java](https://github.com/Velron-Devs/Botania-Revived/blob/Neo/26.1.2/src/main/java/velrondevs/botania/event/BotaniaEvents.java)
