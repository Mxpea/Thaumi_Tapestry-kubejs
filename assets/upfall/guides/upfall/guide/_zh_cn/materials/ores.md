---
navigation:
  title: "矿石"
  icon: upfall:nimbusite_ore
  parent: materials/index.md
  position: 10
item_ids:
  - upfall:nimbusite_ore
  - upfall:duskslate_nimbusite_ore
  - upfall:levitite_ore
  - upfall:kairite_ore
  - upfall:pearled_cloud
  - upfall:flicker_shard_cluster
---

# 矿石

高空民中的每种矿石，包括其生成位置以及开采所需的工具。高度是指高空民维度中的世界 Y 坐标。

| 矿石 | 发现地点 | Y 范围 | 所需工具 |
|---|---|---|---|
| 云端石矿石 | 珍珠石，所有生物群系 | 90 到 200 | 下界合金等级或更高 |
| 暮色板岩云端石矿石 | 暮色板岩，所有生物群系 | 90 到 200 | 下界合金等级或更高 |
| 浮空石矿石 | 暮色板岩，仅限鎏金山脊 | 70 到 280 | 云端石镐或更高等级 |
| 凯莱特矿石 | 锈蚀板岩，仅限锈蚀工坊 | 74 至 240 | 铁镐或更高等级 |
| 珍珠云 | 致密云层，所有生物群系 | 40 至 64 | 任何工具 |
| 闪烁碎片簇 | 气体洞穴墙壁 | 地下 | 任何工具 |

## 云端石

<Row gap="10">
  <BlockImage id="nimbusite_ore" scale="3" />
  <BlockImage id="duskslate_nimbusite_ore" scale="3" />
</Row>

<ItemLink id="nimbusite_ore" /> 隐藏在珍珠石中，而 <ItemLink id="duskslate_nimbusite_ore" /> 是嵌入在暮色板岩中的同一种矿石。矿脉长达 7 个方块，在每个生物群系（漂流群岛、迷雾海、垂根、镶金岭、锈蚀板岩工作区）中都很常见。

两者都很坚硬：需要下界合金镐（或云端石/浮空石镐）才能掉落任何物品，并提供 3 至 7 经验。它们会掉落 <ItemLink id="raw_nimbusite" />，受时运影响；精准采集可保留矿石方块。

在熔炉或高炉中烧炼矿石或生金属：

<RecipeFor id="nimbusite_ingot" />

查看 [云端石](nimbusite.md) 以了解所有可以用锭制作的物品。

## 浮空石

<BlockImage id="levitite_ore" scale="3" />

<ItemLink id="levitite_ore" /> 仅形成于镶金岭的暮色板岩中，以长达 4 个方块的小矿脉存在，且通常有一半是斑驳暴露的。它非常坚硬（像锈蚀板岩甚至更硬）且极具抗爆性。仅限云端石或浮空石工具可以挖掘它。

它会掉落 <ItemLink id="levitite_shard" />。烧炼矿石本身也会产出碎片：

<RecipeFor id="levitite_shard" />

四个碎片加上四个云端石锭可制成 [浮空石锭](levitite.md)。

## 凯莱特

<BlockImage id="kairite_ore" scale="3" />

<ItemLink id="kairite_ore" /> 发现于锈蚀板岩工作区的锈蚀板岩中。它以 10 秒为一个周期脉动：变暗、变亮，然后闪烁约 2 秒的短暂强光，随后再次变暗。它发光越亮，提供的光照就越多。

- 随时挖掘，它会掉落 1 至 2 <ItemLink id="kairite_dust" />（有时运会更多）。
- 在它最亮时挖掘 ****，它会掉落整个 <ItemLink id="kairite_gear" />。
- 精准采集可保留矿石方块。

附近的矿石会成群同步脉动，因此请观察矿脉的发光情况，并在它闪烁时挥动工具。详情见 [凯莱特](kairite.md)。

## 珍珠云

<BlockImage id="pearled_cloud" scale="3" />

<ItemLink id="pearled_cloud" /> 是一团镶嵌着珍珠的云，埋藏在低海拔（Y 40 至 64）的致密云层中。它很容易破碎并掉落 1 至 2 <ItemLink id="cloud_pearl" />（时运会增加数量）；精准采集可保留方块。云珍珠用于制作 [云端药瓶](gadgets.md)。

## 闪烁碎片簇

<BlockImage id="flicker_shard_cluster" scale="3" />

<ItemLink id="flicker_shard_cluster" /> 晶体生长在气体洞穴的墙壁上，且从不静止。每当没有人注视它时，它可能会跳到附近的另一面墙上，并且一旦你转头开始挖掘它，它总是会跳动一次。挖掘时请一直注视它，它会产出 1 至 3 <ItemLink id="flicker_shard" />（时运有帮助）；精准采集可收集整个碎片簇。

在 [量子材料](quantum_materials.md) 中阅读更多内容。
