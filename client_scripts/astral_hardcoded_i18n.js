// 星界维度（Astral Dimension）硬编码英文系统消息客户端汉化拦截脚本
// 放置路径：kubejs/client_scripts/astral_hardcoded_i18n.js
// 原理：仅在客户端收到系统消息时做 O(1) 哈希表查表替换，无 Tick 循环，性能开销几乎为零。
(function () {
  var $Component = Java.loadClass('net.minecraft.network.chat.Component')
  var $Minecraft = Java.loadClass('net.minecraft.client.Minecraft')

  // 精确映射表（覆盖 astral_dimension 全部 23 个 MCreator 过程类的 187 条硬编码英文）
  var EXACT_MAP = {
  "§eEvil here is unbound, stretching beyond the limits of flesh or time. Turn back now, unless you're ready to prove your worth against a spiritual force.": "§e此地的邪恶不受束缚，超越了血肉与时间的界限。立刻回头吧，除非你已准备好直面灵体之力、证明自己的价值。",
  "§eUse Velka to remove these blocks.": "§e请使用维尔卡（Velka）来清除这些方块。",
  "It seems that an iron bucket is too weak to hold this liquid.": "铁桶似乎太脆弱了，无法盛装这种液体。",
  "§eUse Void Shards to make an Ender Dragon Statue. It stops Void mobs from spawning in a large area.": "§e使用虚空碎片可制造末影龙雕像，它能阻止大范围内的虚空生物生成。",
  "§7As you struck the final blow, a cold voice drifted through the air: §b“The soul restrains you... kill it, if you must.\"": "§7当你挥出最后一击时，一道冰冷的声音在空中飘散：§b“灵魂束缚着你……若非杀不可，便斩断它吧。”",
  "Velka is no longer yours": "维尔卡不再属于你",
  "Obtain Velka.": "获得维尔卡。",
  "§6This is an Astral Eye. It grants us knowledge, and with knowledge comes great power. It can deactivate Postrum Eyes found in Amethyst Sanctuaries. Up to 2 Astral Eyes can be found within Astral Marble Dungeons.": "§6这是星界之眼。它赐予我们知识，而知识带来强大的力量。它可以停用紫水晶圣殿中的幽珀之眼。每座星界大理石地牢中最多可找到 2 颗星界之眼。",
  "§6You seem lost. Do you need my assistance? Bring me Astral Eyes and the item you wish to know more about.": "§6你看起来有些迷茫，需要我的帮助吗？带给我星界之眼，以及你想进一步了解的物品吧。",
  "§eIf you need help, give me Astral Eyes along with an item.": "§e如果需要帮助，请将星界之眼和你想询问的物品一同交给我。",
  "§6This tool is capable of generating such intense heat that it could erase a body within seconds. It can be used to access the Astral dimension. You can also use it to light Dark Void Bulbs within the Setback dimension.": "§6这件工具能释放出炽烈到足以在数秒内将躯体化为灰烬的高温。它可以用来开启通往星界维度的传送门，也能在逆境维度中点亮暗黑虚空球。",
  "§6Amethyst holds great power here. Broken Amethyst Shards can only be found within Amethyst Sanctuaries. You can use these to craft some impressive items and blocks.": "§6紫水晶在此地蕴含着强大的力量。碎裂紫水晶碎片只能在紫水晶圣殿中找到，可用它们合成一些非常出色的物品与方块。",
  "§6Within the Amethyst Sanctuary, you can unlock lock blocks that contain chests.": "§6在紫水晶圣殿中，你可以解锁装有战利品箱的封印锁块。",
  "§6This is a rare item that can be found in Red Sandstone Towers. You can poison and slow down mobs in an 8-block cube radius by right-clicking on the totem if you have Decay Charges in your inventory.": "§6这是可在红砂岩高塔中找到的稀有物品。当背包中有腐朽充能物时，右键点击该图腾可使 8 格立方体范围内的生物中毒并减速。",
  "§6A gem created by void magic. The Staff of Levitation uses these as ammo.": "§6由虚空魔法凝结而成的宝石。飘浮法杖会消耗它作为弹药。",
  "§6This helmet, dropped by the Void Titan, is particularly strong. It grants its wearer the Lifesteal effect when monsters are nearby. Can be repaired using Obsidian, Gloomy Obsidian or Crying Obsidian.": "§6这顶由虚空泰坦掉落的头盔格外强大。当附近有怪物时，它会赋予佩戴者生命窃取效果。可用黑曜石、幽暗黑曜石或哭泣的黑曜石修复。",
  "§6Burning shards are dropped from Burning Orbs found in fiery forests, but only when broken without silk touch. Can be used to repair blaze daggers.": "§6炽燃碎片由烈焰森林中的炽燃宝珠掉落，但必须不使用精准采集破坏才会掉落。可用于修复烈焰匕首。",
  "§6An Obsidian Bucket is a new type of bucket, designed exclusively to hold a special liquid. It can be crafted using 3 Obsidian and a Broken Amethyst Shard.": "§6黑曜石桶是一种专为盛装特殊液体而设计的新型水桶，可用 3 块黑曜石和 1 块碎裂紫水晶碎片合成。",
  "§6A Void Fang is an item obtained by defeating Void Menaces. It's just a crafting material, it serves no function on its own.": "§6虚空毒牙可通过击败虚空威胁者获得。它只是一种合成材料，本身没有独立功能。",
  "§6A Void Eater is a powerful tool used to destroy Void, open Debris Pane blocks, cure Astral Golems, and extract Ectoplasm from Postrum. It is crafted from 2 Postrum Scales, and 2 Void Fangs.": "§6虚空吞噬者是一件强力工具，可用于摧毁虚空方块、开启碎屑板方块、净化星界傀儡，以及从幽珀中提取灵质。由 2 片幽珀鳞片和 2 颗虚空毒牙合成。",
  "§6Ghost jelly is excellent for crafting new types of glass. It also restores 2 hunger points and 0.3 saturation when eaten.": "§6幽灵果冻非常适合合成各种新型玻璃，食用后还能恢复 2 点饥饿值和 0.3 点饱和度。",
  "§6A tall decorative plant that grows on Moss Blocks within Amethyst Meadows. Wisteria Leaves have a chance to drop Wisteria Roots when broken.": "§6一种生长在紫水晶草甸苔藓块上的高大装饰植物。破坏紫藤树叶时有概率掉落紫藤根。",
  "§6A mossy bush that comes in 2 sizes: small and large. You can craft Small Moss Bushes using Moss Blocks.": "§6一种分为大小两种尺寸的苔藓灌木，可用苔藓块合成小型苔藓灌木。",
  "§6A Golden Bone is an item that can be crafted using 8 Gold Blocks and a Bone. Using a Golden Bone, the player can craft 3 Golden Bone Meals.": "§6金骨头可用 8 块金块和 1 根骨头合成，用 1 根金骨头可以合成 3 份金骨粉。",
  "§6This tool allows items to be used in unique and beneficial ways that wouldn't be possible otherwise. Can be obtained by defeating the Void Visage.": "§6这件工具能让物品以原本无法实现的独特而有益的方式发挥作用，可通过击败虚空幻容获得。",
  "§6Sludge bricks are obtained by smelting Sludge blocks. Using 4 Sludge Bricks, you can craft a new type of brick block!": "§6淤泥砖可通过烧炼淤泥块获得，用 4 块淤泥砖即可合成一种新的砖块！",
  "§6This item can be obtained by punching a Pigail. Throwable; has a chance to strike lightning. Can be used to create Ranged Astral Golems.": "§6空手击打猪尾兽即可获得此物。可投掷，命中时有概率召唤闪电；也可用于制造远程星界傀儡。",
  "§6A tear dropped by Storm Whisps. You can use these to create 2 electrified items.": "§6风暴幽灵掉落的泪滴，可用它制造 2 种通电物品。",
  "§6A clock that works with XP points. If you have more than 10 XP you can summon a thunderstorm.": "§6一座依靠经验值运转的时钟。当你拥有超过 10 点经验值时，可用它召唤一场雷暴。",
  "§6You can turn Shade Chests and Faded Lanterns invisible by right-clicking on them with a Faded Star. A Slurker always drops one Faded Star.": "§6用褪色之星右键点击暗影箱或褪色灯笼，可以使其隐形。潜伏者必定掉落 1 颗褪色之星。",
  "§6A tough piece of leather once shed by a Void Centipede. It can be used to craft Harsh Leather armor, offering protection against Void Liquid.": "§6虚空蜈蚣蜕下的坚韧皮革。可用它制作凛荒皮甲，提供抵御虚空液体的防护。",
  "§6It definitely seems dead. I'm sure it could be revived using the Lifesteal effect.": "§6它看起来确实已经死透了……不过我敢肯定，用生命窃取效果能让它重获生机。",
  "§6The fragments of a celestial being. You can use them to create wonderful things.": "§6天界存在的残片，你可以用它们创造出奇妙的造物。",
  "§6Can be smelted into an Astranite Ingot. You can craft a block using 9 of these for saving space.": "§6可烧炼为星界铁锭。用 9 个即可合成压缩方块以节省空间。",
  "§6A metal stronger than iron but weaker than diamond. Besides tools and armor, it can be used to craft new items.": "§6一种强于铁但弱于钻石的金属。除了工具与护甲外，还能用来合成多种新物品。",
  "§6A dagger capable of igniting mobs without the Fire Aspect enchantment. It can be repaired using Burning Shards.": "§6一把无需火焰附加附魔就能点燃目标的匕首，可用炽燃碎片修复。",
  "§6A cauldron crafted from 7 Astranite Ingots and a Soul Block. It can imprint up to 8 unique patterns onto jelly glass when used with a ghost jelly.": "§6由 7 个星界铁锭和 1 块灵魂块合成的炼药锅。配合幽灵果冻使用时，可在果冻玻璃上拓印出最多 8 种独特纹样。",
  "§6A disgusting piece of meat dropped by a Pigail. Cook it before eating it, trust me.": "§6猪尾兽掉落的恶心肉块。听我的，吃之前一定要烤熟。",
  "§6Moonbubbles can be launched with an Elite Bubble Blower, which is found in the Lunar Base Ruins. Can be used to craft Moonfoam.": "§6月泡可用在月球基地遗迹中找到的精英泡泡机发射，也可用于合成月沫。",
  "§6Seeds that can only be planted on a Blooming Dread block. These can only be obtained in Tormented Mansions.": "§6只能种植在绽放恐惧方块上的种子，仅可在苦痛府邸中获得。",
  "§6Seeds that can only be planted on a Blooming Dread block. Lunar Base Ruins can contain up to 3 seeds.": "§6只能种植在绽放恐惧方块上的种子。每处月球基地遗迹中最多可找到 3 颗。",
  "§6Seeds that can only be planted on a Blooming Dread block. Lava Wells can contain up to 6 seeds.": "§6只能种植在绽放恐惧方块上的种子。每处熔岩井中最多可找到 6 颗。",
  "§6A strange berry that gives Saturation and Weakness effects when eaten. Can be used to bake a Ghoulish Pie.": "§6一种奇异的浆果，食用后会获得饱和与虚弱效果，可用于烘焙食尸鬼派。",
  "§6It would be wise to eat this while having Fire Resistance effect, otherwise, well... You'll burn this place up including yourself. Excluding arson, this can be used to bake a Hot Cake, or to make Chili Beans.": "§6最好在拥有防火效果时再吃它，否则……你会连同自己一起把这里烧成灰。除了纵火之外，它还可以用来烘焙辣味蛋糕或制作辣椒豆。",
  "§6Consuming a Lunar Beetroot causes nearby entities to glow, revealing caves or showing how many mobs are lurking inside a structure. It can also be used to craft a Sparkly Cake.": "§6食用月光甜菜根会让周围的实体发光，便于探明洞穴或查看建筑内潜伏着多少怪物。也可用于制作闪耀蛋糕。",
  "§6This block is uncommon in the Astral dimension but very common in the Setback. Using 6 Dead Postrum, 2 Burning Shards, and a Magma Puffball, you can craft a Scorcher.": "§6这种方块在星界维度中并不常见，但在逆境维度中随处可见。用 6 块死寂幽珀、2 块炽燃碎片和 1 个岩浆马勃即可合成炙烤器。",
  "§6Using a Void Eater, you can take out the Ectoplasm from the Postrum, killing it in the process, which results in it turning into a Dead Postrum. This block is generated as part of the Postrum Meteorites located in the Astral dimension and the Postrum Cliffs situated in the Setback.": "§6使用虚空吞噬者可以从幽珀中抽取灵质，同时杀死幽珀并将其转化为死寂幽珀。它生成于星界维度的幽珀陨石和逆境维度的幽珀悬崖中。",
  "§6In some Faded Fortresses, feeding Nantas with this can cause them to drop a Nanta Pearl.": "§6在某些褪色要塞中，用此物喂食纳塔（Nanta）会让它们掉落纳塔珍珠。",
  "§6Postrum Scales are obtainable by killing Scourges and Smash Beetles, or by depleting Postrum Cells. Crafting a Void Eater requires 2 Postrum Scales and 2 Void Fangs. It is also a key component in crafting an Apocalyptic Bowl.": "§6幽珀鳞片可通过击杀灾祸兽、猛击甲虫或耗尽幽珀单元获得。合成虚空吞噬者需要 2 片幽珀鳞片和 2 颗虚空毒牙；它也是合成天启之碗的关键材料。",
  "§6Twisted Coral blocks die when they are exposed to water.": "§6扭曲珊瑚块一旦接触到水就会死亡。",
  "§6When a Pigail is fitted with an electrified saddle, a speed boost will be given to it when electric vines are touched.": "§6当猪尾兽装备通电鞍后，接触电藤时会获得速度爆发加成。",
  "§6Ectoplasm can be obtained by using a Void Eater on a Postrum block. You can use it to bake Astral Cakes, craft an Apocalyptic Bowl, feed Velka, or create an Ectoplasm Bridge with the Astral Amulet. It can be transformed into Astral Ectoplasm using the Astral Transmitter.": "§6对幽珀方块使用虚空吞噬者即可获得灵质。它可用于烘焙星界蛋糕、合成天启之碗、喂养维尔卡，或配合星界护符架设灵质桥梁；也能通过星界传输仪转化为星界灵质。",
  "§6Each slice of this cake restores 2 hunger points and gives you the Fire Trail effect. It can be found rarely in Lunar Base chests.": "§6每片蛋糕恢复 2 点饥饿值并赋予火焰轨迹效果，偶见于月球基地宝箱中。",
  "§6Each slice restores 2 hunger points and causes nearby entities to glow. It can be found rarely in Tormented Mansions.": "§6每片恢复 2 点饥饿值并让周围实体发光，偶见于苦痛府邸中。",
  "§6Each slice restores 2 hunger points and applies the Saturation and Weakness effects. It can be found rarely in Electric Swamp Huts.": "§6每片恢复 2 点饥饿值并施加饱和与虚弱效果，偶见于雷电沼泽小屋中。",
  "§6When equipped in the chestplate slot, it grants 1 defense point and Regeneration effect. It can also be offered to an Astral Golem.": "§6装备在胸甲槽位时，提供 1 点护甲值与生命恢复效果；也可以献给星界傀儡。",
  "§6This orb is fueled by fire and emits a light level of 15. When broken without Silk Touch, it drops up to 7 Burning Shards.": "§6这颗宝珠由火焰驱动，发光等级为 15。不使用精准采集破坏时，最多掉落 7 块炽燃碎片。",
  "§6This obsidian emits a light level of 15. It makes up the frame of the Astral Portal.": "§6这种黑曜石的发光等级为 15，是构筑星界传送门框架的材料。",
  "§6Ah, I see you are interested in souls too. That's why you came here? Well, this block contains more than enough souls for you. It can look pretty in the dark because it glows. Soul tulips can spread on top of this block.": "§6啊，看来你也对灵魂很感兴趣，这就是你来这里的原因吗？好吧，这块方块里的灵魂多得足够你用了。它在黑暗中会发光，挺好看的，灵魂郁金香还能在它上面蔓延。",
  "§6This tulip has been fused with amethyst, making it emit light. You can use this to craft Purple Dye. If you use Bone Meal on a Crystallized Astral Stone, it causes an Amethyst Tulip to grow on it.": "§6这种郁金香融合了紫水晶，因此会发光。可用它合成紫色染料。对结晶星界石使用骨粉可以催生紫水晶郁金香。",
  "§6An Amethyst Lantern is a decorative light-emitting block that occasionally emits amethyst particles.": "§6紫水晶灯笼是一种装饰性照明方块，偶尔会散发出紫水晶粒子。",
  "§6I see you are tampering with the Void, a remarkable feat. Most beings that interacted with it have perished. Place a torch or lantern on it, and the mycelium may shatter it.": "§6看来你正在摆弄虚空，真是了不起的壮举。绝大多数接触过它的生灵都已陨落。如果在它上面放火把或灯笼，菌丝可能会把它们震碎。",
  "§6This mushroom is very deadly, but if you combine it with a Fiery Mushroom and a Bowl, then you can get a Mushroom Stew.": "§6这种蘑菇剧毒无比，但如果将它与烈焰蘑菇和碗组合，就能做出蘑菇煲。",
  "§6This form of coal generates in the Astral dimension from Y level -8 to 80 in blobs of 2-16.": "§6这种煤炭生成于星界维度 Y=-8 至 80 层，每簇 2–16 块。",
  "§6This ore generates in the Astral dimension from Y level -40 to -12 in blobs of 1-9. It can drop up to 4 Void Gems without Silk Touch.": "§6这种矿石生成于星界维度 Y=-40 至 -12 层，每簇 1–9 块。不使用精准采集时最多掉落 4 颗虚空宝石。",
  "§6A pillar made of a Void Mycelium and 2 Blocks of Void. If you possess both a Void Pillar and an Astral Altar, place the Pillar atop a Void Portal block. Then set the Altar on the Void Pillar to summon the Void Titan.": "§6由 1 块虚空菌丝和 2 块虚空块制成的立柱。当你同时拥有虚空立柱与星界祭坛时，将立柱放在虚空传送门方块上，再把祭坛放上立柱，即可召唤虚空泰坦。",
  "§6This ore generates in Astral Badlands from Y level 32 to 75 in blobs of 1-9.": "§6这种矿石生成于星界恶地 Y=32 至 75 层，每簇 1–9 块。",
  "§6A white pumpkin... I think I've seen something like this before. Anyways, these pumpkins generate in Sludgy Wastelands and Soul Fiery Forests. You can also create one by placing a Pumpkin on a Soul Block.": "§6一颗白色的南瓜……我好像以前见过类似的东西。总之，它们生成于淤泥荒原和灵魂烈焰森林中，你也可以把普通南瓜放在灵魂块上来制造它。",
  "§6This can be either equipped as a helmet or used to craft a Soul Jack'o Lantern. It is also required to create an Ender Dragon Statue that prevents Void mobs from spawning in a large area.": "§6它既可以戴在头上充当头盔，也可以用来合成灵魂南瓜灯；同时还是制造末影龙雕像（可阻止大范围虚空生物生成）的必需材料。",
  "§6Perfect Halloween decoration! Just don't let the souls escape... Haha... Ha.": "§6完美的万圣节装饰！只要别让里面的灵魂跑出来就行……哈哈……哈。",
  "§6You are nearing the moment of reckoning with the Void Titan. Find the Void Egg and possess both the Void Pillar and the Altar, place the Pillar atop the Void Portal and set the Altar on the Pillar.": "§6你已逼近与虚空泰坦清算的时刻。找到虚空蛋，备齐虚空立柱和星界祭坛，将立柱放在虚空传送门上，再把祭坛安放于立柱之巅。",
  "§6An Obsidian infused with Void magic. It grants passage into the Setback, a very dark and hostile dimension.": "§6注入了虚空魔力的黑曜石，可开启通往黑暗而凶险的逆境维度的通道。",
  "§6Tough armor that grants resistance against knockback. Defeating Wrecked Guards may cause them to drop this armor.": "§6提供抗击退效果的坚固护甲，击败残骸守卫时有概率掉落。",
  "§6If you collide with this eye, it shuts tight, but when open, it is always watching.": "§6如果你撞上这只眼睛，它会紧紧闭上；但只要睁开，它就始终在注视着你。",
  "§6Vines infused with electric energy. They can be used to craft Electrified Moss or to accelerate Pigails when equipped with an Electrified Saddle.": "§6蕴含电能的藤蔓。可用于合成通电苔藓，或在猪尾兽装备通电鞍时为其加速。",
  "§6Step into water with Electrified Moss beneath it, and you're in for a shocking surprise.": "§6踩进底下铺着通电苔藓的水里，你会收获一份令人“震撼”的惊喜。",
  "§6A sinister upgrade to the Magma Block, this one inflicts the Hunger effect on contact. Combine 2 of these with 2 Faded Stones to forge Outer Debris blocks.": "§6岩浆块的阴险升级版，触碰时会施加饥饿效果。将 2 块此方块与 2 块褪色石组合可锻造外域碎屑块。",
  "§6Stone that has almost faded away. But it's still stone.": "§6几乎快要消逝殆尽的石头……但终究还是石头。",
  "§6It looks cool. I'll overlook the fact that smelting Void Mycelium causes its insides to burn out, which is essentially murder.": "§6看起来挺酷的。我就睁一只眼闭一只眼，不管烧炼虚空菌丝会让它内部活活烧焦——这本质上可是谋杀啊。",
  "§6If you have trust issues, then with the help of a Faded Star, you can make this chest invisible. Not even your friend could find it.": "§6如果你有信任危机，借助褪色之星就能让这个箱子彻底隐形——连你的朋友都找不到。",
  "§6A good old rose, blooming like time stood still.": "§6一朵经典的老派玫瑰，宛如时间静止般静静绽放。",
  "§6A worm eye is no good food for you, but it’ll tame a Baby Amethyst Crawler.": "§6蠕虫之眼对你来说可不是什么好食物，但用它能驯服幼年紫水晶爬虫。",
  "§6If you are planning to stay here for a while, then I'd definitely recommend getting at least 1 piece of Harsh Leather armor because it will protect you from Void Liquid.": "§6如果你打算在这里待上一阵子，我强烈建议至少穿上一件凛荒皮甲，因为它能保护你免受虚空液体的伤害。",
  "§6Use a Faded Star to make the lantern disappear. The light? It stays.": "§6用褪色之星可以让灯笼隐形。至于光亮？它依然留着。",
  "§6A pretty-looking plant that can be corrupted with a Void Mycelium.": "§6一种漂亮的植物，可以被虚空菌丝腐化。",
  "§6This unyielding stone once defined only the Setback dimension. Now it's showing up in the Astral dimension too.": "§6这种顽固坚硬的岩石曾经只属于逆境维度，如今却也开始出现在星界维度之中。",
  "§6Harsh vines will damage anything that collides with them. You can use 3 of these for crafting a Blooming Dread block.": "§6凛荒藤蔓会伤害一切触碰它的生物。用 3 根凛荒藤蔓可以合成绽放恐惧方块。",
  "§6A well deserved trophy. Where will you put it?": "§6实至名归的战利品奖杯。你打算把它摆在哪里？",
  "§6A block that is used to grow seeds found only in the Astral dimension.": "§6一种用来培育仅存于星界维度的特殊种子的方块。",
  "§6A bright and magical block that can be used for building or to make Astral Golems.": "§6一种明亮而富有魔力的方块，可用于建筑或制造星界傀儡。",
  "§6Crack this egg carefully: a Baby Amethyst Crawler might be inside.": "§6小心敲开这颗蛋：里面可能藏着一只幼年紫水晶爬虫。",
  "§6Once gray, this stone now glows with a void-touched violet. It makes up the majority of the Astral dimension.": "§6曾经灰暗的岩石，如今泛着被虚空浸染的幽紫微光，构成了星界维度的主体。",
  "§6This ore generates in the Astral dimension from Y level -44 to 10 in blobs of 2-8. It can drop up to 2 Raw Astranite without Silk Touch.": "§6这种矿石生成于星界维度 Y=-44 至 10 层，每簇 2–8 块。不使用精准采集时最多掉落 2 个粗星界铁。",
  "§6A block made of 9 Astranite Ingots. Using this and an Astral Marble you can make a Reinforced Astral Marble. It can even power a Beacon.": "§6由 9 个星界铁锭合成的方块。用它和星界大理石可合成强化星界大理石，它甚至能为信标充能。",
  "§6A flower that can be used to craft orange dye. Fiery hummingbirds follow you if you are holding this.": "§6一种可用于制作橙色染料的花朵。手持此花时，烈焰蜂鸟会跟随着你。",
  "§6Place a Carved Pumpkin on top of this block to summon an Astral Golem, who will fight for you.": "§6在此方块顶部放上雕刻南瓜，即可召唤为你而战的星界傀儡。",
  "§6A bubble blower so elite that you can shoot massive bubbles with it if you have Moonbubbles. It can be upgraded using a Lucid Upgrade and a Lucid Ingot.": "§6极其精锐的泡泡机，只要携带月泡就能发射巨型泡泡。可用澄明锻造模板和澄明锭进行升级。",
  "§6A staff that uses Void Gems as ammo. Shoot with it and you'll leave behind a row of Shulker Bullets.": "§6以虚空宝石作为弹药的法杖。发射后会在轨迹上留下一连串潜影贝导弹。",
  "§6By deactivating a Postrum Cell, the cell is emptied—ready to receive the substance. Once poured in, the summoning begins... and the Jailor awakens.": "§6停用幽珀单元后，单元会被清空，准备接纳容器中的物质。一旦倾倒进去，召唤仪式便会启动……狱卒随之苏醒。",
  "§6A corrupted block that is found underground. You can cure it using a Void Eater.": "§6一种在地下发现的腐化方块，你可以用虚空吞噬者净化它。",
  "§6This soil forms deep beneath the surface of the Astral dimension. It supports select plant life, such as Ginger Roots when placed upon it.": "§6这种土壤形成于星界维度地表深处，可培育特定植物（例如在其上种植姜根）。",
  "§6This volatile mushroom ignites when using Flint and Steel, erupting in a fiery explosion that unleashes lava. It can be found underground on top of Harsh Soil. A single Magma Puffball is essential to craft a Scorcher.": "§6这种不稳定的蘑菇用打火石点燃后会剧烈爆炸并喷涌熔岩，可在地下凛荒土上找到。合成炙烤器必须用到 1 个岩浆马勃。",
  "§6Postrum Orbs are rare items left behind by the Jailor upon defeat.": "§6幽珀宝珠是击败狱卒后遗落的稀有战利品。",
  "§6Seeds that can only be planted on a Blooming Dread block. A Fatal Shroom can drop up to 2 seeds.": "§6只能种植在绽放恐惧方块上的种子。致命蘑菇最多可掉落 2 颗种子。",
  "§6Healthy beans that boost your health. These can be combined with a Void Fang.": "§6能提升生命值的健康豆子，还可以与虚空毒牙结合使用。",
  "§6This strange item can be used to brew Thorny potions.": "§6这种奇特的物品可用于酿造荆棘药水。",
  "§6A sting dropped by a Solar Hornet. It can be used to brew Poison Resistance potions.": "§6烈日大黄蜂掉落的毒刺，可用于酿造抗毒药水。",
  "§6When activated with Magma Cream, this block ignites nearby adult livestock—Pigs, Cows, Sheep, and Chickens. Its fiery radius can be expanded with Coal Blocks.": "§6用岩浆膏激活后，此方块会点燃附近的成年家畜（猪、牛、羊、鸡）。放置煤炭块可扩展其燃烧范围。",
  "§6This can be obtained by shearing a Fiery Hummingbird. It can be used to craft a Membrane of Flight.": "§6修剪烈焰蜂鸟即可获得此物，可用于合成飞行之膜。",
  "§6In the Amethyst Sanctuary, a Postrum Cell can only be deactivated by fusing an Astral Eye with 4 Broken Amethyst Shards.": "§6在紫水晶圣殿中，只有将星界之眼与 4 块碎裂紫水晶碎片融合，才能停用幽珀单元。",
  "§6A heavily reinforced block that responds only to a Void Eater. Once opened, it remains active for 30 seconds before sealing shut. Tough enough to withstand powerful explosions.": "§6一种经过重度强化的方块，仅对虚空吞噬者有反应。开启后会保持 30 秒随后重新封闭，坚固到足以抵御剧烈爆炸。",
  "§6A membrane dropped by a Solar Hornet. This is required to craft a Membrane of Flight, which can be used to brew Flight potions that grant you the ability to fly.": "§6烈日大黄蜂掉落的翼膜，是合成飞行之膜的必需材料；飞行之膜可酿造赋予飞行能力的飞行药水。",
  "§6A decorative block made using 4 Solar Pulps. These blocks make up Solar Hives, which are inhabited by Solar Hornets.": "§6由 4 份烈日果浆制成的装饰方块，构成了烈日大黄蜂栖息的烈日蜂巢。",
  "§6Smelting Solar Shrubs results in Solar Pulps. Using 4 Solar Pulps, you can craft a Solar Pulp Block.": "§6烧炼烈日灌木可得到烈日果浆，4 份烈日果浆可合成 1 块烈日果浆块。",
  "§6This block is very common in the Pyrite Lunar Fields. You can use it for building or to make Pyrite Coins, which can open a Pyrite Treasury found in the Setback within Postrum Temples.": "§6这种方块在黄铁月原中十分常见。可用于建筑或铸造黄铁币，而黄铁币可开启逆境维度幽珀神殿中的黄铁宝库。",
  "§6A cluster of Pyrite, which can generate on top of Pyrite blocks found in Pyrite Lunar Fields.": "§6生成于黄铁月原黄铁块顶部的黄铁簇。",
  "§6The Skin of Night, dropped by Ghouls underground. You can use these to craft a Pajama.": "§6地下食尸鬼掉落的夜之皮，可用它们缝制睡衣套装。",
  "§6Wearing this armor while sleeping gives you a health boost.": "§6睡觉时穿着这套护甲会为你提供生命提升效果。",
  "§6Within Postrum Temples you can find a Pyrite Treasury that can be opened using 64 Pyrite Coins.": "§6在幽珀神殿中你能找到黄铁宝库，消耗 64 枚黄铁币即可将其开启。",
  "§6A Pyrite Potato can be crafted using 2 Pyrite Clusters and a Potato. Eating it gives you Night Vision and Mining Fatigue, and also removes the Hunger effect.": "§6黄铁马铃薯可用 2 个黄铁簇和 1 个马铃薯合成。食用后获得夜视与挖掘疲劳，同时清除饥饿效果。",
  "§6Hold this heart in your off-hand while wielding an Astral Amulet, and you'll be granted Instant Health. It can only be obtained from a Pyrite Treasury.": "§6副手握持此心、主手使用星界护符时，你会获得瞬间治疗效果。该物品仅能从黄铁宝库中获取。",
  "§6Ginger roots grow below the surface atop of Harsh Soil. It is a key ingredient for a healthy Carrot Ginger Soup and Astral Cookies.": "§6姜根生长在地下凛荒土之上，是制作健康胡萝卜姜汤与星界曲奇的关键食材。",
  "§6It's nice and healthy, restores 5 hunger points and 0.2 saturation when consumed.": "§6既美味又健康，食用后恢复 5 点饥饿值和 0.2 点饱和度。",
  "§6Restores 6 hunger points and 0.4 saturation when consumed. I'd love to try it... if only I had a mouth to eat with.": "§6食用后恢复 6 点饥饿值和 0.4 点饱和度。我也好想尝一口……如果我有嘴的话。",
  "§6A tiny vegetable known as the Ronion, found sprouting from its stem in Lunar Spike biomes. Break the stem to harvest it. It restores 1 hunger point and 0.2 saturation, and it can be consumed in the blink of an eye.": "§6一种名为圆葱（Ronion）的小巧蔬菜，生长在月尖峰群系的茎干上，破坏茎干即可采收。恢复 1 点饥饿值和 0.2 点饱和度，转眼间就能吃完。",
  "§6A meatball dropped by a Meat Slime. Restores 3 hunger points and 0.4 saturation when consumed.": "§6肉史莱姆掉落的肉丸，食用后恢复 3 点饥饿值和 0.4 点饱和度。",
  "§6Kind of gruesome. What if I tell you it could be even creepier? Just combine it with a Sludge block.": "§6挺渗人的。要是告诉你它还能更诡异呢？把它和淤泥块合在一起试试。",
  "§6A Nanta Star is a special Faded Star that has been fused with 4 Nanta Pearls. You can use this to access the Setback dimension or to craft a Postrum Star Rod.": "§6纳塔之星是融合了 4 颗纳塔珍珠的特殊褪色之星。可用它进入逆境维度，或合成幽珀星杖。",
  "§6It's a tainted ice, cold and pulsating with unsteady energy. Break it, and it releases Void Liquid. Can be used to craft Harsh Icicles.": "§6一种被污染的寒冰，冰冷且脉动着不稳定的能量。破坏它会释放虚空液体，可用于合成凛荒冰锥。",
  "§6Corrupted wood that has been hardened due to the harsh conditions of the Setback, so you need to use a pickaxe to break this efficiently. You can use an Upgraded Void Eater to cure these.": "§6在逆境维度严酷环境下硬化了的腐化木材，必须用镐才能高效开采。你可以使用升级版虚空吞噬者净化它们。",
  "§6These icicles hang down from sick trees found in the Setback. You can craft one using 4 Harsh Ice.": "§6悬挂在逆境维度病树上的冰锥，可用 4 块凛荒冰合成 1 根。",
  "§6A crystal created by Slurkers to aid the Void Visage. Once used to corrupt the Astral dimension, especially its lower reaches. Now holds the power, in the right hands, to undo the Void Liquid.": "§6潜伏者为协助虚空幻容而制造的水晶。它曾被用来腐化星界维度及其深处，如今在正确的人手中，却蕴含着逆转虚空液体的力量。",
  "§6When wielding an Astral Amulet and holding an Arrow Caller in your off-hand, you can unleash falling arrows. Warlocks can drop up to 12 Arrow Callers.": "§6主手持星界护符、副手持召箭器时，可以降下箭雨。术士最多掉落 12 个召箭器。",
  "§6A sacred stone that was blessed with the hope that its bearer might one day rise against the Void Visage. It is stronger than Netherite, and it is well hidden in the Setback. It carries the dreams of those lost to the Void.": "§6承载着希望祝福的神圣之石——愿其持有者有朝一日能挺身对抗虚空幻容。它比下界合金更坚韧，深藏于逆境维度，寄托着失落于虚空之人的梦境。",
  "§6This rock is the strongest material you'll find in the Setback. It is even stronger than Netherite. Using 8 Lucid Rocks and a Pure Void, which can be obtained by curing 64 corrupted blocks, you can craft a Lucid Ingot.": "§6这是你在逆境维度中能找到的最强材料，甚至超越了下界合金。用 8 块澄明岩和 1 份纯净虚空（通过净化 64 个腐化方块获得）即可合成澄明锭。",
  "§6With a Glint and Steel you can reignite their light.": "§6用星尘打火石就能重新点燃它们的光芒。",
  "§6An ingot that can be used to upgrade Netherite equipment.": "§6一种可用于升级下界合金装备的金属锭。",
  "§6Lucid armor and tools surpass even Netherite in both strength and durability.": "§6澄明护甲与工具在强度和耐久度上均超越下界合金。",
  "§6Agitates nearby Bovelins in the Setback when rung, causing them to turn on each other and attack any other mobs nearby.": "§6摇响时会激怒逆境维度中附近的牛兽（Bovelin），令它们自相残杀并攻击周围的一切生物。",
  "§6A more powerful Void Eater. Can destroy a big chunk of Void Mycelium at once, cure 64 corrupted blocks, and give you Pure Void. It has more durability and efficiency than a normal Void Eater.": "§6更强大的虚空吞噬者。可一次性清除大片虚空菌丝、净化 64 个腐化方块并产出纯净虚空，耐久和效率也远超普通版本。",
  "§6Soul tulips can spread when placed on top of Soul Blocks.": "§6灵魂郁金香放置在灵魂块上时会逐渐蔓延。",
  "§6These blocks of pure darkness form the foundation of the Dark Hives within the Setback. When stepped on, they briefly reveal glowing footprints. It can be used to craft Glimmering Darkness.": "§6这些纯粹的黑暗方块构成了逆境维度中暗黑蜂巢的基座。踩上去时会短暂显现发光的脚印，可用于合成微光暗块。",
  "§6This old diary once belonged to a warrior. Its cracked leather binding holds memories etched in ink and void. It has only one page remaining.": "§6这本破旧的日记曾属于一位战士。开裂的皮革封面里封存着以墨水与虚空刻下的记忆，如今只剩下最后一页。",
  "§6Rare seeds that can only be planted in Blooming Dread blocks. Dropped by withered Dragon Fruit Plants found in the Setback.": "§6只能种植在绽放恐惧方块上的稀有种子，由逆境维度中枯萎的火龙果植株掉落。",
  "§6Eating this fruit grants you resistance against the Thorny effect that damages you while jumping.": "§6食用这种果实会赋予你抵御“荆棘”效果（跳跃时受伤）的抗性。",
  "§6This altar is reminiscent of the Astral Altar. Bring the altar along with a Sun Pillar to the Setback, and then locate the Crystal Pool, which is the tower that sources the corruption in the lower reaches. Be sure to bring your best gear.": "§6这座祭坛令人想起星界祭坛。带上它和太阳立柱前往逆境维度，寻找导致深处腐化蔓延的高塔——水晶池。务必带齐你最好的装备。",
  "§6This helmet sucks the life out of anything that targets you. It is way more effective than the Titan Helmet.": "§6这顶头盔会吸取任何锁定你为目标的敌人的生命力，效果远胜泰坦头盔。",
  "§6A relic that is capable of carrying souls across realms.": "§6一件能够跨越界域承载灵魂的遗物。",
  "§6A relic that is capable of carrying souls across realms. It looks to be full. You've been loyal. Why falter now? Obey. It has enough souls to toy with you and then crush you.": "§6一件能够跨越界域承载灵魂的遗物。它似乎已经满溢了。你一直都很忠诚，为何此刻动摇？服从吧。它积攒的灵魂足够先戏弄你一番，再将你彻底碾碎。",
  "§6A relic, once brimming with countless spirits, now holds only one. Too many were consumed in its name, all to bring one back. And now it's trapped once again. It can be used to open the Astral Transmitter.": "§6曾经盛满无数魂灵的遗物，如今只剩下一缕。太多灵魂曾以它之名被吞噬，只为唤回那一个……而如今它再次被囚禁。它可用于开启星界传输仪。",
  "§6An item that can be received by purifying 64 corrupted items in your off-hand using an Upgraded Void Eater.": "§6使用升级版虚空吞噬者净化副手中的 64 个腐化物品即可获得此物。",
  "§6Trophy of the Astral Champion. You can make it spiiiiin.": "§6星界冠军的奖杯。你可以让它转转转转起来！",
  "§6Sword of the Astral Champion. You can shoot fireballs with this if you have Fire Charges.": "§6星界冠军之剑。当背包里有火焰弹时，可以用它发射火球。",
  "§6Crystal Chunks are dropped exclusively by Nosts, hostile mobs that inhabit cold biomes within the Setback dimension.": "§6水晶簇块仅由栖息在逆境维度寒冷群系中的敌对生物诺斯特（Nost）掉落。",
  "§6This powerful item uses Moonbubbles as ammo to shoot projectiles, which can break most blocks, excluding tough ones like Obsidian and Bedrock. It can be found naturally in Harsh Ice Keeps.": "§6这件强力道具以月泡为弹药发射抛射物，能破坏除黑曜石与基岩等高硬度方块外的大多数方块，自然生成于凛荒冰堡中。",
  "§6What a magnificent block. It was made using 4 Void Darkness and a Crystal Chunk, which causes tiny stars to shimmer within the shadows.": "§6多么壮丽的方块！它由 4 块虚空暗块和 1 块水晶簇块制成，让微小的星辰在暗影之中闪烁。",
  "§6Extremely slippery ice, more slippery than Blue Ice.": "§6极其光滑的冰，比蓝冰还要滑。",
  "§6When you eat this type of flesh, you gain the Vanisher effect. The Vanisher effect boosts your movement speed and makes you invisible while sneaking.": "§6吃下这种肉后会获得隐匿者效果：提升移动速度，并在潜行时进入隐身状态。",
  "§6This crystal fires an Icy Snowball in the direction it faces when powered by redstone. Icy Snowballs can break many blocks, except those with high blast resistance, such as Obsidian and Bedrock.": "§6通入红石信号后，这颗水晶会朝其面向方向发射冰霜雪球，可摧毁除黑曜石、基岩等高防爆方块外的许多方块。",
  "§6This can be used to brew Flight potions with a Brewing Stand.": "§6可在酿造台中用于酿造飞行药水。",
  "§6This pretty block can be found underground in every biome within the Astral dimension. It generates in different forms from Y level 25 to -43: spikes, large rings, and columns. Can drop up to 4 Rose Quartz when broken without Silk Touch.": "§6这种漂亮的方块可在星界维度所有群系的地下找到，于 Y=25 至 -43 层以尖刺、巨环与石柱形态生成。不使用精准采集最多掉落 4 块玫瑰石英。",
  "§6An uncommon material that can only be found in the Astral dimension underground in the form of rose spikes, columns, and rings.": "§6仅见于星界维度地下的稀有材料，以玫瑰尖刺、石柱和巨环形态分布。",
  "§6Right-clicking with it applies Haste effect on the Player for a minute. Applies Mining Fatigue to the target for a minute upon hit. Can be used to give Resistance effect to Astral Golems for 5 minutes.": "§6右键使用可赋予自身 1 分钟急迫效果，击中目标时施加 1 分钟挖掘疲劳；也可用来给星界傀儡赋予 5 分钟抗性提升。",
  "§6An item that can only be obtained by killing Fatal Menace mobs. It can be used to craft Rose Shields, which have more durability, and you get Resistance and Regeneration effects while blocking.": "§6仅可通过击杀致命威胁者获得。可用于合成玫瑰盾牌——它耐久更高，且格挡时会赋予抗性提升与生命恢复效果。",
  "§6Makes you bounce when falling. The bigger the fall distance, the bigger the bounce, though it has a limit, and sneaking reduces the bounce. It can be repaired using Slimeballs.": "§6让你在坠落时弹起：坠落高度越高弹得越高（存在上限），潜行可降低弹跳高度。可用粘液球修复。",
  "§6Gives immunity against Void Magma and allows you to walk on Void Liquid, which is transformed into Void Magma in the process. It can be worn in the chestplate slot.": "§6赋予对虚空岩浆的免疫，并让你能够在虚空液体表面行走（同时将其转化为虚空岩浆）。可穿戴在胸甲槽位。",
  "§6An item that can only be obtained by killing Rachors. It can be used to craft a Void Necklace, a Rachor Trap, or Bone Meal.": "§6仅可通过击杀拉科尔（Rachor）获得。可用于合成虚空项链、拉科尔陷阱或骨粉。",
  "§6A dangerous block that inflicts damage and slowness when collided with. It can be made invisible using a Faded Star.": "§6一种危险的方块，触碰会造成伤害并施加缓慢。可用褪色之星使其隐形。",
  "§6Functions as a pickaxe, with stats similar to a Diamond Pickaxe. Breaking blocks while carrying Pyrite Clusters consumes one cluster at a time, granting 5 XP per cluster.": "§6作为镐使用，属性与钻石镐相近。携带黄铁簇挖掘方块时每次会消耗 1 个黄铁簇，并为你提供 5 点经验值。",
  "§6This weapon uses Dead Postrum blocks as ammo to shoot projectiles that give the target Weakness effect. Similar to the Jailor's projectiles, this wand creates Spark Clouds too.": "§6这把武器以死寂幽珀方块作为弹药，发射令目标虚弱的抛射物；与狱卒的弹幕类似，这根法杖也会生成火花云。",
  "§6With the help of the Astral Transmitter you managed to enchant Ectoplasm, impressive! The influence of souls is already strong within Ectoplasm. When they are connected to the Astral Plane, you'll be able to use them in new ways.": "§6借助星界传输仪，你成功为灵质附上了星界之力，令人钦佩！灵质本身就蕴含着强烈的灵魂影响，当它们与星界位面相连后，便能派上全新的用场。",
  "§6You'll never want to eat an Enchanted Golden Apple after this. What makes this fruit so strong? I know the answer, but it's forbidden.": "§6尝过这东西之后，你再也不会想吃附魔金苹果了。是什么让这枚果实如此强大？我知道答案，但那是禁忌。",
  "§6Use this to deal 100 melee damage to a Void mob and harvest a Pure Void. There's also a chance of it spawning an Ender Dragon Statue that prevents Void mobs from spawning in a 300*300*300 block area.": "§6用它对虚空生物造成 100 点近战伤害并收获 1 份纯净虚空；同时有概率生成一座末影龙雕像，阻止 300×300×300 格范围内的虚空生物生成。",
  "§6Void mobs that walk on this block are inflicted with Slowness effect. It is also a key ingredient used to craft Synell blocks. Syna blocks can only be found in Synapse biomes within the Setback dimension.": "§6踏上此方块的虚空生物会受到缓慢效果影响，它也是合成西内尔（Synell）方块的关键材料。西纳方块只能在逆境维度的突触群系中找到。",
  "§6Synell can be ignited with Flint and Steel or Glint and Steel. When it explodes, it inflicts Poison and Slowness on nearby mobs. Synell blocks close to the explosion will also detonate.": "§6西内尔可用打火石或星尘打火石引燃。爆炸时会对附近生物施加中毒与缓慢效果，并引爆邻近的西内尔方块。",
  "§cIf the Jailor is furious, you cannot damage it using Astral Eyes.": "§c狱卒处于狂怒状态时，无法使用星界之眼对其造成伤害。",
  "§6Use Astral Eyes to heavily damage the Jailor.": "§6使用星界之眼可对狱卒造成巨额伤害。",
  "§eThis creature will watch your back if you give it shiny Pyrite Coins.": "§e如果你给它闪亮的黄铁币，这只生物就会保护你的安全。",
  "Dyes can be used to change its color.": "可使用染料改变它的颜色。",
  "§6The Astral Transmitter lets you turn Ectoplasm into Astral Ectoplasm.": "§6星界传输仪可以将灵质转化为星界灵质。",
  "§6This can be deactivated using an Amethyst Eye.": "§6可以用紫水晶之眼将其停用。",
  "§cUse the Apocalyptic Bowl to summon the Jailor.": "§c使用天启之碗来召唤狱卒。",
  "§6This can be deactivated using an Astral Eye.": "§6可以用星界之眼将其停用。",
  "Use Magma Cream to ignite nearby adult farm animals.": "使用岩浆膏可点燃附近的成年家畜。",
  "§ePlace a Sun Pillar atop the portal, and then a Supreme Altar on the Sun Pillar.": "§e将太阳立柱放在传送门顶部，再把至尊祭坛放在太阳立柱上。",
  "§eIt's locked.": "§e它被锁住了。",
  "§ePlace a Void Pillar atop the portal, and then an Astral Altar on the Void Pillar.": "§e将虚空立柱放在传送门顶部，再把星界祭坛放在虚空立柱上。"
}

  // 额外构建一份去除颜色码前缀的索引，兼容聊天折叠/格式化模组可能改写 Component 样式的情况
  var STRIPPED_MAP = {}
  var colorRe = /§[0-9a-fk-or]/gi
  Object.keys(EXACT_MAP).forEach(function (k) {
    var stripped = k.replace(colorRe, '')
    if (!STRIPPED_MAP[stripped]) {
      STRIPPED_MAP[stripped] = EXACT_MAP[k]
    }
  })

  function isChineseLocale() {
    try {
      var mc = $Minecraft.getInstance()
      if (!mc || !mc.options) return true
      var lang = String(mc.options.languageCode || '').toLowerCase()
      return lang.indexOf('zh_') === 0
    } catch (e) {
      return true
    }
  }

  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientChatReceivedEvent$System', function (event) {
    if (!isChineseLocale()) return
    var msg = event.getMessage()
    if (!msg) return
    var raw = String(msg.getString())
    var hit = EXACT_MAP[raw]
    if (!hit) {
      var stripped = raw.replace(colorRe, '')
      hit = STRIPPED_MAP[stripped]
    }
    if (hit) {
      event.setMessage($Component.literal(hit))
    }
  })
})()