// 秘术织锦 — 飞行药水时长调整
// - apothic_attributes:flying            -> 3:00 (3600 ticks)
// - apothic_attributes:long_flying       -> 5:00 (6000 ticks)
// - apothic_attributes:extra_long_flying -> 8:00 (9600 ticks)
// - astral_dimension:flight_potion       -> 6:00 (7200 ticks)
// 在 StartupEvents.postInit 中直接修正 BuiltInRegistries.POTION 内飞行药水效果的 duration，
// 客户端与服务端同步生效，原版/喷溅/滞留/药箭及原版 Tooltip、JEI/EMI 都会自动显示新时长。
(function () {
  var POTION_DURATION_OVERRIDES = {
    'apothic_attributes:flying': 3600,            // 3 分钟
    'apothic_attributes:long_flying': 6000,       // 5 分钟
    'apothic_attributes:extra_long_flying': 9600, // 8 分钟
    'astral_dimension:flight_potion': 7200        // 6 分钟
  }
  var EFFECT_CAPS = {
    'apothic_attributes:flying': 9600, // 8 分钟上限（兜底其他未知药水）
    'astral_dimension:flight': 7200    // 6 分钟上限（兜底其他未知药水）
  }

  var $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  var $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
  var $ArrayList = Java.loadClass('java.util.ArrayList')

  function effectIdOf(inst) {
    if (inst == null) return ''
    try {
      var holder = inst.getEffect()
      if (holder == null) return ''
      var opt = holder.unwrapKey()
      if (opt != null && opt.isPresent()) {
        return String(opt.get().identifier())
      }
    } catch (e) { }
    return ''
  }

  function targetDurationFor(potionId, eid, inst) {
    if (inst == null) return -1
    var cap = EFFECT_CAPS[eid]
    if (cap === undefined) return -1
    try {
      if (Boolean(inst.isInfiniteDuration())) return -1
      var cur = Number(inst.getDuration())
      var exact = POTION_DURATION_OVERRIDES[potionId]
      if (exact !== undefined) {
        return cur !== exact ? exact : -1
      }
      return cur > cap ? cap : -1
    } catch (e) {
      return -1
    }
  }

  function findField(cls, fieldName) {
    var cur = cls
    while (cur != null) {
      try {
        var f = cur.getDeclaredField(fieldName)
        f.setAccessible(true)
        return f
      } catch (e) {
        cur = cur.getSuperclass()
      }
    }
    return null
  }

  StartupEvents.postInit(function () {
    var patched = 0
    var durationField = null
    var effectsField = null
    var entries = $BuiltInRegistries.POTION.entrySet()
    var it = entries.iterator()
    var entry
    var potionKey
    var potionId
    var potion
    var effects
    var i
    var inst
    var eid
    var oldDur
    var newDur
    var needReplaceList
    var newList
    var replaced

    while (it.hasNext()) {
      entry = it.next()
      potionKey = entry.getKey()
      potionId = ''
      try { potionId = String(potionKey.identifier()) } catch (e0) { }
      potion = entry.getValue()
      if (potion == null) continue

      effects = null
      try { effects = potion.getEffects() } catch (e1) { }
      if (effects == null || effects.isEmpty()) continue

      needReplaceList = false
      for (i = 0; i < effects.size(); i++) {
        inst = effects.get(i)
        eid = effectIdOf(inst)
        newDur = targetDurationFor(potionId, eid, inst)
        if (newDur < 0) continue

        oldDur = Number(inst.getDuration())
        replaced = false
        try {
          if (durationField == null) durationField = findField(inst.getClass(), 'duration')
          if (durationField != null) {
            durationField.setInt(inst, newDur)
            replaced = true
          }
        } catch (e2) {
          console.warn('[tt_flight_cap] 反射修改 duration 失败 (' + potionId + '): ' + e2)
        }
        if (replaced) {
          patched++
          console.info('[tt_flight_cap] 已将药水 ' + potionId + ' (' + eid + ') 时长 ' + oldDur + ' -> ' + newDur + ' ticks')
        } else {
          needReplaceList = true
        }
      }

      if (needReplaceList) {
        try {
          if (effectsField == null) effectsField = findField(potion.getClass(), 'effects')
          if (effectsField != null) {
            newList = new $ArrayList()
            for (i = 0; i < effects.size(); i++) {
              inst = effects.get(i)
              eid = effectIdOf(inst)
              newDur = targetDurationFor(potionId, eid, inst)
              if (newDur >= 0) {
                oldDur = Number(inst.getDuration())
                newList.add(new $MobEffectInstance(
                  inst.getEffect(),
                  newDur,
                  inst.getAmplifier(),
                  inst.isAmbient(),
                  inst.isVisible(),
                  inst.showIcon()
                ))
                patched++
                console.info('[tt_flight_cap] 已替换药水列表 ' + potionId + ' (' + eid + ') 时长 ' + oldDur + ' -> ' + newDur + ' ticks')
              } else {
                newList.add(inst)
              }
            }
            effectsField.set(potion, newList)
          }
        } catch (e3) {
          console.warn('[tt_flight_cap] 替换 Potion.effects 失败 (' + potionId + '): ' + e3)
        }
      }
    }

    console.info('[tt_flight_cap] 飞行药水时长调整完成，共修正 ' + patched + ' 处')
  })
})()
