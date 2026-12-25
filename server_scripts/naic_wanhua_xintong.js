// naic_wanhua_xintong.js — 万花信筒（belt）：腐烂信号枪的散射、添花与照明。
(function () {
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $Enemy = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $Component = Java.loadClass('net.minecraft.network.chat.Component')
  const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  const $InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  const $BlockHitResult = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
  const $AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  const $ProjectileImpactEvent = Java.loadClass('net.neoforged.neoforge.event.entity.ProjectileImpactEvent')
  const $Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')

  const RING = 'naic:wanhua_xintong'
  const GUN = 'the_deep_void:onyx_flare_gun'
  const FLARES = {
    'the_deep_void:red_flare': { shot: 'the_deep_void:red_flare_shot', dmg: 1.8, speed: 3.0, inacc: 2.0, cd: 40 },
    'the_deep_void:bright_flare': { shot: 'the_deep_void:bright_flare_shot', dmg: 1.0, speed: 2.4, inacc: 4.0, cd: 100 },
    'the_deep_void:bismuth_flare': { shot: 'the_deep_void:xp_flare_shot', dmg: 2.4, speed: 1.8, inacc: 4.0, cd: 140 },
    'the_deep_void:golden_flare': { shot: 'the_deep_void:golden_flare_shot', dmg: 8.0, speed: 1.5, inacc: 0.0, cd: 40 },
    'the_deep_void:sulfur_flare': { shot: 'the_deep_void:sulfur_flare_shot', dmg: 2.4, speed: 2.0, inacc: 3.0, cd: 100 },
    'the_deep_void:voidrium_flare': { shot: 'the_deep_void:voidrium_flare_shot', dmg: 4.0, speed: 1.0, inacc: 4.0, cd: 300 },
    'the_deep_void:flesh_flare': { shot: 'the_deep_void:flesh_flare_shot', dmg: 1.0, speed: 2.7, inacc: 4.0, cd: 60 },
    'the_deep_void:ichor_flare': { shot: 'the_deep_void:ichor_flare_shot', dmg: 3.0, speed: 2.7, inacc: 4.0, cd: 40 }
  }
  const EXTRA_MAX = 8
  const COOLDOWN_PER_KIND = 40  // 用户改：每额外发射1颗弹体，武器冷却额外 +2 秒（包括2颗同种散弹）
  const GUNS = ['the_deep_void:onyx_flare_gun', 'the_deep_void:apostasy', 'the_deep_void:heresy', 'the_deep_void:misanthropy', 'the_deep_void:peril', 'the_deep_void:eldritch_maw', 'the_deep_void:double_barrel_shotgun']
  const SLOW_TICKS = 100  // 散射后至少 5 秒不能再开火，移速 −10% 同步持续
  const PENDING = new Map() // uuid -> { tick, main, extras, cd }
  const SLOW_UNTIL = new Map()
  const LOCK_UNTIL = new Map()   // 散射后真正禁射的截止 clock（所有枪都按不了右键）
  const LAST_MARK = new Map()
  const VOLLEY_UNTIL = new Map() // 玩家 uuid -> clock：这轮万花弹体命中期间不读受伤无敌帧
  const LIGHTS = []
  const TRACKED = new Map() // 万花弹体 id → 上一 tick 位置；消失时即落点兜底
  let clock = 0
  let wxBusy = false
  let warned = false

  function idOf(stack) {
    try { if (stack == null || stack.isEmpty()) return ''; var k = $BuiltInRegistries.ITEM.getKey(stack.getItem()); return k == null ? '' : String(k) } catch (e) { return '' }
  }
  function typeId(e) {
    try { var k = $BuiltInRegistries.ENTITY_TYPE.getKey(e.getType()); return k == null ? '' : String(k) } catch (e) { return '' }
  }
  function worn(p) {
    try { if (!CuriosUtils.findEquipped(p, RING).isEmpty()) return true } catch (e) {}
    // Ⅴ 叛教者罪刃：主手为腐烂信号枪时自动适配万花信筒。
    try {
      if (!CuriosUtils.findEquipped(p, 'naic:apostate_sinblade').isEmpty() && idOf(p.mainHandItem) === GUN) return true
    } catch (eV) {}
    return false
  }
  function slowMod(p, amount) {
    try { p.getAttribute($Attributes.MOVEMENT_SPEED).addOrUpdateTransientModifier(new $AttributeModifier($Identifier.parse('naic:wanhua_xintong_spread'), amount, $Operation.ADD_MULTIPLIED_BASE)) } catch (e) {}
  }
  function rotated(look, deg) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
    return { x: look.x * c - look.z * s, y: look.y, z: look.x * s + look.z * c }
  }
  function trackFlare(e) {
    try { if (e != null) TRACKED.set(e.id, { level: e.level, x: e.getX(), y: e.getY(), z: e.getZ() }) } catch (eTr) {}
  }

  // EntityEvents.spawned 在 tm4 里没有收到信号弹的生成事件（诊断日志证实）；下一 tick 兜底自行补发。
  function fallbackSpread(owner, pend) {
    var info = FLARES[pend.main]; if (!info) return
    try {
      var list = owner.level.getEntities(owner, owner.getBoundingBox().inflate(12.0), e => e !== owner && e.getOwner && e.getOwner() === owner && typeId(e) === info.shot)
      for (var i = 0; i < list.size(); i++) {
        var cand = list.get(i); if (cand == null || cand.isRemoved()) continue
        try { cand.setBaseDamage(info.dmg * 0.6) } catch (eA) {}
        trackFlare(cand); break
      }
    } catch (eFind) {}
    spawnFlare(owner, pend.main, 9)
    spawnFlare(owner, pend.main, -9)
    var angles = [18, -18, 27]
    for (var j = 0; j < pend.extras.length; j++) spawnFlare(owner, pend.extras[j], angles[j])
    try { console.info('[naic][wanhua] fallback spread: main=' + pend.main + ' extras=' + pend.extras.length) } catch (eLog) {}
  }

  function spawnFlare(owner, itemId, deg) {
    var info = FLARES[itemId]; if (!info) return
    try {
      var type = $BuiltInRegistries.ENTITY_TYPE.getValue($Identifier.parse(info.shot))
      if (type == null) return
      var e = owner.level.createEntity(type); if (e == null) return
      var look = rotated(owner.getLookAngle(), deg)
      e.setOwner(owner); e.setBaseDamage(info.dmg * 0.6); e.setSilent(true)
      e.setPos(owner.getX(), owner.getEyeY() - 0.1, owner.getZ())
      e.shoot(look.x, look.y, look.z, info.speed, deg === 0 ? info.inacc : Math.min(info.inacc, 1.5))
      owner.level.addFreshEntity(e)
      trackFlare(e)
    } catch (eSp) { try { console.warn('[naic][wanhua] spawnFlare failed: ' + eSp) } catch (eL) {} }
  }

  function cancelIfLocked(event) {
    var p = event.player
    if (p == null) return false
    var lockUntil = LOCK_UNTIL.get(String(p.uuid))
    if (lockUntil !== undefined && clock < lockUntil && GUNS.indexOf(idOf(p.mainHandItem)) >= 0) {
      try { p.sendOverlayMessage($Component.literal('禁射中：' + Math.ceil((lockUntil - clock) / 20) + ' 秒').withColor(0xff8f8f)) } catch (eLockMsg) {}
      try { console.info('[naic][wanhua] shot blocked by lock, until=' + lockUntil) } catch (eDbgLock) {}
      return true
    }
    return false
  }

  // 最关键的门：原生 RightClickItem（HIGH 优先级，先于一切物品 use），即使枪还在原版冷却里也会触发，直接取消就不会消耗弹药。
  function nativeBlockLockedRightClick(event) {
    try {
      var p = event.getEntity()
      if (p == null) return
      var lk = LOCK_UNTIL.get(String(p.uuid))
      if (lk === undefined || clock >= lk) return
      if (GUNS.indexOf(idOf(p.getMainHandItem())) < 0) return
      event.setCanceled(true)
      try { event.setCancellationResult($InteractionResult.FAIL) } catch (eRes) {}
      try { console.info('[naic][wanhua] native blocked locked shot, until=' + lk) } catch (eDbg) {}
    } catch (e) {}
  }
  NativeEvents.onEvent($Priority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem', nativeBlockLockedRightClick)
  NativeEvents.onEvent($Priority.HIGH, 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', nativeBlockLockedRightClick)

  ItemEvents.rightClicked(event => {
    // event.cancel() 在 KubeJS 里靠抛 EventExit 生效，必须在 try/catch 之外调用。
    if (cancelIfLocked(event)) { event.cancel(); return }
    try {
      var p = event.player
      if (p == null) return
      var pkey = String(p.uuid)
      try { console.info('[naic][wanhua] rightClicked p=' + (p != null) + ' worn=' + (p != null ? worn(p) : false) + ' main=' + (p != null ? idOf(p.mainHandItem) : '') + ' off=' + (p != null ? idOf(p.getOffhandItem()) : '')) } catch (eDbg) {}
      if (!p || !worn(p)) return
      if (idOf(p.mainHandItem) !== GUN) return
      var main = idOf(p.getOffhandItem())
      if (!FLARES[main]) return
      try { console.info('[naic][wanhua] rightClicked accepted main=' + main) } catch (eDbg2) {}
      var extras = []
      try {
        var inv = p.getInventory()
        for (var k = 0; k < inv.getContainerSize(); k++) {
          var st = inv.getItem(k); if (st == null || st.isEmpty()) continue
          var id = idOf(st)
          if (id === main || !FLARES[id] || extras.includes(id)) continue
          extras.push(id); st.shrink(1)
          if (extras.length >= EXTRA_MAX) break
        }
      } catch (eInv) {}
      var key = String(p.uuid)
      // 每额外发射一颗（主弹散出的另外 2 颗 + 额外的每一种各 1 颗）都 +2 秒武器冷却。
      var extraShots = 2 + extras.length
      var cdTicks = Math.max(FLARES[main].cd + extraShots * COOLDOWN_PER_KIND, 100)
      PENDING.set(key, { tick: clock, main: main, extras: extras, cd: cdTicks })
      VOLLEY_UNTIL.set(key, clock + 60)
      SLOW_UNTIL.set(key, clock + SLOW_TICKS)
      LOCK_UNTIL.set(key, clock + cdTicks)  // 禁射倒计时 = 本次武器冷却（不再固定5秒）
    } catch (e) { try { console.warn('[naic][wanhua] rightClicked failed: ' + e) } catch (eL) {} }
  })

  EntityEvents.spawned(event => {
    try {
      if (wxBusy) return
      var e = event.entity; if (e == null) return
      if (!typeId(e).endsWith('_flare_shot')) return
      var owner = e.getOwner()
      try { console.info('[naic][wanhua] flare spawned type=' + typeId(e) + ' owner=' + (owner instanceof $Player ? String(owner.uuid) : 'nonplayer') + ' pending=' + (owner instanceof $Player ? PENDING.has(String(owner.uuid)) : false)) } catch (eDbg3) {}
      if (!(owner instanceof $Player)) return
      var key = String(owner.uuid)
      var pend = PENDING.get(key)
      if (pend == null || pend.tick !== clock || pend.done) return
      var info = FLARES[pend.main]; if (!info) return
      pend.done = true
      try { e.setBaseDamage(info.dmg * 0.6) } catch (eSet) {}
      wxBusy = true
      try {
        spawnFlare(owner, pend.main, 9)
        spawnFlare(owner, pend.main, -9)
        var angles = [18, -18, 27]
        for (var i = 0; i < pend.extras.length; i++) spawnFlare(owner, pend.extras[i], angles[i])
      } finally { wxBusy = false }
      try { console.info('[naic][wanhua] spread fired: main=' + pend.main + ' extras=' + pend.extras.length + ' (' + pend.extras.join(',') + ')') } catch (eLog) {}
    } catch (e) { wxBusy = false }
  })

  function lightLanding(e) {
    try {
      if (LIGHTS.length >= 32) return
      var level = e.level
      var pos = new $BlockPos(Math.floor(e.getX()), Math.floor(e.getY()) + 1, Math.floor(e.getZ()))
      if (level.getBlockState(pos).isAir()) {
        level.setBlock(pos, $Blocks.LIGHT.defaultBlockState(), 3)
        LIGHTS.push({ level: level, pos: pos, due: clock + 60 })
      }
    } catch (eL) {}
  }
  function markHostiles(owner, e) {
    var deep = false
    try { deep = String(owner.level.dimension.getNamespace()) === 'the_deep_void' } catch (eD) {}
    var radius = deep ? 16.0 : 12.0
    var dur = deep ? 240 : 160
    try {
      var list = owner.level.getEntities(e, e.getBoundingBox().inflate(radius), t => t instanceof $Enemy && t.isAlive())
      for (var i = 0; i < list.size(); i++) {
        try { list.get(i).addEffect(new $MobEffectInstance($MobEffects.GLOWING, dur, 0, true, false, true)) } catch (eAdd) {}
      }
    } catch (eMark) {}
  }
  function sourceKeyOf(src) {
    try { var o = src.typeHolder().unwrapKey(); if (o.isPresent()) return String(o.get().identifier()) } catch (e) {}
    try { return String(src.getMsgId()) } catch (e2) {}
    return ''
  }

  // 万花信筒散射出去的都是自己的信号弹，不应把射手本人炸死/烧死。
  EntityEvents.beforeHurt(event => {
    try {
      var victim = event.entity
      if (!(victim instanceof $Player)) return
      var vu = VOLLEY_UNTIL.get(String(victim.uuid))
      if (vu === undefined || clock >= vu) return
      var src = event.source; if (!src) return
      var causedBy = null, direct = null
      try { causedBy = src.getEntity() } catch (e0) {}
      try { direct = src.getDirectEntity() } catch (e1) {}
      var ownProjectile = direct != null && direct !== victim && direct.getOwner && direct.getOwner() === victim
      var sk = sourceKeyOf(src)
      var ownBlast = causedBy === victim || sk.indexOf('explosion') >= 0 || sk === 'minecraft:on_fire' || sk === 'minecraft:in_fire'
      if (ownProjectile || ownBlast) event.setDamage(0)
    } catch (e) {}
  })

  // 落地照明：ProjectileImpactEvent 才是弹体撞方块的补充点；命中实体仍由 afterHurt 处理。
  NativeEvents.onEvent($ProjectileImpactEvent, function (event) {
    try {
      var proj = event.getProjectile(); if (proj == null) return
      if (!typeId(proj).endsWith('_flare_shot')) return
      var owner = proj.getOwner()
      if (!(owner instanceof $Player) || !worn(owner)) return
      var ray = event.getRayTraceResult()
      if (!(ray instanceof $BlockHitResult)) return
      var level = proj.level
      var bp = ray.getBlockPos()
      var lp = new $BlockPos(bp.getX() + ray.getDirection().getStepX(), bp.getY() + ray.getDirection().getStepY(), bp.getZ() + ray.getDirection().getStepZ())
      var lightState = level.getBlockState(lp)
      if (lightState.isAir()) {
        level.setBlock(lp, $Blocks.LIGHT.defaultBlockState(), 3)
        LIGHTS.push({ level: level, pos: lp, due: clock + 60 })
      }
      var deep = false
      try { deep = String(level.dimension.getNamespace()) === 'the_deep_void' } catch (eDp) {}
      var rad = deep ? 16.0 : 12.0
      var dur = deep ? 240 : 160
      var cx = lp.getX(), cy = lp.getY(), cz = lp.getZ()
      var list = level.getEntities(proj, new $AABB(cx - rad, cy - rad, cz - rad, cx + rad, cy + rad, cz + rad), t => t instanceof $Enemy && t.isAlive())
      for (var i = 0; i < list.size(); i++) {
        try { list.get(i).addEffect(new $MobEffectInstance($MobEffects.GLOWING, dur, 0, true, false, true)) } catch (eAdd2) {}
      }
      try { console.info('[naic][wanhua] landed light at ' + cx + ',' + cy + ',' + cz + ' marked=' + list.size()) } catch (eLog) {}
    } catch (e) {}
  })

  EntityEvents.afterHurt(event => {
    try {
      var src = event.source; if (!src) return
      var direct = src.getDirectEntity(); if (direct == null) return
      if (!typeId(direct).endsWith('_flare_shot')) return
      var owner = direct.getOwner()
      if (!(owner instanceof $Player) || !worn(owner)) return
      if (event.entity === owner) return
      var key = String(owner.uuid)
      // 万花粉弹命中的一轮里，每一发命中后把目标的受伤无敌时间清零，下一发可继续结算。
      // 只对当前这一轮万花弹体生效（VOLLEY_UNTIL），不影响其它来源。
      try { if (clock < (VOLLEY_UNTIL.get(key) || 0)) event.entity.invulnerableTime = 0 } catch (eIframe) {}
      if (LAST_MARK.get(key) === clock) return
      LAST_MARK.set(key, clock)
      markHostiles(owner, direct)
      lightLanding(direct)
    } catch (e) {}
  })

  // 区块卸载前先清掉万花信筒的临时灯光，避免 light 方块随区块存档永久留下。
  var $ChunkUnload = Java.loadClass('net.neoforged.neoforge.event.level.ChunkEvent$Unload')
  NativeEvents.onEvent($ChunkUnload, function (event) {
    try {
      var ch = event.getChunk(), cp = ch.getPos(), cx = cp.x, cz = cp.z, lvl = event.getLevel()
      for (var ui = LIGHTS.length - 1; ui >= 0; ui--) {
        var ul = LIGHTS[ui]
        if (ul.level !== lvl) continue
        if ((ul.pos.getX() >> 4) !== cx || (ul.pos.getZ() >> 4) !== cz) continue
        try { if (ul.level.getBlockState(ul.pos).is($Blocks.LIGHT)) ul.level.setBlock(ul.pos, $Blocks.AIR.defaultBlockState(), 3) } catch (eUl) {}
        LIGHTS.splice(ui, 1)
      }
    } catch (e) {}
  })

  ServerEvents.tick(event => {
    clock = (clock + 1) % 2147483647
    // 熄灭照明并在 60 tick 后移除；爆炸/方块替换不会恢复（简单实现）
    for (var li = LIGHTS.length - 1; li >= 0; li--) {
      var lit = LIGHTS[li]
      if (clock < lit.due) continue
      var litLoaded = false
      try { litLoaded = lit.level.hasChunkAt(lit.pos) } catch (eLc) {}
      if (!litLoaded) continue // 区块未加载：不碰方块也不丢回收记录，等区块回来再撤灯
      try {
        if (lit.level.getBlockState(lit.pos).is($Blocks.LIGHT)) lit.level.setBlock(lit.pos, $Blocks.AIR.defaultBlockState(), 3)
      } catch (eL) {}
      LIGHTS.splice(li, 1)
    }
    // 兜底落点：每 tick 记录万花弹体位置；弹体消失（撞方块/撞实体）后用最后位置放临时光并标记敌人。
    var trIds = Array.from(TRACKED.keys())
    for (var ti = 0; ti < trIds.length; ti++) {
      var tid = trIds[ti], tr = TRACKED.get(tid); if (!tr) continue
      var te = null
      try { te = tr.level.getEntity(tid) } catch (eTe) {}
      if (te != null && !te.isRemoved()) { tr.x = te.getX(); tr.y = te.getY(); tr.z = te.getZ(); continue }
      TRACKED.delete(tid)
      try {
        var lx = Math.floor(tr.x), ly = Math.floor(tr.y) + 1, lz = Math.floor(tr.z)
        var lpos = new $BlockPos(lx, ly, lz)
        var trLoaded = false
        try { trLoaded = tr.level.hasChunkAt(lpos) } catch (eThc) {}
        if (!trLoaded) continue
        if (tr.level.getBlockState(lpos).isAir()) {
          tr.level.setBlock(lpos, $Blocks.LIGHT.defaultBlockState(), 3)
          LIGHTS.push({ level: tr.level, pos: lpos, due: clock + 60 })
        }
        var tdeep = false
        try { tdeep = String(tr.level.dimension.getNamespace()) === 'the_deep_void' } catch (eTd) {}
        var trad = tdeep ? 16.0 : 12.0, tdur = tdeep ? 240 : 160
        var tlist = tr.level.getEntities(null, new $AABB(lx - trad, ly - trad, lz - trad, lx + trad, ly + trad, lz + trad), t => t instanceof $Enemy && t.isAlive())
        for (var tj = 0; tj < tlist.size(); tj++) {
          try { tlist.get(tj).addEffect(new $MobEffectInstance($MobEffects.GLOWING, tdur, 0, true, false, true)) } catch (eTAdd) {}
        }
        try { console.info('[naic][wanhua] flare gone at ' + lx + ',' + ly + ',' + lz + ' light=1 marked=' + tlist.size()) } catch (eTLog) {}
      } catch (eTL) {}
    }
    var arr
    try { arr = event.server.players } catch (e0) { return }
    for (var i = 0; i < arr.size(); i++) {
      var p = arr.get(i); if (p == null) continue
      var key = String(p.uuid)
      var pend = PENDING.get(key)
      if (pend != null && clock >= pend.tick + 1) {
        PENDING.delete(key)
        if (!pend.done) { pend.done = true; try { fallbackSpread(p, pend) } catch (eFb) {} }
        var gun = p.mainHandItem
        if (idOf(gun) === GUN) {
          try { p.getCooldowns().addCooldown(gun, pend.cd) } catch (eCd) {}
          if (pend.extras.length > 0) { try { gun.hurtAndBreak(pend.extras.length, p, $EquipmentSlot.MAINHAND) } catch (eHurt) {} }
        }
      }
      var lk = LOCK_UNTIL.get(key)
      if (lk !== undefined && clock >= lk) LOCK_UNTIL.delete(key)
      if (lk !== undefined && clock < lk) {
        // 禁射的真实手段：给背包里的其它枪也挂原版冷却，右键不会进入 use（不会吞弹）。
        try {
          var inv = p.getInventory()
          for (var gi = 0; gi < inv.getContainerSize(); gi++) {
            var gs = inv.getItem(gi); if (gs == null || gs.isEmpty()) continue
            if (GUNS.indexOf(idOf(gs)) < 0) continue
            if (p.getCooldowns().getCooldownPercent(gs, 0) <= 0) p.getCooldowns().addCooldown(gs, lk - clock)
          }
        } catch (eGunCd) {}
        try { if (clock % 10 === 0 && GUNS.indexOf(idOf(p.mainHandItem)) >= 0) p.sendOverlayMessage($Component.literal('禁射中：' + Math.ceil((lk - clock) / 20) + ' 秒').withColor(0xff8f8f)) } catch (eLockMsg2) {}
      }
      var su = SLOW_UNTIL.get(key)
      if (su !== undefined) {
        if (clock < su + 4) slowMod(p, -0.10)
        else { slowMod(p, 0.0); SLOW_UNTIL.delete(key) }
      }
    }
  })

  PlayerEvents.loggedOut(event => { try { var k = String(event.player.uuid); PENDING.delete(k); SLOW_UNTIL.delete(k); LOCK_UNTIL.delete(k); } catch (e) {} })
  ServerEvents.unloaded(event => {
    for (var li = 0; li < LIGHTS.length; li++) { try { var lit = LIGHTS[li]; if (lit.level.getBlockState(lit.pos).is($Blocks.LIGHT)) lit.level.setBlock(lit.pos, $Blocks.AIR.defaultBlockState(), 3) } catch (e) {} }
    LIGHTS.length = 0; PENDING.clear(); SLOW_UNTIL.clear(); LOCK_UNTIL.clear(); LAST_MARK.clear(); VOLLEY_UNTIL.clear(); TRACKED.clear()
  })
})()
