// naic_dead_tome_research_lang.js — 死灵知识手册研究页文案（naic 命名空间投稿）
// 包一层 IIFE，避免和仓库里其他投稿的顶层变量撞名。
// 四段：0 观察→翻古籍→付代价拿覆写权  1 覆写抄本→贪婪  2 弄清怎么驱动菌株  3 找载体→注魔
(function () {
  ClientEvents.lang('zh_cn', event => {
    event.add('research_category.naic.necromancy', '魔力与生命的杂项研究')

    event.add('research.naic.dead_tome', '死灵知识手册')

    event.add('research.naic.dead_tome.stage.0', '死亡之水连骨头都化得掉。可把泡过的东西捞出来，上面还挂着生命要素的痕迹——杀不掉的那点生命，一直在。<BR>我翻遍了手边的古籍。有一本只肯说一句：大图书馆存着比书更旧的东西，登记过的记录可以被覆写。<BR>书上还说，取用要付代价。我留下一份死亡之水、一块腐肉，算是登记。')

    event.add('research.naic.dead_tome.stage.1', '覆写成了。笔与墨走一遍，墨迹落在空书上，纸上什么都不活——它就只是抄本。<BR>这不是我要的那份东西。可我读下去，字开始往脑子里长，一层一层的。<BR>我还想要更多。')

    event.add('research.naic.dead_tome.stage.2', '现在我明白它们靠什么动了：不是喂食，是魔力。喂饱只让它们活着，魔力给的是方向——往哪边灌，它们就往哪边长、往哪边补。<BR>它们不复活，只接管：死物上还剩多少能用的，它们吃多少，吃完顺着缺口往回补。补得回是修，补不回就散。<BR>先配一份出来，再谈怎么灌。')

    event.add('research.naic.dead_tome.stage.3', '还差最后一样：载体。载体得是死的——活的它们会先吃空。<BR>我在架子上翻了一整天，最后看向角落里那本抄本：没有菌，没有主，全是字。<BR>就是它。计划到这一步已经完整，只差把魔力接进去。')
  })

  ClientEvents.lang('en_us', event => {
    event.add('research_category.naic.necromancy', 'Miscellaneous Studies of Magic and Life')

    event.add('research.naic.dead_tome', 'Tome of Dead Knowledge')

    event.add('research.naic.dead_tome.stage.0', 'Aqua mortis dissolves bone itself. Yet what comes out of the bath still carries a trace of the Life aspect. That life the water cannot kill was always there.<BR>I went through every old book at hand. One would say only this: the Grand Library keeps things older than books, and a registered record can be overwritten.<BR>It also said that taking costs. I set aside one bucket of aqua mortis and one piece of rotten flesh, as registration.')

    event.add('research.naic.dead_tome.stage.1', 'The overwrite worked. Pen and ink went over the pages once, the marks settled into the blank book, and nothing on the paper is alive. It is only a transcript.<BR>It is not what I wanted. But as I read on, the words started growing into my head, layer after layer.<BR>I want more.')

    event.add('research.naic.dead_tome.stage.2', 'Now I know what makes them move: not feeding, but vis. Feeding only keeps them alive; vis gives them direction. Pour it one way, and they grow and mend that way.<BR>They do not raise the dead, they take over: whatever is still usable in a corpse, they eat, then mend the gaps behind them. Mendable is repair, unmendable is rot.<BR>Mix one first, then we talk about pouring.')

    event.add('research.naic.dead_tome.stage.3', 'Only the carrier is missing. It must be something dead; living matter they would eat hollow first.<BR>I searched the shelves all day, then looked at the transcript in the corner: no strain, no master, nothing but words.<BR>That is the one. The plan is complete; all that is left is to connect the vis.')
  })
})()
