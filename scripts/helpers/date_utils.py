from datetime import datetime, timedelta, timezone

CST_OFFSET = timezone(timedelta(hours=8))
IST_OFFSET = timezone(timedelta(hours=5, minutes=30))


def now_ist_iso():
    return datetime.now(IST_OFFSET).isoformat(timespec="seconds")


def to_iso_with_offset(raw, default_tz=CST_OFFSET):
    """
    Convert strings like:
      - '2026-12-16 06:00:00'
      - '2026-12-22 11:00'
      - '2026-12-16'
      - '2026-12-16T06:00:00+08:00'
    into an ISO 8601 string with an explicit timezone offset.
    """
    if not raw or not isinstance(raw, str):
        return None

    text = raw.strip().replace("T", " ")

    # Already has timezone suffix (Z or +HH:MM / -HH:MM)
    try:
        parsed = datetime.fromisoformat(raw.strip().replace("Z", "+00:00"))
        if parsed.tzinfo is not None:
            return parsed.isoformat(timespec="seconds")
    except ValueError:
        pass

    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            dt = datetime.strptime(text, fmt).replace(tzinfo=default_tz)
            return dt.isoformat(timespec="seconds")
        except ValueError:
            continue

    return raw.strip()


def parse_iso(raw):
    if not raw:
        return None
    try:
        return datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return None
