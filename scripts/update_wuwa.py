import json
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

from helpers.date_utils import CST_OFFSET, now_ist_iso, parse_iso, to_iso_with_offset
from helpers.json_utils import save_json, validate_game_data
from helpers.scraper_utils import get_text

TIMELINE_URL = "https://wuwatracker.com/timeline"
SITE_ORIGIN = "https://wuwatracker.com"
OUTPUT_PATH = ROOT / "src" / "data" / "wuwa.json"

RECURRING_KEYWORDS = [
    ("tower of adversity", "🗼", "/images/endgame/wuwa-tower-of-adversity.png"),
    ("whimpering wastes", "🌌", "/images/endgame/wuwa-whimpering-wastes.jpg"),
    ("endstate matrix", "🧩", "/images/endgame/wuwa-endstate-matrix.png"),
]

EVENT_CATEGORIES = [
    ("pioneer podcast", "battle-pass"),
    ("double drop", "double-rewards"),
    ("bountiful crescendo", "double-rewards"),
    ("chord cleansing", "double-rewards"),
    ("login", "login-event"),
    ("gifts of", "login-event"),
]


def extract_rsc_payload(html):
    chunks = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html, re.S)
    parts = []
    for chunk in chunks:
        try:
            parts.append(json.loads(f'"{chunk}"'))
        except Exception:
            parts.append(chunk)
    return "".join(parts)


def extract_timeline_json(rsc_text):
    idx = rsc_text.find('{"banners":[{')
    if idx == -1:
        raise ValueError("Could not locate timeline JSON payload in wuwatracker.com/timeline")
    obj, _ = json.JSONDecoder().raw_decode(rsc_text, idx)
    if "banners" not in obj or "activities" not in obj:
        raise ValueError("Unexpected WuWa timeline JSON structure")
    return obj


def clean_optional_str(value):
    if not isinstance(value, str):
        return None
    text = value.strip()
    if not text or text == "$undefined":
        return None
    return text


def resolve_image(cover_path):
    cleaned = clean_optional_str(cover_path)
    if not cleaned:
        return None
    if cleaned.startswith("http"):
        return cleaned
    return f"{SITE_ORIGIN}{cleaned}"


def match_recurring_meta(name):
    lower = name.lower()
    for keyword, icon, static_image in RECURRING_KEYWORDS:
        if keyword in lower:
            return icon, static_image
    return None, None


def classify_event_category(name):
    lower = name.lower()
    for keyword, category in EVENT_CATEGORIES:
        if keyword in lower:
            return category
    return "event"


def detect_version(raw_activities, raw_banners):
    # Best signal: Pioneer Podcast cover image filename (e.g. "4-0-pioneer-podcast.png")
    for act in raw_activities:
        if "pioneer podcast" in act.get("name", "").lower():
            img = act.get("coverImgSrc", "") or ""
            m = re.search(r"/(\d+)-(\d+)-pioneer-podcast", img)
            version = f"{m.group(1)}.{m.group(2)}" if m else None
            start = to_iso_with_offset(act.get("startDate"), CST_OFFSET)
            end = to_iso_with_offset(act.get("endDate"), CST_OFFSET)

            # Use latest matching banner end if slightly after Pioneer Podcast end
            if end:
                podcast_end_dt = parse_iso(end)
                for b in raw_banners:
                    b_end_iso = to_iso_with_offset(b.get("endDate"), CST_OFFSET)
                    b_end_dt = parse_iso(b_end_iso)
                    if podcast_end_dt and b_end_dt:
                        diff_hours = (b_end_dt - podcast_end_dt).total_seconds() / 3600
                        if 0 < diff_hours <= 24:
                            end = b_end_iso
                            podcast_end_dt = b_end_dt

            return version, start, end

    # Fallback: highest X-Y version found in cover images
    versions = []
    for item in list(raw_banners) + list(raw_activities):
        img = item.get("coverImgSrc", "") or ""
        m = re.search(r"/(\d+)-(\d+)-", img)
        if m:
            versions.append((int(m.group(1)), int(m.group(2))))
    if versions:
        major, minor = max(versions)
        return f"{major}.{minor}", None, None

    return "Unknown", None, None


def filter_recent_and_active(items, now, max_ended_days=14):
    cutoff = now.timestamp() - max_ended_days * 86400
    kept = []
    for item in items:
        end_dt = parse_iso(item.get("end"))
        if end_dt is None or end_dt.timestamp() >= cutoff:
            kept.append(item)
    return kept


def build_wuwa_data():
    html = get_text(TIMELINE_URL)
    rsc_text = extract_rsc_payload(html)
    payload = extract_timeline_json(rsc_text)
    now = datetime.now(CST_OFFSET)

    raw_banners = payload.get("banners", [])
    raw_activities = payload.get("activities", [])

    banners = []
    for b in raw_banners:
        name = clean_optional_str(b.get("name"))
        if not name:
            continue
        banner_type = "weapon" if "weapon banner" in name.lower() else "character"
        banners.append(
            {
                "name": name,
                "type": banner_type,
                "start": to_iso_with_offset(b.get("startDate"), CST_OFFSET),
                "end": to_iso_with_offset(b.get("endDate"), CST_OFFSET),
                "color": clean_optional_str(b.get("color")),
                "url": clean_optional_str(b.get("sourceUrl")),
                "image": resolve_image(b.get("coverImgSrc")),
            }
        )

    recurring = []
    events = []
    for act in raw_activities:
        name = clean_optional_str(act.get("name"))
        if not name:
            continue
        entry = {
            "name": name,
            "start": to_iso_with_offset(act.get("startDate"), CST_OFFSET),
            "end": to_iso_with_offset(act.get("endDate"), CST_OFFSET),
            "color": clean_optional_str(act.get("color")),
            "url": clean_optional_str(act.get("sourceUrl")),
            "description": clean_optional_str(act.get("description")),
            "image": resolve_image(act.get("coverImgSrc")),
        }

        icon, static_image = match_recurring_meta(name)
        if icon:
            entry["icon"] = icon
            entry["type"] = "season"
            if static_image:
                entry["image"] = static_image
            recurring.append(entry)
        else:
            entry["category"] = classify_event_category(name)
            events.append(entry)

    version, version_start, version_end = detect_version(raw_activities, raw_banners)

    data = {
        "id": "wuwa",
        "name": "Wuthering Waves",
        "status": "live",
        "source": {
            "name": "WuWa Tracker",
            "url": TIMELINE_URL,
        },
        "lastUpdated": now_ist_iso(),
        "version": version or "Unknown",
        "versionStart": version_start,
        "versionEnd": version_end,
        "serverLabel": "Asia / SEA (UTC+8)",
        "resetHour": 4,
        "resetMinute": 0,
        "livestreamDaysBeforeEnd": 11,
        "recurring": sorted(
            filter_recent_and_active(recurring, now, max_ended_days=0),
            key=lambda x: (x["name"], x["start"] or ""),
        ),
        "banners": sorted(
            filter_recent_and_active(banners, now, max_ended_days=14),
            key=lambda x: x["start"] or "",
        ),
        "events": sorted(
            filter_recent_and_active(events, now, max_ended_days=14),
            key=lambda x: x["start"] or "",
        ),
    }

    validate_game_data(data)
    return data


def main():
    data = build_wuwa_data()
    save_json(data, OUTPUT_PATH)
    print(
        f"[WuWa] Updated {OUTPUT_PATH.name}: "
        f"v{data['version']} | "
        f"{len(data['recurring'])} recurring | "
        f"{len(data['banners'])} banners | "
        f"{len(data['events'])} events"
    )


if __name__ == "__main__":
    main()
