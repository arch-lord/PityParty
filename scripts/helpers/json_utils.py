import json
import os
import tempfile
from pathlib import Path

REQUIRED_GAME_KEYS = {"id", "name", "status", "version", "recurring", "banners", "events"}


def validate_game_data(data):
    if not isinstance(data, dict):
        raise ValueError("Game data must be a JSON object")

    missing = REQUIRED_GAME_KEYS - set(data.keys())
    if missing:
        raise ValueError(f"Game data missing required keys: {sorted(missing)}")

    if data["status"] == "live":
        if not data.get("version"):
            raise ValueError("Live game data must include a non-empty version")
        if not data.get("banners") and not data.get("events"):
            raise ValueError("Live game data returned zero banners and zero events")

    for field in ("recurring", "banners", "events"):
        if not isinstance(data[field], list):
            raise ValueError(f"Field '{field}' must be a list")


def save_json(data, path):
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)

    # Atomic write so a crash never leaves a half-written JSON file
    fd, tmp_path = tempfile.mkstemp(dir=target.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(tmp_path, target)
    except Exception:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise
