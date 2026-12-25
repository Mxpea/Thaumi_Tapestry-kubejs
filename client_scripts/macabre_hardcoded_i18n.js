// 骇怖（Macabre 0.9.2）硬编码英文客户端汉化拦截脚本
// 放置路径：kubejs/client_scripts/macabre_hardcoded_i18n.js
// 原理：纯客户端事件拦截（ItemTooltipEvent / ClientChatReceivedEvent$System）
// 与 ClientEvents.lang 补全；不修改模组本体 JAR，无 Tick 轮询，仅在中文语言下生效。
(function () {
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $Minecraft = Java.loadClass('net.minecraft.client.Minecraft')
  var $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')

  var colorRe = /§[0-9a-fk-or]/gi

  function isChineseLocale() {
    try {
      var mc = $Minecraft.getInstance()
      if (!mc) return true
      var lang = ''
      try {
        var lm = mc.getLanguageManager()
        if (lm) lang = String(lm.getSelected() || '')
      } catch (e1) {}
      if (!lang) {
        try {
          if (mc.options && mc.options.languageCode) {
            lang = String(mc.options.languageCode)
          }
        } catch (e2) {}
      }
      if (!lang) return true
      return lang.toLowerCase().indexOf('zh') === 0
    } catch (e) {
      return true
    }
  }

  function makeStyledComponent(zh, origComp) {
    var next = $Component.literal(zh)
    if (zh.charAt(0) !== '§' && origComp) {
      try {
        var style = origComp.getStyle()
        if (style) next.setStyle(style)
      } catch (e) {}
    }
    return next
  }

  function buildStrippedMap(exactMap) {
    var out = {}
    var keys = Object.keys(exactMap)
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i]
      var stripped = k.replace(colorRe, '').trim()
      if (!out[stripped]) {
        out[stripped] = exactMap[k]
      }
    }
    return out
  }

  var PROPHET_NAMES = {
    'baal': '巴力',
    'gomoria': '戈莫里亚',
    'valamon': '瓦拉蒙',
    'gargamaw': '加加莫',
    'morphegor': '莫菲戈尔'
  }

  function translateProphet(rawName) {
    var s = String(rawName || '')
    return s.replace(/\b(Baal|Gomoria|Valamon|Gargamaw|Morphegor)\b/gi, function (m) {
      return PROPHET_NAMES[m.toLowerCase()] || m
    })
  }

  // =========================================================================
  // 1. 物品工具提示（ItemTooltipEvent，LOWEST 优先级在模组追加完成后替换）
  // =========================================================================
  var TOOLTIP_EXACT = {
  "§2Monsters no more..": "§2怪物不再横行……",
  "Place it near your base to protect it from hostile mobs": "放置在基地附近以抵御敌对生物",
  "Feed it scorching acid to keep it firing": "填入灼热酸液以维持开火",
  "§5Butcher the innocent": "§5屠戮无辜者",
  "Right click to send 11 levitation projectiles": "右键发射 11 发飘浮弹射物",
  "Shift + Right click to send 1 crushing projectile": "潜行 + 右键发射 1 发碾压弹射物",
  "§4§lRun away coward.": "§4§l逃吧，懦夫。",
  "§4§lThe reek of death surrounds you.": "§4§l死亡的恶臭笼罩着你。",
  "§5Misery follows the cat..": "§5厄运如影随形……",
  "Use for nine saves, each one will cost you HP": "可触发九次免死，每次都会扣除你的生命上限",
  "§aImpale your enemies": "§a贯穿你的敌人",
  "Right click to send 3 impaling projectiles": "右键发射 3 发穿刺弹射物",
  "Shift + Right click to send a melting projectile": "潜行 + 右键发射 1 发融蚀弹射物",
  "§cTurn water to blood": "§c化水为血",
  "Shift+Right click to send a beam": "潜行 + 右键发射一道血光束",
  "Right click to heal and deal AOE damage": "右键回复生命并造成范围伤害",
  "§cRise so you can fall once more": "§c飞起，只为再次坠落",
  "Use on left hand slot ": "装备在副手槽位使用",
  "Use on left hand slot": "装备在副手槽位使用",
  "Right click to fly": "右键滑翔升空",
  "§aDefend the pestilence": "§a抵御瘟疫",
  "Right click to knock back enemies": "右键击退周围敌人",
  "§aTurn ground to acid": "§a化地为酸",
  "Right click to scorch enemies": "右键喷射酸液灼烧敌人",
  "Shift + Right click to send an explosive projectile": "潜行 + 右键发射爆裂酸液弹",
  "§7Feed them meat": "§7喂它们吃肉",
  "Right click to send multiple organs in a random pattern": "右键随机喷射多枚脏器",
  "Shift + Right click to send a series of bones": "潜行 + 右键发射一连串骨刺",
  "§fSplit the heavens": "§f劈裂苍穹",
  "Right click to send cleave and send projectile": "右键挥出劈斩并射出弹射物",
  "Shift + Right click to call upon the dead": "潜行 + 右键召唤亡灵",
  "§dGrab a glimpse of the other side": "§d窥探彼岸一角",
  "Right click on any block to destroy the original one and pick up a mass": "右键任意方块将其破坏并抓起一团物质",
  "Right click + Shift to throw the mass": "潜行 + 右键投掷抓起的物质",
  "§cErase the peace": "§c抹去安宁",
  "Right click to knock enemies": "右键击退敌人",
  "Shift + Right click to crush enemies": "潜行 + 右键重压敌人",
  "§4Bring your neck to the blade": "§4伸颈就刃",
  "Shift + Right click to send a blood whirlpool": "潜行 + 右键释放血色旋涡",
  "Right click to send a slashing attack": "右键发动斩击",
  "§7Burst the shackles of freedom": "§7冲破自由的枷锁",
  "Right click to send imprisoning bubble": "右键发射禁锢气泡",
  "§eSoaked in blood": "§e浸染鲜血",
  "Right click to launch yourself": "右键将自己弹射向前",
  "Shift + Right click to rush": "潜行 + 右键发动冲锋",
  "§eBring them closer": "§e把它们拉近些",
  "Right click to drag enemies toward you": "右键将敌人拉向自己",
  "§eReap and tear": "§e收割撕裂",
  "Right click to send a bone wave": "右键释放骨浪",
  "Shift + Right click for AOE stun effect": "潜行 + 右键造成范围眩晕",
  "Can be used as fuel": "可作为燃料使用",
  "§7Acid fueled artillery": "§7以酸液驱动的炮火",
  "§7Sneak + W/A/S/D to dash in that direction": "§7潜行 + W/A/S/D 向对应方向冲刺",
  "§4Feed me..": "§4喂我……",
  "§7Right Click to turn back to The Pit": "§7右键返回深坑",
  "§4Right Click on a Shadow to trigger your Annihilation": "§4右键暗影以触发湮灭",
  "§4Doom follows the carnage..": "§4灾厄随杀戮而至……"
}
  var TOOLTIP_STRIPPED = buildStrippedMap(TOOLTIP_EXACT)

  var RE_DEAD_CAT_SAVES = /^(?:§8)?Saves left:\s*(\d+)\/9$/
  var RE_ARMOR_1 = /^Full set:\s*\+([^ ]+) Max Health,\s*\+([^ %]+)% Movement Speed,\s*Reduced Gravity$/
  var RE_ARMOR_2 = /^Full set:\s*\+([^ ]+) Max Health,\s*\+([^ ]+) Block Reach,\s*\+([^ ]+) Entity Reach$/
  var RE_ARMOR_3 = /^Full set:\s*\+([^ ]+) Max Health,\s*\+([^ ]+) Attack Speed,\s*\+([^ ]+) Attack Knockback$/
  var RE_ARMOR_4 = /^Full set:\s*\+([^ ]+) Max Health,\s*\+([^ %]+)% Knockback Resistance$/
  var RE_ARMOR_5 = /^Full set:\s*\+([^ ]+) Attack Damage,\s*\+([^ %]+)% Swim Speed$/

  function translateTooltipLine(raw) {
    var hit = TOOLTIP_EXACT[raw]
    if (hit) return hit

    var stripped = raw.replace(colorRe, '').trim()
    hit = TOOLTIP_STRIPPED[stripped]
    if (hit) return hit

    var m = RE_DEAD_CAT_SAVES.exec(raw.trim())
    if (m) return '§8剩余免死次数：' + m[1] + '/9'

    m = RE_ARMOR_1.exec(stripped)
    if (m) return '全套效果：+' + m[1] + ' 最大生命值，+' + m[2] + '% 移动速度，降低重力'

    m = RE_ARMOR_2.exec(stripped)
    if (m) return '全套效果：+' + m[1] + ' 最大生命值，+' + m[2] + ' 方块触及距离，+' + m[3] + ' 实体触及距离'

    m = RE_ARMOR_3.exec(stripped)
    if (m) return '全套效果：+' + m[1] + ' 最大生命值，+' + m[2] + ' 攻击速度，+' + m[3] + ' 攻击击退'

    m = RE_ARMOR_4.exec(stripped)
    if (m) return '全套效果：+' + m[1] + ' 最大生命值，+' + m[2] + '% 击退抗性'

    m = RE_ARMOR_5.exec(stripped)
    if (m) return '全套效果：+' + m[1] + ' 攻击伤害，+' + m[2] + '% 游泳速度'

    return null
  }

  NativeEvents.onEvent(
    $EventPriority.LOWEST,
    Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent'),
    function (event) {
      if (!isChineseLocale()) return
      var lines = event.getToolTip()
      if (!lines) return
      var size = lines.size()
      for (var i = 0; i < size; i++) {
        var comp = lines.get(i)
        if (!comp) continue
        var raw = String(comp.getString())
        var zh = translateTooltipLine(raw)
        if (zh) {
          lines.set(i, makeStyledComponent(zh, comp))
        }
      }
    }
  )

  // =========================================================================
  // 2. 系统聊天栏与操作栏提示（ClientChatReceivedEvent$System）
  // =========================================================================
  var CHAT_EXACT = {
  "§4Bring §6Root Of Infestation §4for the False Prophet to rise!": "§4献上 §6寄生之根 §4以唤醒伪先知！",
  "Gorehound: patrolling here": "腥血猎犬：在此巡逻",
  "Gorehound: sitting": "腥血猎犬：已坐下",
  "Gorehound: following": "腥血猎犬：正在跟随",
  "§4Feed it flesh..": "§4喂它血肉……",
  "§4A Blood Moon rises..": "§4血月升起……",
  "§7The Blood Moon wanes..": "§7血月消退……",
  "§4Blood Moon triggered.": "§4已触发血月。",
  "§4Macabre jumpscare triggered.": "§4已触发骇怖惊吓事件。",
  "§4Wait three moons and come back..": "§4待三轮明月后再归来……",
  "§8You are already in The Pit..": "§8你已经身处深坑之中……",
  "§5The Dead God descends..": "§5亡神降临……",
  "§7Sneak-use to choose a prophet to worship first..": "§7请先潜行右键选择一位伪先知信奉……",
  "§8You have already prayed today..": "§8你今天已经祈祷过了……",
  "§4You have betrayed your prophet! It feeds on your faith..": "§4你背叛了所信奉的伪先知！它正吞噬你的信仰……",
  "§4The Pit has not yet opened its eye to you..": "§4深坑尚未向你睁开它的眼睛……"
}
  var CHAT_STRIPPED = buildStrippedMap(CHAT_EXACT)

  var RE_WORSHIP = /^(?:§5)?You now worship (.+)$/
  var RE_DEVOTION = /^(?:§5)?Your devotion peaks — (.+?)(?:§5)? yields its heart\. \(faith reset\)$/
  var RE_SPURN = /^(?:§4)?(.+?)(?:§4)? spurns your betrayal\.\. \(faith (\d+)%\)$/
  var RE_PRAY = /^(?:§5)?You pray to (.+?)(?:§5)?\. \(faith (\d+)%\)$/

  function translateChatLine(raw) {
    var hit = CHAT_EXACT[raw]
    if (hit) return hit

    var stripped = raw.replace(colorRe, '').trim()
    hit = CHAT_STRIPPED[stripped]
    if (hit) return hit

    var m = RE_WORSHIP.exec(raw)
    if (m) return '§5你现在信奉 ' + translateProphet(m[1])

    m = RE_DEVOTION.exec(raw)
    if (m) return '§5你的虔诚已达顶峰——' + translateProphet(m[1]) + '§5 赐下了它的心脏。（信仰已重置）'

    m = RE_SPURN.exec(raw)
    if (m) return '§4' + translateProphet(m[1]) + '§4 唾弃你的背叛……（信仰 ' + m[2] + '%）'

    m = RE_PRAY.exec(raw)
    if (m) return '§5你向 ' + translateProphet(m[1]) + '§5 祈祷。（信仰 ' + m[2] + '%）'

    return null
  }

  NativeEvents.onEvent(
    'net.neoforged.neoforge.client.event.ClientChatReceivedEvent$System',
    function (event) {
      if (!isChineseLocale()) return
      var msg = event.getMessage()
      if (!msg) return
      var raw = String(msg.getString())
      var zh = translateChatLine(raw)
      if (zh) {
        event.setMessage(makeStyledComponent(zh, msg))
      }
    }
  )

  // =========================================================================
  // 3. 补全模组语言文件中 41 条物品/方块 description 翻译键（zh_cn）
  // =========================================================================
  var DESC_LANG_ZH = {
  "block.macabre.glowing_pimple.description_0": "如火把般发光",
  "block.macabre.scorching_torch.description_0": "炽亮烈焰",
  "item.macabre.abhorrent_dagger.description_0": "命中时有概率使敌人流血",
  "item.macabre.abhorrent_dagger.description_1": "可双持使用",
  "item.macabre.abhorrent_mace.description_0": "命中时有概率眩晕敌人",
  "item.macabre.abhorrent_pickaxe.description_0": "潜行挖掘可破坏更大范围",
  "item.macabre.abhorrent_spear.description_0": "命中时有概率贯穿敌人",
  "item.macabre.baal_heart.description_0": "§c女巫之锤",
  "item.macabre.baal_pack.description_0": "§c主手右键使用以获取巴力诅咒护甲",
  "item.macabre.blood_clot_mace.description_0": "命中时有概率眩晕敌人",
  "item.macabre.blood_clot_pickaxe.description_0": "潜行挖掘可破坏更大范围",
  "item.macabre.blood_clot_spear.description_0": "命中时有概率贯穿敌人",
  "item.macabre.blood_cloth_dagger.description_0": "命中时有概率使敌人流血",
  "item.macabre.blood_cloth_dagger.description_1": "可双持使用",
  "item.macabre.ferrum_dagger.description_0": "命中时有概率使敌人流血",
  "item.macabre.ferrum_dagger.description_1": "可双持使用",
  "item.macabre.ferrum_mace.description_0": "命中时有概率眩晕敌人",
  "item.macabre.ferrum_pickaxe.description_0": "潜行挖掘可破坏更大范围",
  "item.macabre.ferrum_spear.description_0": "命中时有概率贯穿敌人",
  "item.macabre.gargamaw_heart.description_0": "§a罪证之躯",
  "item.macabre.gargamaw_pack.description_0": "§2主手右键使用以获取加加莫腐烂护甲",
  "item.macabre.glowing_pimple.description_0": "如火把般发光",
  "item.macabre.gomoria_heart.description_0": "§d尸僵",
  "item.macabre.gomoria_pack.description_0": "§d主手右键使用以获取戈莫里亚腐朽护甲",
  "item.macabre.limbo_tp.description_0": "§4§l死亡的恶臭笼罩着你。",
  "item.macabre.morphegor_heart.description_0": "§7骷髅之舞",
  "item.macabre.morphegor_pack.description_0": "§7主手右键使用以获取莫菲戈尔裂隙护甲",
  "item.macabre.mortis_essence.description_0": "右键朝准星方向瞬移",
  "item.macabre.plasma_dagger.description_0": "命中时有概率使敌人流血",
  "item.macabre.plasma_dagger.description_1": "可双持使用",
  "item.macabre.plasma_mace.description_0": "命中时有概率眩晕敌人",
  "item.macabre.plasma_pickaxe.description_0": "潜行挖掘可破坏更大范围",
  "item.macabre.plasma_spear.description_0": "命中时有概率贯穿敌人",
  "item.macabre.rootofinfestation.description_0": "§6唤醒伪先知！",
  "item.macabre.sac_dir_2.description_0": "§4将你的痛苦献给昔在者……",
  "item.macabre.sac_dir_3.description_0": "§4掏空你的骸骨，沥干你的血脉……",
  "item.macabre.sac_dir_4.description_0": "§4沸腾你的鲜血，唤起亡者……",
  "item.macabre.sacrificial_dirk.description_0": "§4亡神正在等待着你……",
  "item.macabre.scorching_torch.description_0": "炽亮烈焰",
  "item.macabre.valamon_heart.description_0": "§e分解与聚合",
  "item.macabre.valamon_pack.description_0": "§e主手右键使用以获取瓦拉蒙裂纹护甲"
}

  ClientEvents.lang('zh_cn', function (event) {
    var keys = Object.keys(DESC_LANG_ZH)
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i]
      event.add(k, DESC_LANG_ZH[k])
    }
  })
})()