---
navigation:
  title: "苍穹食草兽"
  icon: upfall:skygrazer_spawn_egg
  parent: creatures/index.md
  position: 40
item_ids:
  - upfall:skygrazer_spawn_egg
  - upfall:raw_skygrazer_meat
  - upfall:cooked_skygrazer_meat
  - upfall:down_tuft
---

# 苍穹食草兽

<GameScene zoom="3" interactive={true}>
  <Entity id="upfall:skygrazer" />
</GameScene>

苍穹食草兽是 Upfall 的牲畜：一种毛茸茸的食草动物，提供食物和柔软的绒毛。

## 生成位置

- 仅存在于 Upfall 中的苍穹草块上。
- 发现于漂浮群岛（最常见）和垂根，以 2 到 4 个为群。这些生物群系在地形生成时还会放置一些动物。

## 行为

- 在岛屿间游荡，更喜欢草地而非裸地。
- 从[岩颚兽](cragmaw.md)内12个方块内逃跑；岩颚兽反过来又会猎杀它。
- 成体在受到伤害时会反击；幼体则会惊慌逃跑。

## 属性

| 属性 | 数值 |
|---|---|
| 生命 | 22 (11 心脏) |
| 近战伤害 | 4 (强力击退) |
| 经验 | 2 |

## 繁殖

喂给两只成体 <ItemLink id="cloudberry" /> 或 <ItemLink id="gildfruit" /> 以进入爱慕模式。当你持有其中任何一种时，它们也会跟随你。成体之间会产出幼体。

## 掉落物

- <ItemLink id="raw_skygrazer_meat" />: 1 到 3（如果动物在火中死亡，则已是熟的）。
- <ItemLink id="down_tuft" />: 1 到 3。
- 抢夺效果每等级可额外增加最多 1 个。

### 熟肉

<RecipeFor id="cooked_skygrazer_meat" />

在熔炉、烟熏炉或营火中烹饪。生肉恢复 3 饥饿值；熟肉恢复 8 饥饿值并具有高饱和度。

### 绒羽簇

四根羽毛可以合成白色羊毛，因此这群动物是可再生羊毛的来源。

<Recipe id="upfall:white_wool_from_down_tuft" />

## 提示

- 在苍穹草地上建造带围栏的牧场；将其远离岩颚兽区域和开放边缘。
- 云莓是成本最低的繁殖食物。
