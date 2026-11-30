---
navigation:
  title: "齿轮升降机"
  icon: upfall:gearlift
  parent: machines/index.md
  position: 10
item_ids:
  - upfall:gearlift
---

# 齿轮升降机

<BlockImage id="gearlift" scale="4" float="right" />

**齿轮升降机**是一种短距离升降机。将齿轮升降机垂直排列，你就可以在它们之间瞬间上下移动。

## 合成

将活塞、一<ItemLink id="kairite_gear" />和[齿轮升降机蓝图](index.md)一起锻造。一次操作可获得两个齿轮升降机。

<RecipeFor id="gearlift" />

## 使用方法

- 站在齿轮升降机上并**跳跃**即可上升到上方的下一个齿轮升降机。
- 站在齿轮升降机上并**潜行**即可下降到下方的那个。

目标必须位于同一列内的64方块内，且其上方需要两个纯净的空间方块。没有空间的齿轮升降机将被跳过，并尝试下一个。你将站在目标顶部到达，且你的坠落距离将重置。

每次乘坐之间有短暂的冷却时间。旁观者和坐骑骑乘者无法使用它。

<GameScene zoom="2" interactive={true}>
  <IsometricCamera yaw="225" pitch="30" />
  <Block id="upfall:gearlift" x="0" y="0" z="0" />
  <Block id="upfall:gearlift" x="0" y="5" z="0" />
</GameScene>

## 提示

- 齿轮升降机既不需要燃料也不需要红石。
- 仅水平位置重要：所有齿轮升降机必须共享相同的X和Z坐标。
