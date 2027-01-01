import re
import sys
import urllib.parse
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from helpers.date_utils import CST_OFFSET, now_ist_iso, parse_iso, to_iso_with_offset
from helpers.json_utils import save_json, validate_game_data
from helpers.scraper_utils import get_text

TIMELINE_URL = (
    "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/timeline.js"
)
BANNERS_DUAL_URL = (
    "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/bannersDual.js"
)
EVENTS_IMAGE_BASE = (
    "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images/events/"
)
OUTPUT_PATH = ROOT / "src" / "data" / "genshin.json"

RECURRING_ICONS = {
    "spiral abyss": "🌀",
    "imaginarium theater": "🎭",
    "stygian onslaught": "⚔️",
}

RECURRING_STATIC_IMAGES = {
    "spiral abyss": "/images/endgame/genshin-spiral-abyss.jpg",
    "imaginarium theater": "/images/endgame/genshin-imaginarium-theater.png",
    "stygian onslaught": "/images/endgame/genshin-stygian-onslaught.png",
}

EVENT_CATEGORIES = [
    ("battle pass", "battle-pass"),
    ("ley line overflow", "double-rewards"),
    ("overflowing", "double-rewards"),
    ("login", "login-event"),
    ("seize the day", "login-event"),
    ("web event", "web-event"),
]


def parse_js_object_blocks(text, target_depth=0):
    """
    Extract {...} object literals at the given brace nesting depth from a JS
    module file (e.g. target_depth=0 for timeline.js, target_depth=1 for
    bannersDual.js where entries live inside an exported map object).
    """
    objects = []
    depth = 0
    start = None
    in_quote = None
    escaped = False

    for i, ch in enumerate(text):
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
        elif ch == "{":
            if depth == target_depth:
                start = i
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == target_depth and start is not None:
                objects.append(text[start : i + 1])
                start = None

    return objects


def extract_string_field(block, key):
    pattern = rf"""(?:^|[\s,{{]){re.escape(key)}\s*:\s*(['"])((?:\\.|(?!\1).)*)\1"""
    match = re.search(pattern, block)
    if not match:
        return None
    val = match.group(2)
    quote = match.group(1)
    val = val.replace(f"\\{quote}", quote).replace("\\n", "\n").replace("\\\\", "\\")
    return val.strip()


def extract_string_array(block, key):
    pattern = rf"""(?:^|[\s,{{]){re.escape(key)}\s*:\s*\[([^\]]*)\]"""
    match = re.search(pattern, block)
    if not match:
        return []
    return re.findall(r"""['"]([^'"]+)['"]""", match.group(1))


def parse_timeline(js_text):
    items = []
    for block in parse_js_object_blocks(js_text):
        name = extract_string_field(block, "name")
        start = extract_string_field(block, "start")
        end = extract_string_field(block, "end")
        if not name or not start or not end:
            continue

        items.append(
            {
                "name": name,
                "start": to_iso_with_offset(start, CST_OFFSET),
                "end": to_iso_with_offset(end, CST_OFFSET),
                "color": extract_string_field(block, "color"),
                "url": extract_string_field(block, "url"),
                "description": extract_string_field(block, "description"),
                "image": extract_string_field(block, "image"),
            }
        )
    return items


def parse_banners_meta(js_text):
    meta = []
    for block in parse_js_object_blocks(js_text, target_depth=1):
        name = extract_string_field(block, "name")
        start = extract_string_field(block, "start")
        end = extract_string_field(block, "end")
        version = extract_string_field(block, "version")
        if not name or not start or not end or not version:
            continue

        meta.append(
            {
                "name": name,
                "shortName": extract_string_field(block, "shortName"),
                "version": version,
                "start": to_iso_with_offset(start, CST_OFFSET),
                "end": to_iso_with_offset(end, CST_OFFSET),
                "color": extract_string_field(block, "color"),
                "featured": extract_string_array(block, "featured"),
                "featuredRare": extract_string_array(block, "featuredRare"),
            }
        )
    return meta


def classify_banner_type(name):
    lower = name.lower()
    if "weapon banner" in lower or "epitome invocation" in lower:
        return "weapon"
    if "chronicled" in lower:
        return "chronicled"
    return "character"


def classify_event_category(name):
    lower = name.lower()
    for keyword, category in EVENT_CATEGORIES:
        if keyword in lower:
            return category
    return "event"


def detect_current_version(banners_meta, events, now):
    if not banners_meta:
        return None, None, None

    # Prefer the banner whose window contains `now`, else the latest banner
    active_meta = [
        b
        for b in banners_meta
        if parse_iso(b["start"]) and parse_iso(b["end"])
        and parse_iso(b["start"]) <= now <= parse_iso(b["end"])
    ]
    chosen = active_meta[-1] if active_meta else banners_meta[-1]
    version = chosen["version"]

    same_version = [b for b in banners_meta if b["version"] == version]
    starts = [parse_iso(b["start"]) for b in same_version if parse_iso(b["start"])]
    version_start = min(starts) if starts else parse_iso(chosen["start"])

    # Genshin patches run 42 days (ending Tuesday afternoon before next patch Wednesday morning)
    version_end = None
    if version_start:
        # Look for a flagship patch-length event starting on the same day as version_start
        candidates = []
        for ev in events:
            ev_start = parse_iso(ev["start"])
            ev_end = parse_iso(ev["end"])
            if not ev_start or not ev_end:
                continue
            start_diff_hours = abs((ev_start - version_start).total_seconds()) / 3600
            duration_days = (ev_end - ev_start).total_seconds() / 86400
            if start_diff_hours <= 12 and 38 <= duration_days <= 46:
                candidates.append(ev_end)
        if candidates:
            version_end = max(candidates)
        else:
            version_end = version_start + timedelta(days=41, hours=9)

    return (
        version,
        version_start.isoformat(timespec="seconds") if version_start else None,
        version_end.isoformat(timespec="seconds") if version_end else None,
    )


def find_matching_meta(banner_item, banners_meta):
    b_start = parse_iso(banner_item["start"])
    b_name = banner_item["name"].lower()

    for m in banners_meta:
        m_start = parse_iso(m["start"])
        if m["name"].lower() in b_name and b_start and m_start:
            if abs((b_start - m_start).total_seconds()) < 86400:
                return m
    return None


def filter_recent_and_active(items, now, max_ended_days=14):
    cutoff = now - timedelta(days=max_ended_days)
    kept = []
    for item in items:
        end_dt = parse_iso(item.get("end"))
        if end_dt is None or end_dt >= cutoff:
            kept.append(item)
    return kept


def resolve_event_image(filename):
    if not filename:
        return None
    if filename.startswith("http"):
        return filename
    return EVENTS_IMAGE_BASE + urllib.parse.quote(filename)


def ensure_monthly_endgame(recurring_items, now):
    """
    Guarantee that Imaginarium Theater (1st -> 1st) and Spiral Abyss
    (16th -> 16th) always show their active cycle even when paimon-moe
    hasn't pushed the new month's timeline.js yet.
    """
    def has_active(target_name):
        for r in recurring_items:
            if r["name"].lower() == target_name.lower():
                s = parse_iso(r.get("start"))
                e = parse_iso(r.get("end"))
                if s and e and s <= now < e:
                    return True
        return False

    def next_month(year, month):
        return (year + 1, 1) if month == 12 else (year, month + 1)

    def prev_month(year, month):
        return (year - 1, 12) if month == 1 else (year, month - 1)

    # 1. Imaginarium Theater: resets on the 1st of every month at 04:00 UTC+8
    if not has_active("Imaginarium Theater"):
        if now.day == 1 and now.hour < 4:
            sy, sm = prev_month(now.year, now.month)
        else:
            sy, sm = now.year, now.month
        ey, em = next_month(sy, sm)
        start_dt = datetime(sy, sm, 1, 4, 0, 0, tzinfo=CST_OFFSET)
        end_dt = datetime(ey, em, 1, 4, 0, 0, tzinfo=CST_OFFSET)
        recurring_items.append(
            {
                "name": "Imaginarium Theater",
                "icon": RECURRING_ICONS["imaginarium theater"],
                "type": "season",
                "start": start_dt.isoformat(timespec="seconds"),
                "end": end_dt.isoformat(timespec="seconds"),
                "color": "#777df3",
                "description": "Monthly reset cycle (schedule auto-generated until paimon.moe publishes this month's lineup).",
                "image": RECURRING_STATIC_IMAGES["imaginarium theater"],
            }
        )

    # 2. Spiral Abyss: resets on the 16th of every month at 04:00 UTC+8
    if not has_active("Spiral Abyss"):
        if now.day < 16 or (now.day == 16 and now.hour < 4):
            sy, sm = prev_month(now.year, now.month)
        else:
            sy, sm = now.year, now.month
        ey, em = next_month(sy, sm)
        start_dt = datetime(sy, sm, 16, 4, 0, 0, tzinfo=CST_OFFSET)
        end_dt = datetime(ey, em, 16, 4, 0, 0, tzinfo=CST_OFFSET)
        recurring_items.append(
            {
                "name": "Spiral Abyss",
                "icon": RECURRING_ICONS["spiral abyss"],
                "type": "season",
                "start": start_dt.isoformat(timespec="seconds"),
                "end": end_dt.isoformat(timespec="seconds"),
                "color": "#4299E1",
                "description": "Monthly reset cycle (schedule auto-generated until paimon.moe publishes this month's blessing).",
                "image": RECURRING_STATIC_IMAGES["spiral abyss"],
            }
        )

    return recurring_items


def build_genshin_data():
    timeline_js = get_text(TIMELINE_URL)
    banners_dual_js = get_text(BANNERS_DUAL_URL)

    timeline_items = parse_timeline(timeline_js)
    banners_meta = parse_banners_meta(banners_dual_js)
    now = datetime.now(CST_OFFSET)

    recurring = []
    banners = []
    events = []

    for item in timeline_items:
        lower_name = item["name"].lower()
        remote_image = resolve_event_image(item.get("image"))

        if lower_name in RECURRING_ICONS:
            recurring.append(
                {
                    "name": item["name"],
                    "icon": RECURRING_ICONS[lower_name],
                    "type": "season",
                    "start": item["start"],
                    "end": item["end"],
                    "color": item["color"],
                    "description": item["description"],
                    "image": RECURRING_STATIC_IMAGES.get(lower_name) or remote_image,
                }
            )
            continue

        if "banner" in lower_name or "epitome invocation" in lower_name or "chronicled wish" in lower_name:
            meta = find_matching_meta(item, banners_meta)
            banner_entry = {
                "name": item["name"],
                "type": classify_banner_type(item["name"]),
                "start": item["start"],
                "end": item["end"],
                "color": item["color"],
                "url": item["url"],
                "image": remote_image,
            }
            if meta:
                banner_entry["version"] = meta["version"]
                if meta["featured"]:
                    banner_entry["featured"] = meta["featured"]
                if meta["featuredRare"]:
                    banner_entry["featuredRare"] = meta["featuredRare"]
            banners.append(banner_entry)
            continue

        events.append(
            {
                "name": item["name"],
                "category": classify_event_category(item["name"]),
                "start": item["start"],
                "end": item["end"],
                "color": item["color"],
                "url": item["url"],
                "description": item["description"],
                "image": remote_image,
            }
        )

    # Keep active + upcoming + recently ended (last 14 days) so UI stays relevant
    recurring_kept = ensure_monthly_endgame(
        filter_recent_and_active(recurring, now, max_ended_days=0), now
    )
    recurring_kept = sorted(
        recurring_kept,
        key=lambda x: (x["name"], x["start"]),
    )
    banners_kept = sorted(
        filter_recent_and_active(banners, now, max_ended_days=14),
        key=lambda x: x["start"],
    )
    events_kept = sorted(
        filter_recent_and_active(events, now, max_ended_days=14),
        key=lambda x: x["start"],
    )

    version, version_start, version_end = detect_current_version(
        banners_meta, events, now
    )

    data = {
        "id": "genshin",
        "name": "Genshin Impact",
        "status": "live",
        "source": {
            "name": "paimon.moe (GitHub)",
            "url": "https://paimon.moe/timeline",
        },
        "lastUpdated": now_ist_iso(),
        "version": version or "Unknown",
        "versionStart": version_start,
        "versionEnd": version_end,
        "serverLabel": "Asia (UTC+8)",
        "resetHour": 1,
        "resetMinute": 30,
        "livestreamDaysBeforeEnd": 11,
        "recurring": recurring_kept,
        "banners": banners_kept,
        "events": events_kept,
    }

    validate_game_data(data)
    return data


def main():
    data = build_genshin_data()
    save_json(data, OUTPUT_PATH)
    print(
        f"[Genshin] Updated {OUTPUT_PATH.name}: "
        f"v{data['version']} | "
        f"{len(data['recurring'])} recurring | "
        f"{len(data['banners'])} banners | "
        f"{len(data['events'])} events"
    )


if __name__ == "__main__":
    main()
