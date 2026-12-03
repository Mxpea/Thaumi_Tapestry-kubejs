---
navigation:
  title: "浮空石"
  icon: upfall:levitite_ingot
  parent: materials/index.md
  position: 30
item_ids:
  - upfall:levitite_shard
  - upfall:levitite_ingot
  - upfall:levitite_block
  - upfall:levitite_upgrade_smithing_template
  - upfall:levitite_sword
  - upfall:levitite_pickaxe
  - upfall:levitite_axe
  - upfall:levitite_shovel
  - upfall:levitite_hoe
  - upfall:levitite_helmet
  - upfall:levitite_chestplate
  - upfall:levitite_leggings
  - upfall:levitite_boots
---

# 浮空石

浮空石是Upfall中最稀有的金属，是一种散发着微弱荧光的紫色合金。它的护甲能让你跳跃两次、滑翔并完全免疫掉落伤害。

![穿着浮空石护甲的玩家](../assets/levitite.png)

<Row gap="10">
  <ItemImage id="levitite_shard" scale="3" />
  <ItemImage id="levitite_ingot" scale="3" />
  <ItemImage id="levitite_block" scale="3" />
</Row>

## 获取金属

1. 制作或寻找一个[云端石镐](nimbusite.md)；任何更弱的工具都无法开采浮空石。
2. 在镶金岭的暮色板岩中开采[浮空石矿石](ores.md)以获得<ItemLink id="levitite_shard" />（或烧炼矿石以获得碎片）。
3. 在工作台中将四个碎片与四个<ItemLink id="nimbusite_ingot" />结合：

<RecipeFor id="levitite_ingot" />

九个锭可以组成一个方块，该方块可以重新变回锭：

<RecipeFor id="levitite_block" />

<RecipesFor id="levitite_shard" />

## 锻造模板

<ItemLink id="levitite_upgrade_smithing_template" />可在倒置天文台（保证获得）、时空尖塔宝库、珍珠巢穴和倾斜圣物库核心中作为战利品获得。查看[结构](../structures/index.md)。与云端石对应物一样，模板可以复制：用7个云端石锭和一个暮色板岩方块将其包围即可获得两个副本。

<RecipeFor id="levitite_upgrade_smithing_template" />

## 装备

在锻造台上，使用一个浮空石锭即可用浮空石装备升级**云端石**装备（非下界合金）。

<RecipeFor id="levitite_pickaxe" />

相同的配方也适用于<ItemLink id="levitite_sword" />、<ItemLink id="levitite_axe" />、<ItemLink id="levitite_shovel" />、<ItemLink id="levitite_hoe" />、<ItemLink id="levitite_helmet" />、<ItemLink id="levitite_chestplate" />、<ItemLink id="levitite_leggings" />和<ItemLink id="levitite_boots" />。

### 工具

| | 下界合金 | 云端石 | 浮空石 |
|---|---|---|---|
| 耐久度 | 2031 | 2400 | 3000 |
| 采矿速度 | 9 | 10 | 11 |
| 剑伤害 | 8 | 9 | 10 |
| 斧伤害 | 10 | 11 | 12 |
| 附魔能力 | 15 | 16 | 18 |

### 护甲

| 部位 | 下界合金 | 云端石 | 浮空石 |
|---|---|---|---|
| 头盔 | 3 | 3 | 4 |
| 胸甲 | 8 | 8 | 9 |
| 护腿 | 6 | 7 | 7 |
| 靴子 | 3 | 3 | 4 |
| 韧性 | 3 | 3.5 | 4 |
| 击退抗性 | 10% | 12.5% | 15% |
| 总耐久度 | 2035 | 2420 | 3025 |

## 套装奖励

穿上全部四件浮空石护甲可获得：

- **双重跳跃：**在空中再次按下<KeyBind id="key.jump" />可获得二次加速；它会带你向移动方向前进。
- **滑翔：**在下落时按住<KeyBind id="key.jump" />即可缓慢漂浮下降。
- **无掉落伤害：**任何高度的任何掉落都不会受到伤害。

浮空石靴子还可以携带[跃迁](enchantments.md)魔咒，以获得更高的跳跃高度。
