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

  // 单行文字 + 颜色（italic 为 true 时斜体，用作风味文案）
  function styled(text, color, italic) {
    var comp = $Component.literal(text).withColor(color)
    return comp.setStyle(comp.getStyle().withItalic(italic === true))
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
        ctx.line(styled('佩戴：移速 +15% · 抢夺 +1 · 敌对察觉 -50%', C_GOOD, false))
        ctx.line(styled('交易：潜行 5 格内每 10 秒尝试 · 受警惕值影响', C_GOLD, false))
        var player = ctx.player()
        var st = clientState()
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
      })
      // 按住 Shift 展开：压缩分组说明，保留关键数值和限制。
      .holdDynamicTooltip('shift', SHIFT_TITLE, ctx => {
        ctx.line(detail(C_GOOD, '常驻', '移速 +15%，抢夺 +1，敌对生物察觉距离 -50%'))
        ctx.line(detail(C_GOOD, '潜行', '隐身 + 失明 III、减伤 10%；20 格生物描边仅自己可见'))
        ctx.line(detail(C_BAD, '战斗', '潜行 +25%、额外隐身 +25%、背刺 +30% 加算；V 全中最高 +80%'))
        ctx.line(detail(C_INFO, '增伤口径', '戒指潜行自带隐身不重复计入'))
        ctx.line(detail(C_GOLD, '额外战利品', '潜行命中 40%，每只最多 3 次；玩家和 Boss 不生效'))
        ctx.line(detail(C_CYAN, '交易', '5 格内潜行每 10 秒尝试；概率 100% - 警惕，成功复制一份'))
        ctx.line(detail(C_GOLD, '交易上限', '每只生物最多成功 5 次'))
        ctx.line(detail(C_WARN, '警惕', '成功 +10、失败 +50（上限 150）；每 5 秒 -1，标准交易 -10；100 起拒绝'))
        ctx.line(detail(C_BAD, '敌对', '警惕 100 起猪灵敌对；猪灵 barter 不降低警惕'))
        ctx.line(detail(C_WARN, '阶段', '注魔配方需第三幕苍穹核心催化剂'))
        ctx.line(detail(C_CYAN, '主动', 'V：隐身 + 迅捷 II 15 秒；结束后 10 秒伤害 -50%、受伤 +20%'))
        ctx.line(detail(C_INFO, '冷却/限制', '效果后冷却 60 秒；隐身时手持物与盔甲仍可见'))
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
