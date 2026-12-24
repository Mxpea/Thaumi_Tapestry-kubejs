// naic_stuck_watch.js — 卡住的表（naic 命名空间）
// 目标：Minecraft 26.1.2 / KubeCurios 1.3.2 / AnvilCraft 1.6.0
// 所有计时统一用 Date.now()（1.3.7 起提供 ctx.gameTime()，后续可迁）。
(function () {

const $SwDamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags')
const $SwRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $SwIdentifier = Java.loadClass('net.minecraft.resources.Identifier')
const $SwRegRarity = Java.loadClass('net.minecraft.world.item.Rarity')
const $SwDataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const $SwComponent = Java.loadClass('net.minecraft.network.chat.Component')
const $SwMobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
const $SwMobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
const $SwSoundEvents = Java.loadClass('net.minecraft.sounds.SoundEvents')
const $SwSoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')

const INVUL_ID = 'anvilcraft:invulnerable'


const SAVE_MS      = 251000   // 挡灾冷却 4:11
const SKILL_MS     = 251000   // 技能持续 4:11
const SKILL_CD_MS  = 251000   // 结束后冷却 4:11
const STOP_MS      = 3000     // 时停 3 秒

const POS_HISTORY = new Map()
// 每人当前处在哪个相位：0 无敌/隐身，1 发光，-1 不在窗口内

const W = {}

// 维度名：统一使用 dimension().identifier()，取不到就退回 toString
function dimName(level) {
  if (!level) return '?'
  try { return String(level.dimension().identifier()) } catch (e) {}
  try { return String(level.dimension()) } catch (e2) {}
  return '?'
}
// 26.1.2 拿不到游戏时间，用现实时间当统一时钟
function nowMs() { return Date.now() }


// 技能窗口里的无敌相位：每 10 秒前 4.95 秒
function inInvulnPhase(p) {
  var ready = p.persistentData.getLong('stuckWatchSkillReady').orElse(0)
  if (!(ready > 0)) return false
  var start = ready - SKILL_MS - SKILL_CD_MS
  var now = nowMs()
  if (now < start || now >= start + SKILL_MS) return false
  return ((now - start) % 10000) < 4950
}

// 借时间那一刻：一句话 + 一声滴答
function sayDoom(p) {
  try {
    p.sendOverlayMessage($SwComponent.literal('钟表的倒数在耳边回荡').withColor(0xffd678))
  } catch (e) {}
  try {
    p.level.playSound(null, p.x, p.y, p.z, $SwSoundEvents.NOTE_BLOCK_HAT.value(), $SwSoundSource.PLAYERS, 0.8, 1.7)
  } catch (e2) {}
}

// 手册用游戏时间写 naicFeignUntil，拿不到；退回到它的伴随状态：失明 + 血量 ≤ 1.5
function isFeigning(p) {
  var mark = p.persistentData.getLong('naicFeignUntil').orElse(0)
  if (mark > 0 && mark > nowMs()) return true
  try {
    return p.hasEffect($SwMobEffects.BLINDNESS) && p.getHealth() <= 1.5
  } catch (e) {
    return false
  }
}

StartupEvents.registry('item', event => {
  event.create('naic:stuck_watch', 'kubecurios:curio')
    .slot('necklace')
    .attribute('minecraft:movement_speed', 0.4, 'add_multiplied_total')
    .hideAttribute()
    .texture('naic:item/stuck_watch')
    .component($SwDataComponents.RARITY, $SwRegRarity.EPIC)
    .tooltip('按下按钮后指针总会回跳到4:11，没有人知道为什么，它仍可以正常使用。')
    .tooltip('我耳边总能响起钟表的嘀嗒声。')
    .holdTooltip('shift', '饰品效果',
      $SwComponent.literal('【被动】').withColor(0x80e3df)
        .append($SwComponent.literal('移速 +40%，常驻急迫 II。').withColor(0xe5e9f2)),
      $SwComponent.literal('【被动】').withColor(0x80e3df)
        .append($SwComponent.literal('三分之一立即结算，三分之二在 3 秒内扣完；债务结算的致死不可被免死或图腾阻挡。').withColor(0xe5e9f2)),
      $SwComponent.literal('【挡灾】').withColor(0xffd678)
        .append($SwComponent.literal('承受致命伤害时，回溯到 3 秒前的位置，向钟表借 4:11。').withColor(0xe5e9f2)),
      $SwComponent.literal('【借来的 4:11】').withColor(0xff9c91)
        .append($SwComponent.literal('到点必死，重登也不清。挡灾冷却 4 分 11 秒。').withColor(0xe5e9f2)),
      $SwComponent.literal('【主动·V】').withColor(0xd8a9ff)
        .append($SwComponent.literal('世界时间停止 3 秒；同样借 4:11，到期必死。之后每 10 秒：前 5 秒无敌并隐身，但被缓慢 IV 压得几乎挪不动；其余 5 秒发光并加速 II，此时受到的伤害进债务池翻倍。死亡只作废债务与借来的时间，不重置冷却。').withColor(0xe5e9f2)))
    .activeSkillCooldown((SKILL_MS + SKILL_CD_MS) / 50)
    // 统一免死：优先级 -30（延迟死亡最终兜底；双生 30 > 手册 20 > 龙鳞 10），冷却与挡灾一致
    .fatalDamagePriority(-30)
    .fatalDamageCooldown(SAVE_MS / 50)
    .script('naic:stuck_watch')

  console.info('[naic] 卡住的表注册完成：naic:stuck_watch')
})

CurioScripts.define('naic:stuck_watch', {

  modifyIncomingDamage(ctx) {
    W.d_p = ctx.entity()

    if (ctx.damageSource().is($SwDamageTypeTags.BYPASSES_INVULNERABILITY)) return

    // 技能窗口的无敌相位：不依赖 anvilcraft:invulnerable，自己拦
    if (inInvulnPhase(W.d_p)) return CurioEffects.multiplyDamage(0)

    if (isFeigning(W.d_p)) {
      W.d_p.persistentData.putFloat('stuckWatchPool', 0)
      return
    }

    W.d_amount = ctx.damage()
    W.d_hp     = W.d_p.getHealth() + W.d_p.getAbsorptionAmount()
    W.d_lethal = W.d_amount >= W.d_hp
    // 挨打前的血量：致死那一下会死于死亡阶段，那里要恢复到这个值
    W.d_p.persistentData.putFloat('stuckWatchHpBefore', W.d_p.getHealth())

    // 致死这一下不在这里拦：交给 onFatalDamage，由框架按 fatalDamagePriority 决定谁接
    if (W.d_lethal) return

    W.d_pool = W.d_p.persistentData.getFloat('stuckWatchPool').orElse(0)
    if (!(W.d_pool > 0)) W.d_pool = 0
    // 只有从「没债」变成「有债」时才开新的一轮计时；
    // 否则高频受击会把 poolAt 一直往后推，债务永远扣不完（等于白拿 66% 减伤）
    if (!(W.d_pool > 0)) {
      W.d_p.persistentData.putInt('stuckWatchPoolStep', 3)
      W.d_p.persistentData.putLong('stuckWatchPoolAt', nowMs())
    }
    // 发光相位（时间快速流过）里挨的伤，进池子的份额翻倍：34% 立即 + 132% 进池，总计 1.66 倍
    W.d_fast = false
    try { W.d_fast = W.d_p.persistentData.getBoolean('naicWatchFast').orElse(false) } catch (eF) {}
    W.d_p.persistentData.putFloat('stuckWatchPool', W.d_pool + W.d_amount * (W.d_fast ? 1.32 : 0.66))
    return CurioEffects.multiplyDamage(0.34)
  },

  // 免死：框架按 fatalDamagePriority 从高到低问，返回 CurioEffects.preventDeath(...)；返回 null 表示让路
  onFatalDamage(ctx) {
    var p = ctx.entity()
    if (!p) return null
    var now = nowMs()

    // 手册假死期间不接：假死怕岩浆/爆炸/虚空，这些伤害应当直接致死
    try {
      var feign = p.persistentData.getLong('naicFeignUntil').orElse(0)
      if (feign > now) return null
    } catch (e0) {}

    // 需要恢复到的血量（挨打前的快照）
    var hpWant = p.persistentData.getFloat('stuckWatchHpBefore').orElse(0)
    if (!(hpWant > 1)) hpWant = 1
    hpWant = Math.min(hpWant, p.getMaxHealth())

    // 1.3.7：副作用放进成功回调，只有免死真正生效时才执行
    return CurioEffects.preventDeath(hpWant, after => {
      var target = after.entity()
      if (!target) return
      var hist = POS_HISTORY.get(String(target.uuid))
      var dim = dimName(target.level)
      var back = null
      if (hist) {
        for (var i = 0; i < hist.length; i++) {
          var cand = hist[i]
          if (cand.dim !== dim) continue
          if (cand.t > now - 3000) break
          back = cand
        }
      }
      if (back) {
        try { after.commandSucceeds('tp @s ' + back.x.toFixed(2) + ' ' + back.y.toFixed(2) + ' ' + back.z.toFixed(2)) } catch (e) {}
      }
      target.invulnerableTime = 10
      target.persistentData.putFloat('stuckWatchPool', 0)
      var doom = target.persistentData.getLong('stuckWatchDoomAt').orElse(0)
      if (!(doom > now)) {
        target.persistentData.putLong('stuckWatchDoomAt', now + SAVE_MS)
        sayDoom(target)
      }
    })
  },

  onTick(ctx) {
    W.t_p  = ctx.entity()
    W.t_id = String(W.t_p.uuid)

    W.t_hist = POS_HISTORY.get(W.t_id)
    if (!W.t_hist) { W.t_hist = []; POS_HISTORY.set(W.t_id, W.t_hist) }
    W.t_hist.push({ x: W.t_p.x, y: W.t_p.y, z: W.t_p.z, dim: dimName(W.t_p.level), t: Date.now() })
    // onTick 每 1 秒一次，留 8 条（约 8 秒）足够挑出 3 秒前的点
    while (W.t_hist.length > 8) W.t_hist.shift()

    // 给 tick 脚本判断「是否还戴着」用的时间戳（tick 里拿不到饰品栏）
    try { W.t_p.persistentData.putLong('naicWatchOn', Date.now()) } catch (e1) {}

    // onTick 本身就是每 20 tick（1 秒）一次，直接刷即可；给 3 秒时长留余量
    try {
      W.t_p.addEffect(new $SwMobEffectInstance($SwMobEffects.HASTE, 60, 1, true, false, false))
    } catch (e) {}

  },

  onActivate(ctx) {
    W.a_p = ctx.entity()
    W.a_ready = W.a_p.persistentData.getLong('stuckWatchSkillReady').orElse(0)
    if (!(W.a_ready > 0)) W.a_ready = 0
    W.a_now = nowMs()

    if (W.a_now < W.a_ready) {
      W.a_left = Math.ceil((W.a_ready - W.a_now) / 1000)
      try {
        W.a_p.sendOverlayMessage($SwComponent.literal('还没到 4:11（' + W.a_left + ' 秒）'))
      } catch (e) {}
      return
    }

    // 与一阶共用同一个时停冷却时间戳：换项链也不能连发
    var shared = W.a_p.persistentData.getLong('naicStopReady').orElse(0)
    if (shared > W.a_now) {
      W.a_left = Math.ceil((shared - W.a_now) / 1000)
      try {
        W.a_p.sendOverlayMessage($SwComponent.literal('还没到 4:11（' + W.a_left + ' 秒）'))
      } catch (e) {}
      return
    }
    W.a_p.persistentData.putLong('naicStopReady', W.a_now + SKILL_MS + SKILL_CD_MS)

    // 技能持续 4:11，结束后再 4:11 冷却
    W.a_p.persistentData.putLong('stuckWatchSkillReady', W.a_now + SKILL_MS + SKILL_CD_MS)
    W.a_p.persistentData.putLong('naicStopAt', W.a_now + STOP_MS)

    // 主动技能同样是「借 4:11」：到期必死，先借的算数
    W.a_doom = W.a_p.persistentData.getLong('stuckWatchDoomAt').orElse(0)
    if (!(W.a_doom > W.a_now)) {
      W.a_p.persistentData.putLong('stuckWatchDoomAt', W.a_now + SKILL_MS)
      sayDoom(W.a_p)
    }

    // 优先直接加效果；拿不到 Holder 再退回命令
    try {
      var eff = $SwRegistries.MOB_EFFECT.getValue($SwIdentifier.parse(INVUL_ID))
      if (!eff) throw new Error('unknown effect')
      var holder = $SwRegistries.MOB_EFFECT.wrapAsHolder(eff)
      W.a_p.addEffect(new $SwMobEffectInstance(holder, 40, 0, false, false, false))
    } catch (e) {
      ctx.commandSucceeds('effect give @s ' + INVUL_ID + ' 2 0 true')
    }
  }

})

})()

