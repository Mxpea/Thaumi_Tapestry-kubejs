---
navigation:
  title: "迷雾水母"
  icon: upfall:mistjelly_spawn_egg
  parent: creatures/index.md
  position: 30
item_ids:
  - upfall:mistjelly_spawn_egg
  - upfall:mist_gel
  - upfall:cloudberry_jelly
---

# 迷雾水母

<GameScene zoom="2" interactive={true}>
  <Entity id="upfall:mistjelly" />
</GameScene>

迷雾水母是一种发光的鲎，漂浮在薄雾层上方的空气中，成群缓慢漂浮。

## 生成位置

- 仅存在于 Upfall 中，高度在 Y 36 至 72 之间，且在其下方 24 个方块内存在薄雾或致密云层中的空气或薄雾中。
- 在迷雾海中常见；也可在漂浮群岛、垂根和锈蚀工坊中发现。不在镶金脊背中。
- 以 1 到 3 个为一组生成。

## 行为

- 只要没人伤害它，它就是温顺的，会在其高度带周围缓慢漂浮。
- 受到攻击时，它会攻击攻击者，且 12 个方块内的每只迷雾水母都会加入战斗。
- 每次刺击都会造成伤害并施加 4 秒的缓慢 II 效果；它大约每 1.2 秒可以刺击一次。
- 在 30 秒后或当你远离超过 30 个方块时，它会失去兴趣。

## 属性

| 属性 | 数值 |
|---|---|
| 生命 | 16（8 点生命值） |
| 近战伤害 | 5 |
| 经验 | 4 |

## 掉落物

- <ItemLink id="mist_gel" />：1 到 3（抢夺等级每级增加高达 1）。
- <ItemLink id="mistglow_crystal" />：被玩家杀死时有 8% 几率；每级抢夺增加 3%。

## 云莓果冻

迷雾凝胶是提供无重力效果的食物的基底（参见 [Upfall](../world/index.md)）。

<RecipeFor id="cloudberry_jelly" />

食用它可恢复 6 饥饿值，并总是提供 12 秒的无重力效果。它会留下碗并堆叠至 16。原材料：2 迷雾凝胶，2 <ItemLink id="cloudberry" />，1 碗。

## 提示

- 千万不要戳弄集群中的单只果冻：整个群体都会做出反应。在远处逐一击杀它们，或者让它们安 undisturbed。
- 在开阔的苍穹上，缓慢效果非常危险；请从带有边缘的平台进行战斗。
