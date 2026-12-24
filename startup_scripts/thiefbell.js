// 盗铃者之戒 — 物品注册（启动脚本，改动后必须完全重启游戏/服务器）
// 槽位复用整合包已有的 ring；物品通过 curios:ring 物品标签获得装备资格。
// 整个文件包在 IIFE 里，避免和其他启动脚本的顶层变量重名。
(function () {
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')

  // ---- 提示样式：默认只显示精简摘要，按住 Shift 展开分组说明 ----
  const SHIFT_TITLE = $Component.literal('详细说明').withColor(0xD8DEE9)
  const C_INFO = 0xC8D3E0
  const C_GOOD = 0x7AE582
  const C_GOLD = 0xFFE6A0
  const C_CYAN = 0x45E3FF
  const C_WARN = 0xFBBF24
  const C_BAD = 0xF87171
  const C_LORE = 0x9AA5B1

  // 单行文字 + 颜色（italic 为 true 时斜体，用作风味文案）
  function styled(text, color, italic) {
    var comp = $Component.literal(text).withColor(color)
    return comp.setStyle(comp.getStyle().withItalic(italic === true))
  }

  // 风味文案：斜体灰
  function lore(text) {
    return styled(text, C_LORE, true)
  }

  // 一行「[标签] 内容」：标签用主色，内容用浅色
  function detail(color, label, text) {
    return styled('[' + label + '] ', color, false).append(styled(text, C_INFO, false))
  }

  function clientState() {
    if (typeof global !== 'undefined' && global) {
      if (typeof global.thiefbellGetClientState === 'function') return global.thiefbellGetClientState()
      if (typeof global.get === 'function') {
        var getter = global.get('thiefbellGetClientState')
        if (typeof getter === 'function') return getter()
      }
    }
    return null
  }

  function clientRemTicks(st, key, player) {
    if (!st || !player || !player.level) return 0
    var base = st[key] || 0
    if (base <= 0) return 0
    var elapsed = Number(player.level.getLevelData().getGameTime()) - (st.recvTick || 0)
    if (elapsed < 0) elapsed = 0
    return Math.max(0, base - elapsed)
  }

  function fmtSec(ticks) {
    return (ticks / 20.0).toFixed(1) + ' 秒'
  }

  function fmtMinSec(ticks) {
    var total = Math.ceil(ticks / 20.0)
    var m = Math.floor(total / 60)
    var s = total % 60
    if (m <= 0) return s + ' 秒'
    return m + ' 分 ' + (s < 10 ? '0' : '') + s + ' 秒'
  }

  function fmtBadgeSec(ticks) {
    var sec = Math.ceil(ticks / 20.0)
    if (sec <= 0) return null
    if (sec >= 100) return Math.ceil(sec / 60.0) + 'm'
    return sec + 's'
  }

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
      // 接入 KubeCurios 屏幕战斗 HUD（左下角常驻图标，配合下方角标/进度条/就绪描边显示冷却）
      .hudDisplay()
      .slotGlow(0x45E3FF, 'ready')
      .slotBadge(ctx => {
        var player = ctx.player()
        var st = clientState()
        if (ctx.equipped() && st) {
          var carryRem = clientRemTicks(st, 'carryRem', player)
          if (carryRem > 0) return '扒' + Math.ceil(carryRem / 20.0)
          var veilRem = clientRemTicks(st, 'veilRem', player)
          if (veilRem > 0) return '隐'
        }
        if (st) {
          var penRem = clientRemTicks(st, 'penRem', player)
          if (penRem > 0) return '罚'
        }
        if (ctx.onCooldown()) return fmtBadgeSec(ctx.cooldownTicks())
        return null
      }, 0xFBBF24)
      .slotBar(ctx => {
        var player = ctx.player()
        var st = clientState()
        if (ctx.equipped() && st) {
          var carryRem = clientRemTicks(st, 'carryRem', player)
          if (carryRem > 0) return Math.min(1, carryRem / 60.0)
          var veilRem = clientRemTicks(st, 'veilRem', player)
          if (veilRem > 0) return Math.min(1, veilRem / 300.0)
        }
        if (st) {
          var penRem = clientRemTicks(st, 'penRem', player)
          if (penRem > 0) return Math.min(1, penRem / 200.0)
        }
        if (ctx.onCooldown()) return ctx.cooldownProgress()
        return -1
      }, 0xFBBF24)
      // 默认折叠：精简摘要 + 实时冷却状态 + KubeCurios 自动生成的「按住 Shift 查看 详细说明」
      .dynamicTooltip(ctx => {
        ctx.line(styled('佩戴：移速 +15% · 敌对察觉 -50%', C_GOOD, false))
        ctx.line(styled('偷取：击落携带物 25% · 掷战利品 30%', C_GOLD, false))
        var player = ctx.player()
        var st = clientState()
        var carryRem = (ctx.equipped() && st) ? clientRemTicks(st, 'carryRem', player) : 0
        var veilRem = (ctx.equipped() && st) ? clientRemTicks(st, 'veilRem', player) : 0
        var penRem = st ? clientRemTicks(st, 'penRem', player) : 0
        var activeTicks = ctx.onCooldown() ? ctx.cooldownTicks() : 0
        if (veilRem > 0) {
          ctx.line(styled('主动 [V]：隐身生效中 · 剩余 ' + fmtSec(veilRem), C_CYAN, false))
        } else if (penRem > 0) {
          ctx.line(styled('主动 [V]：代价窗口 ' + fmtSec(penRem) + (activeTicks > 0 ? ' · 冷却 ' + fmtMinSec(activeTicks) : ''), C_BAD, false))
        } else if (activeTicks > 0) {
          ctx.line(styled('主动 [V]：冷却中 · ' + fmtMinSec(activeTicks), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：已就绪', C_GOOD, false))
        }
        if (carryRem > 0) {
          ctx.line(styled('扒窃冷却：' + fmtSec(carryRem) + '（连点重置）', C_WARN, false))
        } else {
          ctx.line(styled('扒窃冷却：已就绪', C_GOOD, false))
        }
      })
      // 按住 Shift 展开：每类信息只占一行，标签不重复，长句自动换行
      .holdDynamicTooltip('shift', SHIFT_TITLE, ctx => {
        ctx.line(lore('铃声把你的脚步藏进别人耳朵里。'))
        ctx.blank()
        ctx.line(detail(C_GOOD, '常驻', '移速 +15%，敌对生物察觉距离 -50%'))
        ctx.line(detail(C_GOOD, '潜行', '自身隐身 + 失明 III，受到伤害 -10%'))
        ctx.line(detail(C_GOOD, '描边', '周围 20 格生物白色高亮（仅自己可见）'))
        ctx.line(detail(C_GOLD, '偷取', '25% 携带物 · 30% 战利品 · 10% 特殊物品（村民/猪灵/女巫/容器）'))
        ctx.line(detail(C_WARN, '上限', '战利品与携带物每只生物各最多 2 次；战利品对最大生命 ≥200 无效；扒窃尝试间隔 3 秒（连点重置）'))
        ctx.line(detail(C_BAD, '背刺', '背后潜行伤害 ×2，击杀非 Boss 掉落翻倍'))
        ctx.line(detail(C_CYAN, '主动', '默认 V：隐身 + 迅捷 II 15 秒，清 32 格仇恨并压低追击范围'))
        ctx.line(detail(C_BAD, '代价', '结束后 10 秒：造成伤害 -50%，受到伤害 +20%'))
        ctx.line(detail(C_INFO, '冷却', '效果结束后 60 秒；期间潜行与偷取照常'))
        ctx.line(detail(C_WARN, '限制', '隐身时手持物与盔甲仍可见'))
      })
      // 敌对怪物察觉距离 -50%（常驻，KubeCurios 没有“随潜行开关”的接口）
      .hostileDetectionRangePercent(-50)
      // 隐藏 KubeCurios 自动生成的属性/按键 tooltip 行，折叠态保持 2 行；
      // 察觉距离与按键说明已写在上面的明细里。
      .hideAttribute()
      // 主动技能：隐身 + 迅捷 II 15 秒（300 tick）；冷却从效果结束起算 60 秒，
      // 因此总冷却 = 300 + 1200 = 1500 tick（KubeCurios 的冷却从施放瞬间开始计时）
      .activeSkillCooldown(1500)
      // 卸下戒指时：清理潜行效果和主动隐身，避免永久隐身或残留仇恨状态
      .onUnequip(ctx => {
        var wearer = ctx.entity()
        if (wearer.entityTags().contains('thiefbell_sneak_fx')) {
          wearer.removeEffect($MobEffects.INVISIBILITY)
          wearer.removeEffect($MobEffects.BLINDNESS)
          wearer.removeTag('thiefbell_sneak_fx')
        }
        if (wearer.entityTags().contains('thiefbell_veil_active')) {
          // 主动技仍在生效：按“正常结束”处理——拉开 10 秒代价窗口，并清理迅捷 II
          try { if (typeof global !== 'undefined' && global.thiefbellVeilPenaltyStart) global.thiefbellVeilPenaltyStart(wearer) } catch (error) { }
          wearer.removeTag('thiefbell_veil_active')
          wearer.removeEffect($MobEffects.INVISIBILITY)
          try {
            var speedFx = wearer.getEffect($MobEffects.SPEED)
            if (speedFx != null && speedFx.getAmplifier() === 1) wearer.removeEffect($MobEffects.SPEED)
          } catch (error) { }
        }
        // 命名效果没有卸下钩子：让效果脚本恢复被主动技压低的怪物追击范围
        try {
          if (typeof global !== 'undefined' && global.thiefbellRestoreVeil) global.thiefbellRestoreVeil(wearer)
        } catch (error) { }
      })
      // 绑定命名效果；这里的 ID 必须和 CurioScripts.define 里的完全一致
      .script('thiefbell:thief_bell_ring')

    // 启动日志：确认物品注册成功，方便排查
    console.info('[thiefbell] 已注册物品 thiefbell:thief_bell_ring')
  })
})()
