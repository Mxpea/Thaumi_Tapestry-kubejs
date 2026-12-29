// 盗铃者之戒 — 5 格潜行交易奖励、警惕值与拒绝交易。
(function () {
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  const $Merchant = Java.loadClass('net.minecraft.world.item.trading.Merchant')
  const $MerchantMenu = Java.loadClass('net.minecraft.world.inventory.MerchantMenu')
  const $Piglin = Java.loadClass('net.minecraft.world.entity.monster.piglin.Piglin')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  const $CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  const $BuiltInLootTables = Java.loadClass('net.minecraft.world.level.storage.loot.BuiltInLootTables')
  const $LootParamsBuilder = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
  const $LootParams = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
  const $LootParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
  const $PlayerInteract = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract')
  const $PlayerInteractSpecific = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteractSpecific')
  const $TradeWithVillagerEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.TradeWithVillagerEvent')
  const $EnchantedEntityLootEvent = Java.loadClass('net.neoforged.neoforge.event.enchanting.EnchantedEntityLootEvent')
  const $ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  const RING_ID = 'thiefbell:thief_bell_ring'
  const ALERT_PREFIX = 'thiefbell:alert_'
  const DECAY_PREFIX = 'thiefbell:alert_decay_'
  const LEGACY_ATTEMPT_PREFIX = 'thiefbell:alert_attempt_'
  const TRADE_SUCCESS_KEY = 'thiefbell:trade_steals'
  const TRADE_SUCCESS_MAX = 5
  const merchantSnapshots = {}
  const deniedNoticeAt = {}
  const attemptAt = {}
  const trackedTargets = {}

  function hasThiefBell(entity) {
    try {
      var inventory = entity.getCapability($CuriosCapability.INVENTORY)
      if (inventory == null) return false
      var ring = inventory.getCurios().get('ring')
      if (ring == null) return false
      var stacks = ring.getStacks()
      for (var index = 0; index < stacks.getSlots(); index++) {
        if (inventory.isSlotActive('ring', index) &&
            CuriosUtils.itemId(stacks.getStackInSlot(index)) === RING_ID) return true
      }
    } catch (error) { }
    return false
  }

  function nowTick(entity) {
    try {
      var server = entity.level.getServer()
      if (server != null) return Number(server.overworld().getLevelData().getGameTime())
    } catch (error) { }
    try { return Number(entity.level.getLevelData().getGameTime()) } catch (error2) { }
    return 0
  }

  function playerKey(player) {
    return player.getUuid().toString()
  }

  function alertKey(player) {
    return ALERT_PREFIX + playerKey(player)
  }

  function decayKey(player) {
    return DECAY_PREFIX + playerKey(player)
  }

  function pairRuntimeKey(target, player) {
    return target.getUuid().toString() + '|' + playerKey(player)
  }

  function trackTarget(target, player) {
    var uid = playerKey(player)
    if (trackedTargets[uid] == null) trackedTargets[uid] = {}
    trackedTargets[uid][target.getUuid().toString()] = target
  }

  function untrackTarget(target, player) {
    var uid = playerKey(player)
    var targets = trackedTargets[uid]
    if (targets == null) return
    delete targets[target.getUuid().toString()]
    if (Object.keys(targets).length === 0) delete trackedTargets[uid]
  }

  function readAlert(target, player, now) {
    var data = target.getPersistentData()
    var key = alertKey(player)
    // 移除上一版写入生物 NBT 的尝试时间键；新尝试时间只保存在服务端内存中。
    data.remove(LEGACY_ATTEMPT_PREFIX + playerKey(player))
    var step = Math.floor(Number(now) / 100)
    var alert = data.getIntOr(key, 0)
    var previousStep = data.getIntOr(decayKey(player), step)
    var elapsed = Math.max(0, step - previousStep)
    if (elapsed > 0) {
      alert = Math.max(0, alert - elapsed)
      if (alert > 0) {
        data.putInt(key, alert)
        data.putInt(decayKey(player), step)
      } else {
        data.remove(key)
        data.remove(decayKey(player))
        untrackTarget(target, player)
      }
    }
    if (alert > 0) trackTarget(target, player)
    else {
      data.remove(key)
      data.remove(decayKey(player))
      untrackTarget(target, player)
    }
    return alert
  }

  function writeAlert(target, player, value, now) {
    var alert = Math.max(0, Math.min(150, value))
    var data = target.getPersistentData()
    if (alert > 0) {
      data.putInt(alertKey(player), alert)
      data.putInt(decayKey(player), Math.floor(Number(now) / 100))
      trackTarget(target, player)
    } else {
      data.remove(alertKey(player))
      data.remove(decayKey(player))
      untrackTarget(target, player)
    }
    return alert
  }

  function changeAlert(target, player, delta, now) {
    return writeAlert(target, player, readAlert(target, player, now) + delta, now)
  }

  function isTradeTarget(entity) {
    if (entity instanceof $Merchant) return true
    if (entity instanceof $Piglin) {
      try { return !entity.isBaby() } catch (error) { return false }
    }
    return false
  }

  function merchantResults(target) {
    var results = []
    try {
      var offers = target.getOffers()
      if (offers == null) return results
      var offer
      var stack
      for (var i = 0; i < offers.size(); i++) {
        offer = offers.get(i)
        if (offer == null || offer.isOutOfStock()) continue
        stack = offer.getResult()
        if (stack != null && !stack.isEmpty()) results.push(stack.copy())
      }
    } catch (error) {
      console.warn('[thiefbell] 读取 Merchant 交易结果失败: ' + error)
    }
    return results
  }

  function spawnAtPlayer(player, stack) {
    try {
      var level = player.level
      var drop = new $ItemEntity(
        level, player.getX(), player.getY() + 1, player.getZ(), stack.copy()
      )
      drop.setDefaultPickUpDelay()
      return level.addFreshEntity(drop)
    } catch (error) {
      return false
    }
  }

  function piglinResults(target) {
    var results = []
    try {
      var level = target.level
      var table = level.getServer().reloadableRegistries().getLootTable($BuiltInLootTables.PIGLIN_BARTERING)
      var params = new $LootParamsBuilder(level)
        .withParameter($LootParams.THIS_ENTITY, target)
      var generated = table.getRandomItems(params.create($LootParamSets.PIGLIN_BARTER))
      var stack
      for (var i = 0; i < generated.size(); i++) {
        stack = generated.get(i)
        if (stack != null && !stack.isEmpty()) results.push(stack.copy())
      }
    } catch (error) {
      console.warn('[thiefbell] 读取猪灵 barter 战利品表失败: ' + error)
    }
    return results
  }

  function grantCopy(player, stack) {
    if (stack == null || stack.isEmpty()) return false
    var remainder = stack.copy()
    try { player.addItem(remainder) } catch (error) { }
    if (!remainder.isEmpty()) {
      if (!spawnAtPlayer(player, remainder)) return false
    }
    return true
  }

  function processNearbyTrades(player, now, canSteal) {
    var radius = 5
    var nearby = player.level.getEntitiesOfClass(
      $LivingEntity, player.getBoundingBox().inflate(radius)
    )
    var px = player.getX()
    var py = player.getY()
    var pz = player.getZ()
    var target
    var alert
    var step
    var lastAttempt
    var data
    var stealCount
    var results
    var chosen
    for (var i = 0; i < nearby.size(); i++) {
      target = nearby.get(i)
      if (target.equals(player) || target.isRemoved() || !target.isAlive() ||
          !isTradeTarget(target) ||
          target.distanceToSqr(px, py, pz) > radius * radius) continue

      alert = readAlert(target, player, now)
      if (alert >= 100) {
        if (target instanceof $Piglin) {
          try {
            var currentTarget = target.getTarget()
            if (currentTarget == null || !currentTarget.equals(player)) {
              CuriosUtils.setAggro(target, player)
            }
          } catch (error) { }
        } else {
          try {
            if (target.getTradingPlayer() != null && target.getTradingPlayer().equals(player)) {
              player.closeContainer()
            }
          } catch (error2) { }
        }
        continue
      }

      if (!canSteal || !player.isShiftKeyDown()) continue
      data = target.getPersistentData()
      stealCount = data.getIntOr(TRADE_SUCCESS_KEY, 0)
      if (stealCount >= TRADE_SUCCESS_MAX) continue
      step = Number(now)
      lastAttempt = attemptAt[pairRuntimeKey(target, player)]
      if (lastAttempt == null) {
        attemptAt[pairRuntimeKey(target, player)] = step
        continue
      }
      if (step - lastAttempt < 200) continue
      attemptAt[pairRuntimeKey(target, player)] = step
      if (Math.random() >= (100 - alert) / 100) {
        writeAlert(target, player, alert + 50, now)
        continue
      }

      results = target instanceof $Piglin ? piglinResults(target) : merchantResults(target)
      if (results.length === 0) {
        writeAlert(target, player, alert + 50, now)
        continue
      }
      chosen = results[Math.floor(Math.random() * results.length)]
      if (grantCopy(player, chosen)) {
        data.putInt(TRADE_SUCCESS_KEY, stealCount + 1)
        writeAlert(target, player, alert + 10, now)
      } else {
        writeAlert(target, player, alert + 50, now)
      }
    }
  }

  function findMerchantForPlayer(player) {
    var nearby = player.level.getEntitiesOfClass(
      $LivingEntity, player.getBoundingBox().inflate(8)
    )
    var target
    var trader
    for (var i = 0; i < nearby.size(); i++) {
      target = nearby.get(i)
      if (!(target instanceof $Merchant)) continue
      try {
        trader = target.getTradingPlayer()
        if (trader != null && trader.equals(player)) return target
      } catch (error) { }
    }
    return null
  }

  function snapshotKey(player, merchant) {
    return playerKey(player) + '|' + merchant.getUuid().toString()
  }

  function captureMerchantUses(player, merchant) {
    var offers = merchant.getOffers()
    var uses = []
    var offer
    for (var i = 0; offers != null && i < offers.size(); i++) {
      offer = offers.get(i)
      uses.push(offer == null ? 0 : offer.getUses())
    }
    merchantSnapshots[snapshotKey(player, merchant)] = {
      merchant: merchant,
      uses: uses
    }
  }

  function observeMerchantUses(player, merchant) {
    var key = snapshotKey(player, merchant)
    var offers = merchant.getOffers()
    if (offers == null) return
    var snapshot = merchantSnapshots[key]
    if (snapshot == null) {
      captureMerchantUses(player, merchant)
      return
    }

    var current
    var previous
    var delta
    var now = nowTick(player)
    for (var i = 0; i < offers.size(); i++) {
      current = offers.get(i).getUses()
      previous = i < snapshot.uses.length ? snapshot.uses[i] : current
      delta = current - previous
      if (delta > 0) changeAlert(merchant, player, -10 * delta, now)
      snapshot.uses[i] = current
    }
    snapshot.uses.length = offers.size()
  }

  function clearPlayerSnapshots(player) {
    var prefix = playerKey(player) + '|'
    var keys = Object.keys(merchantSnapshots)
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(prefix) === 0) delete merchantSnapshots[keys[i]]
    }
  }

  function cleanupPlayerData(player) {
    var uid = playerKey(player)
    clearPlayerSnapshots(player)
    delete deniedNoticeAt[uid]

    // Keep alert/decay values on the entity across logout; only release runtime references.
    if (trackedTargets[uid] != null) delete trackedTargets[uid]

    var attemptKeys = Object.keys(attemptAt)
    var suffix = '|' + uid
    for (var j = 0; j < attemptKeys.length; j++) {
      if (attemptKeys[j].endsWith(suffix)) delete attemptAt[attemptKeys[j]]
    }
  }

  function clearRuntimeMap(map) {
    var keys = Object.keys(map)
    for (var i = 0; i < keys.length; i++) delete map[keys[i]]
  }

  function showDenied(player) {
    var uid = playerKey(player)
    var now = nowTick(player)
    if ((deniedNoticeAt[uid] || 0) + 40 > now) return
    deniedNoticeAt[uid] = now
    player.sendSystemMessage($Component.literal('对方对你保持警惕，暂时不与你交易。'))
  }

  function denyInteraction(event) {
    var player = event.getEntity()
    var target = event.getTarget()
    if (!(player instanceof $Player) || !isTradeTarget(target)) return
    if (player.level.isClientSide()) return
    if (readAlert(target, player, nowTick(player)) < 100) return

    // Merchant GUI 与猪灵手持金锭互动都在这里拒绝。
    if (target instanceof $Piglin &&
        CuriosUtils.itemId(event.getItemStack()) !== 'minecraft:gold_ingot') return
    event.setCancellationResult($InteractionResult.FAIL)
    event.setCanceled(true)
    showDenied(player)
  }

  NativeEvents.onEvent($PlayerInteract, event => {
    try { denyInteraction(event) } catch (error) {
      console.warn('[thiefbell] 拒绝交易交互失败: ' + error)
    }
  })

  NativeEvents.onEvent($PlayerInteractSpecific, event => {
    try { denyInteraction(event) } catch (error) {
      console.warn('[thiefbell] 拒绝特定交易交互失败: ' + error)
    }
  })

  // 原版村民/流浪商人完成交易后即时降低警惕；同步快照避免菜单轮询重复扣减。
  NativeEvents.onEvent($TradeWithVillagerEvent, event => {
    try {
      var player = event.getEntity()
      var merchant = event.getAbstractVillager()
      changeAlert(merchant, player, -10, nowTick(player))
      captureMerchantUses(player, merchant)
    } catch (error) {
      console.warn('[thiefbell] 记录 Merchant 完成交易失败: ' + error)
    }
  })

  // 给已佩戴戒指的攻击者的抢夺等级额外 +1。
  NativeEvents.onEvent($EnchantedEntityLootEvent, event => {
    try {
      var attacker = event.getAttacker()
      if (!(attacker instanceof $Player) || !hasThiefBell(attacker)) return
      var enchantment = event.getEnchantment()
      var opt = enchantment.unwrapKey()
      if (opt.isPresent() && String(opt.get().identifier()) === 'minecraft:looting') {
        event.setEnchantmentLevel(event.getEnchantmentLevel() + 1)
      }
    } catch (error) {
      console.warn('[thiefbell] 抢夺等级加成失败: ' + error)
    }
  })

  // 有意的安全规则：丢弃事件没有目标/意图字段；玩家在满警惕猪灵 5 格内丢出的任何金锭，
  // 都按 barter 尝试处理并退还。因此该范围内给队友、漏斗等普通丢弃也会被拦截。
  ItemEvents.dropped('minecraft:gold_ingot', event => {
    var player = event.getEntity()
    if (!(player instanceof $Player)) return
    var nearby = player.level.getEntitiesOfClass(
      $Piglin, player.getBoundingBox().inflate(5)
    )
    var piglin
    var x = player.getX(), y = player.getY(), z = player.getZ()
    for (var i = 0; i < nearby.size(); i++) {
      piglin = nearby.get(i)
      if (piglin.isBaby() || piglin.distanceToSqr(x, y, z) > 25 ||
          readAlert(piglin, player, nowTick(player)) < 100) continue
      if (!grantCopy(player, event.getItem())) return
      event.cancel()
      showDenied(player)
      return
    }
  })

  PlayerEvents.inventoryOpened(event => {
    var player = event.getEntity()
    var menu = event.getInventoryContainer()
    if (!(menu instanceof $MerchantMenu)) return
    var merchant = findMerchantForPlayer(player)
    if (merchant != null) captureMerchantUses(player, merchant)
  })

  PlayerEvents.inventoryClosed(event => {
    clearPlayerSnapshots(event.getEntity())
  })

  PlayerEvents.tick(event => {
    var player = event.getEntity()
    if (!(player instanceof $ServerPlayer)) return

    if (player.tickCount % 5 === 0 && player.containerMenu instanceof $MerchantMenu) {
      var merchant = findMerchantForPlayer(player)
      if (merchant != null) observeMerchantUses(player, merchant)
    }

    if (player.tickCount % 20 === 0) {
      processNearbyTrades(player, nowTick(player), hasThiefBell(player))
    }
  })

  PlayerEvents.loggedOut(event => {
    try { cleanupPlayerData(event.getEntity()) } catch (error) {
      console.warn('[thiefbell] 玩家登出警惕数据清理失败: ' + error)
    }
  })

  NativeEvents.onEvent($ServerStoppingEvent, function () {
    clearRuntimeMap(merchantSnapshots)
    clearRuntimeMap(deniedNoticeAt)
    clearRuntimeMap(attemptAt)
    clearRuntimeMap(trackedTargets)
  })

  console.info('[thiefbell] 已加载交易奖励与警惕值脚本')
})()
