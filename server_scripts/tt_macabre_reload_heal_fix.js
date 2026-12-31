// 秘术织锦 — 修复骇怖（macabre-0.9.2）区块重载导致深坑/灵界生物及 Boss 无条件回满血 Bug
// 根因：com.curseforge.macabrefix.MacabreDifficulty.onEntityJoin（NORMAL 优先级）在
//       loadedFromDisk() === true 时仍会调用 buff() → mob.setHealth(mob.getMaxHealth())。
// 方案：以 HIGH + LOW 一对 EntityJoinLevelEvent 夹住 NORMAL：
// - 仅对服务端 macabre:the_pit / macabre:limbo 中从存档加载（loadedFromDisk() === true）的存活 Mob 介入
// - HIGH 阶段暂存真实血量；LOW 阶段若血量被抬高则还原为 Math.min(savedHp, maxHp)
// - 首次自然/召唤生成的实体（loadedFromDisk() === false）完全不受影响
(function () {
  var TARGET_DIMS = {
    'macabre:the_pit': true,
    'macabre:limbo': true
  }

  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $EntityJoinLevelEvent = Java.loadClass('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent')
  var $ServerStoppingEvent = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
  var $Mob = Java.loadClass('net.minecraft.world.entity.Mob')

  var savedHpByUuid = {}

  function dimIdOf(lvl) {
    if (lvl == null) return ''
    try { return String(lvl.dimension().identifier()) } catch (e) {}
    try { return String(lvl.dimension()) } catch (e2) {}
    return ''
  }

  function uuidOf(entity) {
    if (entity == null) return ''
    try {
      if (typeof entity.getStringUuid === 'function') return String(entity.getStringUuid())
    } catch (e) {}
    try {
      if (typeof entity.getUuid === 'function') return String(entity.getUuid())
    } catch (e2) {}
    try {
      if (typeof entity.getStringUUID === 'function') return String(entity.getStringUUID())
    } catch (e3) {}
    try {
      if (typeof entity.getUUID === 'function') return String(entity.getUUID())
    } catch (e4) {}
    return ''
  }

  NativeEvents.onEvent($EventPriority.HIGH, $EntityJoinLevelEvent, function (event) {
    var lvl = event.getLevel()
    if (lvl == null) return
    try { if (lvl.isClientSide()) return } catch (e) { return }
    if (TARGET_DIMS[dimIdOf(lvl)] !== true) return
    if (!Boolean(event.loadedFromDisk())) return

    var entity = event.getEntity()
    if (!(entity instanceof $Mob)) return
    try { if (!entity.isAlive()) return } catch (e2) { return }

    var hp = 0
    try { hp = Number(entity.getHealth()) } catch (e3) { return }
    if (!(hp > 0)) return

    var uid = uuidOf(entity)
    if (!uid) return
    savedHpByUuid[uid] = hp
  })

  NativeEvents.onEvent($EventPriority.LOW, $EntityJoinLevelEvent, function (event) {
    var entity = event.getEntity()
    var uid = uuidOf(entity)
    if (!uid || savedHpByUuid[uid] === undefined) return

    var savedHp = savedHpByUuid[uid]
    delete savedHpByUuid[uid]

    if (!(entity instanceof $Mob)) return
    try { if (!entity.isAlive()) return } catch (e) { return }

    var curHp = 0
    var maxHp = 0
    try {
      curHp = Number(entity.getHealth())
      maxHp = Number(entity.getMaxHealth())
    } catch (e2) { return }

    if (curHp > savedHp && maxHp > 0) {
      try {
        entity.setHealth(Math.min(savedHp, maxHp))
      } catch (e3) {}
    }
  })

  NativeEvents.onEvent($ServerStoppingEvent, function () {
    savedHpByUuid = {}
  })
})()
