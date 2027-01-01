// 《秘术织锦》主线饰品 — 客户端同步与第三幕上界空中风托二段跳按键检测
(function () {
  var $Minecraft = Java.loadClass('net.minecraft.client.Minecraft')
  var $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  var $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var $ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  var $ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  var $ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  var $HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  var $Input = Java.loadClass('net.minecraft.world.entity.player.Input')
  var $MovementInputUpdateEvent = Java.loadClass('net.neoforged.neoforge.client.event.MovementInputUpdateEvent')
  var $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var $NeoForgeMod = Java.loadClass('net.neoforged.neoforge.common.NeoForgeMod')
  var $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $Identifier = Java.loadClass('net.minecraft.resources.Identifier')

  var EXTERNAL_FLIGHT_CHEST = {
    'anvilcraft:ionocraft_backpack': true,
    'anvilcraft:weatherproof_spacesuit_chestplate': true,
    'thaumaturgetinker:ichor_chest_gem': true
  }
  var FLIGHT_EFFECT_IDS = [
    $Identifier.parse('apothic_attributes:flying'),
    $Identifier.parse('astral_dimension:flight')
  ]

  var wasJumpDown = false
  var airJumped = false
  var releasedInAir = false
  var clientTickCount = 0
  var hasUpfall = false
  var hasFeatherCape = false
  var flightCapTier = 0
  var flightCapCount = 0
  var hasFinale = false
  var voidGlideTicks = 0
  var capBlockJump = false
  var cachedItems = null
  var errCount = 0

  function logClientErr(msg) {
    errCount = errCount + 1
    if (errCount <= 5) console.error('[tt_mainline][client] ' + msg + ' (#' + errCount + ')')
  }

  function getGlobalApi(name) {
    if (typeof global !== 'undefined' && global) {
      if (global[name]) return global[name]
      if (typeof global.get === 'function') return global.get(name)
    }
    return null
  }

  function ensureItems() {
    if (cachedItems != null) return cachedItems
    cachedItems = {
      zephyr: $BuiltInRegistries.ITEM.getValue($Identifier.parse('tt:upfall_zephyr_anklet')),
      skyfold: $BuiltInRegistries.ITEM.getValue($Identifier.parse('tt:upfall_skyfold_treads')),
      wings: $BuiltInRegistries.ITEM.getValue($Identifier.parse('tt:act3_skyfold_nebulite_wings')),
      feather: $BuiltInRegistries.ITEM.getValue($Identifier.parse('tt:feather_fall_cape')),
      finale: $BuiltInRegistries.ITEM.getValue($Identifier.parse('tt:finale_thaumic_tapestry_pendant'))
    }
    return cachedItems
  }

  function refreshClientCurios(player) {
    try {
      var items = ensureItems()
      var opt = $CuriosApi.getCuriosInventory(player)
      if (opt == null || !opt.isPresent()) {
        hasUpfall = false
        hasFeatherCape = false
        flightCapTier = 0
        flightCapCount = 0
        hasFinale = false
        return
      }
      var inv = opt.get()
      var hasZ = items.zephyr != null && Boolean(inv.findFirstCurio(items.zephyr).isPresent())
      var hasS = items.skyfold != null && Boolean(inv.findFirstCurio(items.skyfold).isPresent())
      var hasW = items.wings != null && Boolean(inv.findFirstCurio(items.wings).isPresent())
      hasUpfall = hasZ || hasS || hasW
      hasFeatherCape = Boolean(items.feather != null && inv.findFirstCurio(items.feather).isPresent())
      hasFinale = Boolean(items.finale != null && inv.findFirstCurio(items.finale).isPresent())
      flightCapTier = hasW ? 3 : (hasS ? 2 : 0)
      flightCapCount = (hasS ? 1 : 0) + (hasW ? 1 : 0)
    } catch (e) {
      logClientErr('读取 Curios 失败: ' + e)
    }
  }

  function hasExternalTrueFlight(player) {
    if (hasFinale || player.isCreative() || player.isSpectator()) return true
    try {
      var holder = $NeoForgeMod.CREATIVE_FLIGHT
      if (holder != null) {
        var inst = player.getAttribute(holder)
        if (inst != null && Number(inst.getValue()) > flightCapCount + 0.01) return true
      }
    } catch (eAttr) {}
    try {
      var chest = player.getItemBySlot($EquipmentSlot.CHEST)
      if (chest != null && !chest.isEmpty()) {
        var cId = String($BuiltInRegistries.ITEM.getKey(chest.getItem()))
        if (EXTERNAL_FLIGHT_CHEST[cId] === true) return true
      }
    } catch (eCh) {}
    try { if (player.hasEffect($MobEffects.LEVITATION)) return true } catch (eLev) {}
    var i
    var effOpt
    for (i = 0; i < FLIGHT_EFFECT_IDS.length; i++) {
      try {
        effOpt = $BuiltInRegistries.MOB_EFFECT.get(FLIGHT_EFFECT_IDS[i])
        if (effOpt != null && effOpt.isPresent() && player.hasEffect(effOpt.get())) return true
      } catch (eEf) {}
    }
    return false
  }

  function applyClientLowFlightCap(player, level, flying) {
    if (!flying || flightCapTier < 2 || hasExternalTrueFlight(player)) {
      voidGlideTicks = 0
      capBlockJump = false
      return
    }
    var pos = player.position()
    var minY = Number(level.getMinY())
    var vel = player.getDeltaMovement()
    var startRay = new $Vec3(pos.x(), pos.y() + 0.05, pos.z())
    var end14 = new $Vec3(pos.x(), Math.max(minY, pos.y() - 14.0), pos.z())
    var hit = null
    try {
      hit = level.clip(new $ClipContext(startRay, end14, $ClipBlock.COLLIDER, $ClipFluid.ANY, player))
    } catch (eC) {}

    // 仅阻断向上飞行（vy 清零 + 屏蔽 jump 输入），完整保留实时水平速度与下降
    if (hit != null && hit.getType() === $HitResultType.BLOCK) {
      voidGlideTicks = 0
      var dist = pos.y() - hit.getLocation().y()
      if (dist >= 10.0) {
        capBlockJump = true
        if (vel.y() > 0.0) {
          player.setDeltaMovement(new $Vec3(vel.x(), 0.0, vel.z()))
        }
      } else {
        capBlockJump = false
      }
      return
    }

    var endBottom = new $Vec3(pos.x(), minY, pos.z())
    var deepHit = null
    try {
      deepHit = level.clip(new $ClipContext(startRay, endBottom, $ClipBlock.COLLIDER, $ClipFluid.ANY, player))
    } catch (eD) {}

    if (deepHit != null && deepHit.getType() === $HitResultType.BLOCK) {
      voidGlideTicks = 0
      capBlockJump = true
      if (vel.y() > 0.0) {
        player.setDeltaMovement(new $Vec3(vel.x(), 0.0, vel.z()))
      }
      return
    }

    // 真虚空上方：缓冲期内禁止爬升（保留 100% 水平速度），超时后缓慢下沉
    capBlockJump = true
    voidGlideTicks = voidGlideTicks + 1
    var bufTicks = flightCapTier >= 3 ? 80 : 40
    if (voidGlideTicks <= bufTicks) {
      if (vel.y() > 0.0) {
        player.setDeltaMovement(new $Vec3(vel.x(), 0.0, vel.z()))
      }
    } else if (vel.y() > -0.10) {
      player.setDeltaMovement(new $Vec3(vel.x(), -0.10, vel.z()))
    }
  }

  function facingXZ(player) {
    try {
      var rot = player.getRotationVector()
      if (rot != null) {
        var yawRad = Number(rot.y) * Math.PI / 180.0
        return { x: -Math.sin(yawRad), z: Math.cos(yawRad) }
      }
    } catch (e) {}
    return { x: 0.0, z: 1.0 }
  }

  NetworkEvents.dataReceived('tt:mainline_sync', function (event) {
    var tag = event.getData()
    if (tag == null) return
    var scope = ''
    try { scope = String(tag.getStringOr('scope', '')) } catch (e) {}
    var player = event.getPlayer()
    if (scope === 'act2') {
      var a2 = getGlobalApi('ttMainlineAct2')
      if (a2 && typeof a2.setClientState === 'function') a2.setClientState(tag, player)
    } else if (scope === 'act3') {
      var a3 = getGlobalApi('ttMainlineAct3')
      if (a3 && typeof a3.setClientState === 'function') a3.setClientState(tag, player)
    }
  })

  ClientEvents.loggedOut(function () {
    wasJumpDown = false
    airJumped = false
    releasedInAir = false
    clientTickCount = 0
    hasUpfall = false
    hasFeatherCape = false
    flightCapTier = 0
    flightCapCount = 0
    hasFinale = false
    voidGlideTicks = 0
    capBlockJump = false
    var a2 = getGlobalApi('ttMainlineAct2')
    if (a2 && typeof a2.setClientState === 'function') a2.setClientState(null, null)
    var a3 = getGlobalApi('ttMainlineAct3')
    if (a3 && typeof a3.setClientState === 'function') a3.setClientState(null, null)
  })

  // 在 LocalPlayer.aiStep 读取按键之后、创造飞行累加 +0.15 vy 之前拦截向上 jump 输入
  NativeEvents.onEvent($MovementInputUpdateEvent, function (event) {
    try {
      var mc = $Minecraft.getInstance()
      if (mc == null || mc.player == null || event.getEntity() !== mc.player) return
      if (!capBlockJump || flightCapTier < 2) return
      var player = mc.player
      var abil = player.getAbilities()
      if (abil == null || !Boolean(abil.flying)) return
      if (hasExternalTrueFlight(player)) return
      var input = event.getInput()
      if (input == null || input.keyPresses == null) return
      var kp = input.keyPresses
      if (Boolean(kp.jump())) {
        input.keyPresses = new $Input(
          Boolean(kp.forward()),
          Boolean(kp.backward()),
          Boolean(kp.left()),
          Boolean(kp.right()),
          false,
          Boolean(kp.shift()),
          Boolean(kp.sprint())
        )
      }
      var vel = player.getDeltaMovement()
      if (vel.y() > 0.0) {
        player.setDeltaMovement(new $Vec3(vel.x(), 0.0, vel.z()))
      }
    } catch (e) {
      logClientErr('MovementInputUpdateEvent 异常: ' + e)
    }
  })

  ClientEvents.tick(function () {
    try {
      var mc = $Minecraft.getInstance()
      if (mc == null || mc.player == null || mc.level == null) return
      var player = mc.player

      clientTickCount = clientTickCount + 1
      if (clientTickCount % 5 === 1) {
        refreshClientCurios(player)
      }

      var jumpDown = Boolean(mc.options.keyJump.isDown())
      var abil = player.getAbilities()
      var flying = abil != null && Boolean(abil.flying)

      // 离地 10 格低空飞行封顶：客户端执行，仅限制向上 vy，保留实时水平速度
      applyClientLowFlightCap(player, mc.level, flying)

      // 若同时佩戴浮羽落云披风，交给 tt_dnd_batch2_client 处理二段跳，避免重复触发
      if (hasUpfall && !hasFeatherCape) {
        if (player.onGround() || player.isInWater() || player.isSwimming() || player.onClimbable() || player.isFallFlying() || player.isPassenger() || flying) {
          airJumped = false
          releasedInAir = false
        } else if (!jumpDown) {
          releasedInAir = true
        } else if (!wasJumpDown && releasedInAir && !airJumped && mc.screen == null) {
          airJumped = true
          releasedInAir = false
          var face = facingXZ(player)
          var vel = player.getDeltaMovement()
          player.setDeltaMovement(new $Vec3(vel.x() + face.x * 0.14, 0.46, vel.z() + face.z * 0.14))
          try {
            if (typeof Client !== 'undefined' && Client && Client.player) {
              Client.player.sendData('tt:mainline_zephyr_jump', new $CompoundTag())
            } else {
              player.sendData('tt:mainline_zephyr_jump', new $CompoundTag())
            }
          } catch (eSend) {
            logClientErr('发送风托跳跃包失败: ' + eSend)
          }
        }
      } else {
        airJumped = false
        releasedInAir = false
      }
      wasJumpDown = jumpDown
    } catch (e) {
      logClientErr('ClientEvents.tick 异常: ' + e)
    }
  })
})()
