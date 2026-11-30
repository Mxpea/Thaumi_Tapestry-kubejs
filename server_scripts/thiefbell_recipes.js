// 盗铃者之戒 — 注魔合成（Thaumaturge infusion）
// 中心：绿宝石块
// 基座：粘性活塞 ×2、铁锭 ×2、金锭 ×2、钻石 ×2
// 消耗：秩序 8、风 8；不稳定度 4
// 用 try/catch 包住：缺少 Thaumaturge/KubeThaum 或配方类型不匹配时，
// 只打印一条明确原因，不会连带中断其他配方脚本。
ServerEvents.recipes(event => {
  try {
    event.recipes.thaumaturge.infusion(
      // 产物：盗铃者之戒
      'thiefbell:thief_bell_ring',
      // 注魔祭坛中心物品
      'minecraft:emerald_block',
      // 基座上的物品（每项对应一个基座）
      [
        'minecraft:sticky_piston',
        'minecraft:sticky_piston',
        'minecraft:iron_ingot',
        'minecraft:iron_ingot',
        'minecraft:gold_ingot',
        'minecraft:gold_ingot',
        'minecraft:diamond',
        'minecraft:diamond'
      ],
      // 消耗的源质
      { 'thaumaturge:ordo': 8, 'thaumaturge:aer': 8 }
    )
      // 不稳定度，0–100
      .instability(4)
      .id('thiefbell:thief_bell_ring')

    console.info('[thiefbell] 已提交注魔配方 thiefbell:thief_bell_ring')
  } catch (error) {
    console.error('[thiefbell] 注魔配方注册失败，请检查 Thaumaturge + KubeThaum 版本: ' + error)
  }
})
