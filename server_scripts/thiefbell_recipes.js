// 盗铃者之戒 — 注魔合成（Thaumaturge infusion）
// 中心：邪术之眼
// 基座：贪婪符文 ×2、骷髅手、抢夺 I 附魔书、影玉锭 ×4、第三幕苍穹核心催化剂 ×1
// 源质：贪婪 100、工具 100、交换 100；不稳定度 15；无研究解锁，使用 Act 3 催化剂设阶段门槛。
// 用 try/catch 包住：缺少 Thaumaturge/KubeThaum 或配方类型不匹配时，
// 只打印一条明确原因，不会连带中断其他配方脚本。
ServerEvents.recipes(event => {
  try {
    event.recipes.thaumaturge.infusion(
      // 产物：盗铃者之戒
      'thiefbell:thief_bell_ring',
      // 注魔祭坛中心物品
      'thaumaturge:eldritch_eye',
      // 基座上的物品（每项对应一个基座，共 9 个）
      [
        'botania:rune_greed',
        'botania:rune_greed',
        'graveyard:skeleton_hand',
        Item.of('minecraft:enchanted_book[minecraft:stored_enchantments={"minecraft:looting":1}]'),
        'enderscape:shadoline_ingot',
        'enderscape:shadoline_ingot',
        'enderscape:shadoline_ingot',
        'enderscape:shadoline_ingot',
        '#tt:act3_sky_catalyst'
      ],
      // 消耗的源质：贪婪 desiderium / 工具 instrumentum / 交换 permutatio
      {
        'thaumaturge:desiderium': 100,
        'thaumaturge:instrumentum': 100,
        'thaumaturge:permutatio': 100
      }
    )
      // 不稳定度，0–100；与包内同为 100×3 的配方保持一致
      .instability(15)
      .id('thiefbell:thief_bell_ring_infusion')

    console.info('[thiefbell] 已提交注魔配方 thiefbell:thief_bell_ring_infusion')
  } catch (error) {
    console.error('[thiefbell] 注魔配方注册失败，请检查 Thaumaturge + KubeThaum 版本: ' + error)
  }
})
