// naic_client.js — 运之具现 · 双生（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
(function () {
// 运之具现 · 双生 —— 亮度（客户端侧）
// 运视（50 格描边）改由 naicvision 模组做（mixin 走原版发光通道），脚本这边只负责亮度。
// 判定：本地玩家戴着 naic:yunjuxian 且所在位置光照 ≤ 7 时，把 gamma 拉满；离开/摘下/退出还原。

const $NaicMc = Java.loadClass('net.minecraft.client.Minecraft')
const $NaicCurios = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
const $NaicRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $NaicId = Java.loadClass('net.minecraft.resources.Identifier')

var naicTick = 0
var naicMc = null
var naicPlayer = null
var naicWearing = false
var naicOpt = null
var naicCurioItem = null
var naicCurioItemW = null
var naicDark = false
var naicGammaSaved = -1

function naicRestoreGamma() {
  if (naicGammaSaved >= 0 && naicMc !== null) {
    try { naicMc.options.gamma().set(naicGammaSaved) } catch (e) {}
  }
  naicGammaSaved = -1
}

ClientEvents.tick(event => {
  naicTick = naicTick + 1
  if ((naicTick % 5) !== 0) return

  naicMc = $NaicMc.getInstance()
  naicPlayer = naicMc.player
  if (!naicPlayer) {
    naicRestoreGamma()
    return
  }

  naicWearing = false
  try {
    if (naicCurioItem === null) {
      naicCurioItem = $NaicRegistries.ITEM.getValue($NaicId.parse('naic:yunjuxian'))
      naicCurioItemW = $NaicRegistries.ITEM.getValue($NaicId.parse('naic:yunjuxian_wanman'))
    }
    naicOpt = $NaicCurios.getCuriosInventory(naicPlayer)
    if (naicOpt !== null && naicOpt.isPresent()) {
      naicWearing = naicOpt.get().findFirstCurio(naicCurioItem).isPresent() || (naicCurioItemW != null && naicOpt.get().findFirstCurio(naicCurioItemW).isPresent())
    }
  } catch (e) {
    naicWearing = false
  }
  if (!naicWearing) {
    naicRestoreGamma()
    return
  }

  naicDark = false
  try {
    naicDark = naicPlayer.level.getMaxLocalRawBrightness(naicPlayer.blockPosition()) <= 7
  } catch (e) {
    naicDark = false
  }
  if (naicDark) {
    if (naicGammaSaved < 0) {
      try {
        naicGammaSaved = naicMc.options.gamma().get()
        naicMc.options.gamma().set(1.0)
      } catch (e) {
        naicGammaSaved = -1
      }
    }
  } else {
    naicRestoreGamma()
  }
})

ClientEvents.loggedOut(event => {
  naicRestoreGamma()
})

})()
