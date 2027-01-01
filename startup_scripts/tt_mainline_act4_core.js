// 《秘术织锦》主线饰品 — 第四幕核心：星界维度 4 阶 + 渊星终冕融合（head 槽，纯被动，最高阶生效）
// 兼容基线：MC 26.1.2 / NeoForge 26.1.2.130 / KubeJS 8.0.8 / Rhino 2101.2.8 / KubeCurios 1.5.0
(function () {
  var ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
  var Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  var LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  var Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  var Villager = Java.loadClass('net.minecraft.world.entity.npc.villager.Villager')
  var TamableAnimal = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
  var OwnableEntity = Java.loadClass('net.minecraft.world.entity.OwnableEntity')
  var ItemEntity = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
  var ExperienceOrb = Java.loadClass('net.minecraft.world.entity.ExperienceOrb')
  var MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  var MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var ParticleTypes = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
  var SoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
  var SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  var Component = Java.loadClass('net.minecraft.network.chat.Component')
  var BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  var TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  var Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  var Items = Java.loadClass('net.minecraft.world.item.Items')
  var ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
  var Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
  var RandomizableContainer = Java.loadClass('net.minecraft.world.RandomizableContainer')
  var LootParamsBuilder = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
  var LootContextParams = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams')
  var LootContextParamSets = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
  var InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
  var UUID = Java.loadClass('java.util.UUID')
  var JavaString = Java.loadClass('java.lang.String')

  var EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
  var LivingDamagePostEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post')
  var LivingDeathEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDeathEvent')
  var RightClickBlockEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock')
  var PlayerLoggedInEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedInEvent')
  var PlayerLoggedOutEvent = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent')
  var ServerTickPostEvent = Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Post')
  var ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')

  var LootrAPI = null
  var ILootrBlockEntity = null
  try {
    LootrAPI = Java.loadClass('noobanidus.mods.lootr.common.api.LootrAPI')
    ILootrBlockEntity = Java.loadClass('noobanidus.mods.lootr.common.api.data.blockentity.ILootrBlockEntity')
  } catch (eL) {
    console.warn('[tt_mainline_act4] 未检测到 Lootr API，宝箱幸运掉落将仅支持原版战利品箱: ' + eL)
  }

  var TIER_IDS = [
    '',
    'tt:astral_stardust_circlet',
    'tt:astral_lucid_crown',
    'tt:astral_velka_diadem',
    'tt:astral_setback_halo',
    'tt:act4_abyss_astral_crown'
  ]
  var MAGNET_RANGE = [0, 8, 8, 12, 12, 14]
  var SHIELD_MAX = [0, 0, 4, 6, 8, 10]
  var SHIELD_REGEN = [0, 0, 300, 240, 200, 200] // 15s / 12s / 10s / 10s
  var SHIELD_KB_R = [0, 0, 3.0, 3.0, 3.5, 4.0]
  var DMG_TAKEN_MULT = [1, 1, 1, 0.92, 0.88, 0.85]
  var LOOT_CHANCE = [0, 0, 0.20, 0.35, 0.50, 0.50]

  var IS_TAG_SIG = 'is(net.minecraft.tags.TagKey)'
  var BOSS_TAG_C = TagKey.create(Registries.ENTITY_TYPE, Identifier.parse('c:bosses'))
  var BOSS_TAG_MC = TagKey.create(Registries.ENTITY_TYPE, Identifier.parse('minecraft:bosses'))
  var BOSS_TAG_DV = TagKey.create(Registries.ENTITY_TYPE, Identifier.parse('the_deep_void:boss'))
  var ASTRAL_DIMS = {
    'astral_dimension:astral_dimension': true,
    'astral_dimension:setback': true
  }
  var FORBIDDEN_DROP_SUBSTRS = [
    'spawn_egg', 'dragon_egg', '_egg', 'dead_god', 'tt:thread_', 'tt:finale_', 'trophy', 'quest'
  ]
  var PLAY_SOUND_SIG = 'playSound(net.minecraft.world.entity.Entity,double,double,double,net.minecraft.sounds.SoundEvent,net.minecraft.sounds.SoundSource,float,float)'

  var activeWearers = {}       // uuid -> true
  var shieldState = {}         // uuid -> { active, max, rechargeAt }
  var burstTriggered = {}      // deadUuid -> true
  var burstCount = 0
  var luckyChestOpened = {}    // dim|x,y,z|playerUuid -> true
  var luckyChestCount = 0
  var errCount = {}

  function logErr(key, msg) {
    var n = (errCount[key] || 0) + 1
    errCount[key] = n
    if (n <= 5) console.error('[tt_mainline_act4] ' + msg + ' (#' + n + ')')
  }

  function isServerPlayer(e) {
    return e instanceof ServerPlayer && !e.isRemoved()
  }

  function entityUuid(e) {
    if (e == null) return ''
    try { if (typeof e.getStringUuid === 'function') return String(e.getStringUuid()) } catch (e1) {}
    try { if (typeof e.getStringUUID === 'function') return String(e.getStringUUID()) } catch (e2) {}
    return ''
  }

  function overworldNow(server) {
    if (server == null) return 0
    try {
      var ow = server.overworld()
      if (ow != null) {
        var ld = ow.getLevelData()
        if (ld != null) return Number(ld.getGameTime())
      }
    } catch (e) {}
    try { return Number(server.getTickCount()) } catch (e2) {}
    return 0
  }

  function playerNow(player) {
    if (player == null || player.level == null) return 0
    var srv = player.level.getServer()
    if (srv != null) return overworldNow(srv)
    try { return Number(player.level.getLevelData().getGameTime()) } catch (e) {}
    return 0
  }

  function dimId(level) {
    if (level == null) return ''
    try { return String(level.dimension().identifier()) } catch (e) {}
    try { return String(level.getDimension()) } catch (e2) {}
    return ''
  }

  function findPlayerByUuid(server, uuidStr) {
    if (server == null || !uuidStr) return null
    try { return server.getPlayerList().getPlayer(UUID.fromString(uuidStr)) } catch (e) { return null }
  }

  function sendActionBar(player, text, color) {
    if (!isServerPlayer(player) || !text) return
    try { player.sendOverlayMessage(Component.literal(text).withColor(color || 0xFFFFFF)) } catch (e) {}
  }

  function safeSound(name) {
    try { return SoundEvents[name] || null } catch (e) { return null }
  }

  function playSound(level, x, y, z, sound, vol, pitch) {
    if (sound == null || level == null) return
    var ev = typeof sound.value === 'function' ? sound.value() : sound
    if (ev == null) return
    try { level[PLAY_SOUND_SIG](null, x, y, z, ev, SoundSource.PLAYERS, vol, pitch) } catch (e) {}
  }

  function activeTier(player) {
    if (player == null || player.isSpectator() || player.isRemoved()) return 0
    var inv = player.getCapability(CuriosCapability.INVENTORY)
    if (inv == null) return 0
    var handler = inv.getCurios().get('head')
    if (handler == null) return 0
    var stacks = handler.getStacks()
    var best = 0
    var i
    var st
    var id
    var t
    for (i = 0; i < stacks.getSlots(); i++) {
      if (!inv.isSlotActive('head', i)) continue
      st = stacks.getStackInSlot(i)
      if (st == null || st.isEmpty()) continue
      id = CuriosUtils.itemId(st)
      for (t = 1; t < TIER_IDS.length; t++) {
        if (id === TIER_IDS[t] && t > best) best = t
      }
    }
    return best
  }

  function sourceEntityOf(src) {
    if (src == null) return null
    try { if (typeof src.getActual === 'function') return src.getActual() } catch (e) {}
    try { if (typeof src.getEntity === 'function') return src.getEntity() } catch (e2) {}
    return null
  }

  function directEntityOf(src) {
    if (src == null) return null
    try { if (typeof src.getImmediate === 'function') return src.getImmediate() } catch (e) {}
    try { if (typeof src.getDirectEntity === 'function') return src.getDirectEntity() } catch (e2) {}
    return null
  }

  function resolvePlayerOwner(entity) {
    if (entity == null) return null
    if (entity instanceof Player) return entity
    try {
      if (entity instanceof TamableAnimal && entity.isTame()) {
        var o1 = entity.getOwner()
        if (o1 instanceof Player) return o1
      }
    } catch (e) {}
    try {
      if (entity instanceof OwnableEntity) {
        var o2 = entity.getOwner()
        if (o2 instanceof Player) return o2
      }
    } catch (e2) {}
    return null
  }

  function isTamedOrOwned(entity) {
    if (entity == null) return false
    try { if (entity instanceof TamableAnimal && entity.isTame()) return true } catch (e) {}
    try { if (entity instanceof OwnableEntity && entity.getOwner() != null) return true } catch (e2) {}
    return false
  }

  function isHostileNonPlayer(entity) {
    if (entity == null || !(entity instanceof LivingEntity)) return false
    if (entity instanceof Player || entity instanceof Villager) return false
    if (isTamedOrOwned(entity)) return false
    return entity instanceof Enemy
  }

  function entityTypeObj(entity) {
    if (entity == null) return null
    try { if (typeof entity.getEntityType === 'function') return entity.getEntityType() } catch (e) {}
    try {
      if (typeof entity.getType === 'function') {
        var t = entity.getType()
        if (t != null && typeof t !== 'string' && !(t instanceof JavaString)) return t
      }
    } catch (e2) {}
    return null
  }

  function isBossEntity(entity) {
    if (entity == null || entity instanceof Player || isTamedOrOwned(entity)) return false
    var et = entityTypeObj(entity)
    if (et != null) {
      try {
        var holder = et.builtInRegistryHolder()
        if (holder != null && (
          Boolean(holder[IS_TAG_SIG](BOSS_TAG_C)) ||
          Boolean(holder[IS_TAG_SIG](BOSS_TAG_MC)) ||
          Boolean(holder[IS_TAG_SIG](BOSS_TAG_DV))
        )) return true
      } catch (e) {}
    }
    try {
      var h = entity.typeHolder()
      if (h != null && (
        Boolean(h[IS_TAG_SIG](BOSS_TAG_C)) ||
        Boolean(h[IS_TAG_SIG](BOSS_TAG_MC)) ||
        Boolean(h[IS_TAG_SIG](BOSS_TAG_DV))
      )) return true
    } catch (e2) {}
    return false
  }

  function isForbiddenDrop(stack) {
    if (stack == null || stack.isEmpty()) return true
    var id = ''
    try { id = String(BuiltInRegistries.ITEM.getKey(stack.getItem())).toLowerCase() } catch (e) { return true }
    var i
    for (i = 0; i < FORBIDDEN_DROP_SUBSTRS.length; i++) {
      if (id.indexOf(FORBIDDEN_DROP_SUBSTRS[i]) >= 0) return true
    }
    return false
  }

  function knockbackHostiles(player, radius, strength, applyWeakness) {
    var level = player.level
    var px = Number(player.getX())
    var py = Number(player.getY())
    var pz = Number(player.getZ())
    var list = level.getEntitiesOfClass(LivingEntity, player.getBoundingBox().inflate(radius))
    var r2 = radius * radius
    var i
    var e
    var dx
    var dz
    var len
    for (i = 0; i < list.size(); i++) {
      e = list.get(i)
      if (!isHostileNonPlayer(e) || !e.isAlive()) continue
      if (e.distanceToSqr(px, py, pz) > r2) continue
      dx = Number(e.getX()) - px
      dz = Number(e.getZ()) - pz
      len = Math.sqrt(dx * dx + dz * dz)
      if (len < 0.001) { dx = 1; dz = 0; len = 1 }
      try {
        var cur = e.getDeltaMovement()
        e.setDeltaMovement(new Vec3(cur.x() * 0.3 + (dx / len) * strength, Math.max(cur.y(), 0.25), cur.z() * 0.3 + (dz / len) * strength))
        e.hurtMarked = true
        if (applyWeakness) {
          e.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 80, 0, false, true, true))
        }
      } catch (eKb) {}
    }
  }

  function spawnXpOrbs(level, x, y, z, totalXp) {
    var rem = Math.floor(totalXp)
    var spawned = 0
    while (rem > 0 && spawned < 12) {
      var chunk = rem > 25 ? Math.ceil(rem / (12 - spawned)) : rem
      if (chunk <= 0) break
      try {
        var orb = new ExperienceOrb(level, x, y + 0.4, z, chunk)
        level.addFreshEntity(orb)
      } catch (e) { break }
      rem = rem - chunk
      spawned = spawned + 1
    }
  }

  function triggerExtraLootBurst(player, dead, source, tier, isEliteOrBoss) {
    var level = dead.level
    var server = level.getServer()
    if (server == null) return
    var x = Number(dead.getX())
    var y = Number(dead.getY())
    var z = Number(dead.getZ())

    // 重新结算该实体默认战利品表（过滤蛋类/任务唯一物）
    try {
      var et = entityTypeObj(dead)
      if (et != null) {
        var optKey = et.getDefaultLootTable()
        if (optKey != null && optKey.isPresent()) {
          var table = server.reloadableRegistries().getLootTable(optKey.get())
          if (table != null) {
            var builder = new LootParamsBuilder(level)
              .withParameter(LootContextParams.ORIGIN, dead.position())
              .withParameter(LootContextParams.THIS_ENTITY, dead)
              .withParameter(LootContextParams.DAMAGE_SOURCE, source)
              .withOptionalParameter(LootContextParams.ATTACKING_ENTITY, sourceEntityOf(source))
              .withOptionalParameter(LootContextParams.DIRECT_ATTACKING_ENTITY, directEntityOf(source))
              .withOptionalParameter(LootContextParams.LAST_DAMAGE_PLAYER, player)
              .withLuck(Number(player.getLuck()))
            var params = builder.create(LootContextParamSets.ENTITY)
            var items = table.getRandomItems(params)
            var i
            var st
            var ie
            for (i = 0; i < items.size(); i++) {
              st = items.get(i)
              if (isForbiddenDrop(st)) continue
              ie = new ItemEntity(level, x, y + 0.45, z, st.copy())
              ie.setDeltaMovement(new Vec3((Math.random() - 0.5) * 0.24, 0.28 + Math.random() * 0.16, (Math.random() - 0.5) * 0.24))
              level.addFreshEntity(ie)
            }
          }
        }
      }
    } catch (eLoot) {
      logErr('extraLoot', '额外战利品表结算失败: ' + eLoot)
    }

    // 双倍/喷泉经验球
    var baseXp = 10
    try { baseXp = Math.max(4, Number(dead.getExperienceReward(level, player))) } catch (eXp) {
      try { baseXp = Math.min(50, Math.max(5, Math.floor(Number(dead.getMaxHealth()) / 4))) } catch (eXp2) {}
    }
    var bonusXp = (tier >= 4 && isEliteOrBoss) ? Math.max(baseXp * 2, 40) : baseXp
    spawnXpOrbs(level, x, y, z, bonusXp)

    // 星光喷泉特效与音效
    if (tier >= 4 && isEliteOrBoss) {
      var col = tier >= 5 ? 0xA855F7 : 0x38BDF8
      var core = tier >= 5 ? 0xFDE047 : 0xE0F2FE
      try {
        CuriosVfx.shockwave(level, new Vec3(x, y + 0.25, z), {
          radius: 5.5,
          color: col,
          coreColor: core,
          alpha: 0.92,
          duration: 34,
          fadeOut: 18,
          emissive: true
        })
        level.sendParticles(ParticleTypes.END_ROD, x, y + 0.8, z, 24, 0.6, 1.4, 0.6, 0.12)
      } catch (eVfx) {}
      playSound(level, x, y + 0.5, z, safeSound('UI_TOAST_CHALLENGE_COMPLETE'), 0.6, 1.35)
      sendActionBar(player, tier >= 5 ? '✦ 渊星喷泉爆装！' : '✦ 星穹喷泉爆装！', core)
    } else {
      try {
        level.sendParticles(ParticleTypes.END_ROD, x, y + 0.5, z, 12, 0.4, 0.6, 0.4, 0.08)
        level.sendParticles(ParticleTypes.WAX_OFF, x, y + 0.5, z, 8, 0.4, 0.4, 0.4, 0.06)
      } catch (eV2) {}
      playSound(level, x, y + 0.5, z, safeSound('AMETHYST_BLOCK_CHIME'), 0.75, 1.5)
      sendActionBar(player, '星陨爆装！', 0xBAE6FD)
    }
  }

  function applyMagnet(player, radius) {
    var level = player.level
    var px = Number(player.getX())
    var py = Number(player.getY()) + 0.9
    var pz = Number(player.getZ())
    var box = player.getBoundingBox().inflate(radius)
    var r2 = radius * radius

    var items = level.getEntitiesOfClass(ItemEntity, box)
    var i
    var it
    var d2
    var dx
    var dy
    var dz
    var len
    for (i = 0; i < items.size(); i++) {
      it = items.get(i)
      if (it == null || !it.isAlive() || it.hasPickUpDelay()) continue
      d2 = it.distanceToSqr(px, py, pz)
      if (d2 > r2 || d2 < 0.64) continue
      dx = px - Number(it.getX())
      dy = py - Number(it.getY())
      dz = pz - Number(it.getZ())
      len = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (len < 0.01) continue
      try {
        it.setDeltaMovement(it.getDeltaMovement().scale(0.6).add(dx / len * 0.22, dy / len * 0.22 + 0.02, dz / len * 0.22))
        it.hurtMarked = true
      } catch (eM) {}
    }

    var orbs = level.getEntitiesOfClass(ExperienceOrb, box)
    var orb
    for (i = 0; i < orbs.size(); i++) {
      orb = orbs.get(i)
      if (orb == null || !orb.isAlive()) continue
      d2 = orb.distanceToSqr(px, py, pz)
      if (d2 > r2 || d2 < 0.64) continue
      dx = px - Number(orb.getX())
      dy = py - Number(orb.getY())
      dz = pz - Number(orb.getZ())
      len = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (len < 0.01) continue
      try {
        orb.setDeltaMovement(orb.getDeltaMovement().scale(0.6).add(dx / len * 0.25, dy / len * 0.25 + 0.02, dz / len * 0.25))
        orb.hurtMarked = true
      } catch (eO) {}
    }
  }

  function grantLuckyChestDrop(player, level, bx, by, bz) {
    var luck = Math.max(0, Number(player.getLuck()))
    var roll = Math.random() * 100.0
    var chosen
    if (roll < 2 + Math.min(8, luck * 0.6)) {
      chosen = new ItemStack(Items.ENCHANTED_GOLDEN_APPLE, 1)
    } else if (roll < 20) {
      chosen = new ItemStack(Items.DIAMOND, 1 + Math.floor(Math.random() * 2))
    } else if (roll < 40) {
      chosen = new ItemStack(Items.EXPERIENCE_BOTTLE, 3 + Math.floor(Math.random() * 4))
    } else if (roll < 62) {
      chosen = new ItemStack(Items.EMERALD, 2 + Math.floor(Math.random() * 4))
    } else if (roll < 82) {
      chosen = new ItemStack(Items.GOLD_INGOT, 3 + Math.floor(Math.random() * 4))
    } else {
      chosen = new ItemStack(Items.AMETHYST_SHARD, 4 + Math.floor(Math.random() * 4))
    }
    var ie = new ItemEntity(level, bx + 0.5, by + 1.05, bz + 0.5, chosen)
    ie.setDeltaMovement(new Vec3((Math.random() - 0.5) * 0.12, 0.22, (Math.random() - 0.5) * 0.12))
    level.addFreshEntity(ie)
    try { level.sendParticles(ParticleTypes.END_ROD, bx + 0.5, by + 1.1, bz + 0.5, 10, 0.35, 0.3, 0.35, 0.05) } catch (eP) {}
    playSound(level, bx + 0.5, by + 1.0, bz + 0.5, safeSound('AMETHYST_BLOCK_CHIME'), 0.7, 1.45)
    sendActionBar(player, '星辉幸运额外掉落！', 0xFDE68A)
  }

  // ===== 事件 =====

  NativeEvents.onEvent(EventPriority.NORMAL, LivingIncomingDamageEvent, function (event) {
    var target = event.getEntity()
    if (target == null) return
    var amt = Number(event.getAmount())
    if (amt <= 0) return

    // T5 融合：全维度全伤害 +15%
    var src = event.getSource()
    if (src != null) {
      var atkOwner = resolvePlayerOwner(sourceEntityOf(src))
      if (atkOwner instanceof ServerPlayer && atkOwner !== target && activeTier(atkOwner) >= 5) {
        amt = amt * 1.15
      }
    }

    // T3/T4/T5：常驻受伤 -8% / -12% / -15%
    if (target instanceof ServerPlayer && !target.isRemoved()) {
      var tTier = activeTier(target)
      if (tTier >= 3) {
        amt = amt * DMG_TAKEN_MULT[tTier]
      }
    }

    event.setAmount(amt)
  })

  NativeEvents.onEvent(LivingDamagePostEvent, function (event) {
    var target = event.getEntity()
    if (!(target instanceof ServerPlayer) || target.isRemoved()) return
    var tier = activeTier(target)
    if (tier < 2) return
    var uuid = entityUuid(target)
    var st = shieldState[uuid]
    if (st == null || !st.active) return
    var now = playerNow(target)
    var curAbs = Number(target.getAbsorptionAmount())
    if (curAbs <= 0.01) {
      st.active = false
      st.rechargeAt = now + SHIELD_REGEN[tier]
      var kbR = SHIELD_KB_R[tier]
      knockbackHostiles(target, kbR, tier >= 5 ? 0.85 : 0.65, tier >= 5)
      try {
        CuriosVfx.shockwave(target.level, target.position().add(0, 0.25, 0), {
          radius: kbR,
          color: tier >= 5 ? 0x9333EA : 0x38BDF8,
          coreColor: tier >= 5 ? 0xFDE047 : 0xE0F2FE,
          alpha: 0.85,
          duration: 22,
          fadeOut: 12,
          emissive: true
        })
      } catch (eVfx) {}
      playSound(target.level, target.getX(), target.getY() + 1.0, target.getZ(), safeSound('GLASS_BREAK'), 0.6, 1.4)
    } else if (curAbs < st.max) {
      st.rechargeAt = now + SHIELD_REGEN[tier]
    }
  })

  NativeEvents.onEvent(LivingDeathEvent, function (event) {
    var dead = event.getEntity()
    if (!isHostileNonPlayer(dead)) return
    var src = event.getSource()
    if (src == null) return
    var owner = resolvePlayerOwner(sourceEntityOf(src))
    if (!(owner instanceof ServerPlayer) || owner.isRemoved()) return
    var tier = activeTier(owner)
    if (tier < 1) return

    // T5 击杀回血 5% maxHP
    if (tier >= 5) {
      try { owner.heal(Number(owner.getMaxHealth()) * 0.05) } catch (eH) {}
    }

    // T1+ 击杀经验 +25%
    var deadLvl = dead.level
    var baseXp = 8
    try { baseXp = Math.max(4, Number(dead.getExperienceReward(deadLvl, owner))) } catch (eXp) {
      try { baseXp = Math.min(50, Math.max(5, Math.floor(Number(dead.getMaxHealth()) / 4))) } catch (eXp2) {}
    }
    spawnXpOrbs(deadLvl, Number(dead.getX()), Number(dead.getY()), Number(dead.getZ()), Math.max(1, Math.round(baseXp * 0.25)))

    // T2+ 战利品大爆发（严格防刷：每个实体最多触发一次）
    if (tier >= 2) {
      var deadUuid = entityUuid(dead)
      if (!deadUuid || burstTriggered[deadUuid] === true) return
      var isEliteOrBoss = false
      try { isEliteOrBoss = Number(dead.getMaxHealth()) >= 100 || isBossEntity(dead) } catch (eB) {}
      var chance = (tier >= 4 && isEliteOrBoss) ? 1.0 : LOOT_CHANCE[tier]
      if (Math.random() < chance) {
        if (burstCount > 2048) { burstTriggered = {}; burstCount = 0 }
        burstTriggered[deadUuid] = true
        burstCount = burstCount + 1
        triggerExtraLootBurst(owner, dead, src, tier, isEliteOrBoss)
      }
    }
  })

  function wrapLootrBlockEntity(be) {
    if (be == null || LootrAPI == null) return null
    try {
      var wrapped = LootrAPI.wrapBlockEntity(be)
      if (wrapped != null) return wrapped
    } catch (e) {}
    return (ILootrBlockEntity != null && be instanceof ILootrBlockEntity) ? be : null
  }

  function hasLootrContent(inst) {
    if (inst == null) return false
    try {
      if (typeof inst.hasLootTable === 'function' && Boolean(inst.hasLootTable())) return true
    } catch (e1) {}
    try {
      if (typeof inst.isDataReferenceInventory === 'function' && Boolean(inst.isDataReferenceInventory())) return true
    } catch (e2) {}
    return false
  }

  function isLootrUnopenedBy(inst, player) {
    if (inst == null || LootrAPI == null || player == null) return false
    try {
      var store = LootrAPI.getData(inst)
      if (store == null) return true
      if (typeof store.isDecayed === 'function' && Boolean(store.isDecayed())) return false
      return !Boolean(store['hasServerOpened(net.minecraft.world.entity.player.Player)'](player))
    } catch (e) {
      logErr('lootrOpened', '读取 Lootr 开启状态失败: ' + e)
      return false
    }
  }

  // T3+ 开启战利品宝箱额外幸运掉落（每箱每玩家限一次）
  NativeEvents.onEvent(EventPriority.LOWEST, RightClickBlockEvent, function (event) {
    if (event.isCanceled && event.isCanceled()) return
    if (event.getHand() !== InteractionHand.MAIN_HAND) return
    var player = event.getEntity()
    if (!(player instanceof ServerPlayer) || player.isRemoved()) return
    var tier = activeTier(player)
    if (tier < 3) return
    var level = player.level
    var bp = event.getPos()
    var be = level.getBlockEntity(bp)
    if (be == null) return

    var unopened = false
    try {
      var lootrInst = wrapLootrBlockEntity(be)
      if (lootrInst != null) {
        unopened = hasLootrContent(lootrInst) && isLootrUnopenedBy(lootrInst, player)
      } else if (be instanceof RandomizableContainer) {
        if (be.getLootTable() != null) unopened = true
      }
    } catch (eCk) { return }
    if (!unopened) return

    var key = dimId(level) + '|' + bp.getX() + ',' + bp.getY() + ',' + bp.getZ() + '|' + entityUuid(player)
    if (luckyChestOpened[key] === true) return
    if (luckyChestCount > 4096) { luckyChestOpened = {}; luckyChestCount = 0 }
    luckyChestOpened[key] = true
    luckyChestCount = luckyChestCount + 1
    grantLuckyChestDrop(player, level, bp.getX(), bp.getY(), bp.getZ())
  })

  NativeEvents.onEvent(PlayerLoggedInEvent, function (event) {
    var p = event.getEntity()
    if (isServerPlayer(p) && activeTier(p) > 0) {
      activeWearers[entityUuid(p)] = true
    }
  })

  NativeEvents.onEvent(PlayerLoggedOutEvent, function (event) {
    var uuid = entityUuid(event.getEntity())
    if (!uuid) return
    delete activeWearers[uuid]
    delete shieldState[uuid]
  })

  NativeEvents.onEvent(ServerStoppingEvent, function () {
    activeWearers = {}
    shieldState = {}
    burstTriggered = {}
    burstCount = 0
    luckyChestOpened = {}
    luckyChestCount = 0
  })

  NativeEvents.onEvent(ServerTickPostEvent, function (event) {
    var server = event.getServer()
    if (server == null) return
    var now = overworldNow(server)
    if (now % 5 !== 0) return

    var keys = Object.keys(activeWearers)
    if (keys.length === 0) return
    var i
    var uuid
    var p
    var tier
    var st
    var maxSh
    for (i = 0; i < keys.length; i++) {
      uuid = keys[i]
      p = findPlayerByUuid(server, uuid)
      if (p == null || !isServerPlayer(p)) {
        delete activeWearers[uuid]
        delete shieldState[uuid]
        continue
      }
      tier = activeTier(p)
      if (tier <= 0) {
        delete activeWearers[uuid]
        delete shieldState[uuid]
        continue
      }

      // 星尘磁吸（每 5 tick）
      applyMagnet(p, MAGNET_RANGE[tier])

      // 自动星辉吸收盾充能（每 10 tick 检查）
      if (tier >= 2 && now % 10 === 0) {
        maxSh = SHIELD_MAX[tier]
        st = shieldState[uuid]
        if (st == null) {
          st = { active: false, max: maxSh, rechargeAt: 0 }
          shieldState[uuid] = st
        }
        if (now >= st.rechargeAt) {
          if (!st.active || Number(p.getAbsorptionAmount()) < maxSh) {
            try {
              if (Number(p.getMaxAbsorption()) >= maxSh) {
                st.active = true
                st.max = maxSh
                st.rechargeAt = now + SHIELD_REGEN[tier]
                if (Number(p.getAbsorptionAmount()) < maxSh) {
                  p.setAbsorptionAmount(maxSh)
                }
              }
            } catch (eAbs) {}
          }
        }
      }

      // T4+ 星界/逆境负面效果减半（每 20 tick 缩短 20 tick）
      if (tier >= 4 && now % 20 === 0 && ASTRAL_DIMS[dimId(p.level)] === true) {
        var effs = [MobEffects.DARKNESS, MobEffects.SLOWNESS, MobEffects.WEAKNESS]
        var ei
        var effHolder
        var inst
        var dur
        for (ei = 0; ei < effs.length; ei++) {
          effHolder = effs[ei]
          try {
            inst = p.getEffect(effHolder)
            if (inst != null) {
              dur = Number(inst.getDuration())
              if (dur > 40) {
                var amp = Number(inst.getAmplifier())
                var ambient = Boolean(inst.isAmbient())
                var visible = Boolean(inst.isVisible())
                var showIcon = Boolean(inst.showIcon())
                p.removeEffect(effHolder)
                p.addEffect(new MobEffectInstance(effHolder, Math.max(20, dur - 20), amp, ambient, visible, showIcon))
              }
            }
          } catch (eDf) {}
        }
      }
    }
  })

  function safeHook(name, fn) {
    return function () {
      try { return fn.apply(null, arguments) } catch (e) {
        logErr('hook:' + name, '回调异常 (' + name + '): ' + e)
        return undefined
      }
    }
  }

  var apiObj = {
    onEquip: safeHook('onEquip', function (e) {
      if (!isServerPlayer(e)) return
      var uuid = entityUuid(e)
      activeWearers[uuid] = true
      var tier = activeTier(e)
      if (tier >= 2) {
        var maxSh = SHIELD_MAX[tier]
        var ready = false
        try { ready = Number(e.getMaxAbsorption()) >= maxSh } catch (eM) {}
        if (ready) {
          shieldState[uuid] = { active: true, max: maxSh, rechargeAt: playerNow(e) + SHIELD_REGEN[tier] }
          try { if (Number(e.getAbsorptionAmount()) < maxSh) e.setAbsorptionAmount(maxSh) } catch (eA) {}
        } else {
          shieldState[uuid] = { active: false, max: maxSh, rechargeAt: 0 }
        }
      }
    }),
    onUnequip: safeHook('onUnequip', function (e) {
      if (!isServerPlayer(e)) return
      var uuid = entityUuid(e)
      var tier = activeTier(e)
      var prev = shieldState[uuid]
      if (tier < 2) {
        delete shieldState[uuid]
        if (prev != null && prev.max > 0) {
          try {
            var cur = Number(e.getAbsorptionAmount())
            if (cur > 0) e.setAbsorptionAmount(Math.max(0, cur - prev.max))
          } catch (eA) {}
        }
      } else if (prev != null && prev.max > SHIELD_MAX[tier]) {
        var newMax = SHIELD_MAX[tier]
        var diff = prev.max - newMax
        prev.max = newMax
        try {
          var curLow = Number(e.getAbsorptionAmount())
          if (curLow > 0) e.setAbsorptionAmount(Math.max(0, curLow - diff))
        } catch (eA2) {}
      }
      if (tier <= 0) delete activeWearers[uuid]
    }),
    onTick: safeHook('onTick', function (ctx) {
      var e = ctx.entity()
      if (!isServerPlayer(e)) return
      activeWearers[entityUuid(e)] = true
    })
  }

  global.ttMainlineAct4 = apiObj
  try { if (typeof global.put === 'function') global.put('ttMainlineAct4', apiObj) } catch (e) {}
  console.info('[tt_mainline_act4] 第四幕星界维度 4 阶与渊星终冕核心运行时已就绪')
})()
