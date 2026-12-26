// naic_wanman_items.js — 运之具现 · 圆满（终局升级）物品注册
// 独立文件，旧的 双生 / 凝武 完全不动。数值按“主题品少填、凝武强化”的最终版。
(function () {
  const $WDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $WRarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $WComponent = Java.loadClass('net.minecraft.network.chat.Component')
  const $WItemLore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
  const $WArrayList = Java.loadClass('java.util.ArrayList')
  const $WIdentifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $WMutableTier = Java.loadClass('dev.latvian.mods.kubejs.item.MutableToolTier')
  const $WToolMaterials = Java.loadClass('dev.latvian.mods.kubejs.item.ItemToolMaterials')
  const $WShearsItem = Java.loadClass('net.minecraft.world.item.ShearsItem')
  const $WTool = Java.loadClass('net.minecraft.world.item.component.Tool')
  const $WWeapon = Java.loadClass('net.minecraft.world.item.component.Weapon')
  const $WIAM = Java.loadClass('net.minecraft.world.item.component.ItemAttributeModifiers')
  const $WAttrModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $WAttrOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $WAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $WSlotGroup = Java.loadClass('net.minecraft.world.entity.EquipmentSlotGroup')
  const $WToolRule = Java.loadClass('net.minecraft.world.item.component.Tool$Rule')
  const $WBlockTags = Java.loadClass('net.minecraft.tags.BlockTags')
  const $WRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

  function wLoreLine(list, text, color) {
    var c = $WComponent.literal(text)
    if (color !== null) c = c.withColor(color)
    list.add(c)
  }

  function wWeaponAttributes(damage, speed) {
    var b = $WIAM.builder()
    b.add($WAttributes.ATTACK_DAMAGE,
      new $WAttrModifier($WIdentifier.parse('minecraft:base_attack_damage'), damage, $WAttrOperation.ADD_VALUE),
      $WSlotGroup.MAINHAND)
    b.add($WAttributes.ATTACK_SPEED,
      new $WAttrModifier($WIdentifier.parse('minecraft:base_attack_speed'), speed, $WAttrOperation.ADD_VALUE),
      $WSlotGroup.MAINHAND)
    return b.build()
  }

  function wShearsTool() {
    var base = $WShearsItem.createToolProperties()
    return new $WTool(base.rules(), base.defaultMiningSpeed(), 0, base.canDestroyBlocksInCreative())
  }

  function wScytheTool() {
    var base = $WShearsItem.createToolProperties()
    var rules = new $WArrayList()
    var src = base.rules()
    for (var i = 0; i < src.size(); i++) rules.add(src.get(i))
    var hoeBlocks = $WRegistries.acquireBootstrapRegistrationLookup($WRegistries.BLOCK)
      .getOrThrow($WBlockTags.MINEABLE_WITH_HOE)
    rules.add($WToolRule.minesAndDrops(hoeBlocks, 15.0))
    return new $WTool(rules, base.defaultMiningSpeed(), 0, base.canDestroyBlocksInCreative())
  }

  StartupEvents.registry('item', event => {
    var wTier = null
    try { wTier = new $WMutableTier($WToolMaterials.wrap('wood')) } catch (e) { console.warn('[naic][wanman] wrap wood 失败：' + e) }
    if (wTier === null) {
      try { wTier = new $WMutableTier($WToolMaterials.wrap('minecraft:wooden')) } catch (e) { console.warn('[naic][wanman] wrap wooden 失败：' + e) }
    }

    var wColors = {
      lore: 0xb9b3ce, detail: 0xe5e9f2, defense: 0x8abaff, attack: 0xff9c91,
      flight: 0x80e3df, revival: 0xffd678, synergy: 0xd8a9ff
    }
    var wTitle = $WComponent.literal('圆满 · 饰品效果').withColor(wColors.flight)
    function wLore(text) { return $WComponent.literal(text).withColor(wColors.lore) }
    function wDetail(color, label, text) {
      return $WComponent.literal('【' + label + '】').withColor(color)
        .append($WComponent.literal(text).withColor(wColors.detail))
    }

    event.create('naic:yunjuxian_wanman', 'kubecurios:curio')
      .slot('charm')
      .armor(8)
      .armorToughness(6)
      .incomingDamagePercent(-20)
      .hostileDetectionRangePercent(-80)
      .hideAttribute()
      .texture('naic:item/yunjuxian_wanman_icon')
      .component($WDataComponents.RARITY, $WRarity.EPIC)
      .tooltip('被剪下来的日子，被运线重新缠成了一整条。')
      .tooltip(wLore('【运线圆满】白线与夜线同时缠住了她。'))
      .holdTooltip('shift', wTitle,
        wDetail(wColors.defense, '护体', '受伤 -20%，护甲 +8，韧性 +6；敌对察觉 -80%。'),
        wDetail(wColors.flight, '明态', '移速 +15%，20% 免疫伤害；饱食≥16 时每 5 秒回 1 点生命。'),
        wDetail(wColors.revival, '挡灾', '每 120 秒抵挡一次致命伤或半血以上重击，20 tick 无敌，并强制定相为暗态。'),
        wDetail(wColors.attack, '暗态', '攻击 +6，攻速 +10%，增伤 +10%，触及 +2；最大生命 -10%。'),
        wDetail(wColors.attack, '噬取', '吸血 20%+1；处决生命低于 10% 的非 Boss 敌人（Boss 不直接处决）。'),
        wDetail(wColors.synergy, '运视', '50 格内生物描边，明态白、暗态紫（保持原半径，保性能）。'),
        wDetail(wColors.flight, '定相凝武', '按 V：无凝武只召唤当前形态武器；有凝武则翻转明暗、换成另一把并恒久锁定新形态。冷却 30 秒。'),
        wDetail(wColors.attack, '凝武 · 巨剪', '35 普通 + 20 魔法，攻速 2.0；命中叠「裁痕」：每层 -8% 护甲 / +4% 受伤（最多 5 层，满层再 -1 护甲），满 5 层 -40% 护甲。'),
        wDetail(wColors.attack, '凝武 · 镰刀', '暗态下 35+6=41 普通 + 12 虚空，攻速 3.5；横扫 3.0 格 / 45% / 0.4 秒；招架 0.3 / 0.8 秒，CD 1.3 秒。'),
        wDetail(wColors.synergy, '巨剪辅助', '举盾 ±120°（移速 0.4×）；完全格挡给攻击者挂 2 层裁痕；击杀带 ≥3 层裁痕目标为 8 格内友方回 2 血。'))
      .fatalDamagePriority(30)
      .fatalDamageCooldown(2400)
      .script('naic:yunjuxian_wanman')
      .activeSkillCooldown(600)
      .onUnequip(ctx => {
        try { if (ctx.entity()) ctx.entity().persistentData.naicWanmanReset = true } catch (e) {}
      })

    // —— 圆满凝武：巨剪「缀」/ 镰刀「收讫」 ——
    var wJianLore = new $WArrayList()
    wLoreLine(wJianLore, '— 巨剪「缀」·圆满 —', 0xFFAA00)
    wLoreLine(wJianLore, '明态凝出的运线，只裁不杀。', null)
    wLoreLine(wJianLore, '普通 35 + 魔法 20，攻速 2.0', null)
    wLoreLine(wJianLore, '裁痕：护甲 -8%/层（最多 5 层 -40%）再 -1 点；受伤 +4%/层；举盾 ±120°', null)
    wLoreLine(wJianLore, '按 V 定相凝武 / 换形态并换武器', 0xAAAAAA)

    var wJian = event.create('naic:jujian_wanman', 'shears')
      .speedBaseline(15.0)
      .tag('minecraft:swords')
      .parentModel('naic:item/jujian_wanman_model')
      .maxStackSize(1)
      .rarity($WRarity.EPIC)
      .component($WDataComponents.LORE, new $WItemLore(wJianLore))

    try { wJian.component($WDataComponents.WEAPON, new $WWeapon(1, 0.0)) } catch (e) { console.warn('[naic][wanman] 巨剪 WEAPON 失败：' + e) }
    try { wJian.component($WDataComponents.ATTRIBUTE_MODIFIERS, wWeaponAttributes(34.0, -2.0)) } catch (e) { console.warn('[naic][wanman] 巨剪属性失败：' + e) }
    try { wJian.component($WDataComponents.TOOL, wShearsTool()) } catch (e) {}

    var wLianLore = new $WArrayList()
    wLoreLine(wLianLore, '— 镰刀「收讫」·圆满 —', 0xAA0000)
    wLoreLine(wLianLore, '暗态凝出的运线，只收不裁。', null)
    wLoreLine(wLianLore, '35 普通（暗态 +6 = 41）+ 12 虚空，攻速 3.5', null)
    wLoreLine(wLianLore, '命中横扫周围 3.0 格内的其他生物（45%，0.4 秒冷却）', null)
    wLoreLine(wLianLore, '按 V 定相凝武 / 换形态并换武器', 0xAAAAAA)

    var wLian = event.create('naic:shouqi_wanman', 'sword')
      .tier(wTier)
      .attackDamageBaseline(34)
      .speedBaseline(-0.5)
      .parentModel('naic:item/shouqi_wanman_model')
      .maxStackSize(1)
      .rarity($WRarity.EPIC)
      .component($WDataComponents.LORE, new $WItemLore(wLianLore))

    try { wLian.component($WDataComponents.ATTRIBUTE_MODIFIERS, wWeaponAttributes(34.0, -0.5)) } catch (e) { console.warn('[naic][wanman] 镰刀属性失败：' + e) }
    try { wLian.component($WDataComponents.TOOL, wScytheTool()) } catch (e) { console.warn('[naic][wanman] 镰刀工具失败：' + e) }

    console.info('[naic][wanman] 运之具现 · 圆满 注册完成：naic:yunjuxian_wanman / naic:jujian_wanman / naic:shouqi_wanman')
  })
})()
