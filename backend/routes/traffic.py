"""Traffic beacons (POST /api/t) and the read-only stats API (GET /api/stats/*).

The beacon is sent by frontend/src/analytics.js on www and by the Workflow
Snapshot's track.js on start (proxied through Netlify, so its CSP stays 'self').
Stats endpoints need `Authorization: Bearer <TRAFFIC_READ_TOKEN>`.
"""

import hmac
import json
import logging
import os
import re
import time
from collections import defaultdict
from datetime import date, timedelta
from typing import Any, Dict, Optional
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.responses import HTMLResponse

from services import traffic_db
from services.traffic_report import build_report

logger = logging.getLogger(__name__)
router = APIRouter()

SITES = {
    "www.ondeksolutions.org": "www",
    "start.ondeksolutions.org": "start",
}
OWN_HOSTS = {"ondeksolutions.org", "www.ondeksolutions.org", "start.ondeksolutions.org",
             "dekdev-portfolio-api-fe8baf3e040a.herokuapp.com"}
EVENT_NAMES = {"snapshot_start", "snapshot_submit", "snapshot_link", "snapshot_step", "contact_start",
               "contact_submit", "chat_open", "chat_message", "click", "qr_enter", "qr_play"}
# Pages only reachable from a printed QR code: a visit that starts on one gets this source
# (unless it carries utm tags). www.ondeksolutions.org/hi is the code on Ethan's sweatshirt.
QR_PAGES = {"/hi": "QR scan"}
BOT_RE = re.compile(
    r"bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|"
    r"embedly|quora link|whatsapp|python-|curl/|wget|httpclient|monitor|uptime|scan",
    re.I,
)
MAX_BODY = 8192

# Friendly names for common referrers (host suffix -> source)
SOURCE_NAMES = [
    ("mail.google.com", "Gmail"), ("gemini.google.com", "Gemini"), ("google.", "Google"), ("bing.com", "Bing"), ("duckduckgo.com", "DuckDuckGo"),
    ("search.yahoo.", "Yahoo"), ("yahoo.com", "Yahoo"), ("ecosia.org", "Ecosia"),
    ("search.brave.com", "Brave Search"), ("chatgpt.com", "ChatGPT"), ("openai.com", "ChatGPT"),
    ("perplexity.ai", "Perplexity"), ("claude.ai", "Claude"),
    ("linkedin.com", "LinkedIn"), ("lnkd.in", "LinkedIn"), ("facebook.com", "Facebook"),
    ("fb.me", "Facebook"), ("instagram.com", "Instagram"), ("t.co", "X (Twitter)"),
    ("twitter.com", "X (Twitter)"), ("x.com", "X (Twitter)"), ("reddit.com", "Reddit"),
    ("youtube.com", "YouTube"), ("github.com", "GitHub"), ("nextdoor.com", "Nextdoor"),
    ("outlook.", "Outlook"),
]

_rate: Dict[str, list] = defaultdict(list)


def _client_ip(request: Request) -> str:
    # Netlify's proxy (Workflow Snapshot) passes the visitor's IP here.
    nf = request.headers.get("x-nf-client-connection-ip")
    if nf:
        return nf.strip()
    # Heroku's router appends the connecting IP as the last X-Forwarded-For entry.
    xff = request.headers.get("x-forwarded-for", "")
    if xff:
        return xff.split(",")[-1].strip()
    return request.client.host if request.client else ""


def _rate_ok(key: str, limit: int = 120) -> bool:
    now = time.time()
    hits = [t for t in _rate[key] if t > now - 60]
    if len(hits) >= limit:
        _rate[key] = hits
        return False
    hits.append(now)
    _rate[key] = hits
    if len(_rate) > 5000:  # keep memory bounded
        _rate.clear()
    return True


def parse_ua(ua: str) -> Dict[str, str]:
    u = ua or ""
    if re.search(r"iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))", u):
        device = "Tablet"
    elif re.search(r"Mobi|iPhone|iPod|Android.*Mobile|Windows Phone", u):
        device = "Mobile"
    else:
        device = "Desktop"
    if "Edg/" in u:
        browser = "Edge"
    elif "OPR/" in u or "Opera" in u:
        browser = "Opera"
    elif "SamsungBrowser" in u:
        browser = "Samsung Internet"
    elif "Firefox/" in u or "FxiOS" in u:
        browser = "Firefox"
    elif "Chrome/" in u or "CriOS" in u:
        browser = "Chrome"
    elif "Safari/" in u:
        browser = "Safari"
    else:
        browser = "Other"
    if re.search(r"iPhone|iPad|iPod", u):
        os_ = "iOS"
    elif "Android" in u:
        os_ = "Android"
    elif "Windows" in u:
        os_ = "Windows"
    elif "Mac OS X" in u or "Macintosh" in u:
        os_ = "macOS"
    elif "CrOS" in u:
        os_ = "ChromeOS"
    elif "Linux" in u:
        os_ = "Linux"
    else:
        os_ = "Other"
    return {"device": device, "browser": browser, "os": os_}


def _clip(v: Any, n: int) -> Optional[str]:
    if v is None:
        return None
    s = str(v).strip()
    return s[:n] if s else None


def _int(v: Any, lo: int, hi: int) -> Optional[int]:
    try:
        return max(lo, min(int(v), hi))
    except (TypeError, ValueError):
        return None


def _source(ref_host: Optional[str], utm_source: Optional[str]) -> str:
    if utm_source:
        return utm_source.strip().lower()[:60]
    if not ref_host:
        return "Direct"
    dotted = "." + ref_host
    for key, name in SOURCE_NAMES:
        # "google." matches google.com, google.co.uk, news.google.com; "t.co" matches t.co only
        if key.endswith(".") and ("." + key) in dotted:
            return name
        if dotted.endswith("." + key):
            return name
    return ref_host


def _ref_host(ref: Optional[str]) -> Optional[str]:
    if not ref:
        return None
    try:
        host = (urlsplit(ref).hostname or "").lower()
    except ValueError:
        return None
    if not host or host in OWN_HOSTS or host.endswith(".ondeksolutions.org"):
        return None
    return host[4:] if host.startswith("www.") else host


@router.post("/t", status_code=204)
async def collect(request: Request):
    """Beacon endpoint. Always answers 204 so it never shows errors in the visitor's console."""
    if not traffic_db.enabled():
        return Response(status_code=204)
    body = await request.body()
    if len(body) > MAX_BODY:
        return Response(status_code=204)
    try:
        d = json.loads(body or b"{}")
        if not isinstance(d, dict):
            return Response(status_code=204)
    except ValueError:
        return Response(status_code=204)

    ua = request.headers.get("user-agent", "")
    if not ua or BOT_RE.search(ua):
        return Response(status_code=204)
    host = str(d.get("h", "")).lower()
    site = SITES.get(host)
    if not site and os.environ.get("TRAFFIC_ALLOW_DEV") == "1" and host in ("localhost", "127.0.0.1"):
        site = "www"
    if not site:
        return Response(status_code=204)

    ip = _client_ip(request)
    if not _rate_ok(ip):
        return Response(status_code=204)

    kind = d.get("t")
    pv_id = _clip(d.get("id"), 40)
    try:
        if kind == "pv" and pv_id:
            path = _clip(d.get("p"), 300) or "/"
            path = path.split("?")[0].split("#")[0] or "/"
            ref = _ref_host(_clip(d.get("r"), 500))
            utm = d.get("u") if isinstance(d.get("u"), dict) else {}
            # Only a visit's first page carries a source; later pages are internal clicks.
            first = bool(d.get("f"))
            utm_source = _clip(utm.get("s"), 60)
            source = _source(ref, utm_source) if first else None
            if first and site == "www" and not utm_source:
                source = QR_PAGES.get(path.lower().rstrip("/"), source)
            try:
                screen_w = int(d.get("w")) if d.get("w") is not None else None
            except (TypeError, ValueError):
                screen_w = None
            row = {
                "pv_id": pv_id, "site": site, "path": path,
                "visitor": await _visitor(ip, ua),
                "referrer": ref if first else None, "source": source,
                "utm_medium": _clip(utm.get("m"), 60) if first else None,
                "utm_campaign": _clip(utm.get("c"), 100) if first else None,
                "tz": _clip(d.get("z"), 60), "lang": _clip(d.get("l"), 20),
                "screen_w": screen_w, **parse_ua(ua),
            }
            await _run(traffic_db.record_pageview, row)
        elif kind == "leave" and pv_id:
            ms = _int(d.get("ms"), 0, 30 * 60 * 1000) or 0
            scroll = _int(d.get("sd"), 0, 100)
            sections: Dict[str, int] = {}
            raw_sec = d.get("sec")
            if isinstance(raw_sec, dict):
                for k, v in list(raw_sec.items())[:40]:
                    label, sec_ms = _clip(k, 80), _int(v, 0, 30 * 60 * 1000)
                    if label and sec_ms and sec_ms >= 500:
                        sections[label] = sec_ms
            if ms or scroll or sections:
                await _run(traffic_db.record_leave, pv_id, ms, scroll, sections)
        elif kind == "ev":
            name = _clip(d.get("n"), 40)
            if name in EVENT_NAMES:
                path = (_clip(d.get("p"), 300) or "").split("?")[0].split("#")[0] or None
                await _run(traffic_db.record_event, {
                    "site": site, "name": name, "path": path,
                    "visitor": await _visitor(ip, ua), "pv_id": pv_id,
                    "label": _clip(d.get("lb"), 80), "section": _clip(d.get("sc"), 80),
                    "target": _clip(d.get("tg"), 200), "value": _int(d.get("v"), 0, 1000),
                })
    except Exception as exc:  # never let tracking break anything
        logger.warning(f"Traffic beacon not recorded: {exc}")
    return Response(status_code=204)


async def _run(fn, *args):
    from starlette.concurrency import run_in_threadpool
    return await run_in_threadpool(fn, *args)


async def _visitor(ip: str, ua: str) -> str:
    return await _run(traffic_db.visitor_hash, ip, ua)


# ---------------------------------------------------------------------------
# Read-only stats API
# ---------------------------------------------------------------------------

def _authorize(request: Request) -> None:
    token = os.environ.get("TRAFFIC_READ_TOKEN", "")
    if not token or not traffic_db.enabled():
        raise HTTPException(status_code=503, detail="Traffic stats are not configured")
    given = request.headers.get("authorization", "")
    if not hmac.compare_digest(given.encode(), f"Bearer {token}".encode()):
        raise HTTPException(status_code=401, detail="Unauthorized")


def _range(start: Optional[str], end: Optional[str], day: Optional[str], days: Optional[int]):
    try:
        if day:
            d = date.fromisoformat(day)
            return d, d
        e = date.fromisoformat(end) if end else traffic_db.today_local()
        if start:
            s = date.fromisoformat(start)
        else:
            s = e - timedelta(days=max(1, min(days or 7, 400)) - 1)
    except ValueError:
        raise HTTPException(status_code=400, detail="Dates must be YYYY-MM-DD")
    if s > e or (e - s).days > 400:
        raise HTTPException(status_code=400, detail="Bad date range (max 400 days)")
    return s, e


@router.get("/stats/summary")
def stats_summary(request: Request, start: Optional[str] = None, end: Optional[str] = None,
                  day: Optional[str] = None, days: Optional[int] = Query(None, ge=1, le=400)):
    """Aggregated stats. Use ?day=YYYY-MM-DD, ?days=N (ending today), or ?start=&end= (local dates)."""
    _authorize(request)
    s, e = _range(start, end, day, days)
    return traffic_db.summary(s, e)


@router.get("/stats/raw")
def stats_raw(request: Request, start: Optional[str] = None, end: Optional[str] = None,
              day: Optional[str] = None, days: Optional[int] = Query(None, ge=1, le=400)):
    """Row-level page views and events (hashed visitor ids only; no IPs are ever stored)."""
    _authorize(request)
    s, e = _range(start, end, day, days)
    return traffic_db.raw(s, e)


@router.get("/stats/report", response_class=HTMLResponse)
def stats_report(request: Request, day: Optional[str] = None):
    """Preview the end-of-day email as HTML without sending it."""
    _authorize(request)
    d, _ = _range(None, None, day, None) if day else (traffic_db.today_local(), None)
    return HTMLResponse(build_report(d)["html"])
