"""End-of-day traffic email.

Turned on by the TRAFFIC_REPORT_TIME config var (for example "21:00", local to
TRAFFIC_TZ, default America/New_York). Unset = no emails. A background task in
the web dyno checks once a minute; the traffic_reports table makes sure each
day's email goes out at most once, even across restarts.
"""

import asyncio
import html
import logging
import os
import smtplib
from datetime import date, datetime, time as dtime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr
from typing import Any, Dict, List, Optional

from config.settings import settings
from services import traffic_db

logger = logging.getLogger(__name__)

NAVY = "#0F2A4B"
BLUE = "#0E73BA"
MUTED = "#5B6B7F"
LINE = "#E3E8EF"
SOFT = "#F4F7FB"

PAGE_NAMES = {
    ("www", "/"): "Home",
    ("www", "/services"): "Services",
    ("www", "/about"): "About",
    ("www", "/contact"): "Contact",
    ("www", "/hi"): "QR page (sweatshirt)",
    ("www", "/hey"): "QR page (from my wife)",
    ("www", "/meet"): "QR page (in person)",
}

US_ZONES = {
    "US Eastern": ("America/New_York", "America/Detroit", "America/Indiana/", "America/Kentucky/",
                   "America/Louisville", "America/Fort_Wayne"),
    "US Central": ("America/Chicago", "America/Indiana/Knox", "America/Indiana/Tell_City",
                   "America/Menominee", "America/North_Dakota/"),
    "US Mountain": ("America/Denver", "America/Boise", "America/Phoenix"),
    "US Pacific": ("America/Los_Angeles",),
    "US Alaska": ("America/Anchorage", "America/Juneau", "America/Sitka", "America/Nome",
                  "America/Yakutat", "America/Metlakatla"),
    "US Hawaii": ("Pacific/Honolulu",),
}
CANADA = ("America/Toronto", "America/Vancouver", "America/Edmonton", "America/Winnipeg",
          "America/Halifax", "America/St_Johns", "America/Regina", "America/Montreal")


def location_label(tz: Optional[str]) -> str:
    """Rough region from the browser's time zone (no IP lookup)."""
    if not tz or tz == "Unknown":
        return "Unknown"
    # Indiana/Knox and Tell_City are Central; check Central's specific entries first.
    for label in ("US Central", "US Eastern", "US Mountain", "US Pacific", "US Alaska", "US Hawaii"):
        for z in US_ZONES[label]:
            if tz == z or (z.endswith("/") and tz.startswith(z)):
                return label
    if tz in CANADA:
        return "Canada"
    if tz == "Europe/London":
        return "United Kingdom"
    region, _, city = tz.partition("/")
    return f"{city.replace('_', ' ').split('/')[-1]} ({region})" if city else tz


def page_label(site: str, path: str) -> str:
    if site == "start":
        return "Workflow Snapshot"
    return PAGE_NAMES.get((site, path.lower().rstrip("/") or "/"), path)


def fmt_secs(s: Optional[float]) -> str:
    if not s:
        return "-"
    s = int(round(s))
    return f"{s // 60}m {s % 60:02d}s" if s >= 60 else f"{s}s"


def fmt_hour(h: int) -> str:
    return f"{(h % 12) or 12} {'am' if h < 12 else 'pm'}"


def _delta(cur, prev) -> str:
    if prev in (None, 0) or cur is None:
        return ""
    pct = round(100.0 * (cur - prev) / prev)
    if pct == 0:
        return "same as yesterday"
    return f"{'+' if pct > 0 else ''}{pct}% vs yesterday"


def build_report(day: date) -> Dict[str, str]:
    s = traffic_db.summary(day, day, recent_limit=20)
    t, prev = s["totals"], s["previous"]
    snap = s["snapshot"]
    e = html.escape
    nice_day = datetime.combine(day, dtime()).strftime("%A, %B %-d, %Y")
    now = datetime.now(traffic_db.REPORT_TZ)
    through = f"through {now.strftime('%-I:%M %p').lower()} ET" if now.date() == day else "full day"

    subject = (f"ODS Daily Traffic: {datetime.combine(day, dtime()).strftime('%a %b %-d')} - "
               f"{t['visitors']} visitor{'s' if t['visitors'] != 1 else ''}, {t['pageviews']} page views")
    if snap["submits"]:
        subject += f", {snap['submits']} Workflow Snapshot{'s' if snap['submits'] != 1 else ''}"
    qr_scans = (s.get("qr") or {}).get("scans") or 0
    if qr_scans:
        subject += f", {qr_scans} QR scan{'s' if qr_scans != 1 else ''}"

    def kpi(label, value, sub=""):
        return (f'<td style="padding:12px 10px;background:{SOFT};border-radius:8px;text-align:left;vertical-align:top;width:25%">'
                f'<div style="font-size:12px;color:{MUTED};text-transform:uppercase;letter-spacing:.04em">{e(label)}</div>'
                f'<div style="font-size:24px;font-weight:700;color:{NAVY};margin-top:2px">{e(str(value))}</div>'
                f'<div style="font-size:12px;color:{MUTED};margin-top:2px">{e(sub)}</div></td>')

    def table(title: str, headers: List[str], rows: List[List[str]], empty="Nothing yet.") -> str:
        h = (f'<h2 style="font-size:15px;color:{NAVY};margin:22px 0 8px;border-bottom:2px solid {BLUE};padding-bottom:4px">'
             f'{e(title)}</h2>')
        if not rows:
            return h + f'<p style="color:{MUTED};font-size:14px;margin:0">{e(empty)}</p>'
        th = "".join(f'<th style="text-align:{"left" if i == 0 else "right"};font-size:12px;color:{MUTED};'
                     f'font-weight:600;padding:4px 6px;border-bottom:1px solid {LINE}">{e(x)}</th>'
                     for i, x in enumerate(headers))
        body = "".join(
            "<tr>" + "".join(f'<td style="text-align:{"left" if i == 0 else "right"};font-size:14px;color:#1B2635;'
                             f'padding:5px 6px;border-bottom:1px solid {LINE}">{e(str(c))}</td>'
                             for i, c in enumerate(r)) + "</tr>"
            for r in rows)
        return h + f'<table role="presentation" style="width:100%;border-collapse:collapse"><tr>{th}</tr>{body}</table>'

    # Hourly bars (only hours with activity)
    hours = s["by_hour"]
    peak = max((h["pageviews"] for h in hours), default=0)
    hour_rows = "".join(
        f'<tr><td style="font-size:13px;color:{MUTED};padding:2px 8px 2px 0;white-space:nowrap;width:48px">{fmt_hour(h["hour"])}</td>'
        f'<td style="padding:2px 0"><div style="background:{BLUE};height:12px;border-radius:3px;'
        f'width:{max(4, int(100 * h["pageviews"] / peak))}%"></div></td>'
        f'<td style="font-size:13px;color:#1B2635;padding:2px 0 2px 8px;text-align:right;width:70px">{h["pageviews"]} view{"s" if h["pageviews"] != 1 else ""}</td></tr>'
        for h in hours) if peak else ""
    hours_html = (f'<h2 style="font-size:15px;color:{NAVY};margin:22px 0 8px;border-bottom:2px solid {BLUE};padding-bottom:4px">When people visited (ET)</h2>'
                  + (f'<table role="presentation" style="width:100%;border-collapse:collapse">{hour_rows}</table>' if hour_rows
                     else f'<p style="color:{MUTED};font-size:14px;margin:0">No visits recorded.</p>'))

    pages = [[page_label(p["site"], p["path"]) + ("" if p["site"] == "www" or page_label(p["site"], p["path"]) == "Workflow Snapshot" else f' ({p["site"]})'),
              p["pageviews"], p["visitors"], fmt_secs(p["avg_time_sec"])] for p in s["pages"][:8]]
    sources = [[r["name"], r["visitors"], r["sessions"]] for r in s["sources"][:8]]
    devices = [[r["name"], r["visitors"]] for r in s["devices"]]
    locs: Dict[str, int] = {}
    for r in s["timezones"]:
        k = location_label(r["name"])
        locs[k] = locs.get(k, 0) + r["visitors"]
    locations = [[k, v] for k, v in sorted(locs.items(), key=lambda kv: -kv[1])[:8]]
    visits = []
    for r in s["recent_sessions"][:15]:
        started = datetime.fromisoformat(r["started"]).strftime("%-I:%M %p").lower()
        visits.append([f"{started} - {page_label(r['entry_site'], r['entry_path'])}",
                       r["source"] or "Direct", r["device"] or "", location_label(r["tz"]),
                       r["views"], fmt_secs(r["duration_sec"])])

    snap_html = (
        f'<h2 style="font-size:15px;color:{NAVY};margin:22px 0 8px;border-bottom:2px solid {BLUE};padding-bottom:4px">Workflow Snapshot</h2>'
        f'<p style="font-size:14px;color:#1B2635;margin:0">'
        f'<b>{snap["visitors"]}</b> opened it &nbsp;&rarr;&nbsp; <b>{snap["starts"]}</b> started &nbsp;&rarr;&nbsp; '
        f'<b>{snap["submits"]}</b> submitted'
        + (f' &nbsp;<span style="color:{MUTED}">({snap["link_clicks"]} clicked through from the main site)</span>' if snap["link_clicks"] else "")
        + "</p>")

    qr_lines = []
    for c in s.get("qr_codes") or []:
        if not c.get("scans"):
            continue
        where = []
        if c.get("to_card"):
            where.append(f'{c["to_card"]} saved your contact card')
        if c.get("to_booking"):
            where.append(f'{c["to_booking"]} opened your booking page')
        if c.get("to_home"):
            where.append(f'{c["to_home"]} to Home')
        if c.get("to_snapshot"):
            where.append(f'{c["to_snapshot"]} to the Workflow Snapshot')
        qr_lines.append(
            f'<p style="font-size:14px;color:#1B2635;margin:0 0 4px">{e(c["label"])}: '
            f'<b>{c["scans"]}</b> scan{"s" if c["scans"] != 1 else ""} &nbsp;&rarr;&nbsp; '
            f'<b>{c["tapped"]}</b> tapped through'
            + (f' <span style="color:{MUTED}">({", ".join(where)})</span>' if where else "")
            + (f' &nbsp;<span style="color:{MUTED}">&middot; {c["played"]} played with the dots</span>' if c.get("played") else "")
            + "</p>")
    qr_html = (f'<h2 style="font-size:15px;color:{NAVY};margin:22px 0 8px;border-bottom:2px solid {BLUE};padding-bottom:4px">QR codes</h2>'
               + "".join(qr_lines)) if qr_lines else ""

    steps = {r["step"]: r["visitors"] for r in s.get("snapshot_steps", [])}
    if steps:
        names = ["About you", "Your tools", "How work flows", "AI today", "Where you want to go", "Review"]
        trail = " &rarr; ".join(f'{e(names[i - 1])} <b>{steps.get(i, 0)}</b>' for i in range(1, 7))
        snap_html += (f'<p style="font-size:13px;color:{MUTED};margin:6px 0 0">How far they got: {trail} '
                      f'&rarr; Sent <b>{snap["submits"]}</b></p>')

    fm = s.get("forms") or {}
    action_rows = []
    if fm.get("contact_starts") or fm.get("contact_sends"):
        action_rows.append(["Contact form", f'{fm.get("contact_starts", 0)} started, {fm.get("contact_sends", 0)} sent'])
    if fm.get("chat_visitors") or fm.get("chat_messages"):
        action_rows.append(["Chat assistant", f'{fm.get("chat_visitors", 0)} opened it, {fm.get("chat_messages", 0)} messages'])
    events_html = table("Forms and chat", ["", "Today"], action_rows) if action_rows else ""

    clicks = [[c["label"], page_label(c["site"], c["path"]) + (f' · {c["section"]}' if c["section"] else ""),
               c["clicks"]] for c in s.get("clicks", [])[:8]]
    clicks_html = table("What people clicked", ["Link or button", "Where", "Clicks"], clicks, "No clicks recorded.")

    html_body = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>{e(subject)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:640px;margin:0 auto;padding:24px 18px">
  <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:{BLUE};font-weight:700">On Dek Solutions &middot; Daily traffic</div>
  <h1 style="font-size:22px;color:{NAVY};margin:4px 0 2px">{e(nice_day)}</h1>
  <div style="font-size:13px;color:{MUTED};margin-bottom:16px">www.ondeksolutions.org and the Workflow Snapshot, {e(through)}</div>
  <table role="presentation" style="width:100%;border-collapse:separate;border-spacing:6px 0"><tr>
    {kpi("Visitors", t["visitors"], _delta(t["visitors"], prev["visitors"]))}
    {kpi("Page views", t["pageviews"], _delta(t["pageviews"], prev["pageviews"]))}
    {kpi("Avg visit", fmt_secs(t["avg_session_sec"]), f'{t["pages_per_session"] or 0} pages per visit')}
    {kpi("Bounce rate", f'{round(t["bounce_rate"])}%' if t["bounce_rate"] is not None else "-", "left after one page")}
  </tr></table>
  {snap_html}
  {qr_html}
  {hours_html}
  {table("Top pages", ["Page", "Views", "Visitors", "Avg time"], pages)}
  {clicks_html}
  {table("Where visitors came from", ["Source", "Visitors", "Visits"], sources)}
  {table("Devices", ["Device", "Visitors"], devices)}
  {table("Rough location (from time zone)", ["Region", "Visitors"], locations)}
  {events_html}
  {table("Visits today (newest first)", ["Time and first page", "Source", "Device", "Region", "Pages", "Length"], visits, "No visits recorded.")}
  <p style="font-size:12px;color:{MUTED};margin-top:24px;border-top:1px solid {LINE};padding-top:10px">
    Cookieless, first-party stats from the site itself. No IP addresses are stored. Visits from you are skipped once you open the site with ?notrack.
    For trends and the full dashboard, ask Claude in the ods project to run ods-traffic.
  </p>
</div></body></html>"""

    lines = [subject, "", f"{nice_day} ({through})", "",
             f"Visitors: {t['visitors']}  Page views: {t['pageviews']}  Avg visit: {fmt_secs(t['avg_session_sec'])}",
             f"Workflow Snapshot: {snap['visitors']} opened, {snap['starts']} started, {snap['submits']} submitted",
             *[f"QR code, {c['label']}: {c['scans']} scans, {c['tapped']} tapped through"
               for c in s.get("qr_codes") or [] if c.get("scans")], "",
             "Top pages:"] + [f"  {p[0]}: {p[1]} views" for p in pages] + ["", "Sources:"] + \
            [f"  {r[0]}: {r[1]} visitors" for r in sources]
    return {"subject": subject, "html": html_body, "text": "\n".join(lines)}


def send_report(day: date) -> None:
    rep = build_report(day)
    msg = MIMEMultipart("alternative")
    msg["Subject"] = rep["subject"]
    msg["From"] = formataddr(("ODS Traffic Report", settings.email_from))
    msg["To"] = settings.email_to
    msg.attach(MIMEText(rep["text"], "plain"))
    msg.attach(MIMEText(rep["html"], "html"))
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30) as server:
        server.starttls()
        server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(msg)


def _report_time() -> Optional[dtime]:
    raw = os.environ.get("TRAFFIC_REPORT_TIME", "").strip()
    if not raw:
        return None
    try:
        hh, mm = raw.split(":")
        return dtime(int(hh), int(mm))
    except ValueError:
        logger.error(f"TRAFFIC_REPORT_TIME must look like 21:00, got {raw!r}")
        return None


async def report_loop() -> None:
    """Runs for the life of the web dyno."""
    await asyncio.sleep(20)
    while True:
        try:
            at = _report_time()
            if at and traffic_db.enabled():
                now = datetime.now(traffic_db.REPORT_TZ)
                if now.time() >= at:
                    day = now.date()
                    claimed = await asyncio.to_thread(traffic_db.claim_report, day)
                    if claimed:
                        try:
                            await asyncio.to_thread(send_report, day)
                            await asyncio.to_thread(traffic_db.mark_report, day, "sent")
                            logger.info(f"Daily traffic report sent for {day}")
                        except Exception as exc:
                            await asyncio.to_thread(traffic_db.mark_report, day, "failed")
                            logger.error(f"Daily traffic report failed for {day}: {exc}")
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.error(f"Traffic report loop error: {exc}")
        await asyncio.sleep(60)
