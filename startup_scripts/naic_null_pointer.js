// naic_null_pointer.js — 空指针（naic 命名空间，戒指）
// 路线 B 中期单件：被动「未定义行为」伤害 ×0.85~1.15
// 主动「重掷」：重掷 4 项属性（限时 10 分钟，到期/死亡/摘下清除） + 随机抽一个 Bug 事件
// 属性用 permanent AttributeModifier 保存，到期时间戳存 naicNullPtrAttrUntil；计时 / Bug 结算 / 伤害判定在 server_scripts/naic_null_pointer_tick.js
(function () {

  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $Identifier = Java.loadClass('net.minecraft.resources.Identifier')
  const $Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
  const $AttrMod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  const $Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
  const $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  const $SoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
  const $DmgRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
  const $ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')

  const ID = 'naic:null_pointer'
  const POINTER = 'naic:pointer'
  const SKILL = 'naic:null_pointer_skill'

  const ON_KEY = 'naicNullPtrOn'
  const ATTR_UNTIL = 'naicNullPtrAttrUntil'
  const ATTR_DURATION_MS = 600000 // 属性重掷加成持续 10 分钟
  const EVENT = 'naicNullPtrEvent'
  const EVENT_UNTIL = 'naicNullPtrEventUntil'
  const DIVZERO = 'naicNullPtrDivZero'
  const LEAK_START = 'naicNullPtrLeakStart'
  const LEAK_NEXT = 'naicNullPtrLeakNext'
  const LEAK_LAYER = 'naicNullPtrLeakLayer'
  const RECUR = 'naicNullPtrRecur'

  const BUG_POOL = ['overflow', 'divzero', 'nullptr', 'recursion', 'leak', 'undefined']
  const CHAIN_POOL = ['overflow', 'divzero', 'nullptr', 'recursion', 'leak']
  const BUG_NAMES = { overflow: '数据溢出', divzero: '除零错误', nullptr: '空指针', recursion: '递归', leak: '内存泄漏', undefined: '未定义行为' }

  // 未定义行为 —— 乱数池：受伤/回血（伤害类型也随机）、随机状态、随机音效、空气、随机食物
  const RANDOM_DMG = [
    ['minecraft:in_fire', '着火'], ['minecraft:lava', '岩浆'], ['minecraft:hot_floor', '热地板'],
    ['minecraft:freeze', '冰冻'], ['minecraft:dragon_breath', '龙息'], ['minecraft:cactus', '仙人掌'],
    ['minecraft:sweet_berry_bush', '甜浆果'], ['minecraft:stalagmite', '钟乳石'], ['minecraft:lightning_bolt', '雷击'],
    ['minecraft:magic', '魔法'], ['minecraft:wither', '凋零'], ['minecraft:drown', '溺水'],
    ['minecraft:starve', '饥饿'], ['minecraft:dry_out', '干枯'], ['minecraft:sonic_boom', '音波'],
    ['minecraft:fall', '摔落'], ['minecraft:fly_into_wall', '撞墙'], ['minecraft:in_wall', '窒息'],
    ['minecraft:cramming', '挤压'], ['minecraft:falling_anvil', '铁砧'], ['minecraft:sting', '蛰伤']
  ]
  const RANDOM_EFFECTS = [
    ['minecraft:speed', '速度'], ['minecraft:slowness', '缓慢'], ['minecraft:haste', '急迫'],
    ['minecraft:mining_fatigue', '挖掘疲劳'], ['minecraft:strength', '力量'], ['minecraft:weakness', '虚弱'],
    ['minecraft:regeneration', '生命恢复'], ['minecraft:poison', '中毒'], ['minecraft:jump_boost', '跳跃提升'],
    ['minecraft:nausea', '反胃'], ['minecraft:blindness', '失明'], ['minecraft:darkness', '黑暗'],
    ['minecraft:night_vision', '夜视'], ['minecraft:hunger', '饥饿'], ['minecraft:resistance', '抗性提升'],
    ['minecraft:absorption', '伤害吸收'], ['minecraft:luck', '幸运'], ['minecraft:unluck', '霉运'],
    ['minecraft:glowing', '发光'], ['minecraft:levitation', '飘浮'], ['minecraft:slow_falling', '缓降'],
    ['minecraft:fire_resistance', '抗火'], ['minecraft:dolphins_grace', '海豚的恩惠'], ['minecraft:wither', '凋零']
  ]
  const RANDOM_SOUNDS = [
    ['minecraft:entity.enderman.scream', '末影人尖叫'], ['minecraft:entity.cow.ambient', '牛叫'],
    ['minecraft:entity.creeper.primed', '苦力怕嘶嘶'], ['minecraft:block.anvil.land', '铁砧落地'],
    ['minecraft:entity.ghast.scream', '恶魂尖叫'], ['minecraft:entity.cat.purreow', '猫叫'],
    ['minecraft:entity.villager.ambient', '村民哼声'], ['minecraft:entity.zombie.ambient', '僵尸呻吟'],
    ['minecraft:block.bell.use', '钟声'], ['minecraft:entity.warden.sonic_boom', '监守者音波'],
    ['minecraft:entity.pig.ambient', '猪叫'], ['minecraft:entity.wolf.howl', '狼嚎'],
    ['minecraft:block.amethyst_block.chime', '紫水晶叮'], ['minecraft:entity.dolphin.ambient', '海豚'],
    ['minecraft:entity.vex.ambient', '恼鬼'], ['minecraft:item.trident.thunder', '三叉戟雷声'],
    ['minecraft:entity.ender_dragon.growl', '末影龙吼'], ['minecraft:entity.slime.squish', '史莱姆']
  ]
  const RANDOM_FOODS = [
    ['minecraft:apple', '苹果'], ['minecraft:bread', '面包'], ['minecraft:cooked_beef', '牛排'],
    ['minecraft:baked_potato', '烤马铃薯'], ['minecraft:carrot', '胡萝卜'], ['minecraft:golden_carrot', '金胡萝卜'],
    ['minecraft:cookie', '曲奇'], ['minecraft:melon_slice', '西瓜片'], ['minecraft:sweet_berries', '甜浆果'],
    ['minecraft:glow_berries', '发光浆果'], ['minecraft:rotten_flesh', '腐肉'], ['minecraft:spider_eye', '蜘蛛眼'],
    ['minecraft:poisonous_potato', '毒马铃薯'], ['minecraft:pumpkin_pie', '南瓜派'], ['minecraft:honey_bottle', '蜂蜜瓶'],
    ['minecraft:dried_kelp', '干海带'], ['minecraft:chorus_fruit', '紫颂果'], ['minecraft:cooked_chicken', '熟鸡肉']
  ]

  // 每抽到一个 Bug 就在聊天里发一条「警告」：发生了什么 Bug、什么效果
  function report(pl, name, detail) {
    try { pl.tell($Comp.literal('§e§l⚠ 警告：§r§c发生了「' + name + '」Bug，请联系 naic 修复。')) } catch (e0) {}
  }

  function applyRandomEffect(pl) {
    try {
      var r = Math.floor(Math.random() * 5)
      if (r === 0) {
        var amt = 1 + Math.floor(Math.random() * 4)
        if (Math.random() < 0.5) {
          try { pl.heal(amt) } catch (e1) {}
          return '乱数：回血 +' + amt
        }
        var d = RANDOM_DMG[Math.floor(Math.random() * RANDOM_DMG.length)]
        try {
          var key = $ResourceKey.create($DmgRegistries.DAMAGE_TYPE, $Identifier.parse(d[0]))
          pl.hurtServer(pl.level, pl.damageSources().source(key), amt)
        } catch (e2) {}
        return '乱数：受伤 ' + amt + ' 点（' + d[1] + '）'
      } else if (r === 1) {
        var ef = RANDOM_EFFECTS[Math.floor(Math.random() * RANDOM_EFFECTS.length)]
        var secs = 3 + Math.floor(Math.random() * 6)
        var amp = Math.floor(Math.random() * 2)
        try {
          var eff = $Registries.MOB_EFFECT.getValue($Identifier.parse(ef[0]))
          if (eff) pl.addEffect(new $MobEffectInstance($Registries.MOB_EFFECT.wrapAsHolder(eff), secs * 20, amp))
        } catch (e3) {}
        return '乱数：' + ef[1] + ' ' + (amp + 1) + ' 级（' + secs + ' 秒）'
      } else if (r === 2) {
        var snd = RANDOM_SOUNDS[Math.floor(Math.random() * RANDOM_SOUNDS.length)]
        try {
          var se = $Registries.SOUND_EVENT.getValue($Identifier.parse(snd[0]))
          if (se) pl.level.playSound(null, pl.x, pl.y, pl.z, se, $SoundSource.PLAYERS, 0.7, 1.0)
        } catch (e4) {}
        return '乱数：播放音效「' + snd[1] + '」'
      } else if (r === 3) {
        return '乱数：获得 1 个空气（什么都没有）'
      } else {
        var fd = RANDOM_FOODS[Math.floor(Math.random() * RANDOM_FOODS.length)]
        try { pl.give(Item.of(fd[0], 1)) } catch (e5) {}
        return '乱数：获得食物「' + fd[1] + '」'
      }
    } catch (e0) { return '' }
  }

  const STACK_KEY = $ResourceKey.create($DmgRegistries.DAMAGE_TYPE, $Identifier.parse('naic:stack_overflow'))
  const NULL_DEREF_KEY = $ResourceKey.create($DmgRegistries.DAMAGE_TYPE, $Identifier.parse('naic:null_dereference'))
  const WATCH_INVULN = 'anvilcraft:invulnerable'

  function sendBar(pl, text) {
    try { pl.sendOverlayMessage($Comp.literal(text)) } catch (e0) {}
  }

  function setMod(pl, attr, id, amount, op) {
    try {
      var inst = pl.getAttribute(attr)
      if (inst) inst.addOrReplacePermanentModifier(new $AttrMod($Identifier.parse(id), amount, op))
    } catch (e1) {}
  }

  function clearAttrMods(pl) {
    setMod(pl, $Attr.ATTACK_DAMAGE, 'naic:null_ptr_attack', 0.0, $Op.ADD_MULTIPLIED_BASE)
    setMod(pl, $Attr.ATTACK_SPEED, 'naic:null_ptr_speed', 0.0, $Op.ADD_MULTIPLIED_BASE)
    setMod(pl, $Attr.MOVEMENT_SPEED, 'naic:null_ptr_move', 0.0, $Op.ADD_MULTIPLIED_BASE)
    setMod(pl, $Attr.ARMOR, 'naic:null_ptr_armor', 0.0, $Op.ADD_VALUE)
  }

  // 用表自己的 onTick 时间戳判断是否戴着「卡住的表」
  function watchReady(pl) {
    try {
      var on = pl.persistentData.getLong('naicWatchOn').orElse(0)
      return on > 0 && Date.now() - on <= 3000
    } catch (e2) { return false }
  }

  // 与卡住的表 onActivate 同一套代价：占表冷却 8:22、借 4:11、时停 3 秒
  function triggerWatchStop(pl) {
    var pd = pl.persistentData
    var now = Date.now()
    var res = { ok: false, msg: '' }
    if (!watchReady(pl)) { res.msg = '死循环：没戴卡住的表，空'; return res }
    var ready = pd.getLong('stuckWatchSkillReady').orElse(0)
    if (now < ready) { res.msg = '死循环：卡住的表还没到 4:11（' + Math.ceil((ready - now) / 1000) + ' 秒）'; return res }
    var shared = pd.getLong('naicStopReady').orElse(0)
    if (shared > now) { res.msg = '死循环：卡住的表还在冷却（' + Math.ceil((shared - now) / 1000) + ' 秒）'; return res }
    pd.putLong('naicStopReady', now + 502000)
    pd.putLong('stuckWatchSkillReady', now + 502000)
    pd.putLong('naicStopAt', now + 3000)
    var doom = pd.getLong('stuckWatchDoomAt').orElse(0)
    if (!(doom > now)) {
      pd.putLong('stuckWatchDoomAt', now + 251000)
      try { pl.sendOverlayMessage($Comp.literal('钟表的倒数在耳边回荡').withColor(0xffd678)) } catch (e3) {}
    }
    try {
      var eff = $Registries.MOB_EFFECT.getValue($Identifier.parse(WATCH_INVULN))
      if (eff) pl.addEffect(new $MobEffectInstance($Registries.MOB_EFFECT.wrapAsHolder(eff), 40, 0, false, false, false))
    } catch (e4) {}
    res.ok = true
    return res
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
      var pd = pl.persistentData
      var now = Date.now()

      pd.putString(EVENT, '')
      pd.putLong(EVENT_UNTIL, 0)
      pd.putBoolean(DIVZERO, false)
      pd.putLong(LEAK_START, 0)
      pd.putLong(LEAK_NEXT, 0)
      pd.putInt(LEAK_LAYER, 0)

      clearAttrMods(pl)
      var atk = 0.85 + Math.random() * 0.35
      var asp = 0.85 + Math.random() * 0.30
      var mov = 0.85 + Math.random() * 0.30
      var armor = Math.floor(Math.random() * 6) - 2
      setMod(pl, $Attr.ATTACK_DAMAGE, 'naic:null_ptr_attack', atk - 1.0, $Op.ADD_MULTIPLIED_BASE)
      setMod(pl, $Attr.ATTACK_SPEED, 'naic:null_ptr_speed', asp - 1.0, $Op.ADD_MULTIPLIED_BASE)
      setMod(pl, $Attr.MOVEMENT_SPEED, 'naic:null_ptr_move', mov - 1.0, $Op.ADD_MULTIPLIED_BASE)
      setMod(pl, $Attr.ARMOR, 'naic:null_ptr_armor', armor, $Op.ADD_VALUE)
      pd.putLong(ATTR_UNTIL, now + ATTR_DURATION_MS)

      var first = BUG_POOL[Math.floor(Math.random() * BUG_POOL.length)]
      var effective = first
      var chainText = ''
      if (first === 'undefined') {
        effective = CHAIN_POOL[Math.floor(Math.random() * CHAIN_POOL.length)]
        chainText = ' → 连锁：' + BUG_NAMES[effective]
      }

      var eventText = BUG_NAMES[first] + chainText
      var note = ''
      var rec = pd.getInt(RECUR).orElse(0)
      var doLoop = false
      var doStack = false

      if (effective === 'recursion') {
        rec = rec + 1
        if (rec === 1) {
          pd.putInt(RECUR, 1)
          note = ' · 递归 1/3（冷却清零）'
          try { CuriosUtils.resetActiveSkillCooldown(pl, ID) } catch (eR1) {}
        } else if (rec === 2) {
          pd.putInt(RECUR, 2)
          eventText = eventText + ' · 死循环'
          doLoop = true
          try { CuriosUtils.resetActiveSkillCooldown(pl, ID) } catch (eR2) {}
        } else {
          pd.putInt(RECUR, 0)
          eventText = eventText + ' · 栈溢出'
          doStack = true
        }
      } else {
        pd.putInt(RECUR, 0)
        if (effective === 'overflow' || effective === 'nullptr') {
          pd.putString(EVENT, effective)
          pd.putLong(EVENT_UNTIL, now + 6000)
        } else if (effective === 'divzero') {
          pd.putBoolean(DIVZERO, true)
        } else if (effective === 'leak') {
          pd.putLong(LEAK_START, now)
          pd.putLong(LEAK_NEXT, now + 2000)
          pd.putInt(LEAK_LAYER, 0)
          try { pl.heal(4.0) } catch (eH) {}
        }
      }

      var summary = '§c§l⚠ 警告：人物属性发生了错误§r§7（10 分钟） ｜ §f事件：' + eventText + note
      sendBar(pl, summary)

      if (first === 'undefined') {
        var re = applyRandomEffect(pl)
        if (re) sendBar(pl, re)
        report(pl, '未定义行为', '连锁 ' + BUG_NAMES[effective] + '；' + re)
      } else {
        var detail = ''
        if (first === 'overflow') detail = '攻击伤害 ×1.5（6 秒）'
        else if (first === 'nullptr') detail = '攻击伤害 ×0.6（6 秒）'
        else if (first === 'divzero') detail = '下一次受到的伤害变成 0'
        else if (first === 'recursion') detail = doLoop ? '死循环（戴着卡住的表则时停 3 秒）' : (doStack ? '栈溢出（自己受 20000 点伤害）' : '递归 1/3（冷却清零，可以再按）')
        else if (first === 'leak') detail = '回 4 血；6 秒后自爆（4 格内生物和自己 8 点，生命 ≤8 斩杀）'
        report(pl, BUG_NAMES[first], detail)
      }
      if (doLoop) {
        var lr = triggerWatchStop(pl)
        if (lr.ok) sendBar(pl, '死循环：时间卡住了 3 秒')
        else if (lr.msg) sendBar(pl, lr.msg)
      }
      if (doStack) {
        clearAttrMods(pl)
        try { pl.hurtServer(pl.level, pl.damageSources().source(STACK_KEY), 20000.0) } catch (eS) {}
      }
    }
  })

  StartupEvents.registry('item', event => {
    event.create(POINTER)
      .displayName('指针')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/pointer')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip('§7一根悬在空中的§k指针§r§7。它总要指向§k什么§r§7。§c [0x00NULL]')
      .tooltip('§8java.lang.NullPointerException: pointer has no target')
      .tooltip($Comp.literal('【铁砧】').withColor(0xaa66ff)
        .append($Comp.literal('把它改名为 null → 指针变成「错误方块」。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【右键】').withColor(0xaa66ff)
        .append($Comp.literal('对「空方块」使用 → 解引用，变成「空指针」戒指。').withColor(0xe5e9f2)))

    event.create(ID, 'kubecurios:curio')
      .slot('ring')
      .displayName('空指针')
      .parentModel('minecraft:item/generated')
      .texture('naic:item/null_pointer')
      .component($DC.RARITY, $Rarity.RARE)
      .tooltip('')
      .tooltip('§c§l⚠ 警告：请不要持有这个物品，它可能会导致严重问题！！！')
      .tooltip('')
      .tooltip('§7它本来应该指向一个§k东西§r§7。现在，它指向§k空§r§7。')
      .tooltip('§8java.lang.NullPointerException: Cannot read field "description" because "this.stack" is null')
      .tooltip('§8    at naic.null_pointer.describe(NullPointer.java:411)')
      .tooltip($Comp.literal('【被动·未初始化】 §k未定义').withColor(0xff66ff)
        .append($Comp.literal('未赋值的内存里是脏数据：你造成的伤害在 ×0.85 ~ ×1.15 之间随机浮动。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【主动·重掷·V】 §k未定义').withColor(0xff66ff)
        .append($Comp.literal('冷却 45 秒。重掷攻伤×0.85~1.20、攻速×0.85~1.15、移速×0.85~1.15、护甲-2~+3，持续 10 分钟（重复重掷刷新，死亡/摘下清除）；再抽一个 Bug。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【§kBug§r§d】').withColor(0xff66ff)
        .append($Comp.literal('数据溢出：6 秒攻伤×1.5。空指针：6 秒攻伤×0.6。除零错误：下一次受伤=0。递归：冷却清零。内存泄漏：回 4 血，6 秒后自爆（4 格内其他生物 20 点普通伤害；自己 8 点，自己血≤8 则斩杀）。未定义行为：再连锁一个 Bug + 乱数池随机（受伤/回血、随机状态、随机音效、空气、随机食物）。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【递归】 §k未定义').withColor(0xff66ff)
        .append($Comp.literal('连抽两次递归→死循环：戴卡住的表则时停 3 秒（走表冷却、借 4:11）。连抽三次→栈溢出：自己受 20000 伤害。').withColor(0xe5e9f2)))
      .tooltip($Comp.literal('【摘下代价】').withColor(0xff5555)
        .append($Comp.literal('摘下这枚戒指：先清掉 4 项属性修饰，再受 20000 点「空指针解引用」伤害。无视护甲与免死，创造模式也一样——不要摘。').withColor(0xe5e9f2)))
      .activeSkillCooldown(900)
      .onUnequip(ctx => {
        try {
          var pl = ctx.entity()
          if (!pl) return
          try { pl.persistentData.putLong('naicNullPtrOn', 0) } catch (eOn) {}
          try { pl.persistentData.putLong(ATTR_UNTIL, 0) } catch (eAu) {}
          // 脱下 = 先清掉这枚戒指临时给的 4 项属性修饰
          clearAttrMods(pl)
          // 再斩杀：特殊伤害类型 20000，免死挡不住（死了就不重复触发）
          if (pl.isDeadOrDying()) return
          pl.hurtServer(pl.level, pl.damageSources().source(NULL_DEREF_KEY), 20000.0)
        } catch (e0) {}
      })
      .script(SKILL)
  })

  console.info('[naic] 空指针注册完成：naic:null_pointer')
})()
