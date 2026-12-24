// naic_abyss_core.js — 深暗虚空 · 通用 charm 线（Ⅰ–Ⅳ）共用逻辑
// 目标：Minecraft 26.1.2 / KubeCurios 1.4.1
// Ⅰ 窥渊之眼 → Ⅱ 蚀骨念珠 → Ⅲ 殉道者披袍 → Ⅳ 叛教者圣痕
// 升阶累积：Ⅱ 继承Ⅰ，Ⅲ 继承Ⅰ+Ⅱ，Ⅳ 继承Ⅰ+Ⅱ+Ⅲ。
(function () {
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $LivingHealEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingHealEvent')
  const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  const $LightLayer = Java.loadClass('net.minecraft.world.level.LightLayer')

  // The Deep Void 1.99.3.1.11 当前注册的维度只有 deep_void、the_pit 两个；
  // 用该模组的命名空间判定，后续若再加子维度不用回来补 hardcode。
  const DEEP_NAMESPACE = 'the_deep_void:'
  const GAZE_MAX = 6
  const GAZE_DMG = 0.02
  const GAZE_HURT = 0.02
  const BONE_MAX = 5
  const BONE_TICKS = 160
  const BONE_DMG = 0.03
  const MARTYR_MAX = 5
  const MARTYR_TICKS = 200
  const MARTYR_DMG = 0.05
  const MARTYR_HEAL_DOWN = 0.06
  const WITHDRAW_AS = 0.03
  const WITHDRAW_MOVE = 0.03
  const WITHDRAW_HEAL = 0.05
  const EXPLORE_SPEED = 0.08
  const FALL_REDUCE = 0.25
  const LIGHT_REDUCE = 0.10
  const LIGHT_HEAL_TICKS = 80
  const LIGHT_HEAL = 1.0
  const STIG_DMG = 0.30
  const STIG_REDUCE = 0.15
  const STIG_LEECH = 0.20
  const STIG_KILL_HEAL = 0.02

  const KEY_TIER = 'naicAbyssTier'
  const KEY_GAZE = 'naicAbyssGaze'
  const KEY_BONE = 'naicAbyssBone'
  const KEY_BONE_AT = 'naicAbyssBoneAt'
  const KEY_MARTYR = 'naicAbyssMartyr'
  const KEY_MARTYR_AT = 'naicAbyssMartyrAt'
  const KEY_LIGHT_AT = 'naicAbyssLightAt'
  let dimDiagLogged = false
  let dimDiagWarned = false

  function dimId(p) {
    try {
      var rid = p.level.dimension().identifier()
      try { return String(rid.getNamespace()) + ':' + String(rid.getPath()) } catch (e0) {}
      return String(rid)
    } catch (e) {
      if (!dimDiagWarned) {
        dimDiagWarned = true
        try { console.warn('[naic][abyss] dim identifier error: ' + e) } catch (eLog0) {}
      }
    }
    try { return String(p.level.dimension()) } catch (e2) {
      if (!dimDiagWarned) {
        dimDiagWarned = true
        try { console.warn('[naic][abyss] dim fallback error: ' + e2) } catch (eLog1) {}
      }
    }
    return ''
  }

  function zoneFactor(p) {
    return dimId(p).indexOf(DEEP_NAMESPACE) === 0 ? 1 : 0.5
  }

  // 方块光等级（LightLayer.BLOCK）；改客户端 gamma 不会改变这个值。
  function lightAt(p) {
    try { return p.level.getLightEngine().getLayerListener($LightLayer.BLOCK).getLightValue(p.blockPosition()) } catch (e) {}
    try { return p.level.getMaxLocalRawBrightness(p.blockPosition()) } catch (e2) { return 15 }
  }

  function nowTicks(p) {
    try { return Number(p.level.getLevelData().getGameTime()) } catch (e) {}
    return Math.floor(Date.now() / 50)
  }

  function getInt(p, key) {
    try { return p.persistentData.getInt(key).orElse(0) } catch (e) { return 0 }
  }

  function getLong(p, key) {
    try { return p.persistentData.getLong(key).orElse(0) } catch (e) { return 0 }
  }

  function gazeOf(p) {
    var g = getInt(p, KEY_GAZE)
    if (g < 0) g = 0
    if (g > GAZE_MAX) g = GAZE_MAX
    return g
  }

  function boneOf(p, now) {
    var n = getInt(p, KEY_BONE)
    if (n <= 0) return 0
    if (now - getLong(p, KEY_BONE_AT) >= BONE_TICKS) return 0
    return Math.min(n, BONE_MAX)
  }

  function martyrOf(p, now) {
    var n = getInt(p, KEY_MARTYR)
    if (n <= 0) return 0
    if (now - getLong(p, KEY_MARTYR_AT) >= MARTYR_TICKS) return 0
    return Math.min(n, MARTYR_MAX)
  }

  function deepAttacker(ctx) {
    try {
      var a = ctx.attacker()
      if (a == null) return false
      var key = $BuiltInRegistries.ENTITY_TYPE.getKey(a.getType())
      return key != null && String(key.getNamespace()) === 'the_deep_void'
    } catch (e) {
      return false
    }
  }

  function clearStates(p) {
    if (p == null) return
    try {
      var d = p.persistentData
      d.putInt(KEY_TIER, 0)
      d.putInt(KEY_GAZE, 0)
      d.putInt(KEY_BONE, 0)
      d.putInt(KEY_MARTYR, 0)
      d.putLong(KEY_BONE_AT, 0)
      d.putLong(KEY_MARTYR_AT, 0)
      d.putLong(KEY_LIGHT_AT, 0)
    } catch (e) {}
  }

  function onEquip(p, tier) {
    if (p == null) return
    clearStates(p)
    try { p.persistentData.putInt(KEY_TIER, tier) } catch (e) {}
    try { console.info('[naic][abyss] equip tier=' + tier + ' dim=' + dimId(p) + ' zone=' + zoneFactor(p)) } catch (eLog) {}
  }

  function onUnequip(p) {
    clearStates(p)
  }

  NativeEvents.onEvent($Priority.LOW, $LivingHealEvent, function (event) {
    var p = event.getEntity()
    if (p == null || !(p instanceof $Player)) return
    var tier = getInt(p, KEY_TIER)
    if (tier < 1) return
    var f = zoneFactor(p)
    var light = lightAt(p)
    var g = gazeOf(p)
    var mult = 1

    // 畏光：带深渊凝视进光时，每层受到的治疗 −5%
    if (light >= 8 && g > 0) mult = mult * (1 - WITHDRAW_HEAL * g * f)
    // 殉道：每层受到的治疗 −6%
    if (tier >= 3) {
      var m = martyrOf(p, nowTicks(p))
      if (m > 0) mult = mult * (1 - MARTYR_HEAL_DOWN * m * f)
    }

    if (mult < 0) mult = 0
    if (mult < 1) event.setAmount(event.getAmount() * mult)
  })

  function makeDefinition(tier) {
    return {
      onTick(ctx) {
        var p = ctx.entity()
        if (p == null || !(p instanceof $Player)) return
        var now = nowTicks(p)
        var f = zoneFactor(p)
        var light = lightAt(p)
        var g = gazeOf(p)

        if (!dimDiagLogged) {
          dimDiagLogged = true
          try {
            console.info('[naic][abyss] tick p=' + p + ' dim=' + dimId(p) + ' zone=' + f + ' light=' + light + ' level=' + (p.level == null ? 'null' : p.level))
          } catch (eDiag) {}
        }

        if (light <= 4) {
          if (g < GAZE_MAX) g = g + 1
        } else if (light >= 8) {
          if (g > 0) g = g - 1
        }
        try { p.persistentData.putInt(KEY_GAZE, g) } catch (eG) {}

        if (getInt(p, KEY_BONE) > 0 && now - getLong(p, KEY_BONE_AT) >= BONE_TICKS) {
          try { p.persistentData.putInt(KEY_BONE, 0) } catch (eB) {}
        }
        if (tier >= 3 && getInt(p, KEY_MARTYR) > 0 && now - getLong(p, KEY_MARTYR_AT) >= MARTYR_TICKS) {
          try { p.persistentData.putInt(KEY_MARTYR, 0) } catch (eM) {}
        }

        if (light >= 8) {
          var last = getLong(p, KEY_LIGHT_AT)
          if (last <= 0 || now - last >= LIGHT_HEAL_TICKS) {
            if (p.getHealth() < p.getMaxHealth()) {
              try { p.heal(LIGHT_HEAL * f) } catch (eH) {}
            }
            try { p.persistentData.putLong(KEY_LIGHT_AT, now) } catch (eT) {}
          }
        } else {
          try { p.persistentData.putLong(KEY_LIGHT_AT, 0) } catch (eT0) {}
        }

        try { ctx.glowNearbyHostiles(f === 1 ? 16 : 8, 0x49e6d0) } catch (eGlow) {}
        try { p.persistentData.putInt(KEY_TIER, tier) } catch (eTier) {}
      },

      equipmentModifiers(ctx) {
        var p = ctx.entity()
        if (p == null) return
        var f = zoneFactor(p)
        var light = lightAt(p)
        var g = gazeOf(p)
        var move = EXPLORE_SPEED * f
        var attack = 0

        if (light >= 8 && g > 0) {
          move = move - WITHDRAW_MOVE * g * f
          attack = -WITHDRAW_AS * g * f
        }

        var out = []
        if (move !== 0) {
          out.push(CurioEffects.attribute('minecraft:movement_speed', move, 'add_multiplied_base'))
        }
        if (attack !== 0) {
          out.push(CurioEffects.attribute('minecraft:attack_speed', attack, 'add_multiplied_base'))
        }
        return out
      },

      modifyOutgoingDamage(ctx) {
        var p = ctx.entity()
        if (p == null) return
        var f = zoneFactor(p)
        var light = lightAt(p)
        var now = nowTicks(p)
        var bonus = 0

        if (light <= 4) bonus = bonus + GAZE_DMG * gazeOf(p) * f
        if (tier >= 2) bonus = bonus + BONE_DMG * boneOf(p, now) * f
        if (tier >= 3) bonus = bonus + MARTYR_DMG * martyrOf(p, now) * f
        if (tier >= 4) bonus = bonus + STIG_DMG * f

        if (bonus > 0) return CurioEffects.multiplyDamage(1 + bonus)
      },

      modifyIncomingDamage(ctx) {
        var p = ctx.entity()
        if (p == null) return
        var f = zoneFactor(p)
        var light = lightAt(p)
        var mult = 1

        if (light >= 8) mult = mult * (1 - LIGHT_REDUCE * f)
        if (tier >= 4) mult = mult * (1 - STIG_REDUCE * f)
        if (light <= 4 && deepAttacker(ctx)) {
          mult = mult * (1 + GAZE_HURT * gazeOf(p) * f)
        }

        try {
          if (ctx.damageSource().is($DamageTypeTags.IS_FALL)) {
            mult = mult * (1 - FALL_REDUCE * f)
          }
        } catch (eFall) {}

        if (mult !== 1) return CurioEffects.multiplyDamage(mult)
      },

      onHit(ctx) {
        if (tier < 4) return
        var p = ctx.entity()
        if (p == null) return
        var dmg = ctx.damage()
        if (dmg > 0) {
          try { p.heal(dmg * STIG_LEECH * zoneFactor(p)) } catch (eHit) {}
        }
      },

      onKill(ctx) {
        var p = ctx.entity()
        if (p == null) return
        var now = nowTicks(p)

        if (tier >= 2) {
          var b = boneOf(p, now)
          if (b < BONE_MAX) b = b + 1
          try {
            p.persistentData.putInt(KEY_BONE, b)
            p.persistentData.putLong(KEY_BONE_AT, now)
          } catch (eKill) {}
        }

        if (tier >= 4) {
          try { p.heal(p.getMaxHealth() * STIG_KILL_HEAL * zoneFactor(p)) } catch (eKillHeal) {}
        }
      },

      onHurt(ctx) {
        var p = ctx.entity()
        if (p == null) return
        var now = nowTicks(p)

        if (tier >= 2) {
          var b = boneOf(p, now)
          if (b > 0) {
            try { p.persistentData.putInt(KEY_BONE, b - 1) } catch (eHurtBone) {}
          }
        }

        if (tier >= 3) {
          var m = martyrOf(p, now)
          if (m < MARTYR_MAX) m = m + 1
          try {
            p.persistentData.putInt(KEY_MARTYR, m)
            p.persistentData.putLong(KEY_MARTYR_AT, now)
          } catch (eHurtMartyr) {}
        }
      }
    }
  }

  global.naicAbyssCore = {
    define(id, tier) { CurioScripts.define(id, makeDefinition(tier)) },
    equip(p, tier) { onEquip(p, tier) },
    unequip(p) { onUnequip(p) },
    clear(p) { clearStates(p) }
  }
})()
