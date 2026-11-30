---
navigation:
  title: "水晶洞穴"
  icon: upfall:azure_cluster
  parent: structures/index.md
  position: 50
item_ids:
  - upfall:lumen_druse
  - upfall:lumen_moss
  - upfall:lumen_rock
  - upfall:lumen_sprouts
  - upfall:lumen_shard
  - upfall:mistglow_dust
  - upfall:mistglow_lantern
  - upfall:moonshell
  - upfall:prism_pool
  - upfall:azure_cluster
  - upfall:rose_cluster
  - upfall:verdant_cluster
  - upfall:small_azure_bud
  - upfall:medium_azure_bud
  - upfall:large_azure_bud
  - upfall:small_rose_bud
  - upfall:medium_rose_bud
  - upfall:large_rose_bud
  - upfall:small_verdant_bud
  - upfall:medium_verdant_bud
  - upfall:large_verdant_bud
  - upfall:azure_crystal_block
  - upfall:rose_crystal_block
  - upfall:verdant_crystal_block
---

# 水晶洞穴

![水晶洞穴](../assets/grotto.png)

水晶洞穴是一个隐藏在**云海**下的巨大晶洞玉石。从上方看，你只能看到一圈从云层中伸出的发光水晶；而在下方，是一个由青翠、玫瑰和青翠水晶照亮的宽阔洞穴，核心处藏有静谧的宝藏。它是上升世界中最安全且最美丽的地方之一，也是<ItemLink id="lumen_shard" />和<ItemLink id="mistglow_dust" />的主要来源。

## 寻找它

- 生成于**漂流群岛、薄雾海、垂根、镶金脊地和生锈工厂**生物群系中，只要云海足够厚且平整即可。
- 良好：每59乘以59区块的区域大约有一个晶洞。
- 晶洞本身宽度约为50方块，位于云层下方。它被包裹在致密云层和薄薄的一层薄雾中，因此请寻找云层顶部的晶体冠冕并潜入其中。

## 进入

冠冕中心有一个垂直传动杆。内部有一座由月壳与荧光晶簇组成的**螺旋楼梯**向下延伸至洞穴底部，而地板中央有一个**上升气流通风口**，有一股上升气流迷雾从传动杆中向上升起。换句话说：走楼梯下去，通风口会将你带回上方。

<GameScene zoom="3" interactive={true}>
  <Block id="upfall:lumen_rock" x="0" y="0" z="0" />
  <Block id="upfall:moonshell" x="1" y="0" z="0" />
  <Block id="upfall:lumen_druse" x="2" y="0" z="0" />
  <Block id="upfall:lumen_moss" x="0" y="0" z="1" />
  <Block id="upfall:prism_pool" x="1" y="0" z="1" />
  <Block id="upfall:azure_crystal_block" x="2" y="0" z="1" />
  <Block id="upfall:azure_cluster" x="2" y="1" z="1" p:facing="up" />
  <Block id="upfall:lumen_sprouts" x="0" y="1" z="1" />
  <IsometricCamera yaw="225" pitch="30" />
</GameScene>

## 洞穴

- 墙壁是层叠的：<ItemLink id="lumen_rock" />外部，<ItemLink id="moonshell" />中部，且内部发出光芒的<ItemLink id="lumen_druse" />。
- 地板是由<ItemLink id="lumen_moss" />（一种柔软、微弱发光的苔藓）、月壳和晶簇组成的拼贴，苔藓上生长着<ItemLink id="lumen_sprouts" />。
- <ItemLink id="prism_pool" />在地板上形成了玻璃般的发光水池。
- 每种颜色的水晶尖塔（**淡蓝色**、**粉红色**或**黄绿色**）从地板升起并悬挂在天花板上。一大簇尖塔位于距离中心约十个方块处：即**核心**。
- 较小的水晶从墙壁各处生长出来，共有四种尺寸。

## 水晶

每种颜色都包含相同的集合。水晶越大，光芒越亮。

| 方块 | 光照 |
| --- | --- |
| 水晶方块（淡蓝色、粉红色、黄绿色） | 10 |
| 晶簇 | 11 |
| 大型花苞 | 9 |
| 中型花苞 | 7 |
| 小型花苞 | 5 |

<Row gap="10">
  <BlockImage id="azure_cluster" scale="3" />
  <BlockImage id="rose_cluster" scale="3" />
  <BlockImage id="verdant_cluster" scale="3" />
</Row>

花苞和晶簇仅是洞穴墙壁的装饰性修饰：它们**不会随着时间生长**，因此发现它们时按需挖掘即可。

- **晶簇：**使用任何镐挖掘可获得4 <ItemLink id="lumen_shard" />（时运可增加数量），或2使用其他工具。精准采集可保留晶簇本身。
- **花苞：**除非使用**精准采集**，否则不会掉落任何物品，使用该功能可获得花苞，可将其放置在美观的地点。
- **水晶方块**需要使用镐。

### 使用碎片合成

四块荧光碎片和一种染料可合成对应的水晶方块（淡蓝色对应淡蓝，粉红色对应粉红，黄绿色对应黄绿）。

<Row gap="10">
  <RecipeFor id="azure_crystal_block" />
  <RecipeFor id="rose_crystal_block" />
  <RecipeFor id="verdant_crystal_block" />
</Row>

## 薄雾光

<ItemLink id="mistglow_dust" />来自挖掘<ItemLink id="mistglow_crystal" />（获得3至4粉，时运有帮助）以及洞穴宝箱。四份粉可合成薄雾光水晶方块。

<ItemLink id="mistglow_lantern" />在全亮度下发光（15）。它可以立在地面上或悬挂在天花板上。

<RecipeFor id="mistglow_lantern" />

## 宝藏

两个**苍穹藏宝箱**位于核心附近的地面上，分别位于其两侧，距离中心约12个方块。每个箱子都会随机掉落以下战利品：

- **总是：** 6至12迷雾光粉，然后是1至2叠的3至8荧光碎片。
- **3至5个随机物品**：薄雾光水晶、薄雾光灯笼、云端石锭、浮空石碎片、云莓挞、镀金果实、金锭、钻石、紫水晶碎片，以及（稀有的）淡蓝色、粉红色或黄绿色晶簇。
- **稀有奖励：** 10% 回响碎片（1 至 2），4% <ItemLink id="levitite_ingot" />。

## 提示

- 洞穴环境平静：没有特殊危险，且上升气流通风口可以帮助你返回。
- 携带带有精准采集的镐来带走芽和晶簇，并使用时运镐来获取碎片。
- 月壳和荧光晶簇是镐类方块；快速收获荧光苔藓则需要使用锄。
