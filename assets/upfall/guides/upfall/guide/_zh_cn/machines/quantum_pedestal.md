---
navigation:
  title: "量子展示台"
  icon: upfall:quantum_pedestal
  parent: machines/index.md
  position: 90
item_ids:
  - upfall:quantum_pedestal
---

# 量子展示台

<BlockImage id="quantum_pedestal" scale="4" float="right" />

量子 **展示台** 为莱维特齿轮附魔永久 **升级** 通过一种 **咒语**。量子事物仅在被观察时存在，仪式也是如此：如果你移开视线，它就会坍缩。

## 合成

锻造一个 <ItemLink id="pedestal" />、一个 <ItemLink id="quantum_stone" /> 和一个 [Quantum Pedestal Blueprint](index.md)。蓝图可以在变幻宝库中找到。

<RecipeFor id="quantum_pedestal" />

量子石来自珍珠石和 <ItemLink id="flicker_shard" />：

<RecipeFor id="quantum_stone" />

## 设置戒指

咒语需要将量子展示台置于中心，并在其周围放置 **八个普通展示台**，所有展示台必须处于同一高度，且距离中心 **3个方块**：

- 四个 **侧面**展示台，分别位于正北、正南、正东和正西；
- 四个 **角落**展示台，位于对角线上。

<GameScene zoom="1" interactive={true}>
  <IsometricCamera yaw="225" pitch="45" />
  <Block id="upfall:quantum_pedestal" x="0" y="0" z="0" />
  <Block id="upfall:pedestal" x="3" y="0" z="0" />
  <Block id="upfall:pedestal" x="-3" y="0" z="0" />
  <Block id="upfall:pedestal" x="0" y="0" z="3" />
  <Block id="upfall:pedestal" x="0" y="0" z="-3" />
  <Block id="upfall:pedestal" x="3" y="0" z="3" />
  <Block id="upfall:pedestal" x="-3" y="0" z="3" />
  <Block id="upfall:pedestal" x="3" y="0" z="-3" />
  <Block id="upfall:pedestal" x="-3" y="0" z="-3" />
</GameScene>

每个展示台可容纳一个物品：用该物品右击它以放置，用空手右击以取回。

| 展示台 | 物品 |
|---|---|
| 中心（量子展示台） | 待升级的浮空石部件 |
| 4个角落 | 每个 <ItemLink id="quantum_stone" />个 |
| 4个侧面 | 升级所需的四个祭品，顺序不限 |

## 执行咒语

1. **潜行**并用 **空手**右击量子展示台。
2. 持续 **注视它** 5秒。你必须面向它，拥有清晰的视线，处于 64个方块范围内，并且它必须被照亮（展示台的光照等级为 4 或更高，或者携带火把等光源）。
3. 火花从戒指流向中心。成功后，量子展示台上的物品现在将携带该升级，且**八个戒指物品将被消耗**。

如果你移开视线、死亡或移动到视野之外，咒语将**崩溃，且戒指物品仍将被消耗**。请始终注视它。

游戏会告知你拒绝启动的原因：中心没有物品、戒指不完整、提供的祭品不匹配任何咒语、该部件无法接收该升级、该升级已存在于该部件上，或者该部件已满。

### 限制

- 一个物品最多可以携带**2个升级**，且每个升级仅限一次。
- 升级仅在物品被穿戴（护甲）或握在主手（镐、剑）时生效。
- 升级将显示在物品的(?)提示文本中。

## 升级

### 头盔

#### 面纱视野

适用于：<ItemLink id="levitite_helmet" />。过滤面纱气体使其不再伤害你，并使其可见，就像<ItemLink id="veil_mask" />一样。

祭品：<ItemLink id="veil_mask" />，3 <ItemLink id="mistglow_dust" />。

### 胸甲

#### 不确定性

适用于：<ItemLink id="levitite_chestplate" />。攻击者每次攻击都有**15%%的几率**被完全闪避。

祭品：2 <ItemLink id="bottled_veil_gas" />，2 <ItemLink id="mist_gel" />。

#### 滑索

适用于：<ItemLink id="levitite_chestplate" />。使用**空手**，右击绳子或<ItemLink id="zipline_anchor" />以挂载到线上并乘坐它。

祭品：2 <ItemLink id="rope_spool" />，<ItemLink id="zipline_anchor" />，<ItemLink id="duskwing_plume" />。

### 护腿

#### 锚定

适用于：<ItemLink id="levitite_leggings" />。你免疫击退。

祭品：2 <ItemLink id="kairite_gear" />，2 <ItemLink id="duskslate" />。

#### 固态化

适用于：<ItemLink id="levitite_leggings" />。薄雾在你脚下变为固体：你可以**弹跳**（保留约85%%的着陆速度，且至少为2.5块高的跳跃）而不会受到掉落伤害。**潜行**可像往常一样沉入薄雾中。

祭品：2 <ItemLink id="dense_cloud" />，2 <ItemLink id="mist_gel" />。

### 靴子

#### 苔藓行者

适用于：<ItemLink id="levitite_boots" />。在苔藓上奔跑速度大幅提升：站在苔藓上时你的移动速度获得+0.08（基础步行速度为0.1）。

祭品：2 <ItemLink id="verdigris_moss" />，<ItemLink id="minecraft:moss_block" />，<ItemLink id="lumen_moss" />。

### 任何漂浮者护甲部件

#### 回溯

适用对象：任何件位的凯莱特护甲。当你即将死亡时，你将被带回到几秒前站立的最后一个固体地面上，并拥有最大生命值的**30%**以及一瞬间的无敌状态。它每天仅能使用**一次**（一个完整的 Minecraft 日，即20分钟），并且要求你最近曾站在固体地面上，例如<ItemLink id="rewinding_hourglass" />。

祭品：<ItemLink id="rewinding_hourglass" />，3 <ItemLink id="hour_dial" />。

### 镐

#### 叠加态

适用对象：<ItemLink id="levitite_pickaxe" />。当你挖掘矿石时，**与其接触的相同矿石**也会被同一把镐挖掘出来，并掉落各自的物品。

祭品：<ItemLink id="raw_nimbusite" />，<ItemLink id="levitite_shard" />，<ItemLink id="kairite_gear" />，<ItemLink id="cloud_pearl" />。

### 剑

#### 纠缠

适用对象：<ItemLink id="levitite_sword" />。击中一个生物，然后在10秒内击中第二个生物：两者将处于**纠缠**状态10秒。对其中一个造成的任何伤害将以其量的**50%**镜像到另一个身上。

祭品：2 <ItemLink id="cragmaw_fang" />，2 <ItemLink id="flicker_shard" />。
