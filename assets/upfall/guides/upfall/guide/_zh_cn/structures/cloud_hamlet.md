---
navigation:
  title: "云端村落"
  icon: upfall:rope_anchor
  parent: structures/index.md
  position: 40
item_ids:
  - upfall:rope
  - upfall:rope_anchor
  - upfall:rope_bridge
  - upfall:rope_spool
  - upfall:zipline_anchor
  - upfall:zipline_handle
  - upfall:cloud_lantern
  - upfall:woven_planks
  - upfall:woven_slab
  - upfall:woven_stairs
---

# 云端村落

![位于云海上方的云端村落](../assets/hamlet.png)

一个由木制平台组成的村庄，悬挂在彩色气球下，漂浮在云海上方。这里是 [高空民](../creatures/loftkin.md) 的家园，他们交易绳子、锚和灯笼，并建造了连接他们平台的滑索网络。

## 获取位置

- 生物群系：总是出现在迷雾海；偶尔（约每四个地点中有一个）出现在漂浮群岛。
- 间距约为 28 区块。
- 它漂浮在云海顶部上方约 9 到 11 个方块处。从远处可以看到气球。

## 布局

村落由圆形的木制平台组成，每个平台由一个 **气球**支撑，并由悬挂的 <ItemLink id="cloud_lantern" /> 方块照明。

- 中间的 **市场**是最大的平台。顶棚摊位立在其边缘。
- 最多四个相邻平台通过 **绳桥**连接到市场：**工作坊**（一个装有绳索装备的箱子）和 **住所**（一个装有食物和材料的箱子）。
- 一个或两个平台仅可通过**滑索**到达：一个**瞭望塔**，位于市场上方9至13个方块处，以及一个**花园**，位于其下方5至7个方块处。

### 战利品

- 房屋：食物（<ItemLink id="cloudberry" />、<ItemLink id="gildfruit" />、塔特），绳子，<ItemLink id="cloud_lantern" />，编织木板，顶篷方块，字符串，羽毛，一些<ItemLink id="raw_nimbusite" />，有15百分比的概率获得一个<ItemLink id="zipline_handle" />，以及有8百分比的概率获得一张珍珠巢穴地图。
- 工作坊：包含一个保证的 <ItemLink id="zipline_handle" />，以及绳子、<ItemLink id="rope_anchor" /> 个方块、<ItemLink id="zipline_anchor" /> 个方块、<ItemLink id="rope_bridge" /> 个零件、<ItemLink id="woven_planks" />、粗云端石以及一个 <ItemLink id="rope_spool" />。

### 高空民的交易

高空民以云莓和粗云端石出售整套绳索工具包。每个高空民总是提供：

- 一个 <ItemLink id="zipline_handle" />，换取 2 粗云端石。
- 6 <ItemLink id="rope" />，换取 4 云莓。
- 一个 <ItemLink id="nimbusite_upgrade_smithing_template" />，换取 10 云端石锭和 4 镀金果实（仅限一次）。

以及随机选择的其他商品（滑索和绳索锚点、云灯、编织木板、绳桥、线轴、顶篷方块、食物、雾光水晶）和 1 或 2 **探险地图**。地图交易还需支付一个指南针，并指向停滞引擎、珍珠巢穴、时空尖塔、偏移宝库、倾斜圣物库或镶金脊。价格见 [Loftkin](../creatures/loftkin.md) 页面。

## 绳子与锚点

<Row gap="10">
  <ItemImage id="rope" scale="3" />
  <ItemImage id="rope_anchor" scale="3" />
  <ItemImage id="zipline_anchor" scale="3" />
  <ItemImage id="zipline_handle" scale="3" />
</Row>

### 绳子

<RecipeFor id="rope" />

<ItemLink id="rope" /> 是一条细长的可攀爬线。

- **悬挂式**：将其放置在方块下方或靠墙放置，它会向下垂挂。你可以攀爬它。右击最下方的绳子并持有更多绳子即可将其向下延伸（最多延伸64个方块）。绳子需要上方或旁边有固体方块，否则会掉落。
- **系索**：手持绳子时，右击一个<ItemLink id="rope_anchor" />或一个<ItemLink id="zipline_anchor" />，然后再次右击同类型的第二个锚点。两点之间会拉出一条绳索。再次右击同一个锚点可取消。
- **1每6个长度方块耗费**根绳子，向上取整（最低为1）。创造模式玩家无需支付。
- 破坏锚点会移除其连接的绳索。

### 绳索锚点

<RecipeFor id="rope_anchor" />

一个可以固定在任何固体面（地板、墙壁或天花板）上的小型木杆。它可以支撑多达**4条**绳索，每条最大长度为**32个方块**。这是一种装饰性的绳索工程，非常适合在建筑之间悬挂桥梁或围栏。

### 滑索锚点

<RecipeFor id="zipline_anchor" />

一个放置在地面上的木杆。滑索锚点可支撑**单条绳索**，且必须与另一个最大长度为**64个方块**的滑索锚点相连。绳索锚点和滑索锚点不能互相连接。向滑索锚点系入新绳索会替换旧绳索，且两个木杆会转向彼此。

为了获得良好的滑行体验，起始端的锚点应高于末端的锚点。绳索中间会略微下垂。

### 滑索把手

<RecipeFor id="zipline_handle" />

<ItemImage id="zipline_handle" scale="3" float="right" />

你只需拥有一个把手即可乘坐滑索。

1. 手持一个 **滑索把手**。
2. 在约 4 个方块范围内右击已连接的滑索锚点，即可在起点挂上。如果锚点尚未连接滑索，你会收到“附近没有滑索”的提示。
3. 或者，在距离滑索本身约 2 个方块范围内手持把手并右击，即可在任何位置挂上。你将朝着面向的方向移动。
4. 你会自动滑动。下坡时加速，上坡时减速，速度在每秒约 3 到 18 个方块之间。
5. 潜行以松开。如果你到达滑索末端，你将被释放并轻轻落在附近的平台上，不会受到坠落伤害。

滑索上的障碍物（天花板或挡路的方块）也会让你松开。量子升级可以让你用空手挂上。

<br clear="all" />

## 绳桥

<RecipeFor id="rope_bridge" />

<ItemImage id="rope_bridge" scale="3" float="right" />

一个厚度为 3 像素的薄甲板碎片，可以在方块内的四个高度放置。高度由你点击的面决定：点击顶面放置在最低位置，或点击侧面的较高位置放置在更高位置。它会旋转以沿你面向的方向延伸，因此可以轻松地在苍穹中建造长走廊或坡度桥梁，每次增加一个四分之一方块。

<br clear="all" />

## 编织木板

<Row gap="10">
  <ItemImage id="woven_planks" scale="3" />
  <ItemImage id="woven_slab" scale="3" />
  <ItemImage id="woven_stairs" scale="3" />
</Row>

编织木板、楼梯与石板是村落的基础建筑方块。苍穹木板上缠绕着字符串。

<RecipeFor id="woven_planks" />

<RecipeFor id="woven_slab" />

<RecipeFor id="woven_stairs" />

编织石板也是<ItemLink id="rope_bridge" />配方的基底。

## 云灯笼

<ItemImage id="cloud_lantern" scale="3" float="right" />

<RecipeFor id="cloud_lantern" />

一个置于金笼子中的全亮度灯笼。与原版灯笼一样，它可以放置在方块上，或悬挂在天花板或链条上。村落将它们悬挂在平台下方。

<br clear="all" />

## 绳轴

<ItemImage id="rope_spool" scale="3" float="right" />

<RecipeFor id="rope_spool" />

一个围绕在原木上的卷绕绳子装饰方块。它可以像原木一样向任何方向放置。高空民在他们的甲板和工作坊中使用它。

<br clear="all" />
