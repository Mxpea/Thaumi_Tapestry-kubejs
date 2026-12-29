// 盗铃者之戒 — 随 Curios 功能格生效的命名效果。
// 整个文件包在 IIFE 里，避免和其他启动脚本的顶层变量重名。
(function () {
  // 需要用到的 Java 类：药水、装备槽、物品堆、坐标向量
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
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
  const $ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
  const $LootParamsBuilder = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
  const $LootParams = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
  const $LootParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
  const SYNC_CHANNEL = 'thiefbell:sync'
  const lootCountKey = 'thiefbell:mob_loot_count'
  const syncWasActive = {} // wearer UUID -> 上次同步时是否存在活跃计时，用于在归零时发一次清理包
  let clientState = null // 仅客户端读取，由 client_scripts/thiefbell_tooltip_sync.js 通过 global.thiefbellSetClientState 更新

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

  // 把主动隐身剩余 / 代价窗口剩余同步给客户端，用于 GUI 角标、进度条与动态 Tooltip。
  // 主动技 [V] 总冷却（1500 tick）由 KubeCurios 的 activeSkillCooldown 原生同步与渲染。
  function syncClientState(wearer, now, force) {
    if (!(wearer instanceof $ServerPlayer)) return
    var uid = wearer.getUuid().toString()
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
    var hasActive = veilRem > 0 || penRem > 0
    if (!force && !hasActive && !syncWasActive[uid]) return
    syncWasActive[uid] = hasActive
    try {
      var tag = new $CompoundTag()
      tag.putInt('veilRem', veilRem)
      tag.putInt('penRem', penRem)
      wearer.sendData(SYNC_CHANNEL, tag)
    } catch (error) { }
  }

  function tryDropMobLoot(wearer, target) {
    if (!target || (target instanceof $Player) || isBoss(target)) return
    var data = target.getPersistentData()
    var used = data.getIntOr(lootCountKey, 0)
    // 潜行命中时 40% 掷目标战利品表；每只非玩家、非 Boss 生物最多成功 3 次。
    if (used >= 3 || Math.random() >= 0.4) return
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
    // 潜行 +25%、额外隐身 +25%、背刺 +30% 加算；戒指潜行自带的隐身不重复计入。
    // 主动技期间仍可计入额外隐身；主动技结束惩罚再将最终伤害乘 0.5。
    modifyOutgoingDamage(ctx) {
      var wearer = ctx.entity()
      var victim = ctx.target()
      var bonus = 0
      if (wearer.isShiftKeyDown()) bonus += 0.25
      var hasRingSneakInvisibility = wearer.entityTags().contains('thiefbell_sneak_fx')
      if (wearer.getEffect($MobEffects.INVISIBILITY) != null && !hasRingSneakInvisibility) bonus += 0.25
      if (victim != null && isBehind(wearer, victim)) bonus += 0.3
      var factor = 1 + bonus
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
      // 40% 额外掷战利品仅在潜行命中存活目标时判定；致命击杀翻倍由 drops 事件处理。
      if (!target || !wearer.isShiftKeyDown() || !target.isAlive()) return

      tryDropMobLoot(wearer, target)
    }
  })

  // 玩家登出：恢复怪物追踪距离、若帷幕仍开启则触发惩罚防重登白嫖
  try {
    var $PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
    NativeEvents.onEvent($PlayerLoggedOutEvent, function (event) {
      try {
        var player = event.getEntity()
        if (player == null) return
        var uid = player.getUuid().toString()
        restoreFor(uid)
        if ((veilStartedAt[uid] || 0) > 0) {
          startVeilPenalty(player, getNowTick(player))
        }
        delete syncWasActive[uid]
        delete veilNeutralAt[uid]
        delete veilStartedAt[uid]
        // veilPenaltyUntil 有意保留，防止通过重登跳过 10 秒代价窗口
      } catch (error) { }
    })
  } catch (error) { }

  // 停服清理：恢复所有被压低追击距离的怪物并清空模块级缓存
  try {
    var $ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
    NativeEvents.onEvent($ServerStoppingEvent, function () {
      try {
        var keys = Object.keys(veilFollowRange)
        var i
        for (i = 0; i < keys.length; i++) {
          restoreFollowRange(keys[i])
        }
        var maps = [syncWasActive, veilNeutralAt, veilStartedAt, veilPenaltyUntil, veilFollowRange]
        var m
        var mk
        var ks
        for (m = 0; m < maps.length; m++) {
          ks = Object.keys(maps[m])
          for (mk = 0; mk < ks.length; mk++) delete maps[m][ks[mk]]
        }
      } catch (error) { }
    })
  } catch (error) { }
})()

// 启动日志：确认命名效果已定义，方便排查绑定问题
console.info('[thiefbell] 命名效果 thiefbell:thief_bell_ring 已定义')
