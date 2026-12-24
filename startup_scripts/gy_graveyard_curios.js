// 守夜人提灯三阶系列（gy:）— 物品注册与 Curio 绑定
// 全部使用冻结槽位 charm；运行时逻辑托管在 server_scripts/gy_graveyard_curios.js 的 global.gyLantern。
(function () {
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')

  var SHIFT_TITLE = $Component.translatable('tooltip.gy.shift_title').withColor(0xD8DEE9)
  var C_LORE = 0x9AA5B1
  var C_INFO = 0xC8D3E0
  var C_GOOD = 0x7AE582
  var C_GOLD = 0xFFE6A0
  var C_CYAN = 0x45E3FF
  var C_WARN = 0xFBBF24
  var C_BAD = 0xF87171
  var C_SOUL = 0x7DD3FC
  var C_EPIC = 0xD8B4FE

  function styled(keyOrText, color, italic, isKey) {
    var comp = (isKey ? $Component.translatable(keyOrText) : $Component.literal(keyOrText)).withColor(color)
    return comp.setStyle(comp.getStyle().withItalic(italic === true))
  }

  function loreKey(key) {
    return styled(key, C_LORE, true, true)
  }

  function detailKey(color, labelKey, bodyKey) {
    return styled(labelKey, color, false, true).append(styled(bodyKey, C_INFO, false, true))
  }

  function api() {
    if (typeof global !== 'undefined' && global) {
      if (global.gyLantern) return global.gyLantern
      if (typeof global.get === 'function') return global.get('gyLantern')
    }
    return null
  }

  function getClientSoulLine(player, maxStacks) {
    var a = api()
    var stacks = 0
    if (a && typeof a.getClientStacks === 'function') {
      stacks = a.getClientStacks(player)
    } else if (player && typeof player.getPersistentData === 'function') {
      try {
        var pd = player.getPersistentData()
        if (pd && typeof pd.getCompoundOrEmpty === 'function') {
          stacks = pd.getCompoundOrEmpty('PlayerPersisted').getIntOr('gy:soul_stacks', 0)
        }
      } catch (e) { }
    }
    if (stacks > maxStacks) stacks = maxStacks
    return $Component.translatable('tooltip.gy.soul_stacks', String(stacks), String(maxStacks)).withColor(C_SOUL)
  }

  function getClientCdLine(player, key, labelKey) {
    var a = api()
    var rem = 0
    if (a && typeof a.getClientCooldown === 'function') {
      rem = a.getClientCooldown(player, key)
    }
    if (rem > 0) {
      var sec = (rem / 20).toFixed(1)
      return $Component.translatable('tooltip.gy.cooldown_active', $Component.translatable(labelKey), sec).withColor(C_WARN)
    }
    return $Component.translatable('tooltip.gy.cooldown_ready', $Component.translatable(labelKey)).withColor(C_GOOD)
  }

  StartupEvents.registry('item', function (event) {
    // 一阶：暗铁提灯
    event.create('gy:dark_iron_lantern', 'kubecurios:curio')
      .slot('charm')
      .rarity('uncommon')
      .maxStackSize(1)
      .displayName('暗铁提灯')
      .texture('gy:item/dark_iron_lantern')
      .attribute('minecraft:armor', 1, 'add_value')
      .dynamicTooltip(function (ctx) {
        ctx.line(styled('tooltip.gy.t1.summary', C_GOOD, false, true))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(loreKey('tooltip.gy.t1.lore'))
        ctx.blank()
        ctx.line(detailKey(C_GOOD, 'tooltip.gy.label.passive', 'tooltip.gy.t1.passive'))
        ctx.line(detailKey(C_GOOD, 'tooltip.gy.label.immune', 'tooltip.gy.t1.immune'))
        ctx.line(detailKey(C_SOUL, 'tooltip.gy.label.vigil', 'tooltip.gy.t1.vigil'))
      })
      .onUnequip(function (ctx) {
        var a = api()
        if (a && a.onUnequip) a.onUnequip(ctx.entity(), 1)
      })
      .script('gy:dark_iron_lantern')

    // 二阶：血祭冥灯
    event.create('gy:blood_bound_brazier', 'kubecurios:curio')
      .slot('charm')
      .rarity('rare')
      .maxStackSize(1)
      .displayName('血祭冥灯')
      .texture('gy:item/blood_bound_brazier')
      .attribute('minecraft:armor', 2, 'add_value')
      .attribute('minecraft:armor_toughness', 1, 'add_value')
      .activeSkillCooldown(600)
      .dynamicTooltip(function (ctx) {
        ctx.line(getClientSoulLine(ctx.player(), 5))
        ctx.line(getClientCdLine(ctx.player(), 'gy:active_ready_at', 'tooltip.gy.skill.t2'))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(loreKey('tooltip.gy.t2.lore'))
        ctx.blank()
        ctx.line(detailKey(C_GOOD, 'tooltip.gy.label.passive', 'tooltip.gy.t2.passive'))
        ctx.line(detailKey(C_GOOD, 'tooltip.gy.label.immune', 'tooltip.gy.t2.immune'))
        ctx.line(detailKey(C_SOUL, 'tooltip.gy.label.soul', 'tooltip.gy.t2.soul'))
        ctx.line(detailKey(C_CYAN, 'tooltip.gy.label.active', 'tooltip.gy.t2.active'))
        ctx.line(detailKey(C_WARN, 'tooltip.gy.label.note', 'tooltip.gy.t2.vial_note'))
        ctx.line(detailKey(C_BAD, 'tooltip.gy.label.warn', 'tooltip.gy.warn.staff_coffin'))
      })
      .onUnequip(function (ctx) {
        var a = api()
        if (a && a.onUnequip) a.onUnequip(ctx.entity(), 2)
      })
      .script('gy:blood_bound_brazier')

    // 三阶（毕业）：墓主魂灯 · 五色古尔之契
    event.create('gy:keepers_soul_lantern', 'kubecurios:curio')
      .slot('charm')
      .rarity('epic')
      .maxStackSize(1)
      .glow(true)
      .displayName('墓主魂灯 · 五色古尔之契')
      .texture('gy:item/keepers_soul_lantern')
      .attribute('minecraft:armor', 4, 'add_value')
      .attribute('minecraft:armor_toughness', 2, 'add_value')
      .attribute('minecraft:max_health', 4, 'add_value')
      .attribute('minecraft:knockback_resistance', 0.1, 'add_value')
      .activeSkillCooldown(440)
      .dynamicTooltip(function (ctx) {
        ctx.line(getClientSoulLine(ctx.player(), 10))
        ctx.line(getClientCdLine(ctx.player(), 'gy:active_ready_at', 'tooltip.gy.skill.t3'))
        ctx.line(getClientCdLine(ctx.player(), 'gy:shroud_ready_at', 'tooltip.gy.skill.shroud'))
      })
      .holdDynamicTooltip('shift', SHIFT_TITLE, function (ctx) {
        ctx.line(loreKey('tooltip.gy.t3.lore'))
        ctx.blank()
        ctx.line(detailKey(C_GOOD, 'tooltip.gy.label.passive', 'tooltip.gy.t3.passive'))
        ctx.line(detailKey(C_EPIC, 'tooltip.gy.label.lord', 'tooltip.gy.t3.lord'))
        ctx.line(detailKey(C_SOUL, 'tooltip.gy.label.soul', 'tooltip.gy.t3.soul'))
        ctx.line(detailKey(C_GOLD, 'tooltip.gy.label.legion', 'tooltip.gy.t3.legion'))
        ctx.line(detailKey(C_CYAN, 'tooltip.gy.label.shroud', 'tooltip.gy.t3.shroud'))
        ctx.line(detailKey(C_CYAN, 'tooltip.gy.label.active', 'tooltip.gy.t3.active'))
        ctx.line(detailKey(C_BAD, 'tooltip.gy.label.warn', 'tooltip.gy.warn.staff_coffin'))
      })
      .onUnequip(function (ctx) {
        var a = api()
        if (a && a.onUnequip) a.onUnequip(ctx.entity(), 3)
      })
      .script('gy:keepers_soul_lantern')
  })

  function defineLanternScript(itemId, tier) {
    var hooks = {
      onTick: function (ctx) {
        var a = api()
        if (a && a.onCurioTick) a.onCurioTick(ctx.entity(), tier)
      },
      modifyIncomingDamage: function (ctx) {
        var a = api()
        if (a && a.modifyIncoming) {
          var src = typeof ctx.damageSource === 'function' ? ctx.damageSource() : null
          var factor = a.modifyIncoming(ctx.entity(), src, tier)
          if (factor !== null && factor !== 1) {
            return CurioEffects.multiplyDamage(factor)
          }
        }
      },
      onHit: function (ctx) {
        var a = api()
        if (a && a.onCurioHit) a.onCurioHit(ctx.entity(), ctx.target(), tier)
      },
      onKill: function (ctx) {
        var a = api()
        if (a && a.onCurioKill) a.onCurioKill(ctx.entity(), ctx.target(), tier)
      }
    }
    if (tier >= 2) {
      hooks.onActivate = function (ctx) {
        var a = api()
        if (a && a.onActiveSkill) a.onActiveSkill(ctx.entity(), tier)
      }
    }
    CurioScripts.define(itemId, hooks)
  }

  defineLanternScript('gy:dark_iron_lantern', 1)
  defineLanternScript('gy:blood_bound_brazier', 2)
  defineLanternScript('gy:keepers_soul_lantern', 3)
})()
