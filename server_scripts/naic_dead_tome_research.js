// naic_dead_tome_research.js — 死灵知识手册的研究页（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
// 防撞：自建分类 naic:necromancy、index 7、页坐标 (0,0)，不占用内置分类的坐标。
// 门槛：分类需先完成死亡之水；阶段 0 需扫过生命与死亡要素；阶段 3 需完成注魔研究。
(function () {
  ThaumaturgeEvents.research(event => {
    event.category('naic:necromancy')
      .style('thaumaturge:infusion')
      .itemIcon('naic:dead_tome')
      .index(7)
      .formula('thaumaturge:victus', 4)
      .formula('thaumaturge:mortuus', 4)
      .formula('thaumaturge:cognitio', 2)
      .requireResearch('thaumaturge:liquid_death')

    event.create('naic:dead_tome')
      .category('naic:necromancy')
      .title('research.naic.dead_tome')
      .position(0, 0)
      .icon('naic:dead_tome')
      .noteAspect('thaumaturge:victus', 6)
      .noteAspect('thaumaturge:mortuus', 6)
      .noteAspect('thaumaturge:cognitio', 4)
      .complexity(3)
      .stage(stage => {
        stage.text('research.naic.dead_tome.stage.0')
        stage.requireResearch('thaumaturge:scanned/aspect/thaumaturge/victus')
        stage.requireResearch('thaumaturge:scanned/aspect/thaumaturge/mortuus')
        stage.obtain('thaumaturge:liquid_death_bucket', 1)
        stage.obtain('minecraft:rotten_flesh', 1)
      })
      .stage(stage => {
        stage.text('research.naic.dead_tome.stage.1')
        stage.recipe('naic:transcript')
        stage.obtain('naic:transcript', 1)
      })
      .stage(stage => {
        stage.text('research.naic.dead_tome.stage.2')
        stage.recipe('naic:strain')
        stage.craft('naic:strain')
      })
      .stage(stage => {
        stage.text('research.naic.dead_tome.stage.3')
        stage.recipe('naic:dead_tome_infusion')
        stage.requireResearch('thaumaturge:infusion')
      })
  })
})()
