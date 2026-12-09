// naic_boots_temp_blocks.js — 泰拉星靴的临时方块
// 专用方块：不可破坏、无掉落、贴图自备（从 Botania 复制进 naic 命名空间）。
// 这样玩家既挖不走、也拿不到掉落；还原时也不会把玩家自己放的活木/活石当成临时方块覆盖。
(function () {

  const $Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')

  // 模型自己写：KubeJS 的 texture() 在方块上没有正确写出 textures 键，直接生成模型最稳
  function blockModel(model, textureId) {
    model.parent('minecraft:block/cube_all')
    model.texture('all', textureId)
  }

  StartupEvents.registry('block', event => {
    // 复制基岩属性：硬度 -1、抗爆极高、活塞推不动
    event.create('naic:temp_livingwood')
      .copyPropertiesFrom($Blocks.BEDROCK)
      .unbreakable()
      .noDrops()
      .noItem()
      .woodSoundType()
      .displayName('临时活木')
      // 原版活木六面同贴图，这里也用 cube_all + 活木原木贴图
      .modelGenerator(model => blockModel(model, 'naic:block/temp_livingwood'))

    event.create('naic:temp_livingrock')
      .copyPropertiesFrom($Blocks.BEDROCK)
      .unbreakable()
      .noDrops()
      .noItem()
      .stoneSoundType()
      .displayName('临时活石')
      .modelGenerator(model => blockModel(model, 'naic:block/temp_livingrock'))
  })

  console.info('[naic] 临时方块注册完成：naic:temp_livingwood / naic:temp_livingrock')
})()
