// naic_wanhua_xintong.js — 深暗虚空 · 前期探索 belt：万花信筒
(function () {
  const $Comp = Java.loadClass('net.minecraft.network.chat.Component')
  const $DC = Java.loadClass('net.minecraft.core.component.DataComponents')
  const $Rarity = Java.loadClass('net.minecraft.world.item.Rarity')
  function t(text, color) { return $Comp.literal(text).withColor(color) }
  StartupEvents.registry('item', event => {
    event.create('naic:wanhua_xintong', 'kubecurios:curio')
      .slot('belt')
      .displayName('万花信筒')
      .texture('naic:item/wanhua_xintong')
      .component($DC.RARITY, $Rarity.RARE)
      .hideAttribute()
      .tooltip(t('一枪撒开，满洞开花。', 0xb9b3ce))
      .holdTooltip('shift', t('万花信筒 · 效果', 0x9fe6ff),
        t('【散射】主手腐烂信号枪开火时，把副手信号弹散成扇形 3 发，每发 60% 伤害并各自触发信号弹效果。', 0xe5e9f2),
        t('【添花】检索背包里所有与主弹不同种类的信号弹，每种额外带 1 发（最多 7 种）并各消耗 1 发；每额外发射 1 颗弹体，冷却额外 +2 秒（含主弹散出的另外 2 颗）；每多带 1 种信号弹，额外扣信号枪 1 点耐久。', 0xe5e9f2),
        t('【照明】命中时照亮落点并标记 12 格内敌对生物 8 秒；深暗虚空 / 深坑为 16 格、12 秒。', 0xffd678),
        t('【代价】散射后进入禁射，持续到本次武器冷却结束；期间所有枪械不能开火（右键被拦下并提示），移速 −10% 持续 5 秒。', 0xff8f8f),
        t('前期探索用的独立 belt 饰品；只对 the_deep_void:onyx_flare_gun 生效。', 0xb9b3ce))
  })
})()
