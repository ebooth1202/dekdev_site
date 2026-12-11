"""First-party, cookieless site traffic: storage and stats.

Data lives in Heroku Postgres (DATABASE_URL). Nothing here stores a raw IP
address or sets a cookie. A visitor is a short hash of (daily salt + IP +
user agent); the salt is replaced every day and old salts are deleted, so a
hash can't be traced back to an IP or linked across days.

Tables
  traffic_pageviews  one row per page view (duration filled in when the visitor leaves)
  traffic_events     named events (snapshot_start, snapshot_submit, contact_submit, ...)
  traffic_salts      today's salt only
  traffic_reports    which daily emails were sent
"""

import hashlib
import logging
import os
import secrets
import threading
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional
from zoneinfo import ZoneInfo

logger = logging.getLogger(__name__)

REPORT_TZ = ZoneInfo(os.environ.get("TRAFFIC_TZ", "America/New_York"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS traffic_pageviews (
    id           BIGSERIAL PRIMARY KEY,
    pv_id        TEXT UNIQUE NOT NULL,
    ts           TIMESTAMPTZ NOT NULL DEFAULT now(),
    site         TEXT NOT NULL,
    path         TEXT NOT NULL,
    visitor      TEXT NOT NULL,
    referrer     TEXT,
    source       TEXT,
    utm_medium   TEXT,
    utm_campaign TEXT,
    device       TEXT,
    browser      TEXT,
    os           TEXT,
    tz           TEXT,
    lang         TEXT,
    screen_w     INTEGER,
    duration_ms  INTEGER
);
CREATE INDEX IF NOT EXISTS traffic_pageviews_ts ON traffic_pageviews (ts);
CREATE TABLE IF NOT EXISTS traffic_events (
    id      BIGSERIAL PRIMARY KEY,
    ts      TIMESTAMPTZ NOT NULL DEFAULT now(),
    site    TEXT NOT NULL,
    name    TEXT NOT NULL,
    path    TEXT,
    visitor TEXT NOT NULL,
    pv_id   TEXT
);
CREATE INDEX IF NOT EXISTS traffic_events_ts ON traffic_events (ts);
CREATE TABLE IF NOT EXISTS traffic_salts (
    day  DATE PRIMARY KEY,
    salt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS traffic_reports (
    day     DATE PRIMARY KEY,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    status  TEXT NOT NULL DEFAULT 'sending'
);
"""

_pool = None
_pool_lock = threading.Lock()
_salt_cache: Dict[str, Any] = {"day": None, "salt": None}


def enabled() -> bool:
    return bool(os.environ.get("DATABASE_URL"))


def pool():
    """Open the connection pool on first use and create tables if missing."""
    global _pool
    if _pool is None:
        with _pool_lock:
            if _pool is None:
                from psycopg_pool import ConnectionPool

                p = ConnectionPool(
                    os.environ["DATABASE_URL"], min_size=1, max_size=4,
                    kwargs={"autocommit": True}, open=True,
                )
                with p.connection() as conn:
                    conn.execute(SCHEMA)
                _pool = p
                logger.info("Traffic database ready")
    return _pool


def close():
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


def today_local() -> date:
    return datetime.now(REPORT_TZ).date()


def visitor_hash(ip: str, user_agent: str) -> str:
    """Daily-salted hash. The salt rotates at local midnight; older salts are deleted."""
    day = today_local()
    if _salt_cache["day"] != day:
        with pool().connection() as conn:
            conn.execute(
                "INSERT INTO traffic_salts (day, salt) VALUES (%s, %s) ON CONFLICT (day) DO NOTHING",
                (day, secrets.token_hex(32)),
            )
            salt = conn.execute("SELECT salt FROM traffic_salts WHERE day = %s", (day,)).fetchone()[0]
            conn.execute("DELETE FROM traffic_salts WHERE day < %s", (day,))
        _salt_cache.update(day=day, salt=salt)
    digest = hashlib.sha256(f"{_salt_cache['salt']}|{ip}|{user_agent}".encode()).hexdigest()
    return digest[:16]


def record_pageview(row: Dict[str, Any]) -> None:
    with pool().connection() as conn:
        conn.execute(
            """INSERT INTO traffic_pageviews
               (pv_id, site, path, visitor, referrer, source, utm_medium, utm_campaign,
                device, browser, os, tz, lang, screen_w)
               VALUES (%(pv_id)s, %(site)s, %(path)s, %(visitor)s, %(referrer)s, %(source)s,
                       %(utm_medium)s, %(utm_campaign)s, %(device)s, %(browser)s, %(os)s,
                       %(tz)s, %(lang)s, %(screen_w)s)
               ON CONFLICT (pv_id) DO NOTHING""",
            row,
        )


def record_duration(pv_id: str, ms: int) -> None:
    with pool().connection() as conn:
        conn.execute(
            """UPDATE traffic_pageviews SET duration_ms = GREATEST(COALESCE(duration_ms, 0), %s)
               WHERE pv_id = %s AND ts > now() - interval '1 day'""",
            (ms, pv_id),
        )


def record_event(row: Dict[str, Any]) -> None:
    with pool().connection() as conn:
        conn.execute(
            """INSERT INTO traffic_events (site, name, path, visitor, pv_id)
               VALUES (%(site)s, %(name)s, %(path)s, %(visitor)s, %(pv_id)s)""",
            row,
        )


# ---------------------------------------------------------------------------
# Stats
# ---------------------------------------------------------------------------

# Sessions: a visitor's page views (any site) with gaps under 30 minutes.
SESSIONS_CTE = """
WITH pv AS (
    SELECT *, (ts AT TIME ZONE %(tz)s) AS lts
    FROM traffic_pageviews
    WHERE ts >= %(t0)s AND ts < %(t1)s
),
marked AS (
    SELECT *, CASE WHEN lag(ts) OVER w IS NULL
                     OR ts - lag(ts) OVER w > interval '30 minutes' THEN 1 ELSE 0 END AS new_s
    FROM pv WINDOW w AS (PARTITION BY visitor ORDER BY ts)
),
numbered AS (
    SELECT *, visitor || ':' || sum(new_s) OVER (PARTITION BY visitor ORDER BY ts) AS sid
    FROM marked
),
sessions AS (
    SELECT sid,
           min(visitor) AS visitor,
           min(ts) AS started,
           count(*) AS views,
           -- engaged time on each page, or the time between first and last page if larger
           GREATEST(COALESCE(sum(duration_ms), 0),
                    EXTRACT(EPOCH FROM max(ts) - min(ts)) * 1000
                      + COALESCE((array_agg(duration_ms ORDER BY ts DESC))[1], 0)) AS dur_ms,
           (array_agg(path ORDER BY ts))[1] AS entry_path,
           (array_agg(site ORDER BY ts))[1] AS entry_site,
           (array_agg(source ORDER BY ts))[1] AS source,
           (array_agg(utm_medium ORDER BY ts))[1] AS utm_medium,
           (array_agg(utm_campaign ORDER BY ts))[1] AS utm_campaign,
           (array_agg(referrer ORDER BY ts))[1] AS referrer,
           (array_agg(device ORDER BY ts))[1] AS device,
           (array_agg(browser ORDER BY ts))[1] AS browser,
           (array_agg(os ORDER BY ts))[1] AS os,
           (array_agg(tz ORDER BY ts))[1] AS tz,
           (array_agg(lang ORDER BY ts))[1] AS lang
    FROM numbered GROUP BY sid
)
"""


def _bounds(start: date, end: date):
    t0 = datetime.combine(start, datetime.min.time(), REPORT_TZ)
    t1 = datetime.combine(end + timedelta(days=1), datetime.min.time(), REPORT_TZ)
    return t0, t1


def _rows(conn, sql: str, params: Dict[str, Any]) -> List[Dict[str, Any]]:
    cur = conn.execute(sql, params)
    cols = [c.name for c in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def _num(v, nd=1):
    if v is None:
        return None
    return round(float(v), nd)


def _totals(conn, p) -> Dict[str, Any]:
    t = _rows(conn, SESSIONS_CTE + """
        SELECT (SELECT count(*) FROM pv) AS pageviews,
               (SELECT count(DISTINCT visitor) FROM pv) AS visitors,
               count(*) AS sessions,
               avg(dur_ms) / 1000.0 AS avg_session_sec,
               avg(views) AS pages_per_session,
               100.0 * avg(CASE WHEN views = 1 THEN 1 ELSE 0 END) AS bounce_rate,
               (SELECT avg(duration_ms) FILTER (WHERE duration_ms > 0) / 1000.0 FROM pv) AS avg_time_on_page_sec
        FROM sessions""", p)[0]
    return {
        "pageviews": t["pageviews"],
        "visitors": t["visitors"],
        "sessions": t["sessions"],
        "avg_session_sec": _num(t["avg_session_sec"]),
        "pages_per_session": _num(t["pages_per_session"], 2),
        "bounce_rate": _num(t["bounce_rate"]),
        "avg_time_on_page_sec": _num(t["avg_time_on_page_sec"]),
    }


def summary(start: date, end: date, recent_limit: int = 50) -> Dict[str, Any]:
    """Everything the dashboard and the daily email need, for start..end inclusive (local dates)."""
    t0, t1 = _bounds(start, end)
    span = (end - start).days + 1
    pt0, pt1 = _bounds(start - timedelta(days=span), start - timedelta(days=1))
    tzname = str(REPORT_TZ)
    p = {"tz": tzname, "t0": t0, "t1": t1}
    pp = {"tz": tzname, "t0": pt0, "t1": pt1}

    with pool().connection() as conn:
        out: Dict[str, Any] = {
            "range": {"start": start.isoformat(), "end": end.isoformat(), "tz": tzname, "days": span},
            "generated_at": datetime.now(REPORT_TZ).isoformat(timespec="seconds"),
            "totals": _totals(conn, p),
            "previous": _totals(conn, pp),
        }
        out["previous"]["range"] = {"start": (start - timedelta(days=span)).isoformat(),
                                    "end": (start - timedelta(days=1)).isoformat()}

        out["by_day"] = [
            {"day": r["day"].isoformat(), "pageviews": r["pageviews"], "visitors": r["visitors"]}
            for r in _rows(conn, """
                SELECT (ts AT TIME ZONE %(tz)s)::date AS day, count(*) AS pageviews,
                       count(DISTINCT visitor) AS visitors
                FROM traffic_pageviews WHERE ts >= %(t0)s AND ts < %(t1)s
                GROUP BY 1 ORDER BY 1""", p)
        ]
        out["by_hour"] = _rows(conn, """
            SELECT EXTRACT(HOUR FROM ts AT TIME ZONE %(tz)s)::int AS hour, count(*) AS pageviews,
                   count(DISTINCT visitor) AS visitors
            FROM traffic_pageviews WHERE ts >= %(t0)s AND ts < %(t1)s
            GROUP BY 1 ORDER BY 1""", p)
        out["by_weekday"] = _rows(conn, """
            SELECT EXTRACT(ISODOW FROM ts AT TIME ZONE %(tz)s)::int AS weekday, count(*) AS pageviews
            FROM traffic_pageviews WHERE ts >= %(t0)s AND ts < %(t1)s
            GROUP BY 1 ORDER BY 1""", p)

        pages = _rows(conn, SESSIONS_CTE + """
            SELECT pv.site, pv.path, count(*) AS pageviews, count(DISTINCT pv.visitor) AS visitors,
                   avg(pv.duration_ms) FILTER (WHERE pv.duration_ms > 0) / 1000.0 AS avg_time_sec,
                   (SELECT count(*) FROM sessions s WHERE s.entry_site = pv.site AND s.entry_path = pv.path) AS entries,
                   (SELECT count(*) FROM sessions s WHERE s.entry_site = pv.site AND s.entry_path = pv.path AND s.views = 1) AS bounces
            FROM pv GROUP BY pv.site, pv.path ORDER BY pageviews DESC LIMIT 50""", p)
        for r in pages:
            r["avg_time_sec"] = _num(r["avg_time_sec"])
        out["pages"] = pages

        def grouped(col: str, limit: int = 20, skip_null: bool = False):
            where = f"WHERE {col} IS NOT NULL" if skip_null else ""
            rows = _rows(conn, SESSIONS_CTE + f"""
                SELECT COALESCE({col}, 'Unknown') AS name, count(*) AS sessions,
                       count(DISTINCT visitor) AS visitors, sum(views) AS pageviews
                FROM sessions {where} GROUP BY 1 ORDER BY sessions DESC, name LIMIT {int(limit)}""", p)
            for r in rows:
                r["pageviews"] = int(r["pageviews"] or 0)
            return rows

        out["sources"] = grouped("source")
        out["referrers"] = grouped("referrer", skip_null=True)
        out["devices"] = grouped("device")
        out["browsers"] = grouped("browser")
        out["os"] = grouped("os")
        out["timezones"] = grouped("tz", 40)
        out["languages"] = grouped("lang")
        out["campaigns"] = _rows(conn, SESSIONS_CTE + """
            SELECT source, utm_medium AS medium, utm_campaign AS campaign, count(*) AS sessions
            FROM sessions WHERE utm_medium IS NOT NULL OR utm_campaign IS NOT NULL
            GROUP BY 1, 2, 3 ORDER BY sessions DESC LIMIT 20""", p)

        out["events"] = _rows(conn, """
            SELECT name, count(*) AS count, count(DISTINCT visitor) AS visitors
            FROM traffic_events WHERE ts >= %(t0)s AND ts < %(t1)s
            GROUP BY 1 ORDER BY count DESC""", p)

        snap = _rows(conn, """
            SELECT
              (SELECT count(*) FROM traffic_pageviews WHERE site = 'start' AND ts >= %(t0)s AND ts < %(t1)s) AS views,
              (SELECT count(DISTINCT visitor) FROM traffic_pageviews WHERE site = 'start' AND ts >= %(t0)s AND ts < %(t1)s) AS visitors,
              (SELECT count(DISTINCT visitor) FROM traffic_events WHERE name = 'snapshot_start' AND ts >= %(t0)s AND ts < %(t1)s) AS starts,
              (SELECT count(*) FROM traffic_events WHERE name = 'snapshot_submit' AND ts >= %(t0)s AND ts < %(t1)s) AS submits,
              (SELECT count(*) FROM traffic_events WHERE name = 'snapshot_link' AND ts >= %(t0)s AND ts < %(t1)s) AS link_clicks
            """, p)[0]
        snap["start_rate"] = _num(100.0 * snap["starts"] / snap["visitors"]) if snap["visitors"] else None
        snap["completion_rate"] = _num(100.0 * snap["submits"] / snap["starts"]) if snap["starts"] else None
        out["snapshot"] = snap

        recent = _rows(conn, SESSIONS_CTE + """
            SELECT started, views, dur_ms, entry_site, entry_path, source, device, browser, tz,
                   (SELECT array_agg(n.site || n.path ORDER BY n.ts) FROM numbered n WHERE n.sid = sessions.sid) AS pages
            FROM sessions ORDER BY started DESC LIMIT %(lim)s""", {**p, "lim": recent_limit})
        for r in recent:
            r["started"] = r["started"].astimezone(REPORT_TZ).isoformat(timespec="seconds")
            r["duration_sec"] = _num(float(r.pop("dur_ms") or 0) / 1000.0)
        out["recent_sessions"] = recent
    return out


def raw(start: date, end: date, limit: int = 20000) -> Dict[str, Any]:
    """Row-level export (no IPs exist to export). For custom analysis by agents."""
    t0, t1 = _bounds(start, end)
    p = {"t0": t0, "t1": t1, "lim": limit}
    with pool().connection() as conn:
        pvs = _rows(conn, """
            SELECT ts, site, path, visitor, referrer, source, utm_medium, utm_campaign, device,
                   browser, os, tz, lang, screen_w, duration_ms
            FROM traffic_pageviews WHERE ts >= %(t0)s AND ts < %(t1)s ORDER BY ts LIMIT %(lim)s""", p)
        evs = _rows(conn, """
            SELECT ts, site, name, path, visitor FROM traffic_events
            WHERE ts >= %(t0)s AND ts < %(t1)s ORDER BY ts LIMIT %(lim)s""", p)
    for r in pvs + evs:
        r["ts"] = r["ts"].astimezone(REPORT_TZ).isoformat(timespec="seconds")
    return {"range": {"start": start.isoformat(), "end": end.isoformat(), "tz": str(REPORT_TZ)},
            "pageviews": pvs, "events": evs}


def claim_report(day: date) -> bool:
    """True if this process should send the report for `day` (first caller wins)."""
    with pool().connection() as conn:
        row = conn.execute(
            "INSERT INTO traffic_reports (day) VALUES (%s) ON CONFLICT (day) DO NOTHING RETURNING day",
            (day,),
        ).fetchone()
    return row is not None


def mark_report(day: date, status: str) -> None:
    with pool().connection() as conn:
        conn.execute("UPDATE traffic_reports SET status = %s, sent_at = now() WHERE day = %s", (status, day))


def report_status(day: date) -> Optional[str]:
    with pool().connection() as conn:
        row = conn.execute("SELECT status FROM traffic_reports WHERE day = %s", (day,)).fetchone()
    return row[0] if row else None
