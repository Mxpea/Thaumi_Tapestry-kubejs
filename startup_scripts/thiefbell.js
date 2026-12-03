// 盗铃者之戒 — 物品注册（启动脚本，改动后必须完全重启游戏/服务器）
// 槽位复用整合包已有的 ring；物品通过 curios:ring 物品标签获得装备资格。
// 整个文件包在 IIFE 里，避免和其他启动脚本的顶层变量重名。
(function () {
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')

  StartupEvents.registry('item', event => {
    // 第二个参数 'kubecurios:curio' 表示使用 KubeCurios 的饰品 Builder
    event.create('thiefbell:thief_bell_ring', 'kubecurios:curio')
      // 声明可放入 ring 功能格，同时把物品加入 KubeCurios 的槽位白名单
      .slot('ring')
      // 物品显示名（会写入语言文件）
      .displayName('盗铃者之戒')
      // 自定义贴图：assets/thiefbell/textures/item/thief_bell_ring.png
      // KubeJS 会自动生成 items/ 下的物品模型定义和 models/item/ 下的模型
      .texture('thiefbell:item/thief_bell_ring')
      // 手写提示，每条一行；改效果数值时记得同步这里的文案
      .tooltip('潜行时：隐身、失明 III；仅自己可见周围 20 格内生物的发光描边')
      .tooltip('潜行时：移速 +5%')
      .tooltip('敌对生物察觉距离 -25%')
      .tooltip('潜行攻击：15% 击落目标一件携带物')
      .tooltip('潜行攻击：30% 掷一次目标战利品表')
      .tooltip('战利品偷取：每只生物最多成功 2 次；最大生命值 ≥200 时无效')
      .tooltip('背后潜行攻击：伤害 ×2，击杀掉落翻倍')
      // 敌对怪物察觉距离 -25%（常驻，KubeCurios 没有“随潜行开关”的接口）
      .hostileDetectionRangePercent(-25)
      // 卸下戒指时：如果潜行效果还挂着（无限时长），立刻清理，避免永久隐身/失明
      .onUnequip(ctx => {
        const wearer = ctx.entity()
        if (wearer.entityTags().contains('thiefbell_sneak_fx')) {
          wearer.removeEffect($MobEffects.INVISIBILITY)
          wearer.removeEffect($MobEffects.BLINDNESS)
          wearer.removeTag('thiefbell_sneak_fx')
        }
      })
      // 绑定命名效果；这里的 ID 必须和 CurioScripts.define 里的完全一致
      .script('thiefbell:thief_bell_ring')

    // 启动日志：确认物品注册成功，方便排查
    console.info('[thiefbell] 已注册物品 thiefbell:thief_bell_ring')
  })
})()
