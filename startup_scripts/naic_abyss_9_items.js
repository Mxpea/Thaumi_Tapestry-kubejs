// naic_abyss_9_items.js — 深暗虚空 · 通用 charm 线物品注册
// Ⅰ 窥渊之眼 → Ⅱ 蚀骨骨铃 → Ⅲ 殉道者披袍 → Ⅳ 叛教者圣痕
(function () {
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')

  const COL = {
    lore: 0xb9b3ce,
    body: 0xe5e9f2,
    light: 0x9fe6ff,
    dark: 0xc58bff,
    bone: 0xf0dfbd,
    martyr: 0xff8f8f,
    gold: 0xffd678
  }

  function t(text, color) {
    return $Comp.literal(text).withColor(color)
  }

  function hookLifecycle(builder, tier) {
    builder.onEquip(ctx => {
      try { global.naicAbyssCore.equip(ctx.entity(), tier) } catch (e) {}
    })
    builder.onUnequip(ctx => {
      try { global.naicAbyssCore.unequip(ctx.entity()) } catch (e) {}
    })
    return builder
  }

  StartupEvents.registry('item', event => {
    var b1 = event.create('naic:abyss_gaze', 'kubecurios:curio')
      .slot('charm')
      .displayName('窥渊之眼')
      .texture('naic:item/abyss_gaze')
      .component($DC.RARITY, $Rarity.UNCOMMON)
      .hostileDetectionRangePercent(20)
      .hideAttribute()
      .tooltip(t('深渊借了你一只眼：看得见猎物，也看得见自己。', COL.lore))
      .holdTooltip('shift', t('窥渊之眼 · 效果', COL.light),
        t('【探索】深暗虚空 / 深坑内：16 格内生物描边；移速 +8%；摔落伤害 −25%。', COL.body),
        t('【光相】光照 ≥8：受伤 −10%，每 4 秒回复 1 点生命。', COL.body),
        t('【暗相】光照 ≤4：每秒叠 1 层「深渊凝视」，最多 6 层；每层伤害 +2%、受到的深渊生物伤害 +2%。', COL.body),
        t('【畏光】带着凝视进光：每层攻速 −3%、移速 −3%、受到治疗 −5%；光下凝视每秒掉 1 层。', COL.body),
        t('【被察觉】敌对生物察觉范围 +20%（约 +2 格）。', COL.gold),
        t('深暗虚空 / 深坑全额；其他维度数值减半。升阶保留此阶全部效果。', COL.lore))
      .script('naic:abyss_gaze')
    hookLifecycle(b1, 1)

    var b2 = event.create('naic:abyss_boneprayer', 'kubecurios:curio')
      .slot('charm')
      .displayName('蚀骨骨铃')
      .texture('naic:item/abyss_boneprayer')
      .component($DC.RARITY, $Rarity.RARE)
      .hideAttribute()
      .tooltip(t('取仇人的指骨，磨成三枚小铃，挂在枕边。\n每逢恶梦，便替自己摇一声——那时你还信，响声能把人唤回来。\n后来铃越摇越轻。你才听清，它数的不是亡魂，是你。', COL.lore))
      .holdTooltip('shift', t('蚀骨骨铃 · 效果', COL.light),
        t('【继承】保留窥渊之眼的全部效果。', COL.lore),
        t('【蚀骨】每次攻击命中叠 1 层（最多 5 层、8 秒）：每层伤害 +3%；受伤 −1 层。', COL.bone),
        t('深暗虚空 / 深坑全额；其他维度数值减半。升阶保留此阶全部效果。', COL.lore))
      .script('naic:abyss_boneprayer')
    hookLifecycle(b2, 2)

    var b3 = event.create('naic:abyss_martyrrobe', 'kubecurios:curio')
      .slot('charm')
      .displayName('殉道者披袍')
      .texture('naic:item/abyss_martyrrobe')
      .component($DC.RARITY, $Rarity.RARE)
      .hostileDetectionRangePercent(-30)
      .hideAttribute()
      .tooltip(t('疼不是代价，疼是祷词。', COL.lore))
      .holdTooltip('shift', t('殉道者披袍 · 效果', COL.light),
        t('【继承】保留蚀骨骨铃的全部效果（含窥渊之眼）。', COL.lore),
        t('【殉道】每次被生物打伤叠 1 层（最多 5 层、10 秒）：每层伤害 +5%、受到治疗 −6%。', COL.martyr),
        t('【披袍】被察觉范围 −30%（约 −3 格）；只算这一阶，不继承。', COL.gold),
        t('深暗虚空 / 深坑全额；其他维度数值减半。升阶保留此阶全部效果。', COL.lore))
      .script('naic:abyss_martyrrobe')
    hookLifecycle(b3, 3)

    var b4 = event.create('naic:abyss_stigmata', 'kubecurios:curio')
      .slot('charm')
      .displayName('叛教者圣痕')
      .texture('naic:item/abyss_stigmata')
      .component($DC.RARITY, $Rarity.EPIC)
      .hideAttribute()
      .tooltip(t('在深渊里，连伤口都会开口。', COL.lore))
      .holdTooltip('shift', t('叛教者圣痕 · 效果', COL.light),
        t('【继承】保留殉道者披袍的全部效果（含蚀骨、窥渊）。', COL.lore),
        t('【圣痕】深暗虚空 / 深坑内：所有伤害 +30%，受伤 −15%，造成伤害的 20% 吸血；击杀回复 2% 最大生命。', COL.martyr),
        t('深暗虚空 / 深坑全额；其他维度数值减半。', COL.lore))
      .script('naic:abyss_stigmata')
    hookLifecycle(b4, 4)
  })
})()
