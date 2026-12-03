---
navigation:
  title: "高空民"
  icon: upfall:loftkin_spawn_egg
  parent: creatures/index.md
  position: 60
item_ids:
  - upfall:loftkin_spawn_egg
---

# 高空民

<GameScene zoom="3" interactive={true}>
  <Entity id="upfall:loftkin" />
</GameScene>

高空民是 Upfall 中小型且友好的居民，居住在云端村落中，交易绳子、灯笼和天空旅行装备。它们有三种外观变体，随机生成。

## 云端村落的生活

- 它们居住在[云端村落](../structures/cloud_hamlet.md)结构中，并留在出生点附近；如果它们 stray（流浪）超过 30 格，或坠落到过低的高度，它们会自动返回家。
- 它们会向附近的访客挥手，并小心地沿着平台漫步，避开边缘。
- 它们会打开门，且不会繁殖。
- 当快速坠落时，高空民会撑开遮阳伞缓慢漂落，且不会受到坠落伤害。
- 它们的交易内容每游戏日刷新一次。

## 属性

| 属性 | 数值 |
|---|---|
| 生命 | 24（12 点生命值） |
| 击退抗性 | 50% |
| 敌对性 | 无；它们从不攻击 |

## 交易

右击高空民进行交易。每个高空民总是拥有三种基础交易，外加从下方池中随机选出的 5 项交易，以及 1 或 2 张探索地图。你的第一次交易将完成“绳索工艺”进度。

### 总是提供

| 你给予 | 你获得 | 最大使用次数 |
|---|---|---|
| 2 <ItemLink id="raw_nimbusite" /> | 1 <ItemLink id="zipline_handle" /> | 4 |
| 4 <ItemLink id="cloudberry" /> | 6 <ItemLink id="rope" /> | 16 |
| 10 <ItemLink id="nimbusite_ingot" /> + 4 <ItemLink id="gildfruit" /> | 1 <ItemLink id="nimbusite_upgrade_smithing_template" /> | 1 |

### 随机池（每个高空民选择 5 项）

| 你给予 | 你获得 | 最大使用次数 |
|---|---|---|
| 1 <ItemLink id="nimbusite_ingot" /> | 2 <ItemLink id="zipline_anchor" /> | 8 |
| 6 <ItemLink id="cloudberry" /> | 3 <ItemLink id="rope_anchor" /> | 12 |
| 1 <ItemLink id="gildfruit" /> | 4 <ItemLink id="cloud_lantern" /> | 12 |
| 3 <ItemLink id="cloudberry" /> | 8 <ItemLink id="woven_planks" /> | 16 |
| 2 <ItemLink id="gildfruit" /> | 8 <ItemLink id="rope_bridge" /> | 12 |
| 3 <ItemLink id="raw_nimbusite" /> | 2 <ItemLink id="cloudberry_tart" /> | 12 |
| 8 <ItemLink id="dense_cloud" /> | 2 <ItemLink id="mistglow_crystal" /> | 12 |
| 1 <ItemLink id="levitite_shard" /> | 3 <ItemLink id="nimbusite_ingot" /> | 6 |
| 8 <ItemLink id="cloudberry" /> | 1 <ItemLink id="gildfruit" /> | 12 |
| 2 <ItemLink id="nimbusite_ingot" /> + 2 <ItemLink id="mistglow_crystal" /> | 1 <ItemLink id="updraft_compass" /> | 3 |
| 5 <ItemLink id="cloudberry" /> | 2 <ItemLink id="rope_spool" /> | 12 |
| 4 <ItemLink id="cloudberry" /> | 6 <ItemLink id="dusk_canopy" /> | 12 |
| 4 <ItemLink id="cloudberry" /> | 6 <ItemLink id="pearl_canopy" /> | 12 |
| 4 <ItemLink id="cloudberry" /> | 6 <ItemLink id="sky_canopy" /> | 12 |

### 探索地图（每个高空民提供 1 或 2 张）

每张地图交易还需消耗一个原版指南针。地图指向距离高空民最近的结构（或生物群系）；如果范围内没有，则不提供该地图。

| 你给予 | 你获得 | 最大使用次数 |
|---|---|---|
| 3 <ItemLink id="gildfruit" /> + 指南针 | 停滞引擎地图 | 2 |
| 3 <ItemLink id="nimbusite_ingot" /> + 指南针 | 珍珠巢穴地图 | 1 |
| 3 <ItemLink id="nimbusite_ingot" /> + 指南针 | 时空尖塔地图 | 1 |
| 6 <ItemLink id="raw_nimbusite" /> + 指南针 | 变幻宝库地图 | 1 |
| 6 <ItemLink id="gildfruit" /> + 指南针 | 鎏金山脊地图 | 1 |
| 3 <ItemLink id="levitite_shard" /> + 指南针 | 倾斜圣物地图 | 1 |

### 重点内容

- 每只高空民都会出售一个 Nimbusite 锻造模板，且仅此一次：这是寻找村庄的最佳理由之一。
- 探索地图是寻找稀有结构和镶金脊背最简单的方法；参见 [进度](../getting_started/progression.md)。
- Levitite 碎片可以盈利地转化为 Nimbusite 锭。
- 上升气流指南针指向最近的上升气流通风口。

## 提示

- 检查村庄中的每只高空民：随机交易和地图是按个体生成的，因此另一只可能会提供你需要的交易。
- 如果你想要地图，请带上指南针。
- 云莓是通用货币；带上一堆。
