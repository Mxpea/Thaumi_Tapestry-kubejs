// naic_tide_mark_loot.js — 潮信：钓鱼额外战利品
// 钓鱼战利品结算时，若佩戴潮信，追加一次「潮信额外表」的 roll。
// 佩戴状态用 curio tick 打的 naicTideMarkOn 时间戳判断（3 秒内有效）。
// 注意：钓鱼战利品上下文里 THIS_ENTITY 是鱼钩（没有 PLAYER 参数），
// 所以用 matchEntityCustom 取鱼钩的持有者，而不是 matchPlayerCustom。
(function () {
  const $Id = Java.loadClass('net.minecraft.resources.Identifier')

  LootJS.modifiers(event => {
    event.addTableModifier('minecraft:gameplay/fishing')
      .addLoot(LootEntry.reference($Id.parse('naic:tide_mark_bonus')))
      .matchEntityCustom(function (e) {
        var owner = null
        try { owner = e.getPlayerOwner() } catch (err) { return false }
        if (!owner) return false
        var on = owner.persistentData.getLong('naicTideMarkOn').orElse(0)
        return on > 0 && Date.now() - on <= 3000
      })
  })
})()
