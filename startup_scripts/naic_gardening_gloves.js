// naic_gardening_gloves.js — 园艺护手（naic 命名空间，手部槽）
// 被动：破坏神秘花时额外掉同色花瓣（server_scripts/naic_gardening_gloves_petal.js）
// 主动（V）：对准草/泥土 -> 撒花肥；对准作物/树苗 -> 骨粉催熟；物品优先，没有则扣 300 魔力
// 效果：用带对应物品栈的 UseOnContext 调用原版骨粉 / 植物魔法花肥的 useOn；确认生效后才扣费，不改玩家主手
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

  var $FTBChunksAPI = null
  var $FTBProtection = null
  var ftbWarned = false
  try {
    $FTBChunksAPI = Java.loadClass('dev.ftb.mods.ftbchunks.api.FTBChunksAPI')
    $FTBProtection = Java.loadClass('dev.ftb.mods.ftbchunks.api.Protection')
  } catch (eFtbLoad) {
    console.warn('[naic-gloves] 未加载 FTB Chunks API，仅使用原版 mayInteract 校验: ' + eFtbLoad)
  }

  const ID = 'naic:gardening_gloves'
  const SKILL = 'naic:gardening_gloves_skill'
  const ON_KEY = 'naicGlovesOn'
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

  function hasItem(pl, id) {
    try {
      var inv = pl.getInventory()
      for (var k = 0; k < inv.getContainerSize(); k++) {
        var st = inv.getItem(k)
        if (!st.isEmpty() && itemIdOf(st) === id) return true
      }
    } catch (e1) {}
    return false
  }

  // 只看「够不够付」，不实际扣魔力
  function canPayMana(pl) {
    try {
      return $ManaItemHandler.instance().requestManaExact(Item.of(ID), pl, MANA_COST, false) === true
    } catch (e2) { return false }
  }

  // UseOnContext 的五参构造器是 protected，经 java.lang.reflect.Constructor 取得并 setAccessible
  var $UseOnCtor = null
  function getUseOnCtor() {
    if ($UseOnCtor) return $UseOnCtor
    try {
      var C = Java.loadClass('java.lang.Class').forName('net.minecraft.world.item.context.UseOnContext')
      var cs = C.getDeclaredConstructors()
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].getParameterCount() === 5) {
          cs[i].setAccessible(true)
          $UseOnCtor = cs[i]
          break
        }
      }
      if (!$UseOnCtor) console.warn('[naic-gloves] 找不到 UseOnContext 的五参构造器')
    } catch (e3) { console.warn('[naic-gloves] 反射 UseOnContext 构造器失败: ' + e3) }
    return $UseOnCtor
  }

  function makeUseOnContext(pl, stack, hit) {
    try {
      var ctor = getUseOnCtor()
      if (ctor) return ctor.newInstance(pl.level, pl, $InteractionHand.MAIN_HAND, stack, hit)
    } catch (e4) {
      console.warn('[naic-gloves] 构造 UseOnContext 失败: ' + e4)
    }
    return null
  }

  // 校验原版交互权限与 FTB Chunks 领地保护；异常时默认拒绝（fail-closed）
  function canUseAt(pl, pos) {
    try {
      if (pl.level.mayInteract && !pl.level.mayInteract(pl, pos)) return false
    } catch (eMay) {}
    if ($FTBChunksAPI && $FTBProtection) {
      try {
        var api = $FTBChunksAPI.api()
        if (api && api.isManagerLoaded()) {
          var mgr = api.getManager()
          if (mgr) {
            if (mgr.shouldPreventInteraction(pl, $InteractionHand.MAIN_HAND, pos, $FTBProtection.INTERACT_BLOCK, null)) return false
            if (mgr.shouldPreventInteraction(pl, $InteractionHand.MAIN_HAND, pos, $FTBProtection.EDIT_BLOCK, null)) return false
          }
        }
      } catch (eFtb) {
        if (!ftbWarned) { ftbWarned = true; console.warn('[naic-gloves] FTB Chunks 权限校验异常，已拒绝使用: ' + eFtb) }
        return false
      }
    }
    return true
  }

  // 检查目标格以及周围半径涉及的所有区块，防止在领地边缘撒花肥/骨粉波及邻近已认领区块
  function canUseArea(pl, pos, radius) {
    if (!canUseAt(pl, pos)) return false
    var seen = {}
    seen[(pos.getX() >> 4) + ',' + (pos.getZ() >> 4)] = true
    var offsets = [
      [-radius, -radius],
      [-radius, radius],
      [radius, -radius],
      [radius, radius]
    ]
    var i
    var sample
    var ck
    for (i = 0; i < offsets.length; i++) {
      sample = pos.offset(offsets[i][0], 0, offsets[i][1])
      ck = (sample.getX() >> 4) + ',' + (sample.getZ() >> 4)
      if (seen[ck]) continue
      seen[ck] = true
      if (!canUseAt(pl, sample)) return false
    }
    return true
  }

  // 对目标方块施加一次骨粉/花肥：先校验领地权限与是否付得起；useOn 返回 consumesAction 才算生效，生效后才扣
  function useItemOn(pl, itemId, hit) {
    if (!canUseArea(pl, hit.getBlockPos(), 3)) return
    var payItem = hasItem(pl, itemId)
    if (!payItem && !canPayMana(pl)) return
    var stack = Item.of(itemId)           // 给 useOn 用的独立物品栈，不动玩家背包
    var useCtx = makeUseOnContext(pl, stack, hit)
    if (!useCtx) return
    var res = null
    try {
      res = stack.getItem().useOn(useCtx)
    } catch (e4) {
      console.warn('[naic-gloves] 使用 ' + itemId + ' 失败: ' + e4)
      return
    }
    if (!res || !res.consumesAction()) return   // 成熟作物 / 无效目标：不扣
    if (payItem) {
      if (!takeItem(pl, itemId)) payMana(pl)
    } else {
      payMana(pl)
    }
  }

  CurioScripts.define(SKILL, {
    onTick(ctx) {
      try {
        var p = ctx.entity()
        if (p) p.persistentData.putLong(ON_KEY, Date.now())
      } catch (e0) {}
    },
    onActivate(ctx) {
      var pl = ctx.entity()
      if (!pl) return
      var level = pl.level
      try { if (level.isClientSide && level.isClientSide()) return } catch (eSide) {}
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
        useItemOn(pl, 'botania:fertilizer', hit)
      } else if (isCrop) {
        // 其余可骨粉方块（作物/树苗等）才走骨粉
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
        .append($Comp.literal('破坏自然生成的神秘花时，额外掉落同色花瓣。自己亲手种下的不算。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【主动·V】').withColor(0x8fd06a)
        .append($Comp.literal('对准作物/树苗：骨粉催熟；对准草/泥土：撒花肥。物品优先，没有则扣 300 魔力；未生效不扣。').withColor(0xe5e9f2)))
      .activeSkillCooldown(20)
      .onEquip(ctx => {
        try {
          var p = ctx.entity()
          if (p) p.persistentData.putLong(ON_KEY, Date.now())
        } catch (eEq) {}
      })
      .onUnequip(ctx => {
        try {
          var p = ctx.entity()
          if (p) p.persistentData.putLong(ON_KEY, 0)
        } catch (eUn) {}
      })
      .script(SKILL)
  })

  console.info('[naic] 园艺护手注册完成：naic:gardening_gloves')
})()
