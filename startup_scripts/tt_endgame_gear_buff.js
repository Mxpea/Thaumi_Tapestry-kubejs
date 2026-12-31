// 秘术织锦 — 星界维度（astral_dimension）& 深暗虚空（the_deep_void）毕业装备统一 +40%
// 置于 startup_scripts：在双端通过 ItemAttributeModifierEvent @ HIGH 优先级统一缩放内置属性修饰符
// 与 tt_anvilcraft_gear_balance.js / tt_thaumaturgetinker_buff.js 同口径：
// - 武器仅缩放 minecraft:attack_damage（按修饰符基值 ×1.4，保留 0.5 精度），不改动攻击速度
// - 护甲仅缩放 minecraft:armor 与 minecraft:armor_toughness（×1.4，保留 0.1 精度）
// - 幂等、原生同步 JEI/Tooltip、不破坏附魔/耐久/特殊词条/右键技能
// - 深暗虚空 7 把枪械弹丸伤害见 server_scripts/tt_endgame_gear_buff_ranged.js
//
// ===== 原值 → +40% 后对照表（武器括号内为含玩家基础 1 点总伤） =====
// [astral_dimension 护甲 (5)]
//   lucid_armor_helmet       : 护甲 5 → 7.0,   韧性 3.0 → 4.2
//   lucid_armor_chestplate   : 护甲 10 → 14.0, 韧性 3.0 → 4.2
//   lucid_armor_leggings     : 护甲 9 → 12.6,  韧性 3.0 → 4.2
//   lucid_armor_boots        : 护甲 5 → 7.0,   韧性 3.0 → 4.2
//   supreme_helmet           : 护甲 6 → 8.4,   韧性 5.0 → 7.0
//   （核对未纳入：tormented_* 仅铁甲档 2/5/6/2 韧性 0；void_boots_helmet 为中阶过渡件 3/2.0）
// [astral_dimension 武器 (4)]
//   astral_sword             : 修饰符 12.0 → 17.0 (总伤 13 → 18.0)
//   lucid_sword              : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   lucid_axe                : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   upgraded_void_eater      : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   （核对未纳入：void_trophy_lucid_sword 为装饰方块，非武器）
//
// [the_deep_void 护甲 (29)]
//   sacred_voidrium_*        : 护甲 6/9/7/6 → 8.4/12.6/9.8/8.4,  韧性 3.25 → 4.6
//   voidrium_*               : 护甲 5/8/7/5 → 7.0/11.2/9.8/7.0,  韧性 3.0 → 4.2
//   dark_steel_bismuth_netherite_* : 护甲 4/8/8/4 → 5.6/11.2/11.2/5.6, 韧性 4.8 → 6.7
//   bismuth_netherite_*      : 护甲 4/8/8/4 → 5.6/11.2/11.2/5.6, 韧性 4.0 → 5.6
//   crawler_royalty_*        : 护甲 5/8/7/4 → 7.0/11.2/9.8/5.6,  韧性 1.8 → 2.5
//   plague_doctor_*          : 护甲 3/7/6/3 → 4.2/9.8/8.4/4.2,   韧性 3.0 → 4.2
//   weaver_mask_helmet       : 护甲 4 → 5.6, 韧性 0.5 → 0.7
//   weaver_robe_chestplate   : 护甲 5 → 7.0, 韧性 0.5 → 0.7
//   weaver_leggings_leggings : 护甲 4 → 5.6, 韧性 0.5 → 0.7
//   weaver_boots_boots       : 护甲 4 → 5.6, 韧性 0.1 → 0.1
//   harvester_mask_helmet    : 护甲 4 → 5.6, 韧性 1.0 → 1.4
// [the_deep_void 近战武器 (18)]
//   voidrium_sword           : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   voidrium_axe             : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   judgement                : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   soul_cleaver             : 修饰符 8.0 → 11.0  (总伤 9 → 12.0)
//   ichor_greatsword         : 修饰符 8.0 → 11.0  (总伤 9 → 12.0)
//   void_sickle              : 修饰符 5.0 → 7.0   (总伤 6 → 8.0)
//   void_matter_greatsword   : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   void_matter_scythe       : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   grim_scythe              : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   living_scythe            : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   executioner_sword        : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   bloody_chainsaw          : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   dark_steel_sword         : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   dark_steel_naginata      : 修饰符 9.0 → 12.5  (总伤 10 → 13.5)
//   dark_steel_axe           : 修饰符 10.0 → 14.0 (总伤 11 → 15.0)
//   bismuth_netherite_sword  : 修饰符 8.0 → 11.0  (总伤 9 → 12.0)
//   bismuth_netherite_axe    : 修饰符 10.0 → 14.0 (总伤 11 → 15.0)
//   plaguebringer            : 修饰符 7.0 → 10.0  (总伤 8 → 11.0)
//   （注：voidrium_bulwark 为盾牌，无原生 attack_damage 属性修饰符）
(function () {
  var BUFF_MULT = 1.4

  var TARGET_WEAPONS = {
    // astral_dimension
    'astral_dimension:astral_sword': true,
    'astral_dimension:lucid_sword': true,
    'astral_dimension:lucid_axe': true,
    'astral_dimension:upgraded_void_eater': true,
    // the_deep_void
    'the_deep_void:voidrium_sword': true,
    'the_deep_void:voidrium_axe': true,
    'the_deep_void:judgement': true,
    'the_deep_void:soul_cleaver': true,
    'the_deep_void:ichor_greatsword': true,
    'the_deep_void:void_sickle': true,
    'the_deep_void:void_matter_greatsword': true,
    'the_deep_void:void_matter_scythe': true,
    'the_deep_void:grim_scythe': true,
    'the_deep_void:living_scythe': true,
    'the_deep_void:executioner_sword': true,
    'the_deep_void:bloody_chainsaw': true,
    'the_deep_void:dark_steel_sword': true,
    'the_deep_void:dark_steel_naginata': true,
    'the_deep_void:dark_steel_axe': true,
    'the_deep_void:bismuth_netherite_sword': true,
    'the_deep_void:bismuth_netherite_axe': true,
    'the_deep_void:plaguebringer': true
  }

  var TARGET_ARMORS = {
    // astral_dimension
    'astral_dimension:lucid_armor_helmet': true,
    'astral_dimension:lucid_armor_chestplate': true,
    'astral_dimension:lucid_armor_leggings': true,
    'astral_dimension:lucid_armor_boots': true,
    'astral_dimension:supreme_helmet': true,
    // the_deep_void
    'the_deep_void:sacred_voidrium_helmet': true,
    'the_deep_void:sacred_voidrium_chestplate': true,
    'the_deep_void:sacred_voidrium_leggings': true,
    'the_deep_void:sacred_voidrium_boots': true,
    'the_deep_void:voidrium_helmet': true,
    'the_deep_void:voidrium_chestplate': true,
    'the_deep_void:voidrium_leggings': true,
    'the_deep_void:voidrium_boots': true,
    'the_deep_void:dark_steel_bismuth_netherite_helmet': true,
    'the_deep_void:dark_steel_bismuth_netherite_chestplate': true,
    'the_deep_void:dark_steel_bismuth_netherite_leggings': true,
    'the_deep_void:dark_steel_bismuth_netherite_boots': true,
    'the_deep_void:bismuth_netherite_helmet': true,
    'the_deep_void:bismuth_netherite_chestplate': true,
    'the_deep_void:bismuth_netherite_leggings': true,
    'the_deep_void:bismuth_netherite_boots': true,
    'the_deep_void:crawler_royalty_helmet': true,
    'the_deep_void:crawler_royalty_chestplate': true,
    'the_deep_void:crawler_royalty_leggings': true,
    'the_deep_void:crawler_royalty_boots': true,
    'the_deep_void:plague_doctor_helmet': true,
    'the_deep_void:plague_doctor_chestplate': true,
    'the_deep_void:plague_doctor_leggings': true,
    'the_deep_void:plague_doctor_boots': true,
    'the_deep_void:weaver_mask_helmet': true,
    'the_deep_void:weaver_robe_chestplate': true,
    'the_deep_void:weaver_leggings_leggings': true,
    'the_deep_void:weaver_boots_boots': true,
    'the_deep_void:harvester_mask_helmet': true
  }

  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
  var $ItemAttributeModifierEvent = Java.loadClass('net.neoforged.neoforge.event.ItemAttributeModifierEvent')
  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')

  var warnedErrors = {}

  function warnOnce(key, msg) {
    if (warnedErrors[key] === true) return
    warnedErrors[key] = true
    console.warn('[tt_endgame_buff] ' + msg)
  }

  function roundHalf(val) {
    return Math.round(val * 2) / 2
  }

  function roundTenth(val) {
    return Math.round(val * 10) / 10
  }

  function attrIdOf(attrHolder) {
    if (attrHolder == null) return ''
    try {
      var optKey = attrHolder.unwrapKey()
      if (optKey != null && optKey.isPresent()) {
        return String(optKey.get().identifier())
      }
    } catch (e) {
      warnOnce('attrKey', '读取属性 ID 失败: ' + e)
    }
    return ''
  }

  NativeEvents.onEvent($EventPriority.HIGH, $ItemAttributeModifierEvent, function (event) {
    var stack = event.getItemStack()
    if (stack == null) return
    try {
      if (stack.isEmpty()) return
    } catch (e) {
      return
    }

    var item = null
    try { item = stack.getItem() } catch (e2) { return }
    if (item == null) return

    var itemId = ''
    try {
      var key = $BuiltInRegistries.ITEM.getKey(item)
      if (key != null) itemId = String(key)
    } catch (e3) {
      warnOnce('itemKey', '读取物品 ID 失败: ' + e3)
      return
    }

    var isWeapon = TARGET_WEAPONS[itemId] === true
    var isArmor = TARGET_ARMORS[itemId] === true
    if (!isWeapon && !isArmor) return

    var mods = null
    try { mods = event.getModifiers() } catch (e4) {
      warnOnce('getMods', '读取 getModifiers 失败: ' + e4)
      return
    }
    if (mods == null) return

    var count = 0
    try { count = Number(mods.size()) } catch (e5) { return }
    if (count <= 0) return

    var toReplace = []
    var i
    var entry
    var attrHolder
    var attrId
    var mod
    var amt
    var nextAmt
    for (i = 0; i < count; i++) {
      entry = mods.get(i)
      if (entry == null) continue
      attrHolder = entry.attribute()
      attrId = attrIdOf(attrHolder)
      mod = entry.modifier()
      if (mod == null) continue
      amt = Number(mod.amount())
      if (!(amt > 0)) continue

      if (isWeapon && attrId === 'minecraft:attack_damage') {
        nextAmt = roundHalf(amt * BUFF_MULT)
      } else if (isArmor && (attrId === 'minecraft:armor' || attrId === 'minecraft:armor_toughness')) {
        nextAmt = roundTenth(amt * BUFF_MULT)
      } else {
        continue
      }

      toReplace.push({
        attr: attrHolder,
        id: mod.id(),
        amount: nextAmt,
        op: mod.operation(),
        slot: entry.slot()
      })
    }

    for (i = 0; i < toReplace.length; i++) {
      var r = toReplace[i]
      try {
        event.replaceModifier(r.attr, new $AttributeModifier(r.id, r.amount, r.op), r.slot)
      } catch (e6) {
        warnOnce('replaceMod', 'replaceModifier 失败 (' + itemId + '): ' + e6)
      }
    }
  })
})()
