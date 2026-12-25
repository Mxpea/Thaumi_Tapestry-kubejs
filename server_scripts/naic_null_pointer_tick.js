// naic_null_pointer_tick.js — 空指针：属性到时归零、Bug 倒计时、内存泄漏自爆、伤害判定
(function () {

  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $DmgRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $AttrMod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')

  var $FTBChunksAPI = null
  var $FTBProtection = null
  try {
    $FTBChunksAPI = Java.loadClass('dev.ftb.mods.ftbchunks.api.FTBChunksAPI')
    $FTBProtection = Java.loadClass('dev.ftb.mods.ftbchunks.api.Protection')
  } catch (eFtbLoad) { console.warn('[naic-nullptr] 未加载 FTB Chunks API: ' + eFtbLoad) }

  // 4 格 AOE 的目标过滤：在 FTB Chunks 领地里无权的玩家不能伤到受保护实体；异常默认拒绝
  function canHarmEntity(pl, target) {
    if ($FTBChunksAPI && $FTBProtection) {
      try {
        var api = $FTBChunksAPI.api()
        if (api && api.isManagerLoaded()) {
          var mgr = api.getManager()
          if (mgr && mgr.shouldPreventInteraction(pl, $InteractionHand.MAIN_HAND, target.blockPosition(), $FTBProtection.INTERACT_ENTITY, target)) return false
        }
      } catch (eFtb) { return false }
    }
    return true
  }

  const ON_KEY = 'naicNullPtrOn'
  const ATTR_UNTIL = 'naicNullPtrAttrUntil'
  const EVENT = 'naicNullPtrEvent'
  const EVENT_UNTIL = 'naicNullPtrEventUntil'
  const DIVZERO = 'naicNullPtrDivZero'
  const LEAK_START = 'naicNullPtrLeakStart'
  const LEAK_NEXT = 'naicNullPtrLeakNext'
  const LEAK_LAYER = 'naicNullPtrLeakLayer'

  const LEAK_KEY = $ResourceKey.create($DmgRegistries.DAMAGE_TYPE, $Identifier.parse('naic:memory_leak'))
  const STACK_KEY = $ResourceKey.create($DmgRegistries.DAMAGE_TYPE, $Identifier.parse('naic:stack_overflow'))

  var tickN = 0

  function sendBar(pl, text) {
    try { pl.sendOverlayMessage($Comp.literal(text)) } catch (e0) {}
  }

  function wearing(p) {
    try {
      var on = p.persistentData.getLong(ON_KEY).orElse(0)
      return on > 0 && Date.now() - on <= 2500
    } catch (e0) { return false }
  }

  function setMod(pl, attr, id, amount, op) {
    try {
      var inst = pl.getAttribute(attr)
      if (inst) inst.addOrReplacePermanentModifier(new $AttrMod($Identifier.parse(id), amount, op))
    } catch (e1) {}
  }

  function clearAttrMods(pl) {
    setMod(pl, $Attr.ATTACK_DAMAGE, 'naic:null_ptr_attack', 0.0, $Op.ADD_MULTIPLIED_BASE)
    setMod(pl, $Attr.ATTACK_SPEED, 'naic:null_ptr_speed', 0.0, $Op.ADD_MULTIPLIED_BASE)
    setMod(pl, $Attr.MOVEMENT_SPEED, 'naic:null_ptr_move', 0.0, $Op.ADD_MULTIPLIED_BASE)
    setMod(pl, $Attr.ARMOR, 'naic:null_ptr_armor', 0.0, $Op.ADD_VALUE)
  }

  // 26.1 的 KubeJS 里，伤害来源的“造成者”叫 getActual（旧名 getEntity 兜底）
  function actualOf(src) {
    if (!src) return null
    try { if (typeof src.getActual === 'function') return src.getActual() } catch (e2) {}
    try { if (typeof src.getEntity === 'function') return src.getEntity() } catch (e3) {}
    return null
  }

  function clearBugState(pd) {
    pd.putString(EVENT, '')
    pd.putLong(EVENT_UNTIL, 0)
    pd.putBoolean(DIVZERO, false)
    pd.putLong(LEAK_START, 0)
    pd.putLong(LEAK_NEXT, 0)
    pd.putInt(LEAK_LAYER, 0)
  }

  // 内存泄漏的自爆：4 格内其他生物只受 20 点普通伤害（不再斩杀）；自己受 8 点，自己生命 ≤8 则斩杀自己（stack_overflow 特殊伤害）
  function explode(pl) {
    try {
      var level = pl.level
      var src = pl.damageSources().source(LEAK_KEY)
      var list = level.getEntities(pl, pl.getBoundingBox().inflate(4.0), function (e) {
        return e instanceof $LivingEntity && !(e instanceof $Player) && e.isAlive() && canHarmEntity(pl, e)
      })
      var i
      for (i = 0; i < list.size(); i++) {
        try { list.get(i).hurtServer(level, src, 20.0) } catch (e1) {}
      }
      try { pl.hurtServer(level, pl.damageSources().source(LEAK_KEY), 8.0) } catch (e2) {}
      try {
        if (pl.isAlive() && pl.getHealth() <= 8.0) pl.hurtServer(level, pl.damageSources().source(STACK_KEY), 20000.0)
      } catch (e4) {}
      sendBar(pl, '内存耗尽！')
    } catch (e0) {}
  }

  function tickPlayer(pl) {
    var pd = pl.persistentData
    var now = Date.now()

    var au = pd.getLong(ATTR_UNTIL).orElse(0)
    if (au > 0 && now >= au) {
      pd.putLong(ATTR_UNTIL, 0)
      clearAttrMods(pl)
      sendBar(pl, '§7空指针属性加成已过期，已恢复正常')
    }

    var eu = pd.getLong(EVENT_UNTIL).orElse(0)
    if (eu > 0 && now >= eu) {
      pd.putLong(EVENT_UNTIL, 0)
      pd.putString(EVENT, '')
    }

    var ls = pd.getLong(LEAK_START).orElse(0)
    if (ls > 0) {
      var next = pd.getLong(LEAK_NEXT).orElse(0)
      if (now >= next) {
        var layer = pd.getInt(LEAK_LAYER).orElse(0) + 1
        if (layer >= 3) {
          pd.putLong(LEAK_START, 0)
          pd.putLong(LEAK_NEXT, 0)
          pd.putInt(LEAK_LAYER, 0)
          explode(pl)
        } else {
          pd.putInt(LEAK_LAYER, layer)
          pd.putLong(LEAK_NEXT, next + 2000)
          sendBar(pl, '内存泄漏 ' + layer + '/3')
        }
      }
    }
  }

  ServerEvents.tick(event => {
    tickN = (tickN + 1) % 5
    if (tickN !== 0) return
    var arr = event.server.players
    var isJava = arr.size !== undefined
    var n = isJava ? arr.size() : arr.length
    for (var i = 0; i < n; i++) {
      var pl = isJava ? arr.get(i) : arr[i]
      try { tickPlayer(pl) } catch (e0) {}
    }
  })

  EntityEvents.beforeHurt(event => {
    try {
      var dmg = Number(event.getDamage())

      // 玩家造成伤害：被动「未定义行为」浮动 + 数据溢出 / 空指针
      if (dmg > 0) {
        var attacker = actualOf(event.source)
        if (attacker instanceof $Player && wearing(attacker)) {
          var apd = attacker.persistentData
          var mult = 0.85 + Math.random() * 0.30
          var now = Date.now()
          var eu = apd.getLong(EVENT_UNTIL).orElse(0)
          if (eu > now) {
            var ev = apd.getString(EVENT).orElse('')
            if (ev === 'overflow') mult = mult * 1.5
            else if (ev === 'nullptr') mult = mult * 0.6
          }
          event.setDamage(dmg * mult)
        }
      }

      // 除零错误：下一次受到的伤害 = 0
      var victim = event.entity
      if (victim instanceof $Player) {
        var vpd = victim.persistentData
        if (vpd.getBoolean(DIVZERO).orElse(false)) {
          vpd.putBoolean(DIVZERO, false)
          event.setDamage(0)
          sendBar(victim, '除零错误：这一下伤害被抹成了 0')
        }
      }
    } catch (e9) {}
  })

  PlayerEvents.loggedOut(event => {
    try {
      var pl = event.player
      if (!pl) return
      // 属性骰在 10 分钟到期前跨下线保留；到期、死亡或摘下才清除。
      var pd = pl.persistentData
      pd.putInt('naicNullPtrRecur', 0)
      clearBugState(pd)
    } catch (eOut) {}
  })

  PlayerEvents.respawned(event => {
    try {
      var pl = event.player
      if (!pl) return
      clearAttrMods(pl)
      var pd = pl.persistentData
      pd.putLong(ATTR_UNTIL, 0)
      pd.putInt('naicNullPtrRecur', 0)
      clearBugState(pd)
    } catch (eRes) {}
  })

})()
