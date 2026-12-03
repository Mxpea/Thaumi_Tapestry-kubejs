---
navigation:
  title: "机器与量子"
  icon: upfall:kairite_gear
  position: 60
item_ids:
  - upfall:pneumatic_pipe_blueprint
  - upfall:void_tether_blueprint
  - upfall:rewinder_blueprint
  - upfall:hastening_gear_blueprint
  - upfall:phase_watch_blueprint
  - upfall:gearlift_blueprint
  - upfall:veil_mask_blueprint
  - upfall:quantum_pedestal_blueprint
---

# 机器与量子

Upfall 有两种设备。**发条机器**是由回收的计划建造的，并运行在<ItemLink id="kairite_gear" />或<ItemLink id="kairite_dust" />上。**量子设备**仅在有人观察它们时才起作用。

<SubPages icons={true} />

## 蓝图

你无法从零开始制作机器。每一种机器都需要一份**蓝图**，即包含计划的锻造模板。

<ItemGrid>
  <ItemIcon id="gearlift_blueprint" />
  <ItemIcon id="hastening_gear_blueprint" />
  <ItemIcon id="phase_watch_blueprint" />
  <ItemIcon id="pneumatic_pipe_blueprint" />
  <ItemIcon id="rewinder_blueprint" />
  <ItemIcon id="void_tether_blueprint" />
  <ItemIcon id="veil_mask_blueprint" />
  <ItemIcon id="quantum_pedestal_blueprint" />
</ItemGrid>

### 使用蓝图

打开锻造台并填满三个槽位。每次锻造操作都会**消耗**蓝图，就像原版锻造模板一样。

| 蓝图 | 基底 | 添加 | 结果 |
|---|---|---|---|
| 齿轮升降机蓝图 | 活塞 | <ItemLink id="kairite_gear" /> | 2 <ItemLink id="gearlift" /> |
| 加速齿轮蓝图 | 红石块 | <ItemLink id="kairite_gear" /> | <ItemLink id="hastening_gear" /> |
| 相位手表蓝图 | 时钟 | <ItemLink id="kairite_gear" /> | <ItemLink id="phase_watch" /> |
| 气动管道蓝图 | 铜块 | <ItemLink id="kairite_gear" /> | 8 <ItemLink id="pneumatic_pipe" /> |
| 回溯器蓝图 | 铁砧 | <ItemLink id="kairite_gear" /> | <ItemLink id="rewinder" /> |
| 虚空系绳蓝图 | 末影珍珠 | <ItemLink id="kairite_gear" /> | <ItemLink id="void_tether" /> |
| 面纱面具蓝图 | 铁头盔 | <ItemLink id="kairite_gear" /> | <ItemLink id="veil_mask" /> |
| 量子展示台蓝图 | <ItemLink id="pedestal" /> | <ItemLink id="quantum_stone" /> | <ItemLink id="quantum_pedestal" /> |

### 在哪里找到蓝图

- **停滞引擎**（Rustworks 的废弃泵房）的箱子里有蓝图。密封的宝库每次访问可提供一到两个发条蓝图。面纱面具蓝图是主厅中最常见的发现。
- Rustworks 中损毁的 **停滞自动机**可能携带一个发条蓝图，尽管大多数里面什么都没有。
- **位移宝库**总是包含一个量子展示台蓝图。

回溯器、虚空系绳和加速齿轮的蓝图比相位手表、齿轮升降机和气动管道的蓝图更稀有。

### 复制蓝图

一旦你拥有了一份蓝图，就永远不需要再次寻找它。将其与七个<ItemLink id="kairite_dust" />和一个<ItemLink id="rustslate" />一起合成，即可获得两份副本：

<RecipeFor id="gearlift_blueprint" />

本章中的所有蓝图都适用相同的图案。

## 燃料

加速齿轮和回溯器消耗凯莱特。一个<ItemLink id="kairite_dust" />价值9单位，一个<ItemLink id="kairite_gear" />价值81单位（九个粉可合成一个齿轮）。右击机器并使用其中任何一种物品即可为其补充燃料。
