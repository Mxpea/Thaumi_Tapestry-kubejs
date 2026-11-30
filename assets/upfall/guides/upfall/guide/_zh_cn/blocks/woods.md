---
navigation:
  title: "木头与树冠"
  icon: upfall:skyreach_log
  parent: blocks/index.md
  position: 40
item_ids:
  - upfall:skyreach_log
  - upfall:skyreach_wood
  - upfall:stripped_skyreach_log
  - upfall:stripped_skyreach_wood
  - upfall:skyreach_planks
  - upfall:skyreach_stairs
  - upfall:skyreach_slab
  - upfall:skyreach_fence
  - upfall:skyreach_fence_gate
  - upfall:skyreach_door
  - upfall:skyreach_trapdoor
  - upfall:skyreach_button
  - upfall:skyreach_pressure_plate
  - upfall:skyreach_leaves
  - upfall:skyreach_sapling
  - upfall:gildroot_log
  - upfall:gildroot_wood
  - upfall:stripped_gildroot_log
  - upfall:stripped_gildroot_wood
  - upfall:gildroot_planks
  - upfall:gildroot_stairs
  - upfall:gildroot_slab
  - upfall:gildroot_fence
  - upfall:gildroot_fence_gate
  - upfall:gildroot_door
  - upfall:gildroot_trapdoor
  - upfall:gildroot_button
  - upfall:gildroot_pressure_plate
  - upfall:gildroot_leaves
  - upfall:gildroot_sapling
  - upfall:ironbark_log
  - upfall:ironbark_wood
  - upfall:stripped_ironbark_log
  - upfall:stripped_ironbark_wood
  - upfall:ironbark_planks
  - upfall:ironbark_stairs
  - upfall:ironbark_slab
  - upfall:ironbark_fence
  - upfall:ironbark_fence_gate
  - upfall:ironbark_door
  - upfall:ironbark_trapdoor
  - upfall:ironbark_button
  - upfall:ironbark_pressure_plate
  - upfall:ironbark_leaves
  - upfall:ironbark_sapling
  - upfall:sky_canopy
  - upfall:sky_canopy_stairs
  - upfall:sky_canopy_slab
  - upfall:dusk_canopy
  - upfall:dusk_canopy_stairs
  - upfall:dusk_canopy_slab
  - upfall:pearl_canopy
  - upfall:pearl_canopy_stairs
  - upfall:pearl_canopy_slab
---

# 木头与树冠

Upfall 中生长着三种树种，每种都与特定地形相关，且每种都附带全套的木质建筑方块。在它们旁边，柔软的树冠方块可提供彩色织物般的建筑材料。

<Row gap="10">
  <BlockImage id="skyreach_log" scale="3" />
  <BlockImage id="gildroot_log" scale="3" />
  <BlockImage id="ironbark_log" scale="3" />
  <BlockImage id="skyreach_leaves" scale="3" />
  <BlockImage id="gildroot_leaves" scale="3" />
  <BlockImage id="ironbark_leaves" scale="3" />
</Row>

## 木材加工

每个集合都像原版木头一样运作：

- **木板**：一种匹配物种的原木（或其去皮或木头变体，作为原木标签）可以提供4木板。
- **木头**：2x2 个原木可获得 3 个木头方块（六面皆有树皮）；去皮原木也同样适用。
- **去皮**：对原木或木头方块使用斧。
- **楼梯、半砖、栅栏、门、陷阱门、按钮和压力板**使用对应种类的木板的标准合成表（楼梯 4、半砖 6、门 3、陷阱门 2、栅栏 3）。
- 木头是易燃的，所以要远离熔岩。

<RecipeFor id="skyreach_planks" />
<RecipeFor id="skyreach_wood" />

## 树叶和树苗

- 破坏树叶时会掉落 **树苗**，偶尔还会掉落木棍。使用剪刀或精准采集可以保留树叶方块本身。时运可以提高掉落树苗的概率。
- 树苗可以种植在任何泥土类型的方块上，包括 <ItemLink id="skysoil" /> 和 <ItemLink id="skygrass_block" />，并会随着时间的推移长成树。需要光照；骨粉可以加速生长。
- 所有三种树种也能自然生长；见下文。

## 天空reach

<Row gap="10">
  <BlockImage id="skyreach_planks" scale="4" />
  <BlockImage id="skyreach_leaves" scale="4" />
  <BlockImage id="skyreach_sapling" scale="4" />
</Row>

这是上升气流中的常见树木，拥有苍白的蓝色木头和青色树叶。它生长在漂浮群岛中岛屿顶部的天草上，并在镶金脊梁、垂根和迷雾海中稀疏生长。在泥土上种植天空reach树苗也能长成同样的树。

<ItemGrid>
  <ItemIcon id="skyreach_log" />
  <ItemIcon id="skyreach_wood" />
  <ItemIcon id="stripped_skyreach_log" />
  <ItemIcon id="stripped_skyreach_wood" />
  <ItemIcon id="skyreach_planks" />
  <ItemIcon id="skyreach_stairs" />
  <ItemIcon id="skyreach_slab" />
  <ItemIcon id="skyreach_fence" />
  <ItemIcon id="skyreach_fence_gate" />
  <ItemIcon id="skyreach_door" />
  <ItemIcon id="skyreach_trapdoor" />
  <ItemIcon id="skyreach_button" />
  <ItemIcon id="skyreach_pressure_plate" />
  <ItemIcon id="skyreach_leaves" />
  <ItemIcon id="skyreach_sapling" />
</ItemGrid>

## 金根

<Row gap="10">
  <BlockImage id="gildroot_planks" scale="4" />
  <BlockImage id="gildroot_leaves" scale="4" />
  <BlockImage id="gildroot_sapling" scale="4" />
</Row>

一棵生长在垂根生物群系中岛屿底部、且重力倒置的**倒置**金树。它的木头是金色的，树叶是黄色的，且在没有剪刀的情况下破坏树叶时会掉落<ItemLink id="gildfruit" />。

金根树苗很特别：它不是立在方块上，而是悬挂在方块的底部。将其放置在天土、天草、致密云层或暮色板岩的底部，且下方有足够的亮度。随后它就会长成一棵悬挂式的树。

<ItemGrid>
  <ItemIcon id="gildroot_log" />
  <ItemIcon id="gildroot_wood" />
  <ItemIcon id="stripped_gildroot_log" />
  <ItemIcon id="stripped_gildroot_wood" />
  <ItemIcon id="gildroot_planks" />
  <ItemIcon id="gildroot_stairs" />
  <ItemIcon id="gildroot_slab" />
  <ItemIcon id="gildroot_fence" />
  <ItemIcon id="gildroot_fence_gate" />
  <ItemIcon id="gildroot_door" />
  <ItemIcon id="gildroot_trapdoor" />
  <ItemIcon id="gildroot_button" />
  <ItemIcon id="gildroot_pressure_plate" />
  <ItemIcon id="gildroot_leaves" />
  <ItemIcon id="gildroot_sapling" />
</ItemGrid>

## 铁皮木

<Row gap="10">
  <BlockImage id="ironbark_planks" scale="4" />
  <BlockImage id="ironbark_leaves" scale="4" />
  <BlockImage id="ironbark_sapling" scale="4" />
</Row>

一种生长在锈蚀工坊氧化草地上的强韧、暗紫色且带有橙色树叶的树木。你会发现孤立的树木、小树林和大型树木。在2x2正方形内种植四个树苗即可生长出大型版本。

<ItemGrid>
  <ItemIcon id="ironbark_log" />
  <ItemIcon id="ironbark_wood" />
  <ItemIcon id="stripped_ironbark_log" />
  <ItemIcon id="stripped_ironbark_wood" />
  <ItemIcon id="ironbark_planks" />
  <ItemIcon id="ironbark_stairs" />
  <ItemIcon id="ironbark_slab" />
  <ItemIcon id="ironbark_fence" />
  <ItemIcon id="ironbark_fence_gate" />
  <ItemIcon id="ironbark_door" />
  <ItemIcon id="ironbark_trapdoor" />
  <ItemIcon id="ironbark_button" />
  <ItemIcon id="ironbark_pressure_plate" />
  <ItemIcon id="ironbark_leaves" />
  <ItemIcon id="ironbark_sapling" />
</ItemGrid>

## 篷顶

<Row gap="10">
  <BlockImage id="sky_canopy" scale="4" />
  <BlockImage id="dusk_canopy" scale="4" />
  <BlockImage id="pearl_canopy" scale="4" />
</Row>

篷顶是用于遮阳和屋顶的柔软织物类方块，尤其常见于高空灵的村落。每种篷顶都有方块、楼梯和台阶版本：

| 方块 | 由以下物品合成 |
|-------|------------|
| <ItemLink id="sky_canopy" /> | 2x2 淡蓝色羊毛，产出 4 |
| <ItemLink id="dusk_canopy" /> | 2x2 粉红色羊毛，产出 4 |
| <ItemLink id="pearl_canopy" /> | 2x2 白色羊毛，产出 4 |

<RecipeFor id="sky_canopy" />

楼梯（4 由六个方块合成）和台阶（6 由三个方块合成）采用常规形状。篷顶易燃且柔软，因此很容易被破坏。

<ItemGrid>
  <ItemIcon id="sky_canopy" />
  <ItemIcon id="sky_canopy_stairs" />
  <ItemIcon id="sky_canopy_slab" />
  <ItemIcon id="dusk_canopy" />
  <ItemIcon id="dusk_canopy_stairs" />
  <ItemIcon id="dusk_canopy_slab" />
  <ItemIcon id="pearl_canopy" />
  <ItemIcon id="pearl_canopy_stairs" />
  <ItemIcon id="pearl_canopy_slab" />
</ItemGrid>

关于编织类和基于绳子的建筑方块，请参阅 [Hamlet](../structures/index.md) 结构。
