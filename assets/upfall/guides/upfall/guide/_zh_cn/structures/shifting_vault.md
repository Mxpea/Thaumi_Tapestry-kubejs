---
navigation:
  title: "变幻宝库"
  icon: upfall:shifting_chest
  parent: structures/index.md
  position: 80
item_ids:
  - upfall:vault_bricks
  - upfall:vault_glass
  - upfall:vault_lamp
  - upfall:vault_tiles
  - upfall:shifting_chest
  - upfall:crumbling_floor
  - upfall:frost_glass
  - upfall:pedestal
  - upfall:scattered_bones
  - upfall:abandoned_pickaxe
  - upfall:spent_lantern
  - upfall:cracked_veil_mask
---

# 变幻宝库

<BlockImage id="shifting_chest" scale="4" float="right" />

变幻宝库是一个**玻璃迷宫，埋藏在岛屿深处**。在迷宫尽头等待着一个**变幻箱**，里面装着量子展示台蓝图，但这个箱子是一个量子物体：**它仅在有人注视它时才保持在原地**。整个宝库的建造目的就是为了让你移开视线。

宝库是通往量子机器的门径。查看 [Machines & Quantum](../machines/index.md) 以了解你可以用其战利品做什么。

<br clear="all" />

## 寻找它

- 在地下，位于**漂流群岛，垂根、鎏金山脊和锈蚀工坊**生物群系中，在足够厚到可以隐藏它的岛屿内部（它需要四周都是固体岩石）。
- 非常稀有：默认情况下，每个区域大约有一个 56 按 56 区块（服务器所有者可以更改此设置）。
- 表面上什么也看不见。进入的唯一途径是穿过岛屿的一条**长而蜿蜒的隧道**（60 到 120 个区块），隧道里**充满了面纱气体**。
- 宝库的大小约为 24 × 29 格，高度为 10 格，隧道之后紧接着一个前厅。

> **携带面纱面具。**面纱气体是隐形的，且会伤害任何头部进入其中的生物（每秒扣除一个心跳）。一个
> <ItemLink id="veil_mask" />可以过滤它并使其可见。面具可以在锻造台上用一个
> <ItemLink id="veil_mask_blueprint" />、一件铁头盔和一个<ItemLink id="kairite_gear" />合成；蓝图可以在
> [Stalled Engine](stalled_engine.md)中找到。

## 布局

宝库中的所有东西都是**不可破坏的**：<ItemLink id="vault_bricks" />、<ItemLink id="vault_tiles" />、<ItemLink id="vault_glass" />以及<ItemLink id="vault_lamp" />都无法被开采。

- <ItemLink id="vault_tiles" />的地面位于一层**面纱气体**之上。可行走的区域是一个**7乘7的迷宫**，由许多小单元组成（每个单元为2乘2个方块），这些单元由宝库玻璃墙隔开，因此你可以看穿一切。
- 迷宫入口位于近侧中部，直接从前厅进入。前厅中的梯子可以爬出地板下的气体层。
- 有**三个可能的箱子位置**：迷宫的远端（箱子起始位置）以及每个侧墙的中间。
- 迷宫有环路，因此你可以通过多条路径到达某个位置。

<GameScene zoom="2" interactive={true}>
  <Block id="upfall:vault_tiles" x="0" y="0" z="0" />
  <Block id="upfall:vault_tiles" x="1" y="0" z="0" />
  <Block id="upfall:vault_glass" x="0" y="1" z="0" />
  <Block id="upfall:frost_glass" x="1" y="1" z="0" />
  <Block id="upfall:shifting_chest" x="1" y="1" z="1" p:facing="north" />
  <Block id="upfall:vault_tiles" x="1" y="0" z="1" />
  <Block id="upfall:vault_lamp" x="1" y="3" z="1" />
  <IsometricCamera yaw="225" pitch="30" />
</GameScene>

## 箱子如何变幻

该箱子会“观察”玩家。如果任何玩家满足以下所有条件，则判定为**被观察**：**所有**

- 箱子位于 **64 块 ** 范围内。
- 玩家 **看向它**（箱子必须位于你视野中心约 50 度范围内）。
- 存在 **纯净的视线**（玻璃是透明的；不透明方块、关闭的门和霜冻玻璃会阻挡视线）。
- 箱子是 **被照亮的**（光照等级达到 4 或以上）**或**玩家正持有光源。

如果玩家在附近但箱子 **未被观察到**且没有人打开它的界面，它 **会传送**到另一个没人注视的空闲箱子位置，并伴随火花和声音。随后它将至少等待 **1.5 秒**才能再次跳跃，并携带其内容物一起移动。

打开箱子，只要你注视着内容物，它就会留在原地。**箱子在打开状态下无法移动。**

### 如何捕捉它

1. 在 **不移开视线**的情况下走向箱子。侧移，不要转头。
2. 如果你失去了它，找到它去向：火花会标记位置，且箱子总是位于三个位置之一。
3. 穿过迷宫向最近的位置前进，尽可能让箱子保持在视野内。
4. 一旦靠近，就打开它。箱子在打开状态下会保持位置。

一个好技巧：在任何一只手中持有光源（火把即可）。只要你手中有光，箱子在最多 64 块范围内都被视为被照亮，从而破解下方的熄灯陷阱。

## 宝库的陷阱

| 陷阱 | 发生的情况 |
| --- | --- |
| **霜冻玻璃** | 大约每五个迷宫墙壁中有一个是 <ItemLink id="frost_glass" />。当你进入约两个方块范围内时，它会结霜 5 秒并阻挡你的视线，从而给箱子跳跃的时间。 |
| **崩塌地板** | 最多有五个地块区域是 <ItemLink id="crumbling_floor" />。踩在其中一个上，片刻之后它及其相邻的方块会坍塌，让你掉入下方的 **面纱气体**层。在没有人站在缝隙中 10 秒后，地板会重新生长。 |
| **熄灯** | 迷宫中有两个单元是暗色区域。进入其中一个会 **每 <ItemLink id="vault_lamp" /> 关闭** 秒。如果没有自己的光源，箱子将不再被照亮，因此也不再被观测到。 7 秒。如果没有自己的光源，箱子将不再被照亮，因此也将不再被观察到。 |
| **低语** | 当你进入宝库时，有时会听到 **在你身后**的低语。它们只是为了让你转头而设置的饵钓。 |

掉入气体层是宝库真正的危险：你的头部会处于气体中并受到伤害，直到你走到地板下回到前厅的梯子。面纱面具可以消除伤害。

## 战利品

变幻箱（一个 27 槽位的箱子）包含：

- **总是：** 一个 <ItemLink id="quantum_pedestal_blueprint" />。
- **总是：** 2 到 4 <ItemLink id="quantum_stone" />。
- **2 到 4 随机掉落**：闪烁碎片（3 到 8）、量子石（1 到 2）、瓶装面纱气体（1 到 3）、钻石（1 到 3）、末影珍珠（1 到 3）与紫水晶碎片（3 到 8）。

打开箱子将解锁一个进度。

## 展示台

<ItemLink id="pedestal" />是一种装饰性方块，可容纳单个物品：使用物品右击可放置，使用空手右击可取回。在量子展示台周围的八个展示台构成了咒语之环（参见量子章节）。你可以用珍珠石制作它们：

<RecipeFor id="pedestal" />

## 装饰方块

在气体洞穴中发现的四个道具（而非在宝库本身）讲述了那些从未归来的探险家的故事。它们都是装饰性的，且在你击中它们时会立即破碎。

<Row gap="10">
  <BlockImage id="scattered_bones" scale="3" />
  <BlockImage id="abandoned_pickaxe" scale="3" />
  <BlockImage id="cracked_veil_mask" scale="3" />
  <BlockImage id="spent_lantern" scale="3" />
</Row>

- <ItemLink id="scattered_bones" />和<ItemLink id="cracked_veil_mask" />仅作为场景出现。
- <ItemLink id="abandoned_pickaxe" />和<ItemLink id="spent_lantern" />可以用生锈的金属板制作：

<Row gap="10">
  <RecipeFor id="abandoned_pickaxe" />
  <RecipeFor id="spent_lantern" />
</Row>
