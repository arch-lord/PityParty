import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from helpers.date_utils import now_ist_iso
from helpers.json_utils import save_json
from helpers.scraper_utils import get_text

BASE_URL = "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/"
ITEMS_IMG_BASE = "https://paimon.moe/images/items/"
CHARS_IMG_BASE = (
    "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/characters/"
)
WEAPONS_IMG_BASE = (
    "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/weapons/"
)
OUTPUT_PATH = ROOT / "src" / "data" / "genshin_items.json"

SKIP_ITEM_IDS = {
    "unknown",
    "none",
    "any_weapon_1",
    "any_weapon_2",
    "any_weapon_3",
}


def find_matching_brace(text, open_pos, open_ch="{", close_ch="}"):
    depth = 0
    in_quote = None
    escaped = False
    for i in range(open_pos, len(text)):
        ch = text[i]
        if in_quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            continue
        if ch in ("'", '"'):
            in_quote = ch
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return i
    return -1


def extract_str(block, key):
    pat = rf"""(?:^|[\s,{{]){re.escape(key)}\s*:\s*(['"])((?:\\.|(?!\1).)*)\1"""
    m = re.search(pat, block)
    if not m:
        return None
    q = m.group(1)
    return m.group(2).replace(f"\\{q}", q).replace("\\\\", "\\").strip()


def extract_num(block, key):
    pat = rf"""(?:^|[\s,{{]){re.escape(key)}\s*:\s*(\d+)"""
    m = re.search(pat, block)
    return int(m.group(1)) if m else None


def extract_str_array(block, key):
    pat = rf"""(?:^|[\s,{{]){re.escape(key)}\s*:\s*\[([^\]]*)\]"""
    m = re.search(pat, block)
    if not m:
        return []
    return re.findall(r"""['"]([^'"]+)['"]""", m.group(1))


def parse_item_list(js_text):
    items = {}
    start = js_text.find("{")
    end = find_matching_brace(js_text, start)
    body = js_text[start + 1 : end]

    pos = 0
    while True:
        m = re.search(r"(?:^|\n)\s*([a-zA-Z0-9_]+)\s*:\s*\{", body[pos:])
        if not m:
            break
        key = m.group(1)
        brace_start = pos + m.end() - 1
        brace_end = find_matching_brace(body, brace_start)
        if brace_end == -1:
            break
        block = body[brace_start : brace_end + 1]
        pos = brace_end + 1

        if key in SKIP_ITEM_IDS:
            continue

        item_id = extract_str(block, "id") or key
        name = extract_str(block, "name")
        if not name:
            continue

        entry = {"id": item_id, "name": name}
        rarity = extract_num(block, "rarity")
        if rarity is not None:
            entry["rarity"] = rarity
        days = extract_str_array(block, "day")
        if days:
            entry["day"] = days
        parent = extract_str(block, "parent")
        if parent:
            entry["parent"] = parent

        items[item_id] = entry

    return items


def parse_character_exp(js_text):
    start = js_text.find("[")
    end = find_matching_brace(js_text, start, "[", "]")
    return [int(n) for n in re.findall(r"\d+", js_text[start : end + 1])]


def parse_talent_costs(js_text):
    costs = []
    start = js_text.find("[")
    end = find_matching_brace(js_text, start, "[", "]")
    body = js_text[start + 1 : end]

    pos = 0
    while True:
        brace_start = body.find("{", pos)
        if brace_start == -1:
            break
        brace_end = find_matching_brace(body, brace_start)
        if brace_end == -1:
            break
        block = body[brace_start : brace_end + 1]
        pos = brace_end + 1

        book_m = re.search(r"book\s*:\s*\{([^}]*)\}", block)
        common_m = re.search(r"commonMaterial\s*:\s*\{([^}]*)\}", block)
        costs.append(
            {
                "ascension": extract_num(block, "ascension") or 0,
                "bookRarity": extract_num(book_m.group(1), "rarity") if book_m else 2,
                "bookAmount": extract_num(book_m.group(1), "amount") if book_m else 0,
                "commonRarity": extract_num(common_m.group(1), "rarity") if common_m else 1,
                "commonAmount": extract_num(common_m.group(1), "amount") if common_m else 0,
                "bossMaterial": extract_num(block, "bossMaterial") or 0,
                "eventMaterial": extract_num(block, "eventMaterial") or 0,
                "mora": extract_num(block, "mora") or 0,
            }
        )
    return costs


def parse_characters(js_text, valid_items):
    marker = "export const characters ="
    idx = js_text.find(marker)
    start = js_text.find("{", idx)
    end = find_matching_brace(js_text, start)
    body = js_text[start + 1 : end]

    characters = []
    pos = 0
    while pos < len(body):
        m = re.search(r"\n  ([a-zA-Z0-9_]+)\s*:\s*\{", body[pos:])
        if not m:
            break
        key = m.group(1)
        brace_start = pos + m.end() - 1
        brace_end = find_matching_brace(body, brace_start)
        if brace_end == -1:
            break
        block = body[brace_start : brace_end + 1]
        pos = brace_end + 1

        char_id = extract_str(block, "id") or key
        name = extract_str(block, "name")
        rarity = extract_num(block, "rarity") or 4
        weapon_m = re.search(r"weapon\s*:\s*weapons\.([a-zA-Z0-9_]+)", block)
        element_m = re.search(r"element\s*:\s*elements\.([a-zA-Z0-9_]+)", block)
        if not name:
            continue

        asc_idx = block.find("ascension:")
        ascension = []
        if asc_idx != -1:
            a_start = block.find("[", asc_idx)
            a_end = find_matching_brace(block, a_start, "[", "]")
            if a_start != -1 and a_end != -1:
                asc_body = block[a_start + 1 : a_end]
                ap = 0
                while True:
                    step_start = asc_body.find("{", ap)
                    if step_start == -1:
                        break
                    step_end = find_matching_brace(asc_body, step_start)
                    if step_end == -1:
                        break
                    step_block = asc_body[step_start : step_end + 1]
                    ap = step_end + 1

                    mora = extract_num(step_block, "mora") or 0
                    step_items = []
                    for im in re.finditer(
                        r"item\s*:\s*itemList\.([a-zA-Z0-9_]+)\s*,\s*amount\s*:\s*(\d+|null)",
                        step_block,
                    ):
                        item_id = im.group(1)
                        amt_raw = im.group(2)
                        if item_id in SKIP_ITEM_IDS or amt_raw == "null":
                            continue
                        if item_id in valid_items:
                            step_items.append({"id": item_id, "amount": int(amt_raw)})

                    ascension.append({"mora": mora, "items": step_items})

        mat_block = None
        mat_idx = block.find("material: {")
        if mat_idx != -1:
            ms = block.find("{", mat_idx)
            me = find_matching_brace(block, ms)
            if me != -1:
                mat_block = block[ms : me + 1]

        material = None
        if mat_block:
            common_m = re.search(r"\bmaterial\s*:\s*\[([^\]]*)\]", mat_block)
            book_m = re.search(r"\bbook\s*:\s*\[([^\]]*)\]", mat_block)
            boss_m = re.search(r"\bboss\s*:\s*itemList\.([a-zA-Z0-9_]+)", mat_block)
            material = {
                "common": re.findall(r"itemList\.([a-zA-Z0-9_]+)", common_m.group(1))
                if common_m
                else [],
                "book": re.findall(r"itemList\.([a-zA-Z0-9_]+)", book_m.group(1))
                if book_m
                else [],
                "boss": boss_m.group(1) if boss_m else None,
            }

        if len(ascension) == 6:
            characters.append(
                {
                    "id": char_id,
                    "name": name,
                    "rarity": rarity,
                    "weapon": weapon_m.group(1) if weapon_m else None,
                    "element": element_m.group(1) if element_m else None,
                    "ascension": ascension,
                    "material": material,
                }
            )

    characters.sort(key=lambda c: c["name"])
    return characters


def parse_weapons(js_text, valid_items):
    marker = "export const weaponList ="
    idx = js_text.find(marker)
    start = js_text.find("{", idx)
    end = find_matching_brace(js_text, start)
    body = js_text[start + 1 : end]

    weapons = {}
    weapon_uses = {}  # item_id -> set of weapon_id
    pos = 0
    while pos < len(body):
        m = re.search(r"\n  ([a-zA-Z0-9_]+)\s*:\s*\{", body[pos:])
        if not m:
            break
        key = m.group(1)
        brace_start = pos + m.end() - 1
        brace_end = find_matching_brace(body, brace_start)
        if brace_end == -1:
            break
        block = body[brace_start : brace_end + 1]
        pos = brace_end + 1

        wid = extract_str(block, "id") or key
        name = extract_str(block, "name")
        rarity = extract_num(block, "rarity") or 3
        type_m = re.search(r"type\s*:\s*weapons\.([a-zA-Z0-9_]+)", block)
        if not name:
            continue

        # Track ascension item usage (skip 1-2 star filler weapons to keep UI crisp)
        if rarity >= 3:
            weapons[wid] = {
                "id": wid,
                "name": name,
                "rarity": rarity,
                "type": type_m.group(1) if type_m else None,
            }
            for im in re.finditer(r"item\s*:\s*itemList\.([a-zA-Z0-9_]+)", block):
                iid = im.group(1)
                if iid in SKIP_ITEM_IDS or iid not in valid_items:
                    continue
                weapon_uses.setdefault(iid, set()).add(wid)

    return weapons, weapon_uses


def attach_usage_metadata(items, characters, weapon_uses, weapons):
    # Track which characters use each item (via ascension + talent books/commons/boss)
    char_uses = {}
    char_name_map = {c["id"]: c["name"] for c in characters}

    def add_char(iid, cid):
        if iid and iid in items:
            char_uses.setdefault(iid, set()).add(cid)

    for c in characters:
        cid = c["id"]
        for step in c["ascension"]:
            for it in step["items"]:
                add_char(it["id"], cid)
        mat = c.get("material") or {}
        for iid in mat.get("common", []):
            add_char(iid, cid)
        for iid in mat.get("book", []):
            add_char(iid, cid)
        if mat.get("boss"):
            add_char(mat["boss"], cid)

    for iid, item in items.items():
        # Classify domain material kind so Items tab can split Character vs Weapon domains
        if iid in char_uses and item.get("day"):
            item["domainKind"] = "character"
        elif iid in weapon_uses and item.get("day"):
            item["domainKind"] = "weapon"

        c_list = sorted(
            char_uses.get(iid, set()),
            key=lambda cid: char_name_map.get(cid, cid),
        )
        w_list = sorted(
            weapon_uses.get(iid, set()),
            key=lambda wid: (-weapons[wid]["rarity"], weapons[wid]["name"]),
        )
        if c_list:
            item["usedByCharacters"] = c_list
        if w_list:
            item["usedByWeapons"] = w_list


def build_genshin_items_data():
    item_list_js = get_text(BASE_URL + "itemList.js")
    chars_js = get_text(BASE_URL + "characters.js")
    weapons_js = get_text(BASE_URL + "weaponList.js")
    exp_js = get_text(BASE_URL + "characterExp.js")
    talent_js = get_text(BASE_URL + "talent.js")

    items = parse_item_list(item_list_js)
    characters = parse_characters(chars_js, items)
    weapons, weapon_uses = parse_weapons(weapons_js, items)
    attach_usage_metadata(items, characters, weapon_uses, weapons)
    char_exp = parse_character_exp(exp_js)
    talent_costs = parse_talent_costs(talent_js)

    if len(characters) < 50 or len(items) < 100:
        raise ValueError(
            f"Unexpectedly small Genshin items payload: {len(characters)} chars, {len(items)} items"
        )

    return {
        "lastUpdated": now_ist_iso(),
        "source": {
            "name": "paimon.moe (GitHub)",
            "url": "https://paimon.moe/items",
        },
        "itemImageBase": ITEMS_IMG_BASE,
        "characterImageBase": CHARS_IMG_BASE,
        "weaponImageBase": WEAPONS_IMG_BASE,
        "characterExp": char_exp,
        "talentCosts": talent_costs,
        "items": items,
        "characters": characters,
        "weapons": weapons,
    }


def main():
    data = build_genshin_items_data()
    save_json(data, OUTPUT_PATH)
    print(
        f"[Genshin Items] Updated {OUTPUT_PATH.name}: "
        f"{len(data['items'])} items | "
        f"{len(data['characters'])} characters | "
        f"{len(data['weapons'])} weapons | "
        f"{len(data['characterExp'])} exp levels | "
        f"{len(data['talentCosts'])} talent tiers"
    )


if __name__ == "__main__":
    main()
