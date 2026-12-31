// 暮色森林三阶成长型功能饰品（tt:）— 物品注册与命名脚本
// 三件全部复用 charm 槽位，不挂装饰性 slotBadge，仅保留主动技能必要冷却条与简洁说明。
(function () {
  var Component = Java.loadClass('net.minecraft.network.chat.Component')

  var SHIFT_TITLE = Component.literal('详细说明').withColor(0xD8DEE9)
  var C_LORE = 0x9AA5B1
  var C_INFO = 0xC8D3E0
  var C_WARN = 0xFBBF24
  var C_LIME = 0xBEF264
  var C_TEAL = 0x5EEAD4
  var C_GOLD = 0xFDE68A

  function styled(text, color, italic) {
    var comp = Component.literal(text).withColor(color)
    return comp.setStyle(comp.getStyle().withItalic(italic === true))
  }

  function api() {
    if (typeof ttTwilight !== 'undefined' && ttTwilight) return ttTwilight
    if (typeof global !== 'undefined' && global) {
      if (global.ttTwilight) return global.ttTwilight
      if (typeof global.get === 'function') return global.get('ttTwilight')
    }
    return null
  }

  function clientState() {
    var a = api()
    return a ? a.getClientState() : null
  }

  function remTicks(st, key, player) {
    if (!st || !player || !player.level) return 0
    var base = st[key] || 0
    if (base <= 0) return 0
    var elapsed = Number(player.level.getLevelData().getGameTime()) - Number(st.recvTick || 0)
    if (elapsed < 0) elapsed = 0
    return Math.max(0, base - elapsed)
  }

  function fmtSec(ticks) {
    return (ticks / 20.0).toFixed(1) + ' 秒'
  }

  // 共享命名脚本（activeSkillCooldown(1) 仅作 1 tick 防连点；真实多技能冷却由服务端独立时间戳维护）
  var SHARED_SCRIPT = {
    onTick: function (ctx) {
      var a = api()
      if (a) a.onTick(ctx)
    },
    onActivate: function (ctx) {
      var a = api()
      if (a) a.onActivate(ctx)
      else console.error('[tt_twilight] 运行时 ttTwilight 未就绪')
    }
  }
  CurioScripts.define('tt:twilight_firefly_charm', SHARED_SCRIPT)
  CurioScripts.define('tt:twilight_wayfarer_compass', SHARED_SCRIPT)
  CurioScripts.define('tt:twilight_starlight_lantern', SHARED_SCRIPT)

  StartupEvents.registry('item', function (event) {
    // 一阶：林荫萤灯挂饰（charm · uncommon）
    event.create('tt:twilight_firefly_charm', 'kubecurios:curio')
      .slot('charm')
      .rarity('uncommon')
      .displayName('林荫萤灯挂饰')
      .texture('tt:item/twilight_firefly_charm')
      .hideAttribute()
      .activeSkillCooldown(1)
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var rem = remTicks(clientState(), 'beaconRem', ctx.player())
        return rem > 0 ? Math.min(1.0, rem / 300.0) : -1
      }, 0xBEF264)
      .dynamicTooltip(function (ctx) {
        var rem = ctx.equipped() ? remTicks(clientState(), 'beaconRem', ctx.player()) : 0
        if (rem > 0) {
          ctx.line(styled('萤光路标冷却：' + fmtSec(rem), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：放置萤光路标（15s，最多 3 个）', C_LIME, false))
        }
        ctx.line(styled('暮色步高 +0.5 · 暗处/暮色柔和夜视', C_INFO, false))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('路标为纯私有发光特效（持续 3 分钟），不改方块', C_LORE, false))
        ctx.line(styled('多阶同戴仅最高阶生效', C_LORE, false))
      })
      .onEquip(function (ctx) {
        var a = api()
        if (a) a.onEquip(ctx.entity())
      })
      .onUnequip(function (ctx) {
        var a = api()
        if (a) a.onUnequip(ctx.entity())
      })
      .script('tt:twilight_firefly_charm')

    // 二阶：秘境行者罗盘（charm · rare）
    event.create('tt:twilight_wayfarer_compass', 'kubecurios:curio')
      .slot('charm')
      .rarity('rare')
      .displayName('秘境行者罗盘')
      .texture('tt:item/twilight_wayfarer_compass')
      .hideAttribute()
      .activeSkillCooldown(1)
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var st = clientState()
        var rd = remTicks(st, 'radarRem', ctx.player())
        if (rd > 0) return Math.min(1.0, rd / 700.0)
        var bc = remTicks(st, 'beaconRem', ctx.player())
        return bc > 0 ? Math.min(1.0, bc / 300.0) : -1
      }, 0x2DD4BF)
      .dynamicTooltip(function (ctx) {
        var st = clientState()
        var rd = ctx.equipped() ? remTicks(st, 'radarRem', ctx.player()) : 0
        var bc = ctx.equipped() ? remTicks(st, 'beaconRem', ctx.player()) : 0
        if (rd > 0) {
          ctx.line(styled('地牢探测冷却：' + fmtSec(rd), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：24 格地牢探测波（35s）', C_TEAL, false))
        }
        if (bc > 0) {
          ctx.line(styled('萤光路标冷却：' + fmtSec(bc), C_WARN, false))
        } else {
          ctx.line(styled('潜行 [V]：萤光路标（15s）', C_LIME, false))
        }
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('继承一阶；暮色内免疫黑暗/失明/冻伤，短灼烧，6 格轻磁吸', C_INFO, false))
        ctx.line(styled('探测波标出刷怪笼/机关（12s）与 48 格内最近 Boss', C_LORE, false))
        ctx.line(styled('所有特效仅本人可见；多阶同戴仅最高阶生效', C_LORE, false))
      })
      .onEquip(function (ctx) {
        var a = api()
        if (a) a.onEquip(ctx.entity())
      })
      .onUnequip(function (ctx) {
        var a = api()
        if (a) a.onUnequip(ctx.entity())
      })
      .script('tt:twilight_wayfarer_compass')

    // 三阶：暮色星辉圣灯（charm · epic）
    event.create('tt:twilight_starlight_lantern', 'kubecurios:curio')
      .slot('charm')
      .rarity('epic')
      .displayName('暮色星辉圣灯')
      .texture('tt:item/twilight_starlight_lantern')
      .hideAttribute()
      .activeSkillCooldown(1)
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var st = clientState()
        var rd = remTicks(st, 'radarRem', ctx.player())
        if (rd > 0) return Math.min(1.0, rd / 700.0)
        var sf = remTicks(st, 'surfaceRem', ctx.player())
        return sf > 0 ? Math.min(1.0, sf / 3600.0) : -1
      }, 0xFDE68A)
      .dynamicTooltip(function (ctx) {
        var st = clientState()
        var rd = ctx.equipped() ? remTicks(st, 'radarRem', ctx.player()) : 0
        var sf = ctx.equipped() ? remTicks(st, 'surfaceRem', ctx.player()) : 0
        if (rd > 0) {
          ctx.line(styled('星辉探测冷却：' + fmtSec(rd), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：32 格星辉探测（35s）', C_TEAL, false))
        }
        if (sf > 0) {
          ctx.line(styled('星辉归表冷却：' + fmtSec(sf), C_WARN, false))
        } else {
          ctx.line(styled('潜行 [V]：返回安全露天地面（180s）', C_GOLD, false))
        }
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('全维度生效：步高/夜视/免疫黑暗失明冻伤/短灼烧/6 格磁吸', C_INFO, false))
        ctx.line(styled('移速 +10%（暮色 +20%）；暮色普通敌对生物察觉距离 ×0.45', C_INFO, false))
        ctx.line(styled('探测持续 15s（Boss 64 格）；归表在封顶维度不可用且不进冷却', C_LORE, false))
      })
      .onEquip(function (ctx) {
        var a = api()
        if (a) a.onEquip(ctx.entity())
      })
      .onUnequip(function (ctx) {
        var a = api()
        if (a) a.onUnequip(ctx.entity())
      })
      .script('tt:twilight_starlight_lantern')
  })
})()
