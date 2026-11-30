---
navigation:
  title: "加速齿轮"
  icon: upfall:hastening_gear
  parent: machines/index.md
  position: 20
item_ids:
  - upfall:hastening_gear
---

# 加速齿轮

<BlockImage id="hastening_gear" scale="4" float="right" />

**加速齿轮**可以加速它面对的任何物体：熔炉或一片农作物。它在工作时会消耗凯里特粉。

## 合成

锻造一个红石块、一个<ItemLink id="kairite_gear" />和一份[加速齿轮蓝图](index.md)。

<RecipeFor id="hastening_gear" />

## 放置它

该齿轮是一个贴附在方块面上的平面板，并且它**面向你放置它时所看的方向**。它面前的任何物体都会被加速。

<GameScene zoom="3" interactive={true}>
  <IsometricCamera yaw="225" pitch="30" />
  <Block id="minecraft:furnace" x="0" y="0" z="0" />
  <Block id="upfall:hastening_gear" x="1" y="0" z="0" p:facing="west" />
</GameScene>

### 熔炉

如果前面的方块是正在烹饪的熔炉、高炉或烟熏炉，该齿轮每两刻提供一个额外的刻，因此其工作速度大约是**一倍半**。仅在烹饪时消耗燃料。

### 农作物

否则，该齿轮会提升其前方两个方块为中心区域内 3x3x3范围内的生长植物。农作物、茎干、树苗、可可、甜浆果和下界疣会受到影响，且它们的生长速度大约会**翻倍**。仅在区域内仍有物体在生长时才会消耗燃料。

## 燃料

使用<ItemLink id="kairite_dust" />或<ItemLink id="kairite_gear" />右击齿轮。用空手右击可查看燃料百分比。一个满的储罐大约可提供20分钟的激活工作时间；一份粉末大约价值两分钟，一个齿轮大约价值十八分钟。

漏斗或其他自动化装置也可以插入凯里特粉。比较器可读取燃料等级。如果你破坏齿轮，未消耗的燃料会以凯里特粉的形式返回。
