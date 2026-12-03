---
navigation:
  title: "锈蚀板岩与金属板"
  icon: upfall:rusty_plating
  parent: blocks/index.md
  position: 30
item_ids:
  - upfall:rustslate
  - upfall:rustslate_stairs
  - upfall:rustslate_slab
  - upfall:rustslate_wall
  - upfall:cobbled_rustslate
  - upfall:cobbled_rustslate_stairs
  - upfall:cobbled_rustslate_slab
  - upfall:cobbled_rustslate_wall
  - upfall:polished_rustslate
  - upfall:polished_rustslate_stairs
  - upfall:polished_rustslate_slab
  - upfall:polished_rustslate_wall
  - upfall:rustslate_bricks
  - upfall:rustslate_brick_stairs
  - upfall:rustslate_brick_slab
  - upfall:rustslate_brick_wall
  - upfall:rusty_plating
  - upfall:cog_plating
  - upfall:rusty_cog
  - upfall:rusty_pipe
---

# 锈蚀板岩与金属板

锈蚀工坊是 Upfall 中一个被锈迹覆盖、充斥着机器的角落。其石头是 **锈蚀板岩**，一种近乎黑色的板岩；其墙壁、齿轮和管道由锈色的金属板制成。

<Row gap="10">
  <BlockImage id="rustslate" scale="3" />
  <BlockImage id="cobbled_rustslate" scale="3" />
  <BlockImage id="polished_rustslate" scale="3" />
  <BlockImage id="rustslate_bricks" scale="3" />
  <BlockImage id="rusty_plating" scale="3" />
  <BlockImage id="cog_plating" scale="3" />
  <BlockImage id="rusty_cog" scale="3" />
</Row>

## 锈蚀板岩

- 它是锈蚀工坊生物群系的岩石。在氧化草地和锈土（见 [土壤与植物](soils_and_plants.md)）的顶层之下，一切皆为锈蚀板岩。
- 它需要用镐挖掘。挖掘它会掉落 **锈蚀板岩圆石**；使用精准采集可保留普通的锈蚀板岩。凯莱特矿石埋藏其中。
- 锈蚀板岩圆石和磨制锈蚀板岩也被该地区的遗迹所使用。

合成方式与其它石头系列相同：

- **锈蚀板岩**：烧炼锈蚀板岩圆石。
- **磨制锈蚀板岩**：2x2锈蚀板岩，产出 4。
- **锈蚀板岩砖**：2x2磨制锈蚀板岩，产出 4。
- 提供所有四种变体的楼梯、半砖和墙壁。在切石机中，一个方块可产出 1楼梯，1墙壁或 2半砖，且锈蚀板岩可以直接切制成磨制和砖块形式。

<RecipeFor id="polished_rustslate" />
<RecipeFor id="rustslate_bricks" />
<RecipeFor id="rustslate_brick_stairs" />

<ItemGrid>
  <ItemIcon id="rustslate" />
  <ItemIcon id="rustslate_stairs" />
  <ItemIcon id="rustslate_slab" />
  <ItemIcon id="rustslate_wall" />
  <ItemIcon id="cobbled_rustslate" />
  <ItemIcon id="cobbled_rustslate_stairs" />
  <ItemIcon id="cobbled_rustslate_slab" />
  <ItemIcon id="cobbled_rustslate_wall" />
  <ItemIcon id="polished_rustslate" />
  <ItemIcon id="polished_rustslate_stairs" />
  <ItemIcon id="polished_rustslate_slab" />
  <ItemIcon id="polished_rustslate_wall" />
  <ItemIcon id="rustslate_bricks" />
  <ItemIcon id="rustslate_brick_stairs" />
  <ItemIcon id="rustslate_brick_slab" />
  <ItemIcon id="rustslate_brick_wall" />
  <ItemIcon id="rusty_plating" />
  <ItemIcon id="cog_plating" />
  <ItemIcon id="rusty_cog" />
  <ItemIcon id="rusty_pipe" />
</ItemGrid>

## 金属板与管道

所有金属制品都始于 **生锈的镶板**：将铜锭与 <ItemLink id="kairite_dust" />结合即可获得 4块金属板。

<RecipeFor id="rusty_plate" />

| 方块 | 配方 | 备注 |
|-------|--------|-------|
| <ItemLink id="rusty_plating" /> | 2x2生锈的镶板，产出 4 | 普通的金属墙。 |
| <ItemLink id="cog_plating" /> | 生锈的镶板与生锈金属板呈棋盘状图案，产出 4 | 带有齿轮图案的金属板。 |
| <ItemLink id="rusty_cog" /> | 一列生锈的镶板，中间行为生锈金属板 | 大型装饰齿轮；它会围绕你放置它的轴心旋转。 |
| <ItemLink id="rusty_pipe" /> | 2x3生锈的镶板，产出 6 | 会围绕你放置它的轴心旋转的细管道。 |

<Row gap="10">
  <BlockImage id="rusty_plating" scale="4" />
  <BlockImage id="cog_plating" scale="4" />
  <BlockImage id="rusty_cog" scale="4" />
  <BlockImage id="rusty_pipe" scale="4" />
</Row>

<RecipeFor id="rusty_plating" />
<RecipeFor id="cog_plating" />
<RecipeFor id="rusty_cog" />
<RecipeFor id="rusty_pipe" />

这些金属方块需要用镐挖掘，且比锈蚀板岩更坚硬。在野外，你还会遇到 <ItemLink id="leaking_pipe" /> 和 <ItemLink id="exhaust_vent" />，它们是同一锈蚀景观的一部分。
