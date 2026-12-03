// 盗铃者之戒 — 随 Curios 功能格生效的命名效果。
// 整个文件包在 IIFE 里，避免和其他启动脚本的顶层变量重名。
(function () {
  // 需要用到的 Java 类：药水、装备槽、物品堆、坐标向量
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  const $ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $Container = Java.loadClass('net.minecraft.world.Container')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  const $LootParamsBuilder = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
  const $LootParams = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
  const $LootParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
  const lootCountKey = 'thiefbell:mob_loot_count'

  // “携带物”判定用的槽位：头、胸、腿、脚、主手、副手
  const carrySlots = [
    $EquipmentSlot.HEAD, $EquipmentSlot.CHEST, $EquipmentSlot.LEGS,
    $EquipmentSlot.FEET, $EquipmentSlot.MAINHAND, $EquipmentSlot.OFFHAND
  ]

  // 诊断：记录已经打印过 onHit 日志的玩家，避免刷屏
  const hitLogged = {}

  // 判断攻击者是否位于目标背后 120° 扇区内。
  // 只比较水平朝向：目标视线方向与“目标指向攻击者”的夹角 > 120° 时算背刺。
  function isBehind(attacker, target) {
    const look = target.getLookAngle()
    const lookX = look.x()
    const lookZ = look.z()
    const dx = attacker.getX() - target.getX()
    const dz = attacker.getZ() - target.getZ()
    const length = Math.sqrt(dx * dx + dz * dz)
    const lookLength = Math.sqrt(lookX * lookX + lookZ * lookZ)
    return length >= 0.001 && lookLength >= 0.001 &&
      (lookX * dx + lookZ * dz) / (length * lookLength) < -0.5
  }

  // 随机击落目标一件非空槽位里的装备/手持物，并让它掉在原地。
  // 对玩家不生效：攻击玩家不会因此掉物品。
  function dropCarriedItem(target) {
    if (target instanceof $Player) return

    // 先收集所有非空槽位，避免选中空槽
    const candidates = carrySlots.filter(slot => !target.getItemBySlot(slot).isEmpty())
    if (candidates.length === 0) return

    // 随机挑一个槽位，复制物品、清空槽位、生成掉落物
    const slot = candidates[Math.floor(Math.random() * candidates.length)]
    const stack = target.getItemBySlot(slot).copy()
    target.setItemSlot(slot, $ItemStack.EMPTY)
    target.spawnAtLocation(stack, $Vec3.ZERO)
  }

  // 取实体注册 ID，例如 minecraft:villager；取不到时返回空串。
  function entityTypeId(entity) {
    // 首选 KubeJS 重映射后的 getEntityType()
    try {
      const key = $BuiltInRegistries.ENTITY_TYPE.getKey(entity.getEntityType())
      if (key != null) return key.toString()
    } catch (error) { }
    // 退回原版方法名
    try {
      const key = $BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType())
      if (key != null) return key.toString()
    } catch (error) { }
    // 最后尝试 KubeJS 的 type 属性
    try {
      const type = entity.type
      if (type != null) return type.toString()
    } catch (error) { }
    return ''
  }

  // 生成物品；ID 无效时返回空栈。
  function itemOf(id) {
    try {
      const stack = Item.of(id)
      return stack == null ? $ItemStack.EMPTY : stack
    } catch (error) {
      return $ItemStack.EMPTY
    }
  }

  // 生成带药水效果的药水；组件写法不被接受时退回普通药水。
  function potionOf(effectId) {
    let stack = $ItemStack.EMPTY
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
    const list = []
    try {
      const offers = target.getOffers()
      if (offers != null) {
        for (let i = 0; i < offers.size(); i++) {
          const result = offers.get(i).getResult()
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
    const valid = pool.filter(stack => stack != null && !stack.isEmpty())
    if (valid.length === 0) return false
    const stack = valid[Math.floor(Math.random() * valid.length)]
    target.spawnAtLocation(stack.copy(), $Vec3.ZERO)
    return true
  }

  function tryDropMobLoot(wearer, target) {
    if (target.getMaxHealth() >= 200) return
    const data = target.getPersistentData()
    const used = data.getIntOr(lootCountKey, 0)
    if (used >= 2 || Math.random() >= 0.3) return
    const lootKey = target.getLootTable()
    if (lootKey.isEmpty()) return

    // Match /loot spawn ... kill, but count only rolls that actually add an item entity.
    const level = target.level
    const params = new $LootParamsBuilder(level)
      .withParameter($LootParams.THIS_ENTITY, target)
      .withParameter($LootParams.ORIGIN, target.position())
      .withParameter($LootParams.DAMAGE_SOURCE, level.damageSources().magic())
      .withParameter($LootParams.ATTACKING_ENTITY, wearer)
      .withParameter($LootParams.DIRECT_ATTACKING_ENTITY, wearer)
    if (wearer instanceof $Player) params.withParameter($LootParams.LAST_DAMAGE_PLAYER, wearer)
    const table = level.getServer().reloadableRegistries().getLootTable(lootKey.get())
    const loot = table.getRandomItems(params.create($LootParamSets.ENTITY))
    let counted = false
    for (let i = 0; i < loot.size(); i++) {
      let stack = loot.get(i)
      if (stack.isEmpty()) continue
      let drop = new $ItemEntity(level, target.getX(), target.getY() + 1, target.getZ(), stack.copy())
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
    const size = container.getContainerSize()
    const slots = []
    for (let i = 0; i < size; i++) {
      if (!container.getItem(i).isEmpty()) slots.push(i)
    }
    if (slots.length === 0) return false

    const index = slots[Math.floor(Math.random() * slots.length)]
    const stack = container.getItem(index).copy()
    container.setItem(index, $ItemStack.EMPTY)
    target.spawnAtLocation(stack, $Vec3.ZERO)
    return true
  }

  // 潜行攻击的特殊偷取：按目标类型决定掉落池。成功掉落时返回 true。
  // 对玩家不生效：攻击玩家不会因此掉物品。
  function dropSpecialLoot(target) {
    if (target instanceof $Player) return false

    const id = entityTypeId(target)

    // 村民：交易商品 + 绿宝石 + 面包
    if (id === 'minecraft:villager') {
      const pool = tradeResults(target)
      pool.push(itemOf('minecraft:emerald'))
      pool.push(itemOf('minecraft:bread'))
      return dropRandom(pool, target)
    }

    // 流浪商人：交易商品 + 绿宝石 + 奶桶 + 隐身药水
    if (id === 'minecraft:wandering_trader') {
      const pool = tradeResults(target)
      pool.push(itemOf('minecraft:emerald'))
      pool.push(itemOf('minecraft:milk_bucket'))
      pool.push(potionOf('invisibility'))
      return dropRandom(pool, target)
    }

    // 猪灵：可交易商品 + 金锭（金锭权重更高）
    if (id === 'minecraft:piglin') {
      const pool = [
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
      return dropRandom(pool, target)
    }

    // 女巫：随机药水
    if (id === 'minecraft:witch') {
      const effects = [
        'healing', 'regeneration', 'swiftness', 'strength', 'poison',
        'slowness', 'weakness', 'harming', 'invisibility', 'fire_resistance',
        'water_breathing', 'night_vision', 'leaping', 'slow_falling'
      ]
      return dropRandom([potionOf(effects[Math.floor(Math.random() * effects.length)])], target)
    }

    // 有存储的生物：玩家、带箱子的骡/驴/羊驼、箱子矿车/船等
    const container = containerOf(target)
    if (container != null) {
      return snatchFromContainer(container, target)
    }

    return false
  }

  // 施加无限时长效果。
  // 优先用 potionEffects.add(-1)；若当前环境不接受 -1，退回命令 effect give ... infinite。
  // 两条路径都使用 GAMEMASTER 权限（命令路径由 CurioScriptCommands 提权）。
  let infiniteWarned = false
  function applyInfinite(ctx, wearer, effect, effectId, amplifier) {
    try {
      // 参数：药水、持续 tick（-1 = 无限）、等级（0 起算，2 = III 级）、是否环境效果、是否显示粒子
      wearer.potionEffects.add(effect, -1, amplifier, false, false)
    } catch (error) {
      if (!infiniteWarned) {
        infiniteWarned = true
        console.warn('[thiefbell] potionEffects.add 不接受无限时长，改用 effect give 命令: ' + error)
      }
      // 命令备选：持续时间写 infinite，等级仍是 amplifier + 1 级
      ctx.commandSucceeds('effect give @s ' + effectId + ' infinite ' + amplifier + ' true')
    }
  }

  // 定义命名效果：物品通过 .script('thiefbell:thief_bell_ring') 绑定到这里
  CurioScripts.define('thiefbell:thief_bell_ring', {
    // 伤害结算前调用：潜行且从背后攻击时，造成 2 倍伤害
    modifyOutgoingDamage(ctx) {
      const wearer = ctx.entity()
      if (wearer.isShiftKeyDown() && isBehind(wearer, ctx.target())) {
        return CurioEffects.multiplyDamage(2)
      }
    },

    // 潜行时给佩戴者施加无限时长的隐身、失明 III，并返回 +5% 移速的临时属性；
    // 结束潜行时清除这两个效果。
    // 用玩家标签 thiefbell_sneak_fx 记录“这两个效果是本戒指施加的”，
    // 这样重连/重启后也能正确清理。
    equipmentModifiers(ctx) {
      const wearer = ctx.entity()
      const hasFx = wearer.entityTags().contains('thiefbell_sneak_fx')

      if (wearer.isShiftKeyDown()) {
        // 每 5 tick 重复施加无妨：同等级只会重置时长，不会叠加
        applyInfinite(ctx, wearer, $MobEffects.INVISIBILITY, 'minecraft:invisibility', 0)
        applyInfinite(ctx, wearer, $MobEffects.BLINDNESS, 'minecraft:blindness', 2)
        if (!hasFx) {
          wearer.addTag('thiefbell_sneak_fx')
          // 每次进入潜行只打印一次，便于确认回调确实执行
          console.info('[thiefbell] 潜行效果已施加: ' + wearer.getName().getString())
        }

        // add_multiplied_total：在最终移速上乘 1.05
        return CurioEffects.attribute('minecraft:movement_speed', 0.05, 'add_multiplied_total')
      }

      // 结束潜行：清掉本戒指施加的无限时长效果
      if (hasFx) {
        wearer.removeEffect($MobEffects.INVISIBILITY)
        wearer.removeEffect($MobEffects.BLINDNESS)
        wearer.removeTag('thiefbell_sneak_fx')
      }
    },

    // 每 20 tick 刷新一次。停止潜行、离开范围或摘下戒指后，旧描边自然到期。
    onTick(ctx) {
      const wearer = ctx.entity()
      if (!(wearer instanceof $ServerPlayer) || !wearer.isShiftKeyDown()) return

      const radius = 20
      const targets = wearer.level.getEntitiesOfClass($LivingEntity, wearer.getBoundingBox().inflate(radius))
      const x = wearer.getX(), y = wearer.getY(), z = wearer.getZ()
      let target
      for (let i = 0; i < targets.size(); i++) {
        target = targets.get(i)
        if (target.equals(wearer) || target.isRemoved() || !target.isAlive()) continue
        if (target.distanceToSqr(x, y, z) <= radius * radius) {
          CuriosUtils.setEntityGlow(wearer, target, 0xffffff, 25, 'thiefbell:thief_bell_ring')
        }
      }
    },

    // 命中后调用（含致命命中，但致命命中交给 EntityEvents.drops 处理掉落）
    onHit(ctx) {
      const wearer = ctx.entity()
      const target = ctx.target()
      // 只有潜行、且目标还活着时才掷概率效果；已死亡的目标不再额外掉落，避免双倍收益
      if (!wearer.isShiftKeyDown() || !target.isAlive()) return

      // 诊断：每个玩家只打印一次，确认 onHit 是否执行、目标类型是否识别正确
      const wearerId = wearer.getUuid().toString()
      if (!hitLogged[wearerId]) {
        hitLogged[wearerId] = true
        console.info('[thiefbell] onHit 已触发，目标类型: ' + entityTypeId(target))
      }

      tryDropMobLoot(wearer, target)

      // 15%：随机击落目标一件携带物（盔甲、主副手、村民/女巫手持物等）
      if (Math.random() < 0.15) {
        dropCarriedItem(target)
      }

      // 10%：按目标类型偷取特殊物品
      // 村民/流浪商人 → 交易商品 + 绿宝石等；猪灵 → 可交易商品/金锭；
      // 女巫 → 随机药水；有存储的生物 → 容器里一件随机物品
      if (Math.random() < 0.1) {
        const dropped = dropSpecialLoot(target)
        console.info('[thiefbell] 特殊偷取判定命中: ' + entityTypeId(target) + ' -> ' + (dropped ? '已掉落' : '没有可掉的物品'))
      }
    }
  })
})()

// 启动日志：确认命名效果已定义，方便排查绑定问题
console.info('[thiefbell] 命名效果 thiefbell:thief_bell_ring 已定义')
