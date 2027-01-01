import sys
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import update_genshin
import update_genshin_items
import update_wuwa

UPDATERS = [
    ("Genshin Impact", update_genshin.main),
    ("Genshin Items & Calculator", update_genshin_items.main),
    ("Wuthering Waves", update_wuwa.main),
]


def main():
    succeeded = 0
    failed = []

    for label, fn in UPDATERS:
        try:
            print(f"--- Updating {label} ---")
            fn()
            succeeded += 1
        except Exception as exc:
            print(f"[ERROR] {label} update failed: {exc}", file=sys.stderr)
            traceback.print_exc()
            failed.append(label)

    print(f"\nDone: {succeeded}/{len(UPDATERS)} games updated.")
    if failed:
        print(f"Failed: {', '.join(failed)} (existing JSON kept untouched).", file=sys.stderr)

    # Exit non-zero if any updater failed so scheduled jobs alert clearly
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
