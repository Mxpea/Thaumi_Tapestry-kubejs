// 三阶主线毕业武器《霜虹巨弓》— 客户端动态 Tooltip、状态同步与视角震动
(function () {
  var TOOLTIP_KEY = 'prismwing:frost_rainbow_bow'
  var SYNC_CHANNEL = 'prismwing:bow_sync'
  var SHAKE_CHANNEL = 'prismwing:bow_shake'

  var BOW_IDS = [
    'prismwing:frost_rainbow_bow_t1',
    'prismwing:frost_rainbow_bow_t2',
    'prismwing:frost_rainbow_bow_t3'
  ]

  var MAX_SHAKE_TICKS = 12
  var MAX_SHAKE_STRENGTH = 3.2

  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $Minecraft = Java.loadClass('net.minecraft.client.Minecraft')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $BedrockItemAnimationManager = null
  try {
    $BedrockItemAnimationManager = Java.loadClass('punchy.client.bedrockitems.BedrockItemAnimationManager')
  } catch (ePunchy) {
    $BedrockItemAnimationManager = null
  }

  var C_LORE = 0xB9B3CE
  var C_INFO = 0xC8D3E0
  var C_PIERCE = 0xE5E9F0
  var C_COLD = 0x4DE6FF
  var C_RADIANT = 0xFFE6A0
  var C_GOOD = 0x7AE582
  var C_WARN = 0xFBBF24
  var C_EPIC = 0xD8A9FF

  // 震屏状态（仅客户端）
  var shakeRem = 0
  var shakeTotal = 0
  var shakeStrength = 0
  var shakePhase = 0

  // 拉弓打断/松弦 3D 动画触发状态（仅客户端）
  var DEFAULT_USE_DURATION = 72000
  var wasDrawingBow = false
  var lastDrawHand = null
  var lastDrawTier = 0
  var lastDrawTicks = 0

  function styled(text, color, italic) {
    var comp = $Component.literal(text).withColor(color)
    return comp.setStyle(comp.getStyle().withItalic(italic === true))
  }

  function itemIdOf(stack) {
    if (stack == null || stack.isEmpty()) return ''
    try {
      var key = $BuiltInRegistries.ITEM.getKey(stack.getItem())
      return key == null ? '' : String(key)
    } catch (e) {
      return ''
    }
  }

  function bowTierOf(stack) {
    var id = itemIdOf(stack)
    if (id === 'prismwing:frost_rainbow_bow_t1') return 1
    if (id === 'prismwing:frost_rainbow_bow_t2') return 2
    if (id === 'prismwing:frost_rainbow_bow_t3') return 3
    return 0
  }

  function getClientPlayer() {
    try {
      if (typeof Client !== 'undefined' && Client && Client.player) return Client.player
    } catch (e) { }
    try {
      var mc = $Minecraft.getInstance()
      return mc != null ? mc.player : null
    } catch (e2) {
      return null
    }
  }

  function getBowSetter() {
    try {
      if (typeof global !== 'undefined' && global && global.prismwingFrostBow &&
          typeof global.prismwingFrostBow.setClientState === 'function') {
        return global.prismwingFrostBow.setClientState
      }
      if (typeof global !== 'undefined' && global && typeof global.get === 'function') {
        var api = global.get('prismwingFrostBow')
        if (api && typeof api.setClientState === 'function') return api.setClientState
      }
    } catch (e) { }
    return null
  }

  function getBowClientState() {
    try {
      if (typeof global !== 'undefined' && global && global.prismwingFrostBow &&
          typeof global.prismwingFrostBow.getClientState === 'function') {
        return global.prismwingFrostBow.getClientState()
      }
      if (typeof global !== 'undefined' && global && typeof global.get === 'function') {
        var api = global.get('prismwingFrostBow')
        if (api && typeof api.getClientState === 'function') return api.getClientState()
      }
    } catch (e) { }
    return null
  }

  function clientRemTicks(st, key, player) {
    if (!st || !player || !player.level) return 0
    var base = Number(st[key] || 0)
    if (base <= 0) return 0
    var elapsed = 0
    try {
      elapsed = Number(player.level.getLevelData().getGameTime()) - Number(st.recvTick || 0)
    } catch (e) { }
    if (elapsed < 0) elapsed = 0
    return Math.max(0, base - elapsed)
  }

  function addTierLines(lines, tier, st, player, showDetail) {
    // 统一风味词（常驻）
    lines.push(styled('仅限人形态执握——化龙之躯无须借弓挽虹。', C_LORE, true))

    if (tier === 1) {
      lines.push(
        styled('满蓄力伤害：40（', C_INFO, false)
          .append(styled('14 穿刺', C_PIERCE, false))
          .append(styled(' + ', C_INFO, false))
          .append(styled('18 寒冷', C_COLD, false))
          .append(styled(' + ', C_INFO, false))
          .append(styled('8 光耀', C_RADIANT, false))
          .append(styled('）', C_INFO, false))
      )
    } else if (tier === 2) {
      lines.push(
        styled('满蓄力伤害：90（', C_INFO, false)
          .append(styled('31 穿刺', C_PIERCE, false))
          .append(styled(' + ', C_INFO, false))
          .append(styled('40 寒冷', C_COLD, false))
          .append(styled(' + ', C_INFO, false))
          .append(styled('19 光耀', C_RADIANT, false))
          .append(styled('）', C_INFO, false))
      )
    } else if (tier === 3) {
      lines.push(
        styled('满蓄力伤害：160（', C_INFO, false)
          .append(styled('55 穿刺', C_PIERCE, false))
          .append(styled(' + ', C_INFO, false))
          .append(styled('70 寒冷', C_COLD, false))
          .append(styled(' + ', C_INFO, false))
          .append(styled('35 光耀', C_RADIANT, false))
          .append(styled('）', C_INFO, false))
      )
      var cdRem = clientRemTicks(st, 'overloadRem', player)
      if (cdRem > 0) {
        lines.push(styled('过载状态：冷却中 · ' + (cdRem / 20.0).toFixed(1) + ' 秒', C_WARN, false))
      } else {
        lines.push(styled('过载状态：已就绪', C_GOOD, false))
      }
    }

    if (!showDetail) {
      lines.push(
        styled('按住 ', 0x9AA5B1, false)
          .append(styled('[Alt]', C_WARN, false))
          .append(styled(' 查看详细机制与棱镜共鸣', 0x9AA5B1, false))
      )
      return
    }

    if (tier === 1) {
      lines.push(styled('蓄力 1.0s · 普通箭矢 · 零重力高速弹道', C_INFO, false))
      lines.push(styled('控制：目盲 2.0s + 缓慢 I（CD 8s）· Boss 仅冰冻与微弱减速', C_INFO, false))
    } else if (tier === 2) {
      lines.push(styled('蓄力 1.2s · 满蓄力 64 格穿透实体射线（方块阻挡）· 未满蓄力零重力凝矢 · 优先耗 150 Mana', C_INFO, false))
      lines.push(styled('控制：目盲 2.5s + 缓慢 II（CD 6s）· Boss 发光/冰冻/虚弱 I', C_INFO, false))
    } else if (tier === 3) {
      lines.push(styled('蓄力 1.5s（加速下限 18t）· 96 格穿透实体射线（方块阻挡）· 优先耗 350 Mana', C_INFO, false))
      lines.push(styled('无魔力时仅触发穿刺段 · Boss 附加发光与霜蚀易伤（+12%，5s）', C_INFO, false))
      lines.push(styled('【虹耀过载】满蓄后再蓄 3.0s（总计 4.5s）· 耗 80000 Mana · CD 6s', C_EPIC, false))
      lines.push(styled('射线 ×13.5（穿透方块，停于首击目标/末地水晶）并唤出十阵齐射（击杀后自动索敌 10 格，附加可叠时随机负面）', C_COLD, false))
      lines.push(styled('若附近存在敌对生物，命中后将续发最长 10s 虹光曲线穿刺（优先未命中目标；十阵仅对首个目标生效）', C_COLD, false))
    }

    // 乘区说明
    if (tier === 3) {
      lines.push(styled('力量附魔全段生效（每级 +25%）；其他外部增伤与暴击对寒/光继承 50%', 0x9AA5B1, false))
    } else {
      lines.push(styled('力量附魔仅增幅穿刺段；外部增伤与暴击对寒/光仅继承 50%', 0x9AA5B1, false))
    }

    // Prism 联动实时状态
    if (st && st.prismLinked) {
      var pTier = Number(st.prismTier || 0)
      var dmgTag = pTier === 3 ? ' · 全段伤害 ×3' : (pTier === 2 ? ' · 全段伤害 ×2' : '')
      if (tier === 3) {
        lines.push(styled('棱镜共鸣：已激活（棱镜折跃 · 虹标校准' + dmgTag + '）', C_GOOD, false))
      } else {
        lines.push(styled('棱镜共鸣：已激活（虹标校准' + dmgTag + '）', C_GOOD, false))
      }
    } else {
      lines.push(styled('棱镜共鸣：未佩戴棱镜冰龙饰品', 0x9AA5B1, false))
    }
  }

  ItemEvents.modifyTooltips(function (event) {
    event.modify(BOW_IDS, function (tooltip) {
      tooltip.dynamic(TOOLTIP_KEY)
    })
  })

  ItemEvents.dynamicTooltips(TOOLTIP_KEY, function (event) {
    var stack = event.item
    var id = itemIdOf(stack)
    var tier = 0
    if (id === 'prismwing:frost_rainbow_bow_t1') tier = 1
    else if (id === 'prismwing:frost_rainbow_bow_t2') tier = 2
    else if (id === 'prismwing:frost_rainbow_bow_t3') tier = 3
    if (tier === 0) return

    var player = getClientPlayer()
    var st = getBowClientState()
    var lines = []
    addTierLines(lines, tier, st, player, Boolean(event.alt))
    event.add(lines)
  })

  NetworkEvents.dataReceived(SYNC_CHANNEL, function (event) {
    var setter = getBowSetter()
    if (setter != null) {
      try { setter(event.getData(), event.getPlayer()) } catch (e) { }
    }
  })

  NetworkEvents.dataReceived(SHAKE_CHANNEL, function (event) {
    try {
      var data = event.getData()
      if (data == null) return
      var dur = Number(data.getIntOr('duration', 0))
      var str = Number(data.getDoubleOr('strength', 0))
      if (!(dur > 0) || !(str > 0)) return
      shakeTotal = Math.min(MAX_SHAKE_TICKS, Math.max(shakeRem, dur))
      shakeRem = shakeTotal
      shakeStrength = Math.min(MAX_SHAKE_STRENGTH, Math.max(shakeStrength * 0.6, str))
      shakePhase += 1.7
    } catch (e) { }
  })

  ClientEvents.loggedOut(function () {
    shakeRem = 0
    shakeTotal = 0
    shakeStrength = 0
    wasDrawingBow = false
    lastDrawHand = null
    lastDrawTier = 0
    lastDrawTicks = 0
    var setter = getBowSetter()
    if (setter != null) {
      try { setter(null, null) } catch (e) { }
    }
  })

  // 客户端 tick 递减震屏计时 + 触发半拉弓打断/松弦 3D 动画
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', function () {
      if (shakeRem > 0) {
        shakeRem -= 1
        if (shakeRem <= 0) {
          shakeRem = 0
          shakeTotal = 0
          shakeStrength = 0
        }
      }
      var pl = getClientPlayer()
      if (pl == null) {
        wasDrawingBow = false
        lastDrawHand = null
        lastDrawTier = 0
        lastDrawTicks = 0
      } else {
        var drawingTier = 0
        var curHand = null
        var curTicks = 0
        try {
          if (pl.isUsingItem()) {
            drawingTier = bowTierOf(pl.getUseItem())
            if (drawingTier > 0) {
              curHand = pl.getUsedItemHand()
              curTicks = Math.max(0, DEFAULT_USE_DURATION - Number(pl.getUseItemRemainingTicks()))
            }
          }
        } catch (eDraw) {
          drawingTier = 0
        }

        if (drawingTier > 0) {
          wasDrawingBow = true
          lastDrawHand = curHand
          lastDrawTier = drawingTier
          lastDrawTicks = curTicks
        } else if (wasDrawingBow) {
          var prevHand = lastDrawHand
          var prevTier = lastDrawTier
          var prevTicks = lastDrawTicks
          wasDrawingBow = false
          lastDrawHand = null
          lastDrawTier = 0
          lastDrawTicks = 0
          if ($BedrockItemAnimationManager != null && prevHand != null) {
            try {
              if (bowTierOf(pl.getItemInHand(prevHand)) > 0) {
                var minDraw = prevTier === 3 ? 4 : 3
                var animType = prevTicks >= minDraw ? 'bow_release' : 'bow_cancel'
                $BedrockItemAnimationManager.forceTypeOnce(prevHand, animType, true)
              }
            } catch (eRel) { }
          }
        }
      }
    })
  } catch (eTick) {
    console.warn('[PrismWing][FrostBow] ClientTickEvent 注册失败: ' + eTick)
  }

  // 原生视角震动（ViewportEvent$ComputeCameraAngles）
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.client.event.ViewportEvent$ComputeCameraAngles', function (event) {
      if (shakeRem <= 0 || shakeTotal <= 0 || !(shakeStrength > 0)) return
      var partial = 0
      try { partial = Number(event.getPartialTick()) } catch (eP) { }
      var remain = Math.max(0, shakeRem - partial)
      var decay = remain / shakeTotal
      var t = (shakeTotal - remain) * 2.1 + shakePhase
      var amp = shakeStrength * decay * decay
      var dPitch = Math.sin(t * 2.7) * amp
      var dYaw = Math.cos(t * 3.3) * amp * 0.85
      var dRoll = Math.sin(t * 1.9 + 1.1) * amp * 0.55
      try {
        event.setPitch(event.getPitch() + dPitch)
        event.setYaw(event.getYaw() + dYaw)
        event.setRoll(event.getRoll() + dRoll)
      } catch (eSet) { }
    })
  } catch (eCam) {
    console.warn('[PrismWing][FrostBow] ComputeCameraAngles 注册失败: ' + eCam)
  }
})()
