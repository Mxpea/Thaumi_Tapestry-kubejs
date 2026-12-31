// 《秘术织锦》主线饰品 — 物品与饰品注册（4 缕维度织线 + 13 件主线饰品）
// 严格遵守 HUD/角标规范：
// - 纯被动饰品（zephyr / skyfold / Act4 全部 5 件 / unwoven / finale）不调用 hudDisplay / slotBadge / slotBar
// - 全部不挂装饰性 slotBadge，仅主动/冷却件保留必要 slotBar 冷却条
// - 全部 .curioVfx() 采样数控制在 32~112，远低于 KubeCurios 1536 上限
(function () {
  var Component = Java.loadClass('net.minecraft.network.chat.Component')

  var SHIFT_TITLE = Component.literal('详细说明').withColor(0xD8DEE9)
  var C_LORE = 0x9AA5B1
  var C_INFO = 0xC8D3E0
  var C_WARN = 0xFBBF24
  var C_ICE = 0x7DD3FC
  var C_FIRE = 0xFB923C
  var C_CYAN = 0x67E8F9
  var C_MAG = 0xE879F9
  var C_GOLD = 0xFDE68A
  var C_VIOLET = 0xC084FC
  var C_GOOD = 0x86EFAC

  function styled(text, color, italic) {
    var comp = Component.literal(text).withColor(color)
    return comp.setStyle(comp.getStyle().withItalic(italic === true))
  }

  function getGlobalApi(name) {
    if (typeof global !== 'undefined' && global) {
      if (global[name]) return global[name]
      if (typeof global.get === 'function') return global.get(name)
    }
    return null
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

  // ===== 命名脚本定义 =====

  CurioScripts.define('tt:twilight_soul_lantern', {
    onTick: function (ctx) {
      var a = getGlobalApi('ttMainlineAct2')
      if (a) a.onTick(ctx)
    },
    onActivate: function (ctx) {
      var a = getGlobalApi('ttMainlineAct2')
      if (a) a.onActivate(ctx)
    }
  })

  var ACT3_SCRIPT = {
    onTick: function (ctx) {
      var a = getGlobalApi('ttMainlineAct3')
      if (a) a.onTick(ctx)
    },
    onActivate: function (ctx) {
      var a = getGlobalApi('ttMainlineAct3')
      if (a) a.onActivate(ctx)
    }
  }
  CurioScripts.define('tt:upfall_zephyr_anklet', { onTick: ACT3_SCRIPT.onTick })
  CurioScripts.define('tt:upfall_skyfold_treads', { onTick: ACT3_SCRIPT.onTick })
  CurioScripts.define('tt:enderscape_shadoline_bangle', { onTick: ACT3_SCRIPT.onTick })
  CurioScripts.define('tt:enderscape_nebulite_rift_bangle', ACT3_SCRIPT)
  CurioScripts.define('tt:act3_skyfold_nebulite_wings', ACT3_SCRIPT)

  var ACT4_SCRIPT = {
    onTick: function (ctx) {
      var a = getGlobalApi('ttMainlineAct4')
      if (a) a.onTick(ctx)
    }
  }
  CurioScripts.define('tt:astral_stardust_circlet', ACT4_SCRIPT)
  CurioScripts.define('tt:astral_lucid_crown', ACT4_SCRIPT)
  CurioScripts.define('tt:astral_velka_diadem', ACT4_SCRIPT)
  CurioScripts.define('tt:astral_setback_halo', ACT4_SCRIPT)
  CurioScripts.define('tt:act4_abyss_astral_crown', ACT4_SCRIPT)

  CurioScripts.define('tt:finale_thaumic_tapestry_pendant', {
    onTick: function (ctx) {
      var a = getGlobalApi('ttMainlineAct5')
      if (a) a.onTick(ctx)
    }
  })

  // ===== 物品注册 =====

  StartupEvents.registry('item', function (event) {
    // --- 4 缕维度织线材料（非饰品） ---
    event.create('tt:thread_origin')
      .rarity('epic')
      .displayName('初源之线')
      .texture('tt:item/thread_origin')
      .tooltip(styled('佩戴「未织之梭」击败末影龙或凋灵获得', C_LORE, false))

    event.create('tt:thread_twilight')
      .rarity('epic')
      .displayName('黄昏之线')
      .texture('tt:item/thread_twilight')
      .tooltip(styled('佩戴「未织之梭」击败九头蛇 / 暮色恶魂 / 冰雪女王 / 墓园巫妖获得', C_LORE, false))

    event.create('tt:thread_sky')
      .rarity('epic')
      .displayName('苍穹之线')
      .texture('tt:item/thread_sky')
      .tooltip(styled('佩戴「未织之梭」击败上界折叠守卫者获得', C_LORE, false))

    event.create('tt:thread_abyss_astral')
      .rarity('epic')
      .displayName('渊星之线')
      .texture('tt:item/thread_abyss_astral')
      .tooltip(styled('佩戴「未织之梭」击败深暗虚空或星界终局 Boss 获得', C_LORE, false))

    // --- 第二幕融合：黄昏冰焰提灯 · 暮夜之契（charm · epic） ---
    event.create('tt:twilight_soul_lantern', 'kubecurios:curio')
      .slot('charm')
      .rarity('epic')
      .displayName('黄昏冰焰提灯 · 暮夜之契')
      .texture('tt:item/twilight_soul_lantern')
      .attribute('minecraft:armor', 5, 'add_value')
      .attribute('minecraft:armor_toughness', 2, 'add_value')
      .attribute('minecraft:max_health', 6, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.15, 'add_value')
      .activeSkillCooldown(1)
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var a = getGlobalApi('ttMainlineAct2')
        var rem = a ? remTicks(a.getClientState(), 'novaRem', ctx.player()) : 0
        return rem > 0 ? Math.min(1.0, rem / 440.0) : -1
      }, 0xFB923C)
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'body',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.35, 0],
              rot: [78, 0, 0],
              radius: 0.68,
              arcStart: 0.0,
              arcEnd: 1.15,
              samples: 18,
              width: 0.042,
              color: 0x38BDF8,
              coreColor: 0xE0F2FE,
              spin: 't * 1.1',
              alpha: 'clamp(itemdata("shield_shards", 2), 0, 1) * 0.82',
              emissive: true
            },
            {
              type: 'ring',
              offset: [0, 0.35, 0],
              rot: [78, 0, 0],
              radius: 0.68,
              arcStart: 3.14,
              arcEnd: 4.29,
              samples: 18,
              width: 0.042,
              color: 0xFB923C,
              coreColor: 0xFEF08A,
              spin: 't * 1.1',
              alpha: 'clamp(itemdata("shield_shards", 2) - 1, 0, 1) * 0.82',
              emissive: true
            }
          ]
        })
      })
      .dynamicTooltip(function (ctx) {
        var a = getGlobalApi('ttMainlineAct2')
        var st = (ctx.equipped() && a) ? a.getClientState() : null
        var nova = st ? remTicks(st, 'novaRem', ctx.player()) : 0
        var shroud = st ? remTicks(st, 'shroudRem', ctx.player()) : 0
        if (nova > 0) {
          ctx.line(styled('冰焰新星冷却：' + fmtSec(nova), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：黄昏咏叹 · 冰焰新星（22s）', C_FIRE, false))
        }
        if (st) {
          ctx.line(styled('暮魂：' + st.souls + '/10 · 魂盾：' + st.shards + '/2' + (shroud > 0 ? ' · 护幕 ' + fmtSec(shroud) : ''), C_ICE, false))
        }
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('免疫凋零与冰冻；亡灵伤 -25% · 火焰伤 -30%', C_INFO, false))
        ctx.line(styled('击杀任意敌对回 2 血（2s）+ 2 暮魂（亡灵 +3，上限 10）', C_INFO, false))
        ctx.line(styled('主手近战消耗暮魂触发 3s 冰焰附伤 +2（交替减速/点燃）', C_INFO, false))
        ctx.line(styled('2 片魂盾（20s 再生）：挡伤 25% 并冰火击退；低于 35% 触发坟冢护幕（75s）', C_LORE, false))
        ctx.line(styled('主动新星耗暮魂造成双环魔法伤并强化 28 格己方仆从/宠物', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct2'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct2'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:twilight_soul_lantern')

    // --- 第三幕 1：悬风轻羽履（feet · uncommon · 纯被动无 HUD） ---
    event.create('tt:upfall_zephyr_anklet', 'kubecurios:curio')
      .slot('feet')
      .rarity('uncommon')
      .displayName('悬风轻羽履')
      .texture('tt:item/upfall_zephyr_anklet')
      .hideAttribute()
      .dynamicTooltip(function (ctx) {
        ctx.line(styled('免疫摔落 · 空中风托二段跳', C_CYAN, false))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('潜行下落柔缓减速；上界毒雾伤害频率减半', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:upfall_zephyr_anklet')

    // --- 第三幕 2：苍穹折空履（feet · rare · 纯被动无 HUD） ---
    event.create('tt:upfall_skyfold_treads', 'kubecurios:curio')
      .slot('feet')
      .rarity('rare')
      .displayName('苍穹折空履')
      .texture('tt:item/upfall_skyfold_treads')
      .attribute('neoforge:creative_flight', 1, 'add_value')
      .dynamicTooltip(function (ctx) {
        ctx.line(styled('离地 10 格内低空自由飞行 · 免疫摔落', C_CYAN, false))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('仅本饰品提供飞行时封顶离地 10 格；飞出浮岛享 2s 滑翔缓冲', C_LORE, false))
        ctx.line(styled('继承二段风托与上界毒雾减负；不与真飞行冲突', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:upfall_skyfold_treads')

    // --- 第三幕 3：影玉相位镯（bracelet · uncommon） ---
    event.create('tt:enderscape_shadoline_bangle', 'kubecurios:curio')
      .slot('bracelet')
      .rarity('uncommon')
      .displayName('影玉相位镯')
      .texture('tt:item/enderscape_shadoline_bangle')
      .hideAttribute()
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var a = getGlobalApi('ttMainlineAct3')
        var rem = a ? remTicks(a.getClientState(), 'voidRescueRem', ctx.player()) : 0
        return rem > 0 ? Math.min(1.0, rem / 3600.0) : -1
      }, 0xC084FC)
      .dynamicTooltip(function (ctx) {
        var a = getGlobalApi('ttMainlineAct3')
        var rem = (ctx.equipped() && a) ? remTicks(a.getClientState(), 'voidRescueRem', ctx.player()) : 0
        if (rem > 0) {
          ctx.line(styled('虚空救生冷却：' + fmtSec(rem), C_WARN, false))
        } else {
          ctx.line(styled('虚空救生就绪（180s）· 珍珠免伤冷却减半', C_MAG, false))
        }
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('坠落世界底部下方时拉回最近安全地面并缓降 4s', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:enderscape_shadoline_bangle')

    // --- 第三幕 4：星云双门镯（bracelet · rare） ---
    event.create('tt:enderscape_nebulite_rift_bangle', 'kubecurios:curio')
      .slot('bracelet')
      .rarity('rare')
      .displayName('星云双门镯')
      .texture('tt:item/enderscape_nebulite_rift_bangle')
      .hideAttribute()
      .activeSkillCooldown(1)
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var a = getGlobalApi('ttMainlineAct3')
        var st = a ? a.getClientState() : null
        var pc = st ? remTicks(st, 'portalCdRem', ctx.player()) : 0
        if (pc > 0) return Math.min(1.0, pc / 200.0)
        var vr = st ? remTicks(st, 'voidRescueRem', ctx.player()) : 0
        return vr > 0 ? Math.min(1.0, vr / 3600.0) : -1
      }, 0x06B6D4)
      .dynamicTooltip(function (ctx) {
        var a = getGlobalApi('ttMainlineAct3')
        var st = (ctx.equipped() && a) ? a.getClientState() : null
        var pc = st ? remTicks(st, 'portalCdRem', ctx.player()) : 0
        var vr = st ? remTicks(st, 'voidRescueRem', ctx.player()) : 0
        if (st && st.portalStage === 1) {
          ctx.line(styled('待放置 B 门 · 按 [V] 贯通双门', C_CYAN, false))
        } else if (pc > 0) {
          ctx.line(styled('双门冷却：' + fmtSec(pc), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：128 格星云双门（10s）', C_MAG, false))
        }
        if (vr > 0) {
          ctx.line(styled('虚空救生冷却：' + fmtSec(vr), C_WARN, false))
        }
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('继承虚空救生与珍珠优化；潜行 [V] 关闭双门', C_LORE, false))
        ctx.line(styled('严格配对不串门 · 仅限玩家（队友共用）· 持续 120s', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:enderscape_nebulite_rift_bangle')

    // --- 第三幕 5 融合：星穹折跃翼（back · epic） ---
    event.create('tt:act3_skyfold_nebulite_wings', 'kubecurios:curio')
      .slot('back')
      .rarity('epic')
      .displayName('星穹折跃翼')
      .texture('tt:item/act3_skyfold_nebulite_wings')
      .attribute('neoforge:creative_flight', 1, 'add_value')
      .activeSkillCooldown(1)
      .hudDisplay()
      .slotBar(function (ctx) {
        if (!ctx.equipped()) return -1
        var a = getGlobalApi('ttMainlineAct3')
        var st = a ? a.getClientState() : null
        var pc = st ? remTicks(st, 'portalCdRem', ctx.player()) : 0
        if (pc > 0) return Math.min(1.0, pc / 200.0)
        var vr = st ? remTicks(st, 'voidRescueRem', ctx.player()) : 0
        return vr > 0 ? Math.min(1.0, vr / 3600.0) : -1
      }, 0x67E8F9)
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'body',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.40, -0.22],
              rot: [12, 0, 0],
              radius: 0.62,
              samples: 28,
              width: 0.022,
              color: 0x06B6D4,
              coreColor: 0xCFFAFE,
              spin: 't * 0.6',
              alpha: '0.32 + 0.16 * sin(t * 2.0)',
              emissive: true
            },
            {
              type: 'ring',
              offset: [0, 0.40, -0.22],
              rot: [-12, 0, 0],
              radius: 0.48,
              samples: 28,
              width: 0.020,
              color: 0xC026D3,
              coreColor: 0xF5D0FE,
              spin: '-t * 0.75',
              alpha: '0.30 + 0.15 * cos(t * 2.0)',
              emissive: true
            }
          ]
        })
      })
      .dynamicTooltip(function (ctx) {
        var a = getGlobalApi('ttMainlineAct3')
        var st = (ctx.equipped() && a) ? a.getClientState() : null
        var pc = st ? remTicks(st, 'portalCdRem', ctx.player()) : 0
        if (st && st.portalStage === 1) {
          ctx.line(styled('待放置 B 门 · 按 [V] 贯通双门', C_CYAN, false))
        } else if (pc > 0) {
          ctx.line(styled('双门冷却：' + fmtSec(pc), C_WARN, false))
        } else {
          ctx.line(styled('主动 [V]：128 格星云双门（10s）', C_CYAN, false))
        }
        ctx.line(styled('融合低空飞行（4s 虚空缓冲）+ 虚空救生', C_MAG, false))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('二合一省槽位：苍穹折空履 + 星云双门镯', C_INFO, false))
        ctx.line(styled('空中门无缝衔接低空浮游与免摔；潜行 [V] 关闭双门', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct3'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:act3_skyfold_nebulite_wings')

    // --- 第四幕 I 阶：星尘额环（head · uncommon · 纯被动无 HUD） ---
    event.create('tt:astral_stardust_circlet', 'kubecurios:curio')
      .slot('head')
      .rarity('uncommon')
      .displayName('星尘额环')
      .texture('tt:item/astral_stardust_circlet')
      .attribute('minecraft:max_health', 4, 'add_value')
      .attribute('minecraft:armor', 2, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.15, 'add_value')
      .attribute('minecraft:luck', 2, 'add_value')
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'head',
          layers: [{
            type: 'ring',
            offset: [0, 0.56, 0],
            rot: [0, 0, 8],
            radius: 0.38,
            samples: 32,
            width: 0.018,
            color: 0x7DD3FC,
            coreColor: 0xF0F9FF,
            spin: 't * 0.45',
            alpha: 0.65,
            emissive: true
          }]
        })
      })
      .tooltip(styled('8 格星尘磁吸 · 击杀经验 +25%', C_ICE, false))
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:astral_stardust_circlet')

    // --- 第四幕 II 阶：澄明星冠（head · rare · 纯被动无 HUD） ---
    event.create('tt:astral_lucid_crown', 'kubecurios:curio')
      .slot('head')
      .rarity('rare')
      .displayName('澄明星冠')
      .texture('tt:item/astral_lucid_crown')
      .attribute('minecraft:max_health', 6, 'add_value')
      .attribute('minecraft:max_absorption', 4, 'add_value')
      .attribute('minecraft:armor', 4, 'add_value')
      .attribute('minecraft:armor_toughness', 1, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.20, 'add_value')
      .attribute('minecraft:luck', 4, 'add_value')
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'head',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.60, 0],
              rot: [-8, 0, 10],
              radius: 0.42,
              samples: 28,
              width: 0.022,
              color: 0x60A5FA,
              coreColor: 0xE0F2FE,
              spin: 't * 0.45',
              alpha: 0.72,
              emissive: true
            },
            {
              type: 'ring',
              offset: [0, 0.60, 0],
              rot: [-8, 0, 10],
              radius: 0.31,
              samples: 28,
              width: 0.015,
              color: 0xBAE6FD,
              coreColor: 0xFFFFFF,
              spin: '-t * 0.35',
              alpha: 0.56,
              emissive: true
            }
          ]
        })
      })
      .tooltip(styled('4 点星盾（15s 充能，碎盾击退）· 20% 概率双倍爆装', C_ICE, false))
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:astral_lucid_crown')

    // --- 第四幕 III 阶：维尔卡星冕（head · rare · 纯被动无 HUD） ---
    event.create('tt:astral_velka_diadem', 'kubecurios:curio')
      .slot('head')
      .rarity('rare')
      .displayName('维尔卡星冕')
      .texture('tt:item/astral_velka_diadem')
      .attribute('minecraft:max_health', 8, 'add_value')
      .attribute('minecraft:max_absorption', 6, 'add_value')
      .attribute('minecraft:armor', 6, 'add_value')
      .attribute('minecraft:armor_toughness', 2, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.30, 'add_value')
      .attribute('minecraft:luck', 6, 'add_value')
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'head',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.64, -0.04],
              rot: [-12, 0, -10],
              radius: 0.44,
              samples: 32,
              width: 0.022,
              color: 0x38BDF8,
              coreColor: 0xE0F2FE,
              spin: 't * 0.38',
              alpha: 0.76,
              emissive: true
            },
            {
              type: 'curve',
              offset: [0, 0.64, -0.04],
              rot: [-12, 0, -10],
              closed: true,
              r: '0.32 + 0.06 * cos(4 * theta)',
              samples: 48,
              width: 0.016,
              color: 0xFDE68A,
              coreColor: 0xFFFFFF,
              spin: '-t * 0.28',
              alpha: 0.65,
              emissive: true
            }
          ]
        })
      })
      .tooltip(styled('6 点星盾（12s）· 受伤 -8% · 12 格磁吸 · 35% 爆装 + 宝箱幸运掉落', C_GOLD, false))
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:astral_velka_diadem')

    // --- 第四幕 IV 阶：逆境星穹冕（head · epic · 纯被动无 HUD） ---
    event.create('tt:astral_setback_halo', 'kubecurios:curio')
      .slot('head')
      .rarity('epic')
      .displayName('逆境星穹冕')
      .texture('tt:item/astral_setback_halo')
      .attribute('minecraft:max_health', 12, 'add_value')
      .attribute('minecraft:max_absorption', 8, 'add_value')
      .attribute('minecraft:armor', 8, 'add_value')
      .attribute('minecraft:armor_toughness', 4, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.40, 'add_value')
      .attribute('minecraft:luck', 10, 'add_value')
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'head',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.68, -0.06],
              rot: [-14, 0, 0],
              radius: 0.49,
              samples: 36,
              width: 0.025,
              color: 0xC084FC,
              coreColor: 0xF3E8FF,
              spin: 't * 0.35',
              alpha: 0.80,
              emissive: true
            },
            {
              type: 'curve',
              offset: [0, 0.68, -0.06],
              rot: [-14, 0, 0],
              closed: true,
              r: '0.35 + 0.07 * cos(6 * theta)',
              samples: 48,
              width: 0.018,
              color: 0xE0F2FE,
              coreColor: 0xFFFFFF,
              spin: '-t * 0.25',
              alpha: 0.70,
              emissive: true
            },
            {
              type: 'ring',
              offset: [0, 0.68, -0.06],
              rot: [-14, 0, 0],
              radius: 0.26,
              samples: 24,
              width: 0.014,
              color: 0x38BDF8,
              coreColor: 0xFFFFFF,
              spin: 't * 0.55',
              alpha: 0.62,
              emissive: true
            }
          ]
        })
      })
      .tooltip(styled('8 点星盾（10s）· 受伤 -12% · 减半星界负面 · 精英/Boss 必爆喷泉', C_VIOLET, false))
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:astral_setback_halo')

    // --- 第四幕融合：渊星终冕（head · epic · 纯被动无 HUD） ---
    event.create('tt:act4_abyss_astral_crown', 'kubecurios:curio')
      .slot('head')
      .rarity('epic')
      .displayName('渊星终冕')
      .texture('tt:item/act4_abyss_astral_crown')
      .attribute('minecraft:max_health', 14, 'add_value')
      .attribute('minecraft:max_absorption', 10, 'add_value')
      .attribute('minecraft:armor', 8, 'add_value')
      .attribute('minecraft:armor_toughness', 4, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.40, 'add_value')
      .attribute('minecraft:luck', 12, 'add_value')
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'head',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.70, -0.06],
              rot: [-18, 0, 22],
              radius: 0.52,
              samples: 32,
              width: 0.028,
              color: 0x9333EA,
              coreColor: 0xF3E8FF,
              spin: 't * 0.45',
              alpha: 0.85,
              emissive: true
            },
            {
              type: 'ring',
              offset: [0, 0.70, -0.06],
              rot: [-18, 0, -22],
              radius: 0.48,
              samples: 32,
              width: 0.026,
              color: 0xFDE047,
              coreColor: 0xFFFFFF,
              spin: '-t * 0.50',
              alpha: 0.82,
              emissive: true
            },
            {
              type: 'curve',
              offset: [0, 0.70, -0.06],
              rot: [-14, 0, 0],
              closed: true,
              r: '0.32 + 0.06 * cos(5 * theta)',
              samples: 48,
              width: 0.016,
              color: 0xE879F9,
              coreColor: 0xFEF9C3,
              spin: 't * 0.30',
              alpha: 0.70,
              emissive: true
            }
          ]
        })
      })
      .tooltip(styled('全伤害 +15% · 受伤 -15% · 击杀回 5% 生命 · 10 点渊星盾（无任何负面）', C_GOLD, false))
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('碎盾紫金冲击波击退并虚弱 4s；14 格磁吸', C_INFO, false))
        ctx.line(styled('普通怪 50% / 精英与 Boss 必触发渊星喷泉爆装', C_LORE, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct4'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:act4_abyss_astral_crown')

    // --- 第五/六幕 I 阶：未织之梭（necklace · rare · 纯白板巡礼触发器） ---
    event.create('tt:finale_unwoven_pendant', 'kubecurios:curio')
      .slot('necklace')
      .rarity('rare')
      .displayName('未织之梭')
      .texture('tt:item/finale_unwoven_pendant')
      .hideAttribute()
      .tooltip(styled('佩戴此梭重战各幕 Boss，收集 4 缕维度织线', C_GOLD, false))
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(styled('初源之线：末影龙 / 凋灵', C_INFO, false))
        ctx.line(styled('黄昏之线：九头蛇 / 暮色恶魂 / 冰雪女王 / 墓园巫妖', C_INFO, false))
        ctx.line(styled('苍穹之线：上界折叠守卫者', C_INFO, false))
        ctx.line(styled('渊星之线：深暗虚空或星界终局 Boss', C_INFO, false))
        ctx.line(styled('不消耗亡神之蛋，与四线无序合成「秘术织锦 · 终章吊坠」', C_LORE, false))
      })

    // --- 第五/六幕 II 阶：秘术织锦 · 终章吊坠（necklace · epic · 7 条半神级词条） ---
    event.create('tt:finale_thaumic_tapestry_pendant', 'kubecurios:curio')
      .slot('necklace')
      .rarity('epic')
      .displayName('秘术织锦 · 终章吊坠')
      .texture('tt:item/finale_thaumic_tapestry_pendant')
      .attribute('neoforge:creative_flight', 1, 'add_value')
      .curioVfx(function (vfx) {
        vfx.geometry({
          bone: 'head',
          layers: [
            {
              type: 'ring',
              offset: [0, 0.72, -0.05],
              rot: [-12, 0, 12],
              radius: 0.56,
              samples: 32,
              width: 0.026,
              color: 0xFDE047,
              coreColor: 0xFFFFFF,
              spin: 't * 0.4',
              alpha: 0.85,
              emissive: true
            },
            {
              type: 'ring',
              offset: [0, 0.72, -0.05],
              rot: [-12, 0, -12],
              radius: 0.46,
              samples: 32,
              width: 0.020,
              color: 0xF472B6,
              coreColor: 0xFDF2F8,
              spin: '-t * 0.55',
              alpha: 0.75,
              emissive: true
            },
            {
              type: 'curve',
              offset: [0, 0.72, -0.05],
              rot: [-12, 0, 0],
              closed: true,
              r: '0.36 + 0.08 * sin(6 * theta + t)',
              samples: 32,
              width: 0.018,
              color: 0x38BDF8,
              coreColor: 0xFFFFFF,
              hue: 'fract(u + t * 0.25)',
              colorMix: 0.55,
              alpha: 0.78,
              emissive: true
            }
          ]
        })
      })
      .dynamicTooltip(function (ctx) {
        ctx.line(styled('✦ 你的威严无人不知，所有生物对你中立', C_GOLD, false))
        ctx.line(styled('✦ 你造成的所有伤害 +800%（无视 Boss 限伤）', C_FIRE, false))
        ctx.line(styled('✦ 你受到的所有伤害 -99%', C_ICE, false))
        ctx.line(styled('✦ 你可以无限制飞行', C_CYAN, false))
        ctx.line(styled('✦ 你免疫所有环境伤害', C_GOOD, false))
        ctx.line(styled('✦ 你无视所有无来源伤害（/kill 除外）', C_MAG, false))
        ctx.line(styled('✦ 你的所有饰品技能冷却最高只有 3 秒', C_VIOLET, false))
      })
      .onEquip(function (ctx) { var a = getGlobalApi('ttMainlineAct5'); if (a) a.onEquip(ctx.entity()) })
      .onUnequip(function (ctx) { var a = getGlobalApi('ttMainlineAct5'); if (a) a.onUnequip(ctx.entity()) })
      .script('tt:finale_thaumic_tapestry_pendant')
  })
})()
