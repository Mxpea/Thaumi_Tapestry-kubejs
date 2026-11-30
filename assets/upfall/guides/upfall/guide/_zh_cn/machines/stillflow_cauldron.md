---
navigation:
  title: "静流炼药锅"
  icon: upfall:leaking_pipe
  parent: machines/index.md
  position: 80
item_ids:
  - upfall:pipe_valve
---

# 静流炼药锅

**静流炼药锅**是一个缓慢充满静流的炼药锅，静流是一种从 Rustworks 的<ItemLink id="leaking_pipe" />中滴落的發光液体。它能将<ItemLink id="kairite_dust" />转化为<ItemLink id="kairite_gear" />（一一对应），这比在工作台上消耗九份粉末要便宜得多。

## 制作一个

1. 制作一个<ItemLink id="leaking_pipe" />（一个<ItemLink id="rusty_pipe" />放在<ItemLink id="kairite_dust" />上方）。
2. 在其下方放置一个空的炼药锅，最多向下放置10个方块，且中间不得有任何固体。
3. 等待。每隔一段时间会掉落一滴液体，炼药锅的等级就会增加。掉落三滴后即可充满。

<GameScene zoom="3" interactive={true}>
  <IsometricCamera yaw="225" pitch="30" />
  <Block id="upfall:leaking_pipe" x="0" y="2" z="0" />
  <Block id="upfall:stillflow_cauldron" x="0" y="0" z="0" p:level="3" />
</GameScene>

## 使用方法

右击一个 **满**的静流炼药锅并使用 <ItemLink id="kairite_dust" />。粉末将被消耗，你将获得一个 <ItemLink id="kairite_gear" />，且炼药锅会变回普通的炼药锅。再次在上方放置漏水管道即可重复。

破坏时，它会掉落一个普通的炼药锅。

## 管道阀门

<BlockImage id="pipe_valve" scale="3" float="right" />

<ItemLink id="pipe_valve" /> 是来自 Rustworks 管道系统的装饰性阀门。它不控制气动管道或任何液体。它由生锈板材和生锈管道制成，是停滞引擎中发现的排液阀门的材料。

<RecipeFor id="pipe_valve" />

<br clear="all" />
