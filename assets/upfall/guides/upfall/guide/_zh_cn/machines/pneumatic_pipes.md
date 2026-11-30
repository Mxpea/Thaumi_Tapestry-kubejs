---
navigation:
  title: "气动管道"
  icon: upfall:pneumatic_pipe
  parent: machines/index.md
  position: 70
item_ids:
  - upfall:pneumatic_pipe
  - upfall:pneumatic_pipe_entrance
  - upfall:pneumatic_pipe_exit
---

# 气动管道

<BlockImage id="pneumatic_pipe" scale="4" float="right" />

**气动管道**是依靠氧气推动的铜管。它们可以将 **物品与玩家**从入口传输到出口，并能绕过拐角、穿过墙壁，速度约为每秒 16 块。

## 部件

| 部件 | 角色 |
|---|---|
| <ItemLink id="pneumatic_pipe" /> | 自动连接到相邻的管道、入口和出口。 |
| <ItemLink id="pneumatic_pipe_entrance" /> | 线路起点。其开口会吞入物品并让玩家进入。 |
| <ItemLink id="pneumatic_pipe_exit" /> | 线路终点。插入或排出到达的物体。 |

### 合成

锻造一个铜块、一个 <ItemLink id="kairite_gear" /> 以及一个 [Pneumatic Pipe Blueprint](index.md) 以获得 8 管道。

<RecipeFor id="pneumatic_pipe" />

入口与出口是一个管道加上一个原版方块（入口为漏斗，出口为投掷器）：

<RecipeFor id="pneumatic_pipe_entrance" />

<RecipeFor id="pneumatic_pipe_exit" />

## 构建网络

入口与出口都有一个 **开口**：即你放置它们时点击的侧面。它们永远不会通过开口连接。管道可以在每个侧面连接。

<GameScene zoom="3" interactive={true}>
  <IsometricCamera yaw="225" pitch="30" />
  <Block id="upfall:pneumatic_pipe_entrance" x="0" y="0" z="0" p:facing="up" />
  <Block id="upfall:pneumatic_pipe" x="1" y="0" z="0" p:west="true" p:east="true" />
  <Block id="upfall:pneumatic_pipe" x="2" y="0" z="0" p:west="true" p:east="true" />
  <Block id="upfall:pneumatic_pipe_exit" x="3" y="0" z="0" p:facing="up" />
</GameScene>

1. 放置一个入口，使其开口朝向你将要掉落物品或进入的方向。
2. 从入口向任何方向延伸管道，包括垂直方向。
3. 最后用一个开口指向目标（箱子、熔炉或开放空间）的出口结束。

入口与出口也可以直接相互接触。一条路线的最长跨度约为 512 个方块。如果连接了多个出口，则使用 **最近**的一个。如果你破坏了路线上的管道，线路将被切断，入口将停止接收物品。

## 移动物品

入口接收：

- 位于其开口前的物品实体。
- 由漏斗或其他自动化装置插入的物品。

物品通过管道传输，然后出口尝试将其插入到其开口前的物品栏中。任何无法放入的物品都会从开口中被吹出。每个入口最多可有 256 个物品在传输中。

## 移动玩家

站在入口开口前并 **潜行**。你将被拉入并以爬行姿势在管道中移动到前方有空余空间的最近出口，并在那里被弹出。你不会在旅途中受到任何掉落伤害，且暂时无法再次进入。如果管道在移动过程中被破坏，你将被弹出。

如果无法到达任何出口，入口会发出咔哒声且没有任何反应。
