// naic_gardening_gloves.js — 园艺护手（naic 命名空间，手部槽）
// 被动：破坏神秘花时额外掉同色花瓣（server_scripts/naic_gardening_gloves_petal.js）
// 主动（V）：对准草/泥土 -> 撒花肥；对准作物/树苗 -> 骨粉催熟；物品优先，没有则扣 300 魔力
// 效果直接调用原版骨粉 / 植物魔法花肥物品的 useOn，避免手写效果与本体不一致
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  const $ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  const $ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  const $HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  const $BonemealableBlock = Java.loadClass('net.minecraft.world.level.block.BonemealableBlock')
  const $SoilHelper = Java.loadClass('velrondevs.botania.common.helper.SoilHelper')
  const $ManaItemHandler = Java.loadClass('velrondevs.botania.api.mana.ManaItemHandler')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $InteractionHand = Java.loadClass('net.minecraft.world.InteractionHand')
  const $UseOnContext = Java.loadClass('net.minecraft.world.item.context.UseOnContext')

  const ID = 'naic:gardening_gloves'
  const SKILL = 'naic:gardening_gloves_skill'
  const MANA_COST = 300
  const RANGE = 5.0

  function itemIdOf(stack) {
    try { return String($BuiltInRegistries.ITEM.getKey(stack.getItem())) } catch (e0) { return '' }
  }

  function takeItem(pl, id) {
    try {
      var inv = pl.getInventory()
      for (var k = 0; k < inv.getContainerSize(); k++) {
        var st = inv.getItem(k)
        if (st.isEmpty()) continue
        if (itemIdOf(st) !== id) continue
        st.shrink(1)
        return true
      }
    } catch (e1) {}
    return false
  }

  function payMana(pl) {
    try {
      return $ManaItemHandler.instance().requestManaExact(Item.of(ID), pl, MANA_COST, true) === true
    } catch (e2) { return false }
  }

  // 借用主手模拟一次「手持该物品右键目标方块」，用完立刻把手上的东西换回
  function useItemOn(pl, itemId, hit) {
    var saved = null
    try { saved = pl.getMainHandItem().copy() } catch (e3) { return }
    try {
      pl.setItemInHand($InteractionHand.MAIN_HAND, Item.of(itemId))
      var useCtx = new $UseOnContext(pl, $InteractionHand.MAIN_HAND, hit)
      pl.getMainHandItem().getItem().useOn(useCtx)
    } catch (e4) {
      console.warn('[naic-gloves] 使用 ' + itemId + ' 失败: ' + e4)
    }
    try { pl.setItemInHand($InteractionHand.MAIN_HAND, saved) } catch (e5) {}
  }

  CurioScripts.define(SKILL, {
    onActivate(ctx) {
      var pl = ctx.entity()
      if (!pl) return
      var level = pl.level
      var start = pl.getEyePosition()
      var look = pl.getLookAngle().normalize()
      var end = start.add(look.scale(RANGE))
      var hit = level.clip(new $ClipContext(start, end, $ClipBlock.COLLIDER, $ClipFluid.NONE, pl))
      if (!hit || hit.getType() === $HitResultType.MISS) return
      var pos = hit.getBlockPos()
      var state = level.getBlockState(pos)

      var isCrop = false
      try { isCrop = state.getBlock() instanceof $BonemealableBlock } catch (e6) { isCrop = false }
      var isSoil = false
      try { isSoil = $SoilHelper.isDirtLike(state) } catch (e7) { isSoil = false }

      if (isSoil) {
        // 草/泥土（包括会骨粉长草的草方块）优先走花肥
        if (!takeItem(pl, 'botania:fertilizer') && !payMana(pl)) return
        useItemOn(pl, 'botania:fertilizer', hit)
      } else if (isCrop) {
        // 其余可骨粉方块（作物/树苗等）才走骨粉
        if (!takeItem(pl, 'minecraft:bone_meal') && !payMana(pl)) return
        useItemOn(pl, 'minecraft:bone_meal', hit)
      }
    }
  })

  StartupEvents.registry('item', event => {
    event.create(ID, 'kubecurios:curio')
      .slot('hands')
      .armor(2)
      .displayName('园艺护手')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/gardening_gloves')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip($Comp.literal('【被动】').withColor(0x8fd06a)
        .append($Comp.literal('破坏神秘花时，额外掉落同色花瓣。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【主动·V】').withColor(0x8fd06a)
        .append($Comp.literal('对准作物/树苗：骨粉催熟；对准草/泥土：撒花肥。物品优先，没有则扣 300 魔力。').withColor(0xe5e9f2)))
      .activeSkillCooldown(20)
      .script(SKILL)
  })

  console.info('[naic] 园艺护手注册完成：naic:gardening_gloves')
})()
