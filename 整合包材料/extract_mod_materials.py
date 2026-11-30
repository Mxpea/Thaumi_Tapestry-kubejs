"""Index Minecraft mod evidence without executing mod code. Python 3.11+."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import tomllib
import zipfile

RESOURCE = re.compile(r'[a-z0-9_.-]+:[a-z0-9_./-]+\Z')
ASSET = re.compile(r'assets/([^/]+)/(items|blockstates|models/item|lang)/(.+)\.json\Z')
DATA = re.compile(r'data/([^/]+)/(recipes?|loot_tables?|tags/items?|worldgen/(?:configured_feature|placed_feature)|(?:patchouli_books|modonomicon|research))\/(.+)\.json\Z')
MATERIAL = re.compile(r'(?:^|_)(?:ores?|raw|ingots?|nuggets?|gems?|dust|powder|shards?|fragments?|scraps?|chunks?|crystals?|splinters?|pearls?|essence|cores?|processors?|circuits?|alloys?|catalysts?|fibers?|fibres?|strings?|threads?|cloth|fabric|leather|hides?|bones?|horns?|scales?|feathers?|shells?|slimeballs?|samples?|seeds?|petals?|sap|resin|runes?|plates?|rods?|wires?|gears?|coils?|blanks?|die|dies|components?|parts?|shavings?|rubber|silicon|ectoplasm|souls?|pollen|crust|pellets?|dyes?|pellicle|lenses?|lens)(?:_|$)')
DECOR = re.compile(r'(?:^|_)(?:wall|slab|stairs|stair|fence|fences|gate|door|trapdoor|sign|hanging_sign|button|pressure_plate|bricks|tiles|planks|carpet|pane|bed|banner|chiseled|polished|corner|chest|lantern|table|shelf|flower_pot|sapling|leaves|plaque|furniture)(?:_|$)')
GEAR = re.compile(r'(?:^|_)(?:sword|axe|pickaxe|hoe|shovel|helmet|chestplate|leggings|boots|bow|crossbow|shield|staff|wand|backpack|spawn_egg|trident|ring|amulet|bottle|potion|upgrade|music_disc|bucket|trophy|charm)(?:_|$)')
MATERIAL_TAG = re.compile(r':(?:ores|raw_materials|ingots|nuggets|gems|dusts|plates|rods|gears|wires|seeds|dyes|bones|feathers|leathers|slimeballs|silicon|alloys|strings|shards|crops|crystals|petals|runes|storage_blocks)(?:/|$)')
GATHERABLE = re.compile(r'(?:^|_)(?:logs?|wood|stems?|mushroom|fungus|berries|fruit|roots?|reeds?|coral|fish|cod|salmon|trout|bass|carp|perch|tuna|turtle|cotton|wheat|salt|flax|hemp|grapes|cactus|bamboo|pod|kelp|lichen|honey|herb|sponge|ivy|grass|moss|shroom|blossom|flower|puff|banana|coconut|prickly|sugar|tallow|wax|beeswax)(?:_|$)')
INPUT = {'key','ingredient','ingredients','input','inputs','catalyst','addition','base','template','components','materials','material','reagent','part','sources','target','repair_ingredients','repair_ingredient','crystals','dye','display_catalyst','hitBlock'}
OUTPUT = {'result','results','output','outputs','output_items','result_item','result_items','result_block','upgrade'}


def write_jsonl(path, rows):
    with path.open('w', encoding='utf-8', newline='\n') as file:
        for row in rows:
            file.write(json.dumps(row, ensure_ascii=False, separators=(',', ':')) + '\n')


def item_references(value):
    """Recognize stacks, ingredients, tags and custom wrappers. Skip component payloads."""
    if isinstance(value, str):
        if RESOURCE.fullmatch(value.lstrip('#')):
            yield value
    elif isinstance(value, list):
        for child in value:
            yield from item_references(child)
    elif isinstance(value, dict):
        for key, child in value.items():
            if key in {'components','type','condition','nbt','fluid','fluids','conditions','neoforge:conditions','enchantments'}:
                continue
            if key in {'tag','item_tag'} and isinstance(child, str):
                child = '#' + child.lstrip('#')
            yield from item_references(child)


def search_item_entries(value):
    if isinstance(value, dict):
        if value.get('type') in ('minecraft:item','item') and isinstance(value.get('name'), str):
            yield value['name']
        for child in value.values():
            yield from search_item_entries(child)
    elif isinstance(value, list):
        for child in value:
            yield from search_item_entries(child)


def metadata(archive, names):
    for name in ('META-INF/neoforge.mods.toml','META-INF/mods.toml','fabric.mod.json','quilt.mod.json'):
        if name not in names:
            continue
        if name.endswith('.toml'):
            doc = archive.read(name).decode('utf-8-sig')
            # A few jars have non-standard TOML escapes. The fallback preserves content indexing.
            try:
                return name, tomllib.loads(doc).get('mods', [])
            except tomllib.TOMLDecodeError:
                return name, [{'modId': mod} for mod in re.findall(r'(?m)^\s*modId\s*=\s*["\']([^"\']+)', doc.split('[[dependencies')[0])]
        doc = json.loads(archive.read(name))
        doc = doc.get('quilt_loader', doc)
        return name, [{'modId': doc.get('id'), 'displayName': doc.get('name') or doc.get('metadata', {}).get('name'), 'version': doc.get('version')}]
    return None, []


def scan(mods_dir, out):
    index = out / '索引'
    unpack = out / '解包'
    index.mkdir(parents=True, exist_ok=True)
    definitions = defaultdict(set)
    owners = defaultdict(set)
    names_by_language = defaultdict(dict)
    descriptions = defaultdict(dict)
    block_assets = set()
    recipes = []
    loot = []
    tags = defaultdict(set)
    mod_index = []
    issues = []
    worldgen = []

    for path in sorted(mods_dir.glob('*.jar'), key=lambda file: file.name.casefold()):
        with zipfile.ZipFile(path) as archive:
            names = set(archive.namelist())
            meta_file, mods = metadata(archive, names)
            mod_ids = {row['modId'] for row in mods if row.get('modId')}
            archive_key = path.name.removesuffix('.jar')
            counts = Counter()
            namespaces = Counter()
            entries = []
            for name in sorted(names):
                asset = ASSET.fullmatch(name)
                data = DATA.fullmatch(name)
                if asset and asset[2] in {'items','models/item','blockstates'}:
                    namespace, folder, item = asset.groups()
                    item_id = f'{namespace}:{item}'
                    if not RESOURCE.fullmatch(item_id):
                        continue
                    if folder == 'blockstates':
                        block_assets.add(item_id)
                    else:
                        definitions[item_id].add(folder)
                        # Asset overrides for another mod are evidence rather than ownership.
                        if namespace in mod_ids or not mod_ids:
                            owners[item_id].add(archive_key)
                    if folder != 'models/item':
                        counts[folder] += 1
                elif asset and asset[2] == 'lang' and asset[3] in {'en_us','zh_cn','zh_tw'}:
                    entries.append((name, asset.groups()))
                elif data:
                    entries.append((name, data.groups()))
                elif name == meta_file:
                    entries.append((name, None))
            for name, parsed_path in entries:
                components = name.split('/')
                if any(part in {'.','..',''} or ':' in part or '\\' in part for part in components):
                    issues.append({'jar': path.name, 'entry': name, 'error': 'unsafe archive path'})
                    continue
                raw = archive.read(name)
                dest = unpack / archive_key / Path(*components)
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(raw)
                if parsed_path is None:
                    continue
                namespace, folder, key = parsed_path
                counts[folder] += 1
                namespaces[namespace] += 1
                try:
                    doc = json.loads(raw)
                except (UnicodeError, ValueError) as exc:
                    issues.append({'jar': path.name, 'entry': name, 'error': str(exc)})
                    continue
                if not isinstance(doc, dict):
                    continue
                if folder == 'lang':
                    for translation_key, text in doc.items():
                        if not isinstance(text, str):
                            continue
                        match = re.fullmatch(r'(item|block)\.([^.]+)\.([a-z0-9_/-]+)(?:\.(desc|description|tooltip|lore)(?:\.\d+)?)?', translation_key)
                        if match:
                            kind, owner, item, desc = match.groups()
                            item_id = f'{owner}:{item}'
                            if desc:
                                descriptions[item_id].setdefault(key, []).append(text)
                            else:
                                names_by_language[item_id][key] = text
                                if owner in mod_ids or not mod_ids:
                                    owners[item_id].add(archive_key)
                                    definitions[item_id].add(f'lang:{kind}')
                elif folder.startswith('recipe'):
                    inputs = sorted(set(ref for field in INPUT & doc.keys() for ref in item_references(doc[field])))
                    outputs = sorted(set(ref for field in OUTPUT & doc.keys() for ref in item_references(doc[field])))
                    recipes.append({'id': f'{namespace}:{key}', 'type': doc.get('type',''), 'in': inputs, 'out': outputs, 'research':doc.get('research'), 'gates': {k:doc[k] for k in ('vis','mana','aspects','instability','neoforge:conditions','conditions') if k in doc},'file': f'{archive_key}/{name}'})
                elif folder.startswith('loot_table'):
                    items = sorted(set(search_item_entries(doc)))
                    if items:
                        loot.append({'id': f'{namespace}:{key}', 'out': items, 'file':f'{archive_key}/{name}'})
                elif folder.startswith('tags/item'):
                    for ref in doc.get('values', []):
                        if isinstance(ref, dict):
                            ref = ref.get('id')
                        if isinstance(ref, str):
                            tags[f'{namespace}:{key}'].add(ref)
                elif folder.startswith('worldgen/'):
                    worldgen.append({'id': f'{namespace}:{key}', 'folder':folder,'file':f'{archive_key}/{name}'})
            mod_index.append({'jar':path.name, 'archive':archive_key,'loader':meta_file,'mods':mods,'data_namespaces':sorted(namespaces),'counts':dict(counts)})

    def members(tag, trail=frozenset()):
        if tag in trail:
            return set()
        result = set()
        for ref in tags.get(tag, ()):
            if ref.startswith('#'):
                result.update(members(ref[1:], trail | {tag}))
            else:
                result.add(ref)
        return result

    tag_members = {tag: members(tag) for tag in sorted(tags)}
    item_tags = defaultdict(set)
    for tag, items in tag_members.items():
        for item in items:
            item_tags[item].add(tag)
    produces, uses, dropped_by = (defaultdict(list) for _ in range(3))
    recipe_types = defaultdict(set)
    for record in recipes:
        for ref in record['out']:
            produces[ref].append(record['id'])
            recipe_types[ref].add(record['type'])
            namespace = ref.split(':')[0]
            if namespace != 'minecraft' and namespace == record['id'].split(':')[0]:
                definitions[ref].add('recipe_output')
        inputs = set()
        for ref in record['in']:
            inputs.update(tag_members.get(ref[1:], ()) if ref.startswith('#') else [ref])
        for ref in inputs:
            uses[ref].append(record['id'])
    for record in loot:
        for ref in record['out']:
            dropped_by[ref].append(record['id'])
            if ref.split(':')[0] == record['id'].split(':')[0] != 'minecraft':
                definitions[ref].add('loot_entry')

    rows = []
    for item_id, evidence in sorted(definitions.items()):
        namespace, name = item_id.split(':',1)
        if namespace == 'minecraft':
            continue
        is_block = item_id in block_assets or 'lang:block' in evidence
        lang = names_by_language[item_id]
        real_loot = [x for x in dropped_by[item_id] if not x.split(':',1)[1].startswith(('blocks/','block/'))]
        has_material_tag = any(MATERIAL_TAG.search(t) for t in item_tags[item_id])
        obvious_material = bool(MATERIAL.search(name))
        decoration = bool(DECOR.search(name))
        purpose = []
        if has_material_tag:
            purpose.append('材料类物品标签')
        if obvious_material:
            purpose.append('材料类名称')
        if real_loot:
            purpose.append('非方块战利品')
        if uses[item_id]:
            purpose.append('配方输入')
        if GATHERABLE.search(name):
            purpose.append('采集类名称')
        if '/' in name and evidence == {'models/item'}:
            candidate = False
        elif not (evidence - {'models/item'}):
            candidate = False
        elif GEAR.search(name) and not has_material_tag and not (obvious_material and not is_block and uses[item_id]):
            candidate = False
        elif is_block and decoration and not has_material_tag:
            candidate = False
        elif not is_block:
            candidate = bool(purpose) or bool(produces[item_id] and ('lang:item' in evidence or 'items' in evidence) and not decoration)
        else:
            candidate = has_material_tag or obvious_material or bool(GATHERABLE.search(name)) or bool(real_loot)
        row = {'id':item_id, 'zh':lang.get('zh_cn') or lang.get('zh_tw') or '', 'en':lang.get('en_us',''),
               'descriptions': descriptions.get(item_id,{}), 'kind':'block' if is_block else 'item','candidate':candidate,
               'signals':purpose,'declared_by':sorted(owners[item_id]), 'evidence':sorted(evidence), 'tags':sorted(item_tags[item_id]),
               'recipes_make':sorted(set(produces[item_id])), 'recipe_types':sorted(recipe_types[item_id]),
               'recipes_use':sorted(set(uses[item_id])), 'loot':sorted(set(dropped_by[item_id]))}
        rows.append(row)

    write_jsonl(index / '模组.jsonl', mod_index)
    write_jsonl(index / '全部物品线索.jsonl', rows)
    write_jsonl(index / '材料候选.jsonl', (row for row in rows if row['candidate']))
    write_jsonl(index / '配方.jsonl', recipes)
    write_jsonl(index / '掉落.jsonl', loot)
    write_jsonl(index / '标签.jsonl', ({'tag':tag,'values':sorted(expanded)} for tag, expanded in tag_members.items()))
    write_jsonl(index / '世界生成.jsonl', worldgen)
    write_jsonl(index / '解析问题.jsonl', issues)
    candidate_dir = index / '候选按命名空间'
    candidate_dir.mkdir(exist_ok=True)
    partitions = defaultdict(list)
    for row in rows:
        if row['candidate']:
            partitions[row['id'].split(':')[0]].append(row)
    for ns, items in partitions.items():
        target = candidate_dir / f'{ns}.jsonl'
        write_jsonl(target, items)
    with (index / '候选计数.txt').open('w', encoding='utf-8') as file:
        for ns, items in sorted(partitions.items(), key=lambda p: (-len(p[1]),p[0])):
            print(f'{len(items):4} {ns}', file=file)
    totals = {'jars':len(mod_index),'item_clues':len(rows),'candidates':sum(map(len,partitions.values())),
              'recipes':len(recipes), 'loot':len(loot), 'parse_issues':len(issues)}
    (index / '摘要.json').write_text(json.dumps(totals, indent=2)+'\n', encoding='utf-8')
    return totals


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mods', required=True, type=Path)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    if not args.mods.is_dir() or not any(args.mods.glob('*.jar')):
        parser.error('No JARs found in --mods')
    print(json.dumps(scan(args.mods,args.out),ensure_ascii=False))


if __name__ == '__main__':
    main()
