# 《秘术织锦》D&D 主题饰品（`tt:` · v3.1）安装与验证清单

## 目标基线

- Minecraft Java Edition `26.1.2` · NeoForge `26.1.2.130`
- KubeJS `26.1.2-8.0.8` · Rhino `2101.2.8-build.91`
- Curios `15.0.0+26.1.2` · KubeCurios `1.3.7`（按仓库 `gradle.properties` 核对）
- LootJS `26.1.2-neoforge-4.0.0` · Lootr `1.23.38.123`

## 目录覆盖与合并说明

压缩包根目录对应 `Thaumi_Tapestry-kubejs` 仓库根目录（即游戏实例的 `kubejs/` 目录），直接解压合并后**需完全重启客户端与服务端**（新增启动期物品、`MobEffect` 与伤害类型无法仅靠 `/reload` 生效）：

- `startup_scripts/tt_dnd.js`：注册 10 件饰品与 `tt:warding_bond_box`（共 11 个物品）
- `startup_scripts/tt_dnd_core.js`：注册 2 个自定义正面 `MobEffect`（`tt:arcane_concentration`、`tt:bloodrage`）、统一 `LivingDamageEvent$Pre` 加算汇合与全部运行时事件
- `startup_scripts/tt_dnd_<item>.js`（9 个）：`01`、`03–10` 的顶层 `CurioScripts.define(...)` 命名效果入口（`02` 纯由 `onEquip`/`onUnequip` 与核心事件驱动，不造空定义以符合 `CurioScripts.java` 非空回调约束）
- `server_scripts/tt_dnd_recipes.js`：4 张 3×3 普通工作台有序合成表（02 / 04 / 05 / 10，无研究）
- `server_scripts/tt_dnd_loot.js`：LootJS `4.0.0` 独立宝箱附加池（01 / 03 / 06 / 07 / 08 / 09，共 35 条表注入）
- `server_scripts/tt_dnd_tags.js`：通过 `ServerEvents.tags('item', ...)` 挂载 `curios:<slot>`，不覆盖仓库现有 `data/curios/tags/item/*.json`
- `server_scripts/tt_dnd_box_use.js`：`tt:warding_bond_box` 右键拆封生成 2 件共享独立 `pair_id` 的不可堆叠 `tt:warding_bond`
- `client_scripts/tt_dnd_tooltip_sync.js`：`tt:dnd_sync` 客户端展示缓存接收与登出清理
- `assets/tt/lang/{zh_cn,en_us}.json`：中英语言键（`09` 默认名为「寻宝金纹镯」防剧透）与自定义伤害死亡文案
- `assets/tt/textures/item/*.png`（12 张，含显形拟态怪手镯图标）与 `assets/tt/textures/mob_effect/*.png`（2 张）：经移植版 Sprite Fusion Pixel Snapper 网格对齐与调色板量化处理，全部为真 RGBA 且零半透明边缘像素（`semi = 0`）
- `data/tt/curios/slots/{charm,necklace,head,belt,ring,bracelet,hands}.json`：沿用仓库 `data/prismwing/curios/slots/*.json` 写法，无 `replace: true`，保留 `["curios:tag", "kubecurios:whitelist"]`
- `data/tt/curios/entities/player_slots.json`：为 `#curios:player_like` 挂载 `bracelet` 与 `hands` 两个饰品槽
- `data/tt/damage_type/{warding_bond_sync,warding_bond_backlash,chaos_bolt}.json`：自定义伤害类型（`chaos_bolt` **不在**穿甲标签内，正常吃护甲）
- `data/minecraft/tags/damage_type/bypasses_armor.json`：**唯一与仓库同名的文件**；已设为 `"replace": false` 并完整保留原有的 `"naic:clock_stop"`，合并前如其他分支新增了条目请手动并入 `values`

## 已知实现边界与注意点

1. **`CurioBuilder.slotGlow` 静态限制**：核对 KubeCurios `1.3.7` 的 `CurioBuilder.java` 后，`slotGlow(int rgb, String mode)` 仅接受静态色值与 `'solid' | 'pulse' | 'ready'`，不支持动态 Lambda。因此主动饰品统一使用 `'ready'` 静态辉光，`09` 刻意不挂静态辉光防剧透，各饰品动态状态改为通过 `.slotBadge`、`.slotBar` 与 `.dynamicTooltip` 表达。
2. **`05` 吟游之琴银锭标签**：`server_scripts/tt_dnd_recipes.js` 使用 `#c:ingots/silver`（兼容 `anvilcraft:silver_ingot` 等银锭）；若包内移除该标签，直接替换为 `'anvilcraft:silver_ingot'` 即可。
3. **LootJS `26.1.2-neoforge-4.0.0` 写法**：`server_scripts/tt_dnd_loot.js` 避开了 `Item.of(...)`，改为 `BuiltInRegistries.ITEM.getValue(Identifier.parse(...))`，概率条件 `c.randomChance(chance)` 直接传入纯数字；若某战利品表 ID 在目标实例不存在，会打印 `[tt_dnd] 跳过不存在的战利品表` 并跳过，不会中断加载。
4. **`MobEffect.modifyAttribute` 兜底**：`startup_scripts/tt_dnd_core.js` 对两个自定义药水的 `modifyAttribute` 加了 `try/catch`，若实例内 KubeJS 签名不同会自动回退到同 `Identifier` 的临时属性修饰符。
5. **像素贴图尺寸**：10 件物品与 2 个状态图标为 `32×32` 画布，`concentration_amulet.png` 为 `24×24`（均为 1:1 真实像素网格无损导出，Minecraft 会自动按正方形 UV 缩放渲染）。

## 静态检查记录（已完成）

- 全量 `.js` 文件通过 `node --check` 语法检查
- 全量 `.json` 文件通过 UTF-8 与 JSON 解析校验
- 交叉校验：全部 13 张贴图存在、为 RGBA、`alpha ∈ {0, 255}`；全部 `.script('tt:...')` 与 `CurioScripts.define('tt:...', ...)` 一一匹配；`bypasses_armor.json` 含 `"replace": false` 与 `"naic:clock_stop"` 且不含 `tt:chaos_bolt`；不含 `Item.of`（`tt_dnd_loot.js`）、`stack.id`、`.location()`、`displayClientMessage`、`madmans_dreams`、`minecraft:chain` 与 8 条吐槽语录/11 条风味短句逐字一致

## 第 3 轮日志排查修复记录

1. **主世界时钟 `ServerLevel#getGameTime()` 缺失**（`startup_scripts/tt_dnd_core.js`）：改用 `server.overworld().getLevelData().getGameTime()`（失败时回退 `server.getTickCount()`），修复睡醒事件、服务端 Tick、伤害前/死亡事件、登录同步以及依赖游戏刻的主动/Tick 回调。
2. **`LivingDamageEvent$Post#getNewDamage()` 缺失**（`startup_scripts/tt_dnd_core.js`）：改用 `event.getHealthDamage()`（与 NeoForge `26.1.2` / `KubeCurios` 一致），保留 `LivingDamageEvent$Pre` 的 `getNewDamage()` / `setNewDamage()`。
3. **`ItemStack#set` 触发 KubeJS `kjs$self` `IncompatibleClassChangeError`**（`server_scripts/tt_dnd_box_use.js`、`startup_scripts/tt_dnd_core.js`）：读取改走 `stack.getComponents()`，写入改走 `CustomData.set(DataComponents.CUSTOM_DATA, stack, tag)` 并附带 `DataComponentPatch` 回退；双匣启封与 `09` 投喂金粒均改为写入并回读校验成功后再消耗物品。
4. **LootJS `4.0.0` 拒绝 `ConstantValue.exactly(chance)`**（`server_scripts/tt_dnd_loot.js`）：35 个目标表 ID 均已确认存在，概率参数改为纯数字 `chance`。
5. **`bracelet` / `hands` 槽位未分配给玩家**：新增 `data/tt/curios/entities/player_slots.json`，将两槽挂到 `#curios:player_like`。
6. **`07` 嘲讽、聊天播报与回调可观测性**（`startup_scripts/tt_dnd_core.js`、`startup_scripts/tt_dnd.js` 及 9 个 `startup_scripts/tt_dnd_<item>.js`）：聊天发送优先走 `sendSystemMessage`（回退双参版与 `tell` 并告警）；`07` 嘲讽移除空 `catch`，在非创造且 `mob.canAttack(player)` 时补设 `Mob#setLastHurtByMob(player)` 与 `setTarget(player)` 兜底，并在创造模式吸引数为 0 时于动作栏提示；核心 API 同时暴露至顶层 `var ttDnd` 与 `global.ttDnd`（含 `global.put`），9 个命名脚本改为顶层调用 `CurioScripts.define` 并在运行时缺失时报错一次，所有导出的回调均包裹异常日志（主动技能报错时自动退回冷却）。

### 第 4 轮修复记录（当前包体：47 文件 / 14 张像素贴图）

1. **`09` 拟态怪手镯显形改名与双图标切换**（`startup_scripts/tt_dnd_core.js`、`assets/tt/lang/{zh_cn,en_us}.json` 及新增 `gilded_treasure_bangle_revealed` 贴图 / 模型 / 物品定义）：`setStackComponent` 升级为 4 级回退并带回读校验（优先反射调用原生 `ItemStack#set(DataComponentType, Object)`，次选 `PatchedDataComponentMap#set`，最后回退显式签名 `applyComponentsAndValidate` / `applyComponents`），绕过 Rhino `kjs$` 重映射冲突；显形后写入 `DataComponents.ITEM_NAME`（`item.tt.gilded_treasure_bangle_revealed`，保留黄色 `uncommon` 稀有度与非斜体，且自动保留玩家铁砧 `CUSTOM_NAME` 改名）与 `DataComponents.ITEM_MODEL`（`tt:gilded_treasure_bangle_revealed`，`44×44` 无损像素对齐 RGBA 拟态张口图标），并在初次显形、显形后 tick、装备、登录与重生时自动补全已有存档中已显形的手镯。
2. **`05` 吟游之琴无响应与 `07` 毒舌羽饰无嘲讽/无冷却**（`startup_scripts/tt_dnd_core.js`）：两处共用根因为调用了 `level.players()`（KubeJS `26.1.2` 为属性而非无参方法），抛错后被 `safeHook` 捕获并自动退回冷却，打断了 `05` 治疗与提示及 `07` 嘲讽循环与提示（同时波及 `06` 狂野魔潮 5% 播报）；已统一改为经 `getLevelPlayers(level)`（优先 `server.getPlayerList().getPlayers()` 按维度过滤），并将 `07` 播报段单独包裹 `try/catch`。
3. **`04` 猎印徽记超时后描边残留**（`startup_scripts/tt_dnd_core.js`）：`CuriosUtils.setEntityGlow` 持续时长由 `0`（`Long.MAX_VALUE` 永不过期）改为 `1200` tick（60 秒）；猎印记录补充缓存 `targetId` 与 `targetRef`；`findEntityInDim` 增加 `getAllLevels()` 回退与显式 `getEntity(int)` / `getEntity(java.util.UUID)` 重载调用及限频日志，`clearMarkOnly` 去重尝试清除并在结束后置空引用。
4. **`01` 预兆棱骰与 `05` 吟游之琴改为躺床 3 秒触发**（`startup_scripts/tt_dnd_core.js`、`startup_scripts/tt_dnd.js`）：每 5 tick 检测主世界存活玩家的 `isSleeping()` 状态，连续躺满 `60` tick（3 秒）即触发休整（默认每游戏日或满 20 分钟 / `24000` tick 限一次，含 200 tick 同次入睡防抖，并与 `PlayerWakeUpEvent` 去重兼容瞬睡模组）；`05` 的 `+2` 生命骰回复共享 3 秒躺床触发并使用独立每日/20 分钟冷却。

### 第 5 轮热修记录（当前包体：47 文件 / 14 张像素贴图）

1. **移除触发 KubeJS 类过滤器的反射导入**（`startup_scripts/tt_dnd_core.js`）：第 4 轮在脚本顶部引入的 `java.lang.Class` / `java.lang.reflect.Array` 在启动时被 KubeJS Rhino 类过滤器拦截（`tt_dnd_core.js#5`），导致 `tt_dnd_core.js` 未能加载；现已彻底删除反射类加载与 `.getClass()` 调用，`setStackComponent` 改为 8 级无反射直调/显式签名回退并保留回读校验（依次尝试显式签名 `ItemStack#set`、底层 `PatchedDataComponentMap#set`、显式 `kjs$set` / `stack.set`，以及 `DataComponentPatch` 的 `applyComponentsAndValidate` / `applyComponents` / `applyPatch`）。

### 第 6 轮热修记录（当前包体：47 文件 / 14 张像素贴图）

1. **彻底移除 `ItemStack` 上的 `set` / `kjs$set` 调用以消除 `IncompatibleClassChangeError` 踢人崩溃**（`startup_scripts/tt_dnd_core.js`）：第 5 轮日志已确认全部脚本（`31/31` startup、`8/8` client、`34/34` server）、`35` 个 LootJS 宝箱池与 `20` 条新增配方均零报错零警告加载；但在佩戴已显形的 `09` 拟态怪手镯时，`setStackComponent` 原 Tier 1 仍经 `ItemStack` 显式签名触发了 KubeJS `26.1.2-8.0.8` 的 `DataComponentAccessor.kjs$set` → `ItemStack.kjs$self` 默认方法菱形冲突。因 `IncompatibleClassChangeError` 属于 JVM `Error`，Rhino 的 JS `try/catch` 无法拦截，导致未能回退并被 Neruina 踢出。现已从 `setStackComponent` 删除全部 3 条经 `ItemStack` 写入 `set` / `kjs$set` 的分支（全包复核无其他调用点），仅保留 5 条绕开 `ItemStack.kjs$self` 的路径并逐级回读校验：1) `PatchedDataComponentMap#set` 显式签名、2) `PatchedDataComponentMap#set` 直调、3) `PatchedDataComponentMap#applyPatch`、4) `ItemStack#applyComponentsAndValidate`、5) `ItemStack#applyComponents`。

## 游戏内运行验证清单（全部：未测）

> 当前环境无 Minecraft `26.1.2` 游戏进程与模组 JAR，以下所有运行期项目均为 **未测**，请合入测试实例重启后逐项核实。

- [ ] **未测** 启动零报错：客户端与服务端日志均无 `[tt_dnd]` 错误、`RhinoException` 或 `Missing texture`；`JEI` 中 11 个物品图标锐利无黑紫块，且 `09` 显示为「寻宝金纹镯」无拟态剧透。
- [ ] **未测** 槽位装备与白名单：`charm`、`necklace`、`head`、`belt`、`ring`、`bracelet`、`hands` 均可正常穿戴，且不影响 `prismwing` / `naic` / `thiefbell` 既有饰品。
- [ ] **未测** 合成表（02 / 04 / 05 / 10）：工作台可正常合成，尤其确认 `minecraft:iron_chain` 与 `#c:ingots/silver` 匹配。
- [ ] **未测** LootJS 宝箱池（01 / 03 / 06 / 07 / 08 / 09）：检查启动日志输出 `LootJS 已注入 35 个独立宝箱附加池`（无缺失表警告），并抽查 `/loot` 或 Lootr 箱子。
- [ ] **未测** **01 预兆棱骰**：主世界床上连续躺满 3 秒掷 `1d20` 并播报（同日/20 分钟内重复躺床提示冷却且单人完整睡醒不双掷）；瞬睡跳过夜晚可经 `PlayerWakeUpEvent` 兜底触发；暮色森林等维度不触发；摘下暂停效果、重戴恢复；角标与进度条正常刷新。
- [ ] **未测** **02 圣契双匣与圣契同心链**：右键拆封得 2 件同短码不可堆叠项链；同人双戴无效；同维 `≥3` 人同码失效并提示；`≤10` 格满额 / `15` 格半额 / `≥20` 格断开；淡金光束可见；受伤直接同步等额 `H`（无二次减伤、无递归崩溃、不摇 `03` 暗骰、不续 `10` 血怒、可冲断 `08`）；`≤20` 格真死亡触发 `10` 点穿甲反噬 + 20s 虚弱 I，且不死图腾 / `onFatalDamage` 可拦截。
- [ ] **未测** **03 专注护心镜**：按 `V` 获 30s「奥术专注」正面药水；受有源非零伤触发暗骰（4t 间隔，`d20=20` 必破），举盾全挡与无源持续伤不判；自然到期冷却 30s，打破 / 摘下 / 喝牛奶 / 死亡冷却 180s。
- [ ] **未测** **04 猎印徽记**：32 格视线射线（不穿墙）锁定敌对怪；私有猩红描边需双客户端对照仅佩戴者可见；活跃期按 `V` 拒绝手动换标；`+20% / -15%` 伤害生效；60s 内击杀（含队友补刀）开 6s 免费移印窗；超时 / 超 100 格 / 切维 / 摘下罚 180s 虚弱 I 且猩红描边同步消失（最长 60s 兜底）；佩戴者死亡或目标自然刷没无罚。
- [ ] **未测** **05 吟游之琴**：上限 4 骰绑定玩家持久数据；全员满血按 `V` 不耗骰不进冷却；受伤时自身 `1d8+4`、10 格其他玩家 `1d6+2`；每 3 分钟懒惰回充 1 颗，主世界躺床 3 秒（或睡醒）`+2` 颗（独立每日/20 分钟冷却）。
- [ ] **未测** **06 狂野魔潮戒**：24 格折线光束不穿墙；空射冷却折半 2.5s 且不判浪涌；命中造成 2d8（确认受护甲减伤）与 4 元素特效（雷不召真闪电）；双骰同点延迟 3t 跳弹至 8 格敌怪（最多 3 次）；首发射中 5% 浪涌 5 选 1 均无地形破坏，临时羊无掉落与经验并在 20s 消失，体型畸变在 20s / 死亡 / 重登后恢复。
- [ ] **未测** **07 毒舌羽饰**：16 格空放不进冷却；命中造成 `1d4` 穿甲魔法伤 + 10s 虚弱 I/缓慢 I；20 格内播报 8 条语录之一及击杀破防台词；12 格群嘲敌对与中立生物，且不激怒已驯服宠物与纯被动生物。
- [ ] **未测** **08 拟态不动扣**：骑乘禁触发；空中可锁定最长 8s，转视角/攻击/放方块正常，`allow-flight=false` 服务端不踢人；再按 `V` / 潜行 / 到期冷却 60s 并清 `fallDistance`；单次实掉血 `>40%` 最大生命（含 `02` 同步伤）/ 摘下 / 死亡冷却 120s；下线重登无永久无重力或零移速残留。
- [ ] **未测** **09 贪嘴的拟态怪手镯**：伪装期 60s 内仅显示幸运 `+1.5` 与方块交互距离 `+1`；满 60s 改名为黄色非斜体「贪嘴的拟态怪手镯」、切换为张口拟态图标并弹提示（已铁砧改名者不覆盖；旧存档已显形手镯佩戴即自动补全）；放入箱子/背包时计时暂停不重置；显形后每 5 分钟发饿（角标 `饿`）；仅饥饿态主/副手持金粒按 `V` 可投喂（2 分钟急迫 I + 总幸运 `+2.5`）；饥饿 60s 未喂轻咬 1 点非致命伤并将总幸运压至 `-1`（1 血不致死不破图腾）；显形后非死亡摘下轻咬 2 点非致命伤。
- [ ] **未测** **10 血怒獠牙护手**：按 `V` 获「血怒狂暴」正面药水，仅原版药水栏显示 25s 封顶倒计时（无额外断怒条/HUD）；近战 `+45%`、有源物理 `-25%`、魔法/弹射物 `+25%`、击退抗性 `+50%`；初始 6s 无战断怒，命中非玩家或受有源非零伤刷新至 4s（忽略环境伤与 `02` 同步）；封顶 / 断怒 / 摘下 / 喝牛奶均罚 10s 缓慢 I + 挖掘疲劳 I + 虚弱 I 并冷却 120s；死亡免力竭、冷却 120s。
- [ ] **未测** **加算叠伤与主动轮盘**：同时开启 `03`（`+25%`）+ `04`（`+20%`）+ `10`（`+45%`）对猎物直接近战，确认总倍率为 `×1.90`（而非 `×2.175`）；使用 KubeCurios 内置切换（`左 Alt + V`）正常切换 8 件主动饰品。
