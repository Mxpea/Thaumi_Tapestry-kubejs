---
navigation:
  title: "时空尖塔"
  icon: upfall:chronoglass
  parent: structures/index.md
  position: 30
item_ids:
  - upfall:chronostone
  - upfall:chronostone_bricks
  - upfall:chiseled_chronostone
  - upfall:gilded_chronostone
  - upfall:warded_chronostone
  - upfall:chronoglass
  - upfall:chronoglyph
  - upfall:chrono_gnomon
  - upfall:chrono_seal
  - upfall:glyph_pedestal
  - upfall:hour_dial
  - upfall:phase_lantern
  - upfall:phase_stone
  - upfall:phase_wheel
  - upfall:rewinding_hourglass
---

# 时空尖塔

![时空尖塔](../assets/chronospire.png)

一座由紫色时空石构成的高塔，生长在漂浮的岩石根基上，拥有针状尖顶、金色戒指长廊以及顶部的皇冠。它拥有自己的时钟，其谜题和平台都遵循该时钟。到达顶部的宝库即可获取 <ItemLink id="rewinding_hourglass" />。

## 获取位置

- 生物群系：漂流群岛和迷雾海。
- 稀有：间距约为 80 个区块，因此它是值得一游的地标。
- 整个结构高度约为 120 个方块，从悬挂的根基到尖顶上的灯笼。四个小的浮岛，每个都有一根相位石柱和一盏灯笼，在一定距离外环绕着尖塔。

## 塔的时钟

时空尖塔遵循主世界的一天，并将其分为四个 **小时**，每个持续 **5 分钟**（Minecraft 一天的四分之一）：

| 小时 | 颜色 |
|---|---|
| 黎明 | 青色 |
| 正午 | 金色 |
| 黄昏 | 粉红色 |
| 午夜 | 苍蓝色 |

小时按该顺序循环，永无止境。如果禁用了昼夜循环，塔仍会自行计时。

使用 <ItemLink id="hour_dial" /> 阅读时钟：右击它即可查看当前小时以及距离下一个小时剩余的时间。广场和长廊上设有刻度盘。<ItemLink id="phase_lantern" /> 方块也会呈现当前小时的颜色。

### 相位石

<Row gap="10">
  <BlockImage id="phase_stone" scale="3" p:phase="dawn" p:mode="solid" />
  <BlockImage id="phase_stone" scale="3" p:phase="noon" p:mode="solid" />
  <BlockImage id="phase_stone" scale="3" p:phase="dusk" p:mode="solid" />
  <BlockImage id="phase_stone" scale="3" p:phase="midnight" p:mode="solid" />
</Row>

A <ItemLink id="phase_stone" /> 仅在 **其自身的小时**期间是固体。在除此之外的时间，它会变成幽灵，你会直接掉下去。在它小时的最后 20 秒，它会闪烁并掉落金粉：这就是你的警告。

## 漂流平台

两个 **漂流平台**无需费力即可带你移动。它们在两个点之间来回滑动，在每个末端停顿约 4 秒，并平稳地进入和退出。站在它们上面，你就会被带走。

1. 塔内的 **升降机**，从地面大厅到第一个密室。
2. **画廊平台**，从画廊戒指向上并横跨到皇冠。

无论现在是几点，两者总是运行。

## 攀登塔楼，一步一个脚印

你不需要工具来攀爬：塔里的所有东西要么是谜题，要么是受保护的（不可破坏）。

### 1。大厅与符号

在塔底的广场上，一扇门通向一个圆形大厅。就在里面站着一个 <ItemLink id="glyph_pedestal" />。在大厅的四个角落，墙上设置了四个 <ItemLink id="chronoglyph" /> 方块：黎明、正午、黄昏和午夜。每次敲击时，它们都会发出不同的音符。

在大厅中间，一列微光被蓝色的 <ItemLink id="chrono_seal" /> 方块围住。升降机就在它们后面。当你解开符号时，封印就会打开。

1. 右击展示台。符号会一个接一个地亮起，并发出音符：一系列 **5符号**，且从不连续出现相同的符号。观察并倾听。
2. 当表演结束时，展示台正在倾听。按相同的顺序 **右击符号**。
3. 你有 60 秒时间点击下一个符号；每次正确点击时计时器都会重新开始。操作栏会显示你的进度（“符号 3 / 5”）。
4. 错误的符号会让所有四个符号闪烁红色并重置你的进度。再次右击展示台以重放序列。对于给定的塔，序列是相同的，所以你可以记录下来。
5. 当展示台正在倾听时，潜行并右击它以重置它。

当最后一个符号响起时，升降机周围的封印将永久消失。踏上升降机并乘它上升。

### 2。轮盘

升降机停在第二个密室：一个圆形的房间，里面有一个由五个 <ItemLink id="phase_wheel" /> 方块组成的戒指，中间漂浮着一个 <ItemLink id="chrono_gnomon" />。这个房间的所有门都被封印关闭。

<Row gap="10">
  <BlockImage id="phase_wheel" scale="3" p:phase="dawn" />
  <BlockImage id="phase_wheel" scale="3" p:phase="noon" />
  <BlockImage id="phase_wheel" scale="3" p:phase="dusk" />
  <BlockImage id="phase_wheel" scale="3" p:phase="midnight" />
  <BlockImage id="chrono_gnomon" scale="3" />
</Row>

每个轮盘显示四个小时中的一个。目标：让 **所有五个轮盘都显示时钟塔的当前小时**（即日晷和小时盘显示的那个）。

- 右击一个轮盘将其推进到循环中的下一个小时（黎明、正午、黄昏、午夜，然后再次回到黎明）。
- **每次点击还会推进戒指中该轮盘的两个邻居。**一次点击可以移动三个轮盘一个半阶。
- 右击日晷以提醒当前的时刻。潜行并右击它以再次打乱轮盘。
- 该房间每秒都会根据当前的小时检查轮盘。如果你将它们对准尚未开始的小时，那么在那个小时开始的瞬间，谜题就会自动解开。

#### 无需通过试错法即可解开

总是恰好只有一个解法。仅计算每个轮盘的点击次数（对 4 取模：四次点击与零次点击相同），而不考虑它们的顺序。在戒指周围将轮盘编号为 1 到 5，并为每个轮盘计算它需要向前移动多少半阶才能达到当前小时：如果已经是正确的，则为 0，最高可达 3。

将这些需求称为 `n1` 到 `n5`，并令 `T` 为它们的总和。轮盘 `k` 的点击次数为

`(need of the wheel before it) + (need of the wheel after it) + T`，对 4 取模（4 意味着 0）。轮盘 1 和轮盘 5 是相邻的。

示例：仅轮盘 1 还差一个半阶，因此需求为 1、0、0、0、0 且 T = 1。点击轮盘 1 一次（0+0+1），轮盘 2 两次（1+0+1），轮盘 3 一次（0+0+1），轮盘 4 一次（0+0+1）以及轮盘 5 两次（0+1+1）。

如果你在操作时小时发生了变化，目标也会随之改变：重新计算。

当轮盘与小时一致时，日晷会燃烧，钟声响起，房间的门将开启。**宝库顶端的封印会同时开启。**

### 3。小时螺旋

通过四个门中的任何一个离开房间，来到阳台，那是一个由云朵和砖块组成的宽阔圆环。在塔周围，一个由 <ItemLink id="phase_stone" /> 组成的螺旋楼梯绕行约一个半圈，每旋转四分之一圈上升几个方块，直到上方 23 方块高的画廊。

实际上有 **四个螺旋**，每个小时对应一个，起始位置相隔四分之一圈且交错排列。仅与当前小时匹配的螺旋是固体；其他三个是虚影。

1. 检查小时并找到石头为固体的螺旋。
2. 不停地向上走；攀爬大约需要 20 秒，而一个小时持续 5 分钟。最佳的开始时机是小时变化后的那一刻。
3. 如果石头开始闪烁，请加快速度或继续前进：下一个小时的螺旋总是位于当前螺旋下方约一个楼梯段。如果石头消失，你将掉落到下一个螺旋上并继续攀爬。

一直掉到底部的坠落会造成伤害。放置方块或使用你的 <ItemLink id="rewinding_hourglass" />（如果你有的话）。

### 4。画廊与冠冕

螺旋在 **画廊**结束，那是一个一侧带有码头的圆环。那里有一个漂流平台。乘坐它向上并横向移动到 **冠冕**。

冠冕是围绕一个密封宝库的圆环，上方有一个尖塔。由于日晷已解开，宝库的封印已开启：走进去。宝库中央立着一个 <ItemLink id="sky_cache" />。

## 宝库战利品

- **总是**：一个 <ItemLink id="rewinding_hourglass" />。
- 有很大机会获得一个 <ItemLink id="levitite_upgrade_smithing_template" />。
- 1 到 2 本附魔书，附魔等级为 30 到 39。
- 4 到 6 叠从以下物品中采集：<ItemLink id="levitite_shard" />、<ItemLink id="levitite_ingot" />、<ItemLink id="nimbusite_ingot" />、钻石、<ItemLink id="gildfruit" />、<ItemLink id="cloudberry_tart" />、<ItemLink id="mistglow_crystal" />、回响碎片、<ItemLink id="phase_lantern" /> 以及极少数情况下的 <ItemLink id="hour_dial" />。
- 25 百分比：一张倾斜的圣物地图。

## 回溯沙漏

<ItemImage id="rewinding_hourglass" scale="3" float="right" />

沙漏会记住你停留的位置。右击它即可返回你最后停留的固体地面，该地面必须在 ** 至少 3 秒前**，且在过去的 10 秒内。它还会取消你的坠落和动量。

- 冷却时间：20 秒。
- 它仅在处于你的物品栏中时才会记录你的脚步。
- 由于尚未记录到任何地面，它告诉你沙子没有任何记忆。

<br clear="all" />

它非常适合螺旋结构，以及在 Upfall 中的任何长距离攀爬。宝库是唯一的来源。

## 使用时空石建造

时空石及其砖块可以用镐开采，且可以制作出少量碎片。谜题方块（<ItemLink id="chronoglyph" />、<ItemLink id="glyph_pedestal" />、<ItemLink id="phase_wheel" />、<ItemLink id="chrono_gnomon" />、<ItemLink id="chrono_seal" />、<ItemLink id="phase_stone" />、<ItemLink id="warded_chronostone" />、<ItemLink id="chronoglass" />）受到保护：它们在生存模式下无法被破坏或收集。

<Row gap="10">
  <ItemImage id="chronostone" scale="2" />
  <ItemImage id="chronostone_bricks" scale="2" />
  <ItemImage id="chiseled_chronostone" scale="2" />
  <ItemImage id="gilded_chronostone" scale="2" />
  <ItemImage id="warded_chronostone" scale="2" />
  <ItemImage id="chronoglass" scale="2" />
</Row>

### 时空石砖块

<RecipeFor id="chronostone_bricks" />

### 雕纹时空石

在切石机中从时空石或时空石砖块中切制。

<RecipesFor id="chiseled_chronostone" />

### 镶金时空石

<RecipeFor id="gilded_chronostone" />

### 时钟盘

右击可查看当前小时和剩余时间。作为任何基地的时钟都非常方便。

<RecipeFor id="hour_dial" />

### 相位灯笼

一种亮度极高的灯笼，会根据当前小时变换颜色。

<RecipeFor id="phase_lantern" />
