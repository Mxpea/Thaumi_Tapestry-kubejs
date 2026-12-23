// naic_shear.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 巨剪剪羊毛（服务端）
// 巨剪是 sword 类型（要剑的攻击属性），不是 ShearsItem，走不到原版剪羊毛那条路。
// 这里直接在实体交互事件里调原版 Sheep#shear，毛、音效、变秃、毛色全归原版处理。
// 装了 naicvision 时 ShearsMixin 会先剪掉，这里读到 readyForShearing() 已经是 false，不会双剪。

const $ShearSoundSource = Java.loadClass('net.minecraft.sounds.SoundSource')
const $ShearSheep = Java.loadClass('net.minecraft.world.entity.animal.sheep.Sheep')

ItemEvents.entityInteracted(event => {
  var stack = event.item
  if (stack === null || stack.isEmpty()) return
  if (CuriosUtils.itemId(stack) !== 'naic:jujian' && CuriosUtils.itemId(stack) !== 'naic:jujian_wanman') return

  var target = event.entity
  if (!(target instanceof $ShearSheep)) return
  if (!target.readyForShearing()) return

  try {
    target.shear(event.player.level, $ShearSoundSource.PLAYERS, stack)
  } catch (e) {
    console.warn('[naic] 剪羊毛失败：' + e)
  }
})

})()
