// naic_gardening_gloves.js — 园艺护手（naic 命名空间，手部槽）
// 被动：破坏神秘花时额外掉同色花瓣（server_scripts/naic_gardening_gloves_petal.js）
// 主动（V）：对准草/泥土 -> 撒花肥；对准作物/树苗 -> 骨粉催熟；物品优先，没有则扣 300 魔力
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
  const $ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
  const $ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
  const $HitResultType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
  const $BoneMealItem = Java.loadClass('net.minecraft.world.item.BoneMealItem')
  const $BonemealableBlock = Java.loadClass('net.minecraft.world.level.block.BonemealableBlock')
  const $SoilHelper = Java.loadClass('velrondevs.botania.common.helper.SoilHelper')
  const $ManaItemHandler = Java.loadClass('velrondevs.botania.api.mana.ManaItemHandler')
  const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')

  const ID = 'naic:gardening_gloves'
  const SKILL = 'naic:gardening_gloves_skill'
  const MANA_COST = 300
  const RANGE = 5.0
  const COLORS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
    'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black']

  // 16 色神秘花方块
  var FLOWERS = {}
  var ci
  for (ci = 0; ci < COLORS.length; ci++) {
    try {
      var fb = $BuiltInRegistries.BLOCK.getValue($Identifier.parse('botania:' + COLORS[ci] + '_mystical_flower'))
      if (fb) FLOWERS[COLORS[ci]] = fb
    } catch (eB) {}
  }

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

  function growBoneMeal(level, pos, dir) {
    try {
      var stack = Item.of('minecraft:bone_meal')
      if ($BoneMealItem.growCrop(stack, level, pos)) return true
      if ($BoneMealItem.growWaterPlant(stack, level, pos, dir)) return true
    } catch (e3) {}
    return false
  }

  // 简化版花肥：以目标为中心 7x5x7 找「上方是空气、下方是土」的位置，随机放 5~7 朵随机颜色神秘花
  function growFlowers(level, center) {
    var list = []
    var dx, dy, dz
    for (dx = -3; dx <= 3; dx++) {
      for (dy = -2; dy <= 2; dy++) {
        for (dz = -3; dz <= 3; dz++) {
          var p = new $BlockPos(center.getX() + dx, center.getY() + dy, center.getZ() + dz)
          if (!level.isEmptyBlock(p)) continue
          try {
            if (!$SoilHelper.isDirtLike(level.getBlockState(p.below()))) continue
          } catch (e4) { continue }
          list.push(p)
        }
      }
    }
    if (list.length === 0) return false
    var n = 5 + Math.floor(Math.random() * 3)
    var placed = 0
    for (var t = 0; t < n && list.length > 0; t++) {
      var idx = Math.floor(Math.random() * list.length)
      var pos = list[idx]
      list.splice(idx, 1)
      if (!level.isEmptyBlock(pos)) continue
      try {
        if (!$SoilHelper.isDirtLike(level.getBlockState(pos.below()))) continue
      } catch (e5) { continue }
      var color = COLORS[Math.floor(Math.random() * COLORS.length)]
      var blk = FLOWERS[color]
      if (!blk) continue
      level.setBlockAndUpdate(pos, blk.defaultBlockState())
      placed++
    }
    return placed > 0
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

      if (isCrop) {
        // 骨粉优先，没物品扣魔力
        if (!takeItem(pl, 'minecraft:bone_meal') && !payMana(pl)) return
        growBoneMeal(level, pos, hit.getDirection())
      } else if (isSoil) {
        // 花肥优先，没物品扣魔力
        if (!takeItem(pl, 'botania:fertilizer') && !payMana(pl)) return
        growFlowers(level, pos)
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
