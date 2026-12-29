// 盗铃者之戒 — 击杀时 20% 翻倍掉落；背刺击杀必定翻倍（二者互斥）。
// 死亡掉落事件早于伤害后回调，所以这里不依赖 onHit 打标记，
// 而是直接读取本次击杀的伤害来源，检查攻击者的实际 Curios 装备。
(function () {
  const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
  const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const $CuriosCapability = Java.loadClass('top.theillusivec4.curios.api.CuriosCapability')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const BOSS_TAG = $TagKey.create($Registries.ENTITY_TYPE, $Identifier.parse('c:bosses'))
  const ringId = 'thiefbell:thief_bell_ring'
  var DROP_DOUBLE_BLACKLIST = {
    'the_deep_void:mimic': true // 深暗虚空拟态会复制玩家装备，禁止背刺翻倍掉落防刷物品
  }

  function isDropDoubleBlocked(entity) {
    try {
      var et = typeof entity.getEntityType === 'function' ? entity.getEntityType() : entity.getType()
      var key = et != null ? $BuiltInRegistries.ENTITY_TYPE.getKey(et) : null
      return key != null && DROP_DOUBLE_BLACKLIST[key.toString()] === true
    } catch (error) { }
    return false
  }

  // Boss 判定：与盗铃者之戒主脚本保持一致（maxHealth > 101 或 #c:bosses 实体类型标签）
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

  // 直接查询攻击者的 Curios 背包，确认 ring 功能格里确实戴着本戒指。
  // 这样不会把其他戒指或外观栏里的同款误判成已装备。
  function hasThiefBell(entity) {
    const inventory = entity.getCapability($CuriosCapability.INVENTORY)
    if (inventory == null) return false
    const ring = inventory.getCurios().get('ring')
    if (ring == null) return false

    // 遍历 ring 槽的所有格子，只认可“已启用”的功能格
    const stacks = ring.getStacks()
    for (let index = 0; index < stacks.getSlots(); index++) {
      if (inventory.isSlotActive('ring', index) && CuriosUtils.itemId(stacks.getStackInSlot(index)) === ringId) {
        return true
      }
    }
    return false
  }

  // 判断攻击者是否位于目标背后 120° 扇区内（只比较水平朝向）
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

  // 死亡掉落生成时触发：普通击杀 20% 翻倍；背刺击杀 100% 翻倍。
  EntityEvents.drops(event => {
    const victim = event.getEntity()
    // 攻击玩家、Boss 或拟态（会复制玩家装备）不产生额外掉落
    if (victim instanceof $Player || isBoss(victim) || isDropDoubleBlocked(victim)) return
    const source = event.getSource()
    if (!source) return
    const attacker = source.getActual()
    // 排除自杀、非生物来源和未佩戴戒指。
    if (!(attacker instanceof $LivingEntity) || attacker.getUuid().equals(victim.getUuid()) ||
        !hasThiefBell(attacker)) return

    // 背刺必定翻倍，取代普通击杀的 20% 概率，不会叠成四倍。
    if (!isBehind(attacker, victim) && Math.random() >= 0.2) return

    // 先读取原始掉落数量，逐份复制并追加，避免边遍历边修改列表
    const drops = event.getDrops()
    const count = drops.size()
    for (let index = 0; index < count; index++) {
      event.addDrop(drops.get(index).getItem().copy())
    }
  })
})()
