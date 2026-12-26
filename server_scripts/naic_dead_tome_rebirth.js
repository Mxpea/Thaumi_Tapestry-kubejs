// naic_dead_tome_rebirth.js — 死灵知识手册（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 死灵手册：真死之后的“重生”——复活事件里清伤痕、回满血、补饱食度
(function () {
  const $Id = Java.loadClass('net.minecraft.resources.Identifier')
  const $Func = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $CuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
  const $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const SCAR_ID = $Id.parse('naic:dead_tome_scar')
  const TOME_ID = $Id.parse('naic:dead_tome')

  function wearingTome(p) {
    try {
      var inv = $CuriosApi.getCuriosInventory(p)
      if (inv.isEmpty()) return false
      var item = $Registries.ITEM.getValue(TOME_ID)
      return item != null && inv.get().isEquipped(item)
    } catch (e) {
      return false
    }
  }

  // 只有「死亡清冷却」设计的两件参与：双生挡灾、手册假死。
  // 卡住的表死亡**不**重置冷却（它只作废债务与借来的时间），所以不在这里清。
  const OUR_ITEMS = ['naic:yunjuxian', 'naic:yunjuxian_wanman', 'naic:dead_tome']
  const FCD_KEY = 'kubecurios:fatal_damage_cooldowns'

  // 1.3.7 起有官方接口；1.3.6 没有，退回直接清 PlayerPersisted 里的键
  var $Utils = null
  try { $Utils = Java.loadClass('com.aurelith.kubecurios.MyCuriosUtils') } catch (e) {}

  function resetOne(p, id) {
    if ($Utils) {
      try { if ($Utils.resetFatalDamageCooldown(p, id)) return } catch (e1) {}
    }
    try {
      var data = p.getPersistentData()
      var store = data.getCompoundOrEmpty('PlayerPersisted')
      var cds = store.getCompoundOrEmpty(FCD_KEY)
      if (cds.isEmpty()) return
      if (!cds.contains(id)) return
      cds.putLong(id, 0)
      store.put(FCD_KEY, cds)
      data.put('PlayerPersisted', store)
    } catch (e2) {}
  }

  function clearFatalCooldowns(p) {
    for (var i = 0; i < OUR_ITEMS.length; i++) resetOne(p, OUR_ITEMS[i])
  }
  PlayerEvents.respawned(event => {
    const p = event.player
    if (!p) return
    // 死亡就要重置假死冷却——不管这次有没有扣最大生命。
    // 之前只看「有没有伤痕」，导致只扣饱和/饱食度的假死之后真死，冷却不会清零。
    clearFatalCooldowns(p)
    var hadScar = false
    try {
      var m0 = p.getAttribute($Attr.MAX_HEALTH).getModifier(SCAR_ID)
      hadScar = !!m0 && m0.amount() < 0
    } catch (e0) {}
    p.persistentData.putBoolean('naicTomeDied', true)
    if (!hadScar) return
    var wearer = wearingTome(p)
    try {
      // 清伤痕（最大生命归还）
      p.getAttribute($Attr.MAX_HEALTH).addOrUpdateTransientModifier(
        new $Func(SCAR_ID, 0, $Op.ADD_VALUE))
      p.setHealth(p.getMaxHealth())
      p.getFoodData().setFoodLevel(20)
      // 通知饰品脚本：假死与冷却清零
      p.persistentData.putBoolean('naicTomeDied', true)
      if (wearer) {
        p.tell('重生完成，账还清了')
      }
      console.info('[naic_tome] 真死重生：伤痕清零、回满血、冷却将清零（佩戴=' + wearer + '）')
    } catch (e) {
      console.warn('[naic_tome] 重生处理失败：' + e)
    }
  })
})()

})()

