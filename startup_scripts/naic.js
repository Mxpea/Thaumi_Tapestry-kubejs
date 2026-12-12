// naic.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 饰品注册
// 目标：Minecraft 26.1.2 / NeoForge 26.1.2.130 / KubeCurios 1.2.0 / KubeJS 8.0.8
// 槽位：Curios 内置护符槽 charm（标签验证器，需在 naic_tags.js 里加入 curios:charm）
// 稀有度：EPIC，名称显示为紫色（等同附魔金苹果）
// 注意：描述逐行显式构造，不依赖循环/嵌套数组（Rhino 下会出现重复取第一个元素的问题）。

const $RegDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const $RegRarity = Java.loadClass('net.minecraft.world.item.Rarity')
const $RegComponent = Java.loadClass('net.minecraft.network.chat.Component')
const $RegItemLore = Java.loadClass('net.minecraft.world.item.component.ItemLore')
const $RegArrayList = Java.loadClass('java.util.ArrayList')
const $RegIdentifier = Java.loadClass('net.minecraft.resources.Identifier')
const $RegMutableTier = Java.loadClass('dev.latvian.mods.kubejs.item.MutableToolTier')
const $RegToolMaterials = Java.loadClass('dev.latvian.mods.kubejs.item.ItemToolMaterials')
const $RegShearsItem = Java.loadClass('net.minecraft.world.item.ShearsItem')
const $RegTool = Java.loadClass('net.minecraft.world.item.component.Tool')
const $RegWeapon = Java.loadClass('net.minecraft.world.item.component.Weapon')
const $RegInteraction = Java.loadClass('net.minecraft.world.InteractionResult')
const $RegIAM = Java.loadClass('net.minecraft.world.item.component.ItemAttributeModifiers')
const $RegAttrModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $RegAttrOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const $RegAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const $RegSlotGroup = Java.loadClass('net.minecraft.world.entity.EquipmentSlotGroup')
const $RegToolRule = Java.loadClass('net.minecraft.world.item.component.Tool$Rule')
const $RegBlockTags = Java.loadClass('net.minecraft.tags.BlockTags')
const $RegRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

const C_GRAY = 0xAAAAAA
const C_GOLD = 0xFFAA00
const C_DARK_RED = 0xAA0000

function loreLine(list, text, color) {
  var c = $RegComponent.literal(text)
  if (color !== null) c = c.withColor(color)
  list.add(c)
}

// 镰刀的挖掘：剪刀那套规则（蜘蛛网/树叶/羊毛/藤蔓）再加锄头那档（干草捆、苔藓、树苗那批），
// 速度统一 15，damagePerBlock 0 不掉耐久。
function naicScytheTool() {
  var base = $RegShearsItem.createToolProperties()
  var rules = new $RegArrayList()
  var src = base.rules()
  for (var i = 0; i < src.size(); i++) rules.add(src.get(i))
  var hoeBlocks = $RegRegistries.acquireBootstrapRegistrationLookup($RegRegistries.BLOCK)
    .getOrThrow($RegBlockTags.MINEABLE_WITH_HOE)
  rules.add($RegToolRule.minesAndDrops(hoeBlocks, 15.0))
  return new $RegTool(rules, base.defaultMiningSpeed(), 0, base.canDestroyBlocksInCreative())
}

// 剑类的攻击属性组件。
// KubeJS 8 的 SwordItemBuilder 只把 createToolAttributes 的结果塞进自己的字段，
// 从没调 properties.attributes(...)，所以剑类型注册出来的物品其实没有 attack_damage / attack_speed
// 这两个修饰符（提示里那两行也因此不显示）。这里在注册期自己补上。
// damage / speed 就是原本想写的攻击力与攻速偏移（木材质加成 0，所以 = attackDamageBaseline）。
function naicWeaponAttributes(damage, speed) {
  var b = $RegIAM.builder()
  b.add($RegAttributes.ATTACK_DAMAGE,
    new $RegAttrModifier($RegIdentifier.parse('minecraft:base_attack_damage'), damage, $RegAttrOperation.ADD_VALUE),
    $RegSlotGroup.MAINHAND)
  b.add($RegAttributes.ATTACK_SPEED,
    new $RegAttrModifier($RegIdentifier.parse('minecraft:base_attack_speed'), speed, $RegAttrOperation.ADD_VALUE),
    $RegSlotGroup.MAINHAND)
  return b.build()
}

// 巨剪的挖掘手感：照原版剪刀的工具组件现造一份，不在注册期去读别的物品的组件
//（Items.SHEARS.components() 那时还取不到）。damagePerBlock 设 0，凝武不因挖方块掉耐久。
function naicShearsTool() {
  var base = $RegShearsItem.createToolProperties()
  return new $RegTool(base.rules(), base.defaultMiningSpeed(), 0, base.canDestroyBlocksInCreative())
}

StartupEvents.registry('item', event => {
  // 工具材质：拿木头那档（攻击加成 0），伤害完全由 attackDamageBaseline 决定
  var naicTier = null
  try { naicTier = new $RegMutableTier($RegToolMaterials.wrap('wood')) } catch (e) { console.warn('[naic] wrap wood 失败：' + e) }
  if (naicTier === null) {
    try { naicTier = new $RegMutableTier($RegToolMaterials.wrap('minecraft:wooden')) } catch (e) { console.warn('[naic] wrap wooden 失败：' + e) }
  }
  // 提示按 prismwing 的写法：调色板 + lore()/detail() 两个小工具，
  // 常驻只放获取方式与剧情，数值全部收进按住 Shift 展开的「饰品效果」页。
  var naicColors = {
    lore: 0xb9b3ce,
    detail: 0xe5e9f2,
    defense: 0x8abaff,
    attack: 0xff9c91,
    flight: 0x80e3df,
    revival: 0xffd678,
    synergy: 0xd8a9ff
  }
  var naicTitle = $RegComponent.literal('饰品效果').withColor(naicColors.flight)

  function naicLore(text) {
    return $RegComponent.literal(text).withColor(naicColors.lore)
  }

  function naicDetail(color, label, text) {
    return $RegComponent.literal('【' + label + '】').withColor(color)
      .append($RegComponent.literal(text).withColor(naicColors.detail))
  }

  var charmBuilder = event.create('naic:yunjuxian', 'kubecurios:curio')
    .slot('charm')
    .armor(5)
    .armorToughness(5)
    .incomingDamagePercent(-25)
    .hostileDetectionRangePercent(-75)
    .hideAttribute()
    .texture('naic:item/yunjuxian')
    .component($RegDataComponents.RARITY, $RegRarity.EPIC)
    .tooltip('在注魔祭坛上，以生命与死亡源质铸成。')
    .tooltip(naicLore('【运线残余】取自一只被洗白的黑猫，未经炼金固定。'))
    .tooltip(naicLore('佩戴期间，佩戴者会真的经历她的一天：白昼缓慢，入夜翻面，日复一日。'))
    .tooltip(naicLore('那段日子被剪了下来，循环播放。'))
    .holdTooltip('shift', naicTitle,
      naicDetail(naicColors.defense, '护体', '受伤 -25%，护甲 +5，韧性 +5。'),
      naicDetail(naicColors.flight, '明态', '移速 +10%，25% 免疫伤害，自然回复 ×2。'),
      naicDetail(naicColors.revival, '挡灾', '每 120 秒抵挡一次致命伤害或半血以上的重击，并锁定暗态 60 秒。'),
      naicDetail(naicColors.attack, '暗态', '攻击 +5，攻速 +10%，增伤 5%，触及 +2。'),
      naicDetail(naicColors.attack, '噬取', '吸血 25%+1；处决生命低于 10% 的目标（boss 5%）。'),
      naicDetail(naicColors.synergy, '运视', '50 格内生物描边，明态白、暗态紫。'),
      naicDetail(naicColors.synergy, '代价', '生物察觉 -75%，最大生命 -10%。'),
      naicDetail(naicColors.flight, '凝武', '按 V 凝出巨剪 / 镰刀，再按 V 收回；右键举盾、招架。'))
    // 统一免死：优先级 30（最高），冷却与挡灾一致（120 秒）
    .fatalDamagePriority(30)
    .fatalDamageCooldown(2400)
    .script('naic:yunjuxian')
    .activeSkillCooldown(1)

  // —— 凝武：巨剪「缀」（明态）／镰刀「收讫」（暗态）——
  // 不另画图：剪刀借原版 shears 贴图，镰刀借下界合金锄贴图，父模型都用 handheld。
  var jianLore = new $RegArrayList()
  loreLine(jianLore, '— 巨剪「缀」 —', C_GOLD)
  loreLine(jianLore, '明态凝出的运线，只裁不杀。', null)
  loreLine(jianLore, '普通 4 + 魔法 3，攻速 1.6', null)
  loreLine(jianLore, '按 V 收起', C_GRAY)

  // 巨剪注册成 shears 类型：底层是真 ShearsItem，TOOL 由它自带，不再手写。
  // shears 类型不带 WEAPON 组件和 #minecraft:swords，这里手动补回来；
  // Weapon(每次攻击扣的耐久, 禁用盾牌秒数)：剑是 2、这里按 1 给。
  var jujianBuilder = event.create('naic:jujian', 'shears')
    .speedBaseline(15.0)
    .tag('minecraft:swords')
    .texture('minecraft:item/shears')
    .maxStackSize(1)
    .rarity($RegRarity.EPIC)
    .component($RegDataComponents.LORE, new $RegItemLore(jianLore))

  try {
    jujianBuilder.component($RegDataComponents.WEAPON, new $RegWeapon(1, 0.0))
    console.info('[naic] 巨剪 WEAPON 组件已写入')
  } catch (e) {
    console.warn('[naic] 巨剪 WEAPON 组件写入失败：' + e)
  }

  console.info('[naic] 巨剪已按 shears 类型注册（实验）')

  // 攻击属性：ShearsItemBuilder 同样不写 ATTRIBUTE_MODIFIERS，自己补
  try {
    jujianBuilder.component($RegDataComponents.ATTRIBUTE_MODIFIERS, naicWeaponAttributes(3.0, -2.4))
    console.info('[naic] 巨剪攻击属性组件已写入')
  } catch (e) {
    console.warn('[naic] 巨剪攻击属性组件写入失败：' + e)
  }

  var lianLore = new $RegArrayList()
  loreLine(lianLore, '— 镰刀「收讫」 —', C_DARK_RED)
  loreLine(lianLore, '暗态凝出的运线，只收不裁。', null)
  loreLine(lianLore, '普通 9 + 虚空 3，攻速 1.0', null)
  loreLine(lianLore, '命中横扫周围 2.5 格内的其他生物', null)
  loreLine(lianLore, '按 V 收起', C_GRAY)

  var shouqiBuilder = event.create('naic:shouqi', 'sword')
    .tier(naicTier)
    .attackDamageBaseline(3)
    .speedBaseline(-3.0)
    .texture('minecraft:item/netherite_hoe')
    .maxStackSize(1)
    .rarity($RegRarity.EPIC)
    .component($RegDataComponents.LORE, new $RegItemLore(lianLore))

  try {
    shouqiBuilder.component($RegDataComponents.ATTRIBUTE_MODIFIERS, naicWeaponAttributes(3.0, -3.0))
    console.info('[naic] 镰刀攻击属性组件已写入')
  } catch (e) {
    console.warn('[naic] 镰刀攻击属性组件写入失败：' + e)
  }

  try {
    shouqiBuilder.component($RegDataComponents.TOOL, naicScytheTool())
    console.info('[naic] 镰刀工具组件已写入')
  } catch (e) {
    console.warn('[naic] 镰刀工具组件写入失败：' + e)
  }

  console.info('[naic] 凝武注册完成：naic:jujian / naic:shouqi')
})

})()
