"""Apply reviewed material rules and render a local Markdown catalog."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re

from extract_mod_materials import GATHERABLE, MATERIAL_TAG, write_jsonl

CATEGORIES = ('原材料', '合成材料', '高级材料')
RARITIES = ('常见', '较常见', '稀有', '极稀有', '待核实')
CONFIDENCE = ('高', '中', '低')
RESOURCE_RAW = re.compile(r'(?:^|_)(?:ores?|raw|seeds?|petals?|leather|hides?|bones?|horns?|scales?|feathers?|shells?|slimeballs?|sap|resin|pollen|tallow)(?:_|$)')
PROCESSED = re.compile(r'(?:^|_)(?:ingots?|nuggets?|dust|powder|processors?|circuits?|alloys?|fibers?|fibres?|strings?|threads?|cloth|fabric|plates?|rods?|wires?|gears?|coils?|blanks?|components?|parts?|shavings?|rubber|silicon|pellets?|dyes?)(?:_|$)')
BUILDING = re.compile(r'(?:^|_)(?:door|trapdoor|fence|gate|slab|stairs|wall|planks|brick|bricks|tile|tiles|panel|sign|chest|carpet|bed|banner|pane|chiseled|polished|sapling|leaves|bush|potted|plaque|lamp|lantern|pedestal|desk|bookshelf|statue)(?:_|$)')


def read_jsonl(file):
    with file.open(encoding='utf-8-sig') as content:
        return [json.loads(line) for line in content if line.strip()]


def load_reviewed(rules_dir):
    rules = defaultdict(list)
    counts = {}
    for file in sorted(rules_dir.glob('*.json')):
        doc = json.loads(file.read_text(encoding='utf-8-sig'))
        counts[file.stem] = len(doc['rules'])
        for number, rule in enumerate(doc['rules'], 1):
            category = rule['category']
            if category == '待核实' and rule['rarity'] == '待核实':
                continue
            if category not in (*CATEGORIES, '排除'):
                raise ValueError(f'{file}:{number}: invalid category {category}')
            if rule['rarity'] not in RARITIES or rule['confidence'] not in CONFIDENCE:
                raise ValueError(f'{file}:{number}: invalid rarity or confidence')
            if category != '排除' and not all(rule[part].strip() for part in ('traits','uses','basis')):
                raise ValueError(f'{file}:{number}: missing material description')
            expression = re.compile(rule['pattern'])
            payload = {key:rule[key] for key in ('category','rarity','traits','uses','basis','confidence')}
            payload['classifier'] = f'{file.stem}:{number}'
            for namespace in rule['namespaces']:
                rules[namespace].append((expression, payload))
    return rules, counts


def limited(items, limit=3):
    rendered = '、'.join(f'`{item}`' for item in items[:limit])
    return rendered + (f' 等 {len(items)} 项' if len(items) > limit else '')


def cell(text):
    return str(text or '').replace('|', r'\|').replace('\r','').replace('\n',' ')


def title(row):
    return row['zh'] or row['en'] or row['id'].split(':',1)[1]


def fallback(item, name):
    """Only classify narrowly identified inputs. Send other candidates to the audit queue."""
    if not item['candidate'] or BUILDING.search(name):
        return None
    material_tag = next((tag for tag in item['tags'] if MATERIAL_TAG.search(tag)), '')
    real_loot = [i for i in item['loot'] if not i.split(':',1)[1].startswith(('blocks/','block/'))]
    if RESOURCE_RAW.search(name) and (real_loot or material_tag or item['recipes_use']):
        category = '原材料'
        traits = '矿物、采集或生物来源线索' if RESOURCE_RAW.search(name) else '原生物料'
        uses = '适合做主题配方的基础投入。以实际掉落、采集或标签为准。'
    elif PROCESSED.search(name) and item['recipes_make'] and item['recipes_use'] and item['kind'] == 'item':
        category = '合成材料'
        traits = '有取得配方，同时进入其他配方的中间物料'
        uses = '适合做对应模组的配方中间件。'
    elif GATHERABLE.search(name) and material_tag and (item['recipes_use'] or item['loot']):
        category = '原材料'
        traits = '具有采集或农牧相关的物品标签'
        uses = '适合作为采集、养殖或食材类配方的投入。'
    else:
        return None
    basis = '静态标签、配方或掉落可见。获取门槛待游戏内核对。'
    return dict(category=category, rarity='待核实', traits=traits, uses=uses, basis=basis,
                confidence='低', classifier='automatic')


def file_clues(item):
    loot = [x for x in item['loot'] if not x.split(':',1)[1].startswith(('blocks/','block/'))]
    clue = []
    if item['recipes_make']:
        clue.append('产出 ' + limited(item['recipes_make'], 2))
    if loot:
        clue.append('掉落 ' + limited(loot, 2))
    if item['recipes_use']:
        clue.append('使用 ' + limited(item['recipes_use'], 2))
    if not clue and item['tags']:
        clue.append('标签 ' + limited(item['tags'], 2))
    return '；'.join(clue)


def write(path, lines):
    path.write_text('\n'.join(lines).rstrip() + '\n', encoding='utf-8')


def assemble(root):
    index = root / '索引'
    by_rarity = root / '材料按稀有度'
    by_rarity.mkdir(exist_ok=True)
    rules, rule_counts = load_reviewed(root / '分类规则')
    all_items = read_jsonl(index / '全部物品线索.jsonl')
    mods = read_jsonl(index / '模组.jsonl')
    unknown = []
    rejected = []
    materials = []
    no_match = Counter()
    for item in all_items:
        namespace, name = item['id'].split(':', 1)
        label = next((entry for regex, entry in rules[namespace] if regex.search(name)), None)
        if label is None:
            label = fallback(item, name)
        if label is None:
            if item['candidate']:
                unknown.append(item)
                no_match[namespace] += 1
            continue
        if label['category'] == '排除':
            rejected.append({'id':item['id'], 'name':title(item), **label})
            continue
        materials.append({**item, **label})

    materials.sort(key=lambda row:(RARITIES.index(row['rarity']), CATEGORIES.index(row['category']), row['id']))
    write_jsonl(root / '材料目录.jsonl', materials)
    write_jsonl(index / '候选待复核.jsonl', unknown)
    write_jsonl(index / '规则排除.jsonl', rejected)
    totals = Counter(row['rarity'] for row in materials)
    type_counts = Counter((row['rarity'],row['category']) for row in materials)
    classified_namespaces = Counter(r['id'].split(':',1)[0] for r in materials)
    for rarity in RARITIES:
        rows = [row for row in materials if row['rarity'] == rarity]
        lines = [f'# {rarity}材料', '', f'共 {len(rows)} 项。', '', '[返回总览](../README.md) · [模组清单](../模组清单.md)', '']
        for category in CATEGORIES:
            selected = [row for row in rows if row['category'] == category]
            lines.extend([f'## {category}（{len(selected)}）', ''])
            if not selected:
                lines.extend(['本档暂空。', ''])
                continue
            lines.extend(['| 材料 | ID | 属性或主题 | 适合用作 | 获取依据 | 把握 |', '| --- | --- | --- | --- | --- | --- |'])
            for row in selected:
                basis = row['basis']
                evidence = file_clues(row)
                if evidence:
                    basis = f'{basis} {evidence}'
                record = (title(row), f"`{row['id']}`", row['traits'], row['uses'], basis, row['confidence'])
                lines.append('| ' + ' | '.join(map(cell, record)) + ' |')
            lines.append('')
        write(by_rarity / f'{rarity}.md', lines)

    mod_counts = Counter()
    for row in materials:
        for archive in row['declared_by']:
            mod_counts[archive] += 1
    clues_by_archive = Counter()
    for item in all_items:
        for archive in item['declared_by']:
            clues_by_archive[archive] += 1
    mod_lines = ['# 模组清单', '', f'共 {len(mods)} 个顶层 JAR。模组 ID 和版本来自包内元数据。', '',
                 '| 名称 | Mod ID | 版本 | 文件 | 收录材料 | 物品线索 |', '| --- | --- | --- | --- | ---: | ---: |']
    for mod in sorted(mods, key=lambda row:(-mod_counts[row['archive']], row['jar'].casefold())):
        names = ', '.join(str(a.get('displayName') or a.get('modId') or '') for a in mod['mods']) or mod['archive']
        local_name = re.match(r'^\[(.*?)\]', mod['jar'])
        if local_name:
            names = local_name.group(1) + ' / ' + names
        ids = ', '.join(str(a.get('modId') or '') for a in mod['mods'])
        versions = ', '.join(str(a.get('version') or '') for a in mod['mods'])
        mod_lines.append('| ' + ' | '.join(map(cell,(names,ids or '元数据未识别',versions or '从文件名查看',mod['jar'],mod_counts[mod['archive']],clues_by_archive[mod['archive']]))) + ' |')
    write(root / '模组清单.md', mod_lines)

    extract = json.loads((index / '摘要.json').read_text(encoding='utf-8'))
    reviewed = sum(row['classifier'] != 'automatic' for row in materials)
    automatic = len(materials)-reviewed
    lines = ['# 整合包材料目录', '',
             f"扫描 {extract['jars']} 个模组 JAR，发现 {extract['item_clues']} 条物品与方块线索。目录收录 {len(materials)} 项材料，覆盖 {len(classified_namespaces)} 个命名空间。",
             f'其中 {reviewed} 项匹配已审阅的材料家族规则，{automatic} 项来自基础规则并保留待核实稀有度。另有 {len(unknown)} 条候选等待复核。', '',
             '[完整模组清单](模组清单.md) · [材料目录 JSONL](材料目录.jsonl) · [候选待复核](索引/候选待复核.jsonl)', '',
             '## 按稀有度查阅', '',
             '| 稀有度 | 原材料 | 合成材料 | 高级材料 | 合计 |', '| --- | ---: | ---: | ---: | ---: |']
    for rarity in RARITIES:
        counts = ' | '.join(str(type_counts[rarity, category]) for category in CATEGORIES)
        lines.append(f'| [{rarity}](材料按稀有度/{rarity}.md) | {counts} | {totals[rarity]} |')
    lines.extend(['', '## 分类口径', '',
                  '- 原材料通常通过采集、采矿、养殖或怪物掉落获得。合成材料是加工、机器和常规合成中的中间品。高级材料有明确的研究、维度、强敌、仪式或高阶机器门槛。',
                  '- 常见适合批量获取。较常见通常需要指定群系、常规机器或少量探索。稀有需要显著进度或特定难刷来源。极稀有留给深度进度、强敌限量或特定稀有战利品。待核实保留给缺获取证据或影响较大的不确定项。',
                  '- 属性栏同时收录模组机制与配方主题。配方主题用于选材，模组机制另有注明。把握等级针对获取与分类证据。',
                  '- 模组数据可随整合包配置、KubeJS、数据包覆盖、可选模组条件和版本更改。索引按顶层 JAR 静态资源推断，物品登记与实际掉落率应以游戏内为准。方块自掉落记录是挖取线索。', '',
                  '## 溯源与复跑', '',
                  '- [全部物品线索](索引/全部物品线索.jsonl) · [配方](索引/配方.jsonl) · [掉落](索引/掉落.jsonl) · [标签](索引/标签.jsonl) · [世界生成](索引/世界生成.jsonl)',
                  '- [提取脚本](extract_mod_materials.py) · [汇总脚本](build_catalog.py) · [材料家族规则](分类规则) · [已提取原始数据](解包)',
                  '- `解包` 保留索引所需的语言、配方、战利品、标签、研究和世界生成 JSON。索引中的 `file` 字段从此目录起算。',
                  f"- {extract['parse_issues']} 处 JSON 解析问题保存在[解析问题](索引/解析问题.jsonl)。物品线索还可能包括由语言文件推断的对象。目录保留每条原始证据，供在游戏内核实。", '',
                  '```powershell',
                  "python -X utf8 .\\extract_mod_materials.py --mods 'D:/.MC/.minecraft/versions/26.1.2-wwww/mods' --out .",
                  'python -X utf8 .\\build_catalog.py --root .', '```'])
    write(root / 'README.md', lines)
    summary = {'materials':len(materials),'reviewed_rules_matched':reviewed,'automatic':automatic,
               'unreviewed_candidates':len(unknown),'excluded_by_rules':len(rejected),'by_rarity':dict(totals),
               'rule_counts':rule_counts,'by_namespace':dict(classified_namespaces),
               'unreviewed_by_namespace':dict(no_match)}
    (index / '分类摘要.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).parent)
    args = parser.parse_args()
    print(json.dumps(assemble(args.root),ensure_ascii=False))


if __name__ == '__main__':
    main()
