// 盗铃者之戒 — 随 Curios 功能格生效的命名效果。
// 整个文件包在 IIFE 里，避免和其他启动脚本的顶层变量重名。
(function () {
  // 需要用到的 Java 类：药水、装备槽、物品堆、坐标向量
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  const $ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  const $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $AttributeModifierOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  const BOSS_TAG = $TagKey.create($Registries.ENTITY_TYPE, $Identifier.parse('c:bosses'))
  const $Container = Java.loadClass('net.minecraft.world.Container')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  const $LootParamsBuilder = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
  const $LootParams = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
  const $LootParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
  const SYNC_CHANNEL = 'thiefbell:sync'
  const lootCountKey = 'thiefbell:mob_loot_count'
  const carryCountKey = 'thiefbell:carry_steal_count'
  const CARRY_STEAL_MAX_PER_MOB = 2
  const CARRY_STEAL_COOLDOWN_TICKS = 60 // 3 秒
  const carryStealReadyAt = {} // wearer UUID -> gameTime (tick)
  const syncWasActive = {} // wearer UUID -> 上次同步时是否存在活跃计时，用于在归零时发一次清理包
  let clientState = null // 仅客户端读取，由 client_scripts/thiefbell_tooltip_sync.js 通过 global.thiefbellSetClientState 更新

  // “携带物”判定用的槽位：头、胸、腿、脚、主手、副手
  const carrySlots = [
    $EquipmentSlot.HEAD, $EquipmentSlot.CHEST, $EquipmentSlot.LEGS,
    $EquipmentSlot.FEET, $EquipmentSlot.MAINHAND, $EquipmentSlot.OFFHAND
  ]

  // 被压低追击范围的怪物：UUID -> { mob, id }，技能结束或卸下时移除瞬态 Modifier
  const veilFollowRange = {}
  // 瞬态 Modifier 的 Identifier（独立、不落盘）
  const VEIL_FOLLOW_RANGE_ID = $Identifier.parse('thiefbell:veil_follow_range')

  // 主动技参数：隐身 + 迅捷 II 持续 15 秒（300 tick）；
  // 结束后进入 10 秒（200 tick）代价窗口：攻击伤害 -50%、受到伤害 +20%。
  const VEIL_TICKS = 300
  const VEIL_PENALTY_TICKS = 200
  // 主动技期间「保持中立」复扫间隔（tick）：equipmentModifiers 每 5 tick 跑一次，
  // 按 20 tick（1 秒）节流，避免窗口内每 5 tick 扫一次 32 格。
  const VEIL_NEUTRAL_INTERVAL = 20
  // 主动技期间上一次「保持中立」复扫的时间，按佩戴者 UUID 记
  const veilNeutralAt = {}
  // 回调异常只告警一次，避免日志刷屏
  let modWarned = false
  // 施放时间 / 代价窗口结束时间，按佩戴者 UUID 记在内存里（重启最多丢一次 10 秒的惩罚）
  const veilStartedAt = {}
  const veilPenaltyUntil = {}

  // 判断攻击者是否位于目标背后 120° 扇区内。
  // 只比较水平朝向：目标视线方向与“目标指向攻击者”的夹角 > 120° 时算背刺。
  function isBehind(attacker, target) {
    var look = target.getLookAngle()
    var lookX = look.x()
    var lookZ = look.z()
    var dx = attacker.getX() - target.getX()
    var dz = attacker.getZ() - target.getZ()
    var length = Math.sqrt(dx * dx + dz * dz)
    var lookLength = Math.sqrt(lookX * lookX + lookZ * lookZ)
    return length >= 0.001 && lookLength >= 0.001 &&
      (lookX * dx + lookZ * dz) / (length * lookLength) < -0.5
  }

  // Boss 判定：按仓库规范的 maxHealth > 101 或 #c:bosses 实体类型标签。
  function isBoss(entity) {
    try {
      if (entity.getMaxHealth() > 101) return true
    } catch (error) { }
    try {
      var et = typeof entity.getEntityType === 'function' ? entity.getEntityType() : entity.getType()
      if (et != null && et.is(BOSS_TAG)) return true
    } catch (error) { }
    try {
      if (typeof entity.typeHolder === 'function' && entity.typeHolder().is(BOSS_TAG)) return true
    } catch (error) { }
    return false
  }

  // 怪是否在意佩戴者：当前目标或最近造成伤害来源确为佩戴者。
  function targetsWearer(mob, wearer) {
    try {
      var target = mob.getTarget()
      if (target != null && target.equals(wearer)) return true
    } catch (error) { }
    try {
      var lastHurtByPlayer = mob.getLastHurtByPlayer()
      if (lastHurtByPlayer != null && lastHurtByPlayer.equals(wearer)) return true
    } catch (error) { }
    return false
  }

  function getNowTick(entity) {
    if (entity == null || entity.level == null) return 0
    try {
      var srv = entity.level.getServer()
      if (srv != null) return Number(srv.overworld().getLevelData().getGameTime())
    } catch (error) { }
    try {
      return Number(entity.level.getLevelData().getGameTime())
    } catch (error) { }
    return 0
  }

  function showCarryHud(wearer, text, color) {
    if (!(wearer instanceof $ServerPlayer)) return
    var comp = $Component.literal(text).withColor(color)
    try {
      wearer.sendOverlayMessage(comp)
    } catch (error) { }
  }

  // 把扒窃冷却 / 主动隐身剩余 / 代价窗口剩余同步给客户端，用于 GUI 角标、进度条与动态 Tooltip。
  // 主动技 [V] 总冷却（1500 tick）由 KubeCurios 的 activeSkillCooldown 原生同步与渲染。
  function syncClientState(wearer, now, force) {
    if (!(wearer instanceof $ServerPlayer)) return
    var uid = wearer.getUuid().toString()
    var carryRem = Math.max(0, Math.round((carryStealReadyAt[uid] || 0) - now))
    var veilRem = 0
    if (wearer.entityTags().contains('thiefbell_veil_active')) {
      var start = veilStartedAt[uid] || 0
      if (start > 0 && now - start < VEIL_TICKS) {
        var fx = wearer.getEffect($MobEffects.INVISIBILITY)
        if (fx != null && fx.getDuration() > 0) {
          veilRem = Math.max(0, Math.round(VEIL_TICKS - (now - start)))
        }
      }
    }
    var penUntil = veilPenaltyUntil[uid] || 0
    var penRem = penUntil > now ? Math.max(0, Math.round(penUntil - now)) : 0
    var hasActive = carryRem > 0 || veilRem > 0 || penRem > 0
    if (!force && !hasActive && !syncWasActive[uid]) return
    syncWasActive[uid] = hasActive
    try {
      var tag = new $CompoundTag()
      tag.putInt('carryRem', carryRem)
      tag.putInt('veilRem', veilRem)
      tag.putInt('penRem', penRem)
      wearer.sendData(SYNC_CHANNEL, tag)
    } catch (error) { }
  }

  // 随机击落目标一件非空槽位里的装备/手持物，并让它掉在原地。
  // 对玩家不生效：攻击玩家不会因此掉物品。Boss 也排除（避免扒光带装备的模组 Boss）。
  // 每只生物最多成功 2 次；成功返回 true。
  function dropCarriedItem(wearer, target) {
    if (target instanceof $Player) return false
    if (isBoss(target)) return false

    var data = target.getPersistentData()
    var used = data.getIntOr(carryCountKey, 0)
    if (used >= CARRY_STEAL_MAX_PER_MOB) {
      showCarryHud(wearer, '扒窃上限：该目标已达 ' + used + '/' + CARRY_STEAL_MAX_PER_MOB, 0x9AA5B1)
      return false
    }

    // 先收集所有非空槽位，避免选中空槽
    var candidates = carrySlots.filter(slot => !target.getItemBySlot(slot).isEmpty())
    if (candidates.length === 0) return false

    // 随机挑一个槽位，复制物品、清空槽位、生成掉落物
    var slot = candidates[Math.floor(Math.random() * candidates.length)]
    var stack = target.getItemBySlot(slot).copy()
    target.setItemSlot(slot, $ItemStack.EMPTY)
    target.spawnAtLocation(stack, $Vec3.ZERO)

    var next = used + 1
    data.putInt(carryCountKey, next)
    showCarryHud(wearer, '扒窃成功 (' + next + '/' + CARRY_STEAL_MAX_PER_MOB + ')', 0x7AE582)
    return true
  }

  // 取实体注册 ID，例如 minecraft:villager；取不到时返回空串。
  function entityTypeId(entity) {
    // 首选 KubeJS 重映射后的 getEntityType()
    try {
      var key = $BuiltInRegistries.ENTITY_TYPE.getKey(entity.getEntityType())
      if (key != null) return key.toString()
    } catch (error) { }
    // 退回原版方法名
    try {
      var key = $BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType())
      if (key != null) return key.toString()
    } catch (error) { }
    // 最后尝试 KubeJS 的 type 属性
    try {
      var type = entity.type
      if (type != null) return type.toString()
    } catch (error) { }
    return ''
  }

  // 生成物品；ID 无效时返回空栈。
  function itemOf(id) {
    try {
      var stack = Item.of(id)
      return stack == null ? $ItemStack.EMPTY : stack
    } catch (error) {
      return $ItemStack.EMPTY
    }
  }

  // 生成带药水效果的药水；组件写法不被接受时退回普通药水。
  function potionOf(effectId) {
    var stack = $ItemStack.EMPTY
    try {
      stack = Item.of('minecraft:potion[potion_contents={potion:"minecraft:' + effectId + '"}]')
    } catch (error) {
      stack = $ItemStack.EMPTY
    }
    if (stack == null || stack.isEmpty()) {
      stack = itemOf('minecraft:potion')
    }
    return stack
  }

  // 从村民/流浪商人的交易栏里取出所有“商品”（交易结果）。
  function tradeResults(target) {
    var list = []
    try {
      var offers = target.getOffers()
      if (offers != null) {
        // Rhino 2101.2.8：循环体内 const 在第二次迭代会出问题，声明放到循环外
        var result
        for (var i = 0; i < offers.size(); i++) {
          result = offers.get(i).getResult()
          if (result != null && !result.isEmpty()) {
            list.push(result.copy())
          }
        }
      }
    } catch (error) {
      // 不是村民时忽略
    }
    return list
  }

  // 从候选池里随机掉一件；池子为空时返回 false。
  function dropRandom(pool, target) {
    var valid = pool.filter(stack => stack != null && !stack.isEmpty())
    if (valid.length === 0) return false
    var stack = valid[Math.floor(Math.random() * valid.length)]
    target.spawnAtLocation(stack.copy(), $Vec3.ZERO)
    return true
  }

  function tryDropMobLoot(wearer, target) {
    if (target.getMaxHealth() >= 200) return
    var data = target.getPersistentData()
    var used = data.getIntOr(lootCountKey, 0)
    // 30% 掷取目标战利品表；每只生物最多成功 2 次，最大生命 ≥200 无效
    if (used >= 2 || Math.random() >= 0.3) return
    var lootKey = target.getLootTable()
    if (lootKey.isEmpty()) return

    // Match /loot spawn ... kill, but count only rolls that actually add an item entity.
    var level = target.level
    var params = new $LootParamsBuilder(level)
      .withParameter($LootParams.THIS_ENTITY, target)
      .withParameter($LootParams.ORIGIN, target.position())
      .withParameter($LootParams.DAMAGE_SOURCE, level.damageSources().magic())
      .withParameter($LootParams.ATTACKING_ENTITY, wearer)
      .withParameter($LootParams.DIRECT_ATTACKING_ENTITY, wearer)
    if (wearer instanceof $Player) params.withParameter($LootParams.LAST_DAMAGE_PLAYER, wearer)
    var table = level.getServer().reloadableRegistries().getLootTable(lootKey.get())
    var loot = table.getRandomItems(params.create($LootParamSets.ENTITY))
    var counted = false
    for (var i = 0; i < loot.size(); i++) {
      var stack = loot.get(i)
      if (stack.isEmpty()) continue
      var drop = new $ItemEntity(level, target.getX(), target.getY() + 1, target.getZ(), stack.copy())
      drop.setDefaultPickUpDelay()
      if (level.addFreshEntity(drop) && !counted) {
        data.putInt(lootCountKey, used + 1)
        counted = true
      }
    }
  }

  // 找出目标的“存储空间”：箱子矿车/船、带箱子的骡/驴/羊驼等。
  // 玩家被排除：攻击玩家不会掉物品。
  function containerOf(target) {
    try {
      if (target instanceof $Container) return target
      // 带箱子的马类：只有 hasChest() 为 true 时才返回背包
      if (target.hasChest()) return target.getInventory()
    } catch (error) {
      // 没有该方法或没有箱子
    }
    return null
  }

  // 从容器里随机抽走一件非空物品并掉在原地；成功时返回 true。
  function snatchFromContainer(container, target) {
    var size = container.getContainerSize()
    var slots = []
    for (var i = 0; i < size; i++) {
      if (!container.getItem(i).isEmpty()) slots.push(i)
    }
    if (slots.length === 0) return false

    var index = slots[Math.floor(Math.random() * slots.length)]
    var stack = container.getItem(index).copy()
    container.setItem(index, $ItemStack.EMPTY)
    target.spawnAtLocation(stack, $Vec3.ZERO)
    return true
  }

  // 判断目标是否是“别人的”载具或宠物：被驯服且主人不是佩戴者，或正被骑乘。
  // 用于容器偷取的归属保护，避免顺走他人宠物背包或公共载具里的东西。
  // 26.1.2 的主人接口是 getOwnerReference()（EntityReference，用 matches 比较），
  // 旧的 getOwnerUUID() 已移除；getOwner() 作为兜底。
  function ownedByOther(entity, wearer) {
    try {
      if (entity.isTame()) {
        var ownedByWearer = false
        var resolved = false
        try {
          var ref = entity.getOwnerReference()
          if (ref != null) {
            resolved = true
            ownedByWearer = ref.matches(wearer)
          }
        } catch (error) { }
        if (!resolved) {
          try {
            var owner = entity.getOwner()
            if (owner != null) ownedByWearer = owner.equals(wearer)
          } catch (error2) { }
        }
        if (!ownedByWearer) return true
      }
    } catch (error) {
      // 不是可驯服生物
    }
    try {
      if (entity.isVehicle()) return true
    } catch (error) { }
    return false
  }

  // 潜行攻击的特殊偷取：按目标类型决定掉落池。成功掉落时返回 true。
  // 对玩家不生效；每只生物最多成功一次（同一只村民无法反复刷交易商品）。
  function dropSpecialLoot(target, wearer) {
    if (target instanceof $Player) return false

    var data = target.getPersistentData()
    if (data.getIntOr('thiefbell:special_steal_used', 0) >= 1) return false

    var id = entityTypeId(target)
    var dropped = false

    // 村民：交易商品 + 绿宝石 + 面包
    if (id === 'minecraft:villager') {
      var pool = tradeResults(target)
      pool.push(itemOf('minecraft:emerald'))
      pool.push(itemOf('minecraft:bread'))
      dropped = dropRandom(pool, target)
    } else if (id === 'minecraft:wandering_trader') {
      // 流浪商人：交易商品 + 绿宝石 + 奶桶 + 隐身药水
      var pool = tradeResults(target)
      pool.push(itemOf('minecraft:emerald'))
      pool.push(itemOf('minecraft:milk_bucket'))
      pool.push(potionOf('invisibility'))
      dropped = dropRandom(pool, target)
    } else if (id === 'minecraft:piglin') {
      // 猪灵：可交易商品 + 金锭（金锭权重更高）
      var pool = [
        itemOf('minecraft:gold_ingot'),
        itemOf('minecraft:gold_ingot'),
        itemOf('minecraft:ender_pearl'),
        itemOf('minecraft:string'),
        itemOf('minecraft:quartz'),
        itemOf('minecraft:obsidian'),
        itemOf('minecraft:crying_obsidian'),
        itemOf('minecraft:fire_charge'),
        itemOf('minecraft:leather'),
        itemOf('minecraft:soul_sand'),
        itemOf('minecraft:nether_brick'),
        itemOf('minecraft:spectral_arrow'),
        itemOf('minecraft:gravel'),
        itemOf('minecraft:blackstone')
      ]
      dropped = dropRandom(pool, target)
    } else if (id === 'minecraft:witch') {
      // 女巫：随机药水
      var effects = [
        'healing', 'regeneration', 'swiftness', 'strength', 'poison',
        'slowness', 'weakness', 'harming', 'invisibility', 'fire_resistance',
        'water_breathing', 'night_vision', 'leaping', 'slow_falling'
      ]
      dropped = dropRandom([potionOf(effects[Math.floor(Math.random() * effects.length)])], target)
    } else {
      // 有存储的生物：带箱子的骡/驴/羊驼、箱子矿车/船等
      if (ownedByOther(target, wearer)) return false
      var container = containerOf(target)
      if (container != null) dropped = snatchFromContainer(container, target)
    }

    if (dropped) data.putInt('thiefbell:special_steal_used', 1)
    return dropped
  }

  // 施加无限时长效果（时长 -1 = 无限）。
  // 统一走 addEffect(new MobEffectInstance(...))；异常时退回命令 effect give ... infinite。
  let infiniteWarned = false
  function applyInfinite(ctx, wearer, effect, effectId, amplifier) {
    try {
      // 参数：效果、持续 tick（-1 = 无限）、等级（0 起算，2 = III 级）、是否环境效果、是否显示粒子
      wearer.addEffect(new $MobEffectInstance(effect, -1, amplifier, false, false))
    } catch (error) {
      if (!infiniteWarned) {
        infiniteWarned = true
        console.warn('[thiefbell] 无限时长效果直接施加异常，改用 effect give 命令: ' + error)
      }
      // 命令备选：持续时间写 infinite，等级仍是 amplifier + 1 级
      ctx.commandSucceeds('effect give @s ' + effectId + ' infinite ' + amplifier + ' true')
    }
  }

  // 主动隐身是否仍在生效：用「标记 + 施放时间硬截止」判断，
  // 避免喝隐身药水续杯、以及 persistentData.putLong 类型问题。
  function veilActive(wearer, now) {
    if (!wearer.entityTags().contains('thiefbell_veil_active')) return false
    var id = wearer.getUuid().toString()
    var start = veilStartedAt[id] || 0
    if (start <= 0) return false
    if (now - start >= VEIL_TICKS) return false
    var fx = wearer.getEffect($MobEffects.INVISIBILITY)
    return fx != null && fx.getDuration() > 0
  }

  // 清除潜行那套无限时长效果，避免与主动隐身互相覆盖。
  function clearSneakFx(wearer) {
    if (!wearer.entityTags().contains('thiefbell_sneak_fx')) return
    wearer.removeEffect($MobEffects.INVISIBILITY)
    wearer.removeEffect($MobEffects.BLINDNESS)
    wearer.removeTag('thiefbell_sneak_fx')
  }

  // 把某只被压低的怪物追击范围压到 1 格，用瞬态 AttributeModifier（不落盘）。
  function suppressFollowRange(mob, ownerId) {
    var key = mob.getUuid().toString()
    if (veilFollowRange[key] != null) return
    try {
      var attr = mob.getAttribute($Attributes.FOLLOW_RANGE)
      if (attr == null) return
      // ADD_VALUE 的负偏移，让总值归一为 1；移除 Modifier 后原值自动回来
      var amount = 1 - attr.getBaseValue()
      var mod = new $AttributeModifier(VEIL_FOLLOW_RANGE_ID, amount, $AttributeModifierOperation.ADD_VALUE)
      attr.addOrUpdateTransientModifier(mod)
      veilFollowRange[key] = { mob: mob, id: VEIL_FOLLOW_RANGE_ID, owner: ownerId }
    } catch (error) { }
  }

  // 恢复某只怪物被压低前的追击范围（移除瞬态 Modifier）。
  function restoreFollowRange(key) {
    var entry = veilFollowRange[key]
    if (entry == null) return
    delete veilFollowRange[key]
    try {
      var attr = entry.mob.getAttribute($Attributes.FOLLOW_RANGE)
      if (attr != null) attr.removeModifier(entry.id)
    } catch (error) { }
  }

  // 恢复某个佩戴者名下的全部怪物（技能结束、卸下、死亡时调用）。
  // Rhino 2101.2.8：循环体内 const 在第二次迭代会出问题，声明放到循环外。
  function restoreFor(ownerId) {
    var key
    var entry
    for (key in veilFollowRange) {
      entry = veilFollowRange[key]
      if (entry != null && entry.owner === ownerId) restoreFollowRange(key)
    }
  }

  // 清理主动隐身状态；效果到期或死亡时调用。
  function clearVeil(wearer) {
    if (wearer.entityTags().contains('thiefbell_veil_active')) wearer.removeTag('thiefbell_veil_active')
    wearer.removeEffect($MobEffects.INVISIBILITY)
    // 迅捷 II（amplifier 1）也一并清掉；有其他速提升保留
    try {
      var speedFx = wearer.getEffect($MobEffects.SPEED)
      if (speedFx != null && speedFx.getAmplifier() === 1) wearer.removeEffect($MobEffects.SPEED)
    } catch (error) { }
    restoreFor(wearer.getUuid().toString())
  }

  // 主动技结束后的代价窗口：10 秒内攻击伤害 -50%、受到伤害 +20%。
  function startVeilPenalty(wearer, now) {
    veilPenaltyUntil[wearer.getUuid().toString()] = now + VEIL_PENALTY_TICKS
  }

  function clearVeilPenalty(wearer) {
    delete veilPenaltyUntil[wearer.getUuid().toString()]
  }

  // 是否处于代价窗口；顺手清理已过期的记录。
  function veilPenaltyActive(wearer, now) {
    var id = wearer.getUuid().toString()
    var until = veilPenaltyUntil[id] || 0
    if (until > now) return true
    if (until > 0) delete veilPenaltyUntil[id]
    return false
  }

  // 命名效果没有卸下钩子，暴露给注册脚本的 onUnequip 和客户端同步脚本调用。
  try {
    if (typeof global !== 'undefined') {
      global.thiefbellRestoreVeil = function (wearer) {
        try {
          if (wearer != null) {
            restoreFor(wearer.getUuid().toString())
            syncClientState(wearer, getNowTick(wearer), true)
          }
        } catch (error) { }
      }
      // onUnequip 在摘戒时调用：把仍在生效的主动技按“正常结束”处理，
      // 拉开 10 秒代价窗口（仅当距施放 ≤ VEIL_TICKS + 40）。
      global.thiefbellVeilPenaltyStart = function (wearer) {
        try {
          var id = wearer.getUuid().toString()
          var start = veilStartedAt[id] || 0
          if (start <= 0) return
          var now = getNowTick(wearer)
          if (now - start <= VEIL_TICKS + 40) startVeilPenalty(wearer, now)
          syncClientState(wearer, now, true)
        } catch (error) { }
      }
      global.thiefbellSetClientState = function (tag, player) {
        if (tag == null) {
          clientState = null
          return
        }
        var recv = 0
        try {
          if (player != null && player.level != null) {
            recv = Number(player.level.getLevelData().getGameTime())
          }
        } catch (error) { }
        clientState = {
          recvTick: recv,
          carryRem: Number(tag.getIntOr('carryRem', 0)),
          veilRem: Number(tag.getIntOr('veilRem', 0)),
          penRem: Number(tag.getIntOr('penRem', 0))
        }
      }
      global.thiefbellGetClientState = function () {
        return clientState
      }
      try {
        if (typeof global.put === 'function') {
          global.put('thiefbellSetClientState', global.thiefbellSetClientState)
          global.put('thiefbellGetClientState', global.thiefbellGetClientState)
        }
      } catch (error2) { }
    }
  } catch (error) { }

  // 施加主动技的增益：15 秒（300 tick）隐身 + 迅捷 II。直接写药水效果，异常时退回命令。
  let timedWarned = false
  function applyTimedBuff(ctx, wearer) {
    try {
      wearer.addEffect(new $MobEffectInstance($MobEffects.INVISIBILITY, VEIL_TICKS, 0, false, false))
      // 迅捷 II：amplifier 1
      wearer.addEffect(new $MobEffectInstance($MobEffects.SPEED, VEIL_TICKS, 1, false, false))
    } catch (error) {
      if (!timedWarned) {
        timedWarned = true
        console.warn('[thiefbell] 主动技效果直接施加异常，改用 effect give 命令: ' + error)
      }
      ctx.commandSucceeds('effect give @s minecraft:invisibility 15 0 true')
      ctx.commandSucceeds('effect give @s minecraft:speed 15 1 true')
    }
  }

  // 清除 32 格内「针对佩戴者」的仇恨，并把它们的追击范围压到最短。
  // 施放瞬间扫一次，主动技窗口内也随 equipmentModifiers（每 5 tick）复扫；
  // 只处理非 Boss 且当前目标/伤害来源确为佩戴者的怪。
  function clearNearbyAggro(ctx, wearer, now, ownerId) {
    var mobs = wearer.level.getEntitiesOfClass($Mob, wearer.getBoundingBox().inflate(32))
    // Rhino 2101.2.8：循环体内 const 在第二次迭代会出问题，声明放到循环外。
    var mob
    for (var i = 0; i < mobs.size(); i++) {
      mob = mobs.get(i)
      if (mob === wearer || !mob.isAlive() || mob.isRemoved()) continue

      // 排除 Boss：压低其视野只会伤害它
      if (isBoss(mob)) continue
      // 只处理当前目标或造成伤害来源确为佩戴者的怪，避免强脱战队友/召唤物
      if (!targetsWearer(mob, wearer)) continue

      ctx.clearAggro(mob, wearer)
      // CurioAggro.clear 不清原版 lastHurtByPlayer 报复记忆，这里补齐：
      // 传佩戴者本人 + 0 tick，明确匹配 (Player,int) 重载；传 null 在 26.1 有重载歧义。
      try { mob.setTarget(null) } catch (error) { }
      try { mob.setLastHurtByMob(null) } catch (error) { }
      try { if (wearer instanceof $Player) mob.setLastHurtByPlayer(wearer, 0) } catch (error) { }
      try { mob.setLastHurtMob(null) } catch (error) { }
      try { mob.setAggressive(false) } catch (error) { }

      // 追击范围压到 1 格：用瞬态 AttributeModifier，结束技能时移除
      suppressFollowRange(mob, ownerId)
    }
  }

  // 定义命名效果：物品通过 .script('thiefbell:thief_bell_ring') 绑定到这里
  CurioScripts.define('thiefbell:thief_bell_ring', {
    // 伤害结算前调用：潜行背刺 ×2；主动技结束后的代价窗口内攻击伤害 ×0.5。
    modifyOutgoingDamage(ctx) {
      var wearer = ctx.entity()
      var victim = ctx.target()
      var factor = 1
      if (victim != null && wearer.isShiftKeyDown() && isBehind(wearer, victim)) factor *= 2
      if (veilPenaltyActive(wearer, getNowTick(wearer))) factor *= 0.5
      if (factor !== 1) return CurioEffects.multiplyDamage(factor)
    },

    // 佩戴即生效：固定 +15% 移速（与是否潜行、是否开主动技无关）。
    // 潜行时额外给佩戴者无限时长的隐身、失明 III；结束潜行时清除这两个效果。
    // 用玩家标签 thiefbell_sneak_fx 记录“这两个效果是本戒指施加的”，
    // 这样重连/重启后也能正确清理。
    equipmentModifiers(ctx) {
      var wearerId
      try {
        var wearer = ctx.entity()
        var now = getNowTick(wearer)
        var hasFx = wearer.entityTags().contains('thiefbell_sneak_fx')
        var active = veilActive(wearer, now)

        // add_multiplied_total：在最终移速上乘 1.15
        var speed = CurioEffects.attribute('minecraft:movement_speed', 0.15, 'add_multiplied_total')

        // 主动隐身生效期间：不再叠加潜行的无限隐身；持续期间保持中立
        // （按 VEIL_NEUTRAL_INTERVAL = 20 tick 节流复扫 32 格，含期间新索敌、新进入范围的怪；
        //  只处理针对佩戴者的非 Boss 怪）。
        if (active) {
          if (hasFx) {
            wearer.removeEffect($MobEffects.BLINDNESS)
            wearer.removeTag('thiefbell_sneak_fx')
          }
          wearerId = wearer.getUuid().toString()
          var lastScan = veilNeutralAt[wearerId] || 0
          if (now - lastScan >= VEIL_NEUTRAL_INTERVAL) {
            veilNeutralAt[wearerId] = now
            try { clearNearbyAggro(ctx, wearer, now, wearerId) } catch (error) { }
          }
          return speed
        }

        // 主动隐身已到期或标记残留：恢复被压低的追击范围，继续按普通潜行逻辑处理。
        if (wearer.entityTags().contains('thiefbell_veil_active')) {
          wearerId = wearer.getUuid().toString()
          var start = veilStartedAt[wearerId] || 0
          delete veilStartedAt[wearerId]
          delete veilNeutralAt[wearerId]
          clearVeil(wearer)
          // 只有「正常结束」才进入代价窗口：卸下后重戴留下的过期标记不罚
          if (start > 0 && now - start <= VEIL_TICKS + 40) startVeilPenalty(wearer, now)
          syncClientState(wearer, now, true)
        } else {
          restoreFor(wearer.getUuid().toString())
        }

        if (wearer.isShiftKeyDown()) {
          // 每 5 tick 重复施加无妨：同等级只会重置时长，不会叠加
          applyInfinite(ctx, wearer, $MobEffects.INVISIBILITY, 'minecraft:invisibility', 0)
          applyInfinite(ctx, wearer, $MobEffects.BLINDNESS, 'minecraft:blindness', 2)
          if (!hasFx) wearer.addTag('thiefbell_sneak_fx')
          return speed
        }

        // 结束潜行：清掉本戒指施加的无限时长效果
        if (hasFx) {
          wearer.removeEffect($MobEffects.INVISIBILITY)
          wearer.removeEffect($MobEffects.BLINDNESS)
          wearer.removeTag('thiefbell_sneak_fx')
        }
        return speed
      } catch (error) {
        if (!modWarned) {
          modWarned = true
          console.warn('[thiefbell] equipmentModifiers 异常: ' + error)
        }
        return CurioEffects.attribute('minecraft:movement_speed', 0.15, 'add_multiplied_total')
      }
    },

    // 主动技能（默认 V 键）：15 秒隐身 + 迅捷 II，施放瞬间清一次附近生物仇恨；
    // 效果结束后进入 10 秒代价窗口：攻击伤害 -50%、受到伤害 +20%。
    // 冷却由注册脚本的 .activeSkillCooldown(1500) 处理：从施放起算 1500 tick，
    // 效果本身占 300 tick，因此效果结束后还要等 1200 tick（60 秒）才能再次施放。
    onActivate(ctx) {
      var wearer = ctx.entity()
      var now = getNowTick(wearer)
      var ownerId = wearer.getUuid().toString()
      // 上一次残留（极端情况）先恢复，避免重复压低
      restoreFor(ownerId)
      // 新一次施放：清掉上一次留下的代价窗口标记，并记录本次施放时间（用于判断是否为正常结束）
      clearVeilPenalty(wearer)
      veilStartedAt[ownerId] = now
      veilNeutralAt[ownerId] = now
      wearer.addTag('thiefbell_veil_active')
      clearSneakFx(wearer)
      applyTimedBuff(ctx, wearer)
      clearNearbyAggro(ctx, wearer, now, ownerId)
      syncClientState(wearer, now, true)
    },

    // 每 20 tick 刷新一次。停止潜行、离开范围或摘下戒指后，旧描边自然到期。
    onTick(ctx) {
      var wearer = ctx.entity()
      if (!(wearer instanceof $ServerPlayer)) return

      // 同步冷却与状态给客户端 GUI（仅在活跃中或刚归零时发包）
      syncClientState(wearer, getNowTick(wearer), false)

      if (!wearer.isShiftKeyDown()) return

      var radius = 20
      var targets = wearer.level.getEntitiesOfClass($LivingEntity, wearer.getBoundingBox().inflate(radius))
      var x = wearer.getX(), y = wearer.getY(), z = wearer.getZ()
      var target
      for (var i = 0; i < targets.size(); i++) {
        target = targets.get(i)
        if (target.equals(wearer) || target.isRemoved() || !target.isAlive()) continue
        if (target.distanceToSqr(x, y, z) <= radius * radius) {
          CuriosUtils.setEntityGlow(wearer, target, 0xffffff, 25, 'thiefbell:thief_bell_ring')
        }
      }
    },

    // 受伤前结算：潜行时受到伤害 ×0.9（-10%）；
    // 主动技结束后的代价窗口内受到伤害 ×1.2（+20%），两者叠乘。
    modifyIncomingDamage(ctx) {
      var wearer = ctx.entity()
      var factor = 1
      if (wearer.isShiftKeyDown()) factor *= 0.9
      if (veilPenaltyActive(wearer, getNowTick(wearer))) factor *= 1.2
      if (factor !== 1) return CurioEffects.multiplyDamage(factor)
    },

    // 命中后调用（含致命命中，但致命命中交给 EntityEvents.drops 处理掉落）
    onHit(ctx) {
      var wearer = ctx.entity()
      var target = ctx.target()
      // 只有潜行、且目标还活着时才掷概率效果；已死亡的目标不再额外掉落，避免双倍收益
      if (!wearer.isShiftKeyDown() || !target.isAlive()) return

      tryDropMobLoot(wearer, target)

      // 25%：随机击落目标一件携带物（盔甲、主副手、村民/女巫手持物等）
      // 每只生物最多生效 2 次；两次尝试间隔至少 3 秒（60 tick），连点会重置冷却且不触发
      if (!(target instanceof $Player) && !isBoss(target)) {
        var uid = wearer.getUuid().toString()
        var now = getNowTick(wearer)
        var readyAt = carryStealReadyAt[uid] || 0
        carryStealReadyAt[uid] = now + CARRY_STEAL_COOLDOWN_TICKS
        if (now >= readyAt && Math.random() < 0.25) {
          dropCarriedItem(wearer, target)
        }
        syncClientState(wearer, now, true)
      }

      // 10%：按目标类型偷取特殊物品（每只生物最多成功一次）
      // 村民/流浪商人 → 交易商品 + 绿宝石等；猪灵 → 可交易商品/金锭；
      // 女巫 → 随机药水；有存储的生物 → 容器里一件随机物品（别人的载具/宠物不偷）
      if (Math.random() < 0.1) {
        dropSpecialLoot(target, wearer)
      }
    }
  })

  // 玩家登出时清理内存中的冷却/同步/复扫时间戳，避免长期运行内存累积
  try {
    var $PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
    NativeEvents.onEvent($PlayerLoggedOutEvent, function (event) {
      try {
        var player = event.getEntity()
        if (player == null) return
        var uid = player.getUuid().toString()
        delete carryStealReadyAt[uid]
        delete syncWasActive[uid]
        delete veilNeutralAt[uid]
        delete veilStartedAt[uid]
        // veilPenaltyUntil 有意保留在内存中，防止通过重登跳过主动技结束后的 10 秒代价窗口
      } catch (error) { }
    })
  } catch (error) { }
})()

// 启动日志：确认命名效果已定义，方便排查绑定问题
console.info('[thiefbell] 命名效果 thiefbell:thief_bell_ring 已定义')
