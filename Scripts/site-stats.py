#!/usr/bin/env python3
"""Count website visitors and bots from the nginx access log.

Runs on the web server every 10 minutes (cron) and writes a small JSON file
that the website shows in its footer:

    {"unique": 900, "visitors": 1234, "bots": 5678, "since": "2026-11-11", ...}

  unique    different people since counting began (each person once, ever)
  visitors  visits by people, counting each person once per day
  bots      visits by bots, counting each bot once per day

How a visit is classified, per day and per (IP address + browser) pair:
  - person: the browser fetched /beacon.txt, which only happens when the page's
    script runs, and its user agent does not call itself a bot;
  - bot: it asked for a page but never ran the script, or says it is a bot.
Each pair is counted once per day, so the totals are "daily unique visits".

nginx rotates its log every day and deletes old ones, so finished days are
kept in a state file and only the days still in the logs are recounted.

Usage:  site-stats.py [--log PATH] [--state PATH] [--out PATH]
"""
import argparse, datetime as dt, glob, gzip, hashlib, json, os, re, tempfile, urllib.parse, urllib.request

LINE = re.compile(
    r'^(?P<ip>\S+) \S+ \S+ \[(?P<day>\d{2}/\w{3}/\d{4}):[^\]]+\] '
    r'"(?P<method>[A-Z]+) (?P<path>\S+)[^"]*" (?P<status>\d{3}) \S+ '
    r'"[^"]*" "(?P<ua>[^"]*)"')
BOT_UA = re.compile(
    r'bot|crawl|spider|slurp|fetch|preview|scan|monitor|curl|wget|python|'
    r'go-http|java/|okhttp|axios|node|headless|phantom|lighthouse|httpclient|'
    r'facebookexternalhit|whatsapp|telegram|discord|semrush|ahrefs|mj12|dotbot|'
    r'petalbot|bytespider|gptbot|claude|perplexity|ccbot', re.I)
PAGE = re.compile(r'^/(?:index\.html)?(?:[?#].*)?$')
BEACON = re.compile(r'^/beacon\.txt(?:\?.*)?$')
# The chat on the website reports questions it could not answer (/ask.txt?q=...)
# and the 👍 / 👎 buttons (/fb.txt?a=<answer>&v=up|down). Only the question text and
# the answer name are kept - never who asked.
ASK = re.compile(r'^/ask\.txt\?(.+)$')
FEEDBACK = re.compile(r'^/fb\.txt\?(.+)$')


def chat_reports(log_pattern):
    """day -> {"ask": {question: count}, "fb": {answer: {"up": n, "down": n}}}"""
    out = {}
    for line in read_lines(log_pattern):
        m = LINE.match(line)
        if not m or m["method"] != "GET" or BOT_UA.search(m["ua"]):
            continue
        a, f = ASK.match(m["path"]), FEEDBACK.match(m["path"])
        if not a and not f:
            continue
        day = dt.datetime.strptime(m["day"], "%d/%b/%Y").date().isoformat()
        rec = out.setdefault(day, {"ask": {}, "fb": {}})
        qs = urllib.parse.parse_qs((a or f).group(1))
        if a:
            q = " ".join((qs.get("q") or [""])[0].split())[:200]
            if q:
                key = ((qs.get("l") or ["en"])[0][:2]) + "|" + q
                rec["ask"][key] = rec["ask"].get(key, 0) + 1
        else:
            name, vote = (qs.get("a") or [""])[0][:60], (qs.get("v") or [""])[0]
            if name and vote in ("up", "down"):
                votes = rec["fb"].setdefault(name, {"up": 0, "down": 0})
                votes[vote] += 1
    return out


def read_lines(pattern):
    for path in sorted(glob.glob(pattern)):
        opener = gzip.open if path.endswith(".gz") else open
        try:
            with opener(path, "rt", encoding="utf-8", errors="replace") as f:
                yield from f
        except OSError:
            continue


def count(log_pattern):
    pages, beacons = {}, {}          # day -> {(ip, ua)}
    for line in read_lines(log_pattern):
        m = LINE.match(line)
        if not m or m["method"] not in ("GET", "HEAD"):
            continue
        day = dt.datetime.strptime(m["day"], "%d/%b/%Y").date().isoformat()
        who = (m["ip"], m["ua"])
        if BEACON.match(m["path"]):
            beacons.setdefault(day, set()).add(who)
        elif PAGE.match(m["path"]) and m["status"].startswith(("2", "3")):
            pages.setdefault(day, set()).add(who)
    days, seen = {}, set()
    for day in set(pages) | set(beacons):
        people = {w for w in beacons.get(day, set()) if not BOT_UA.search(w[1])}
        everyone = pages.get(day, set()) | beacons.get(day, set())
        days[day] = {"visitors": len(people), "bots": len(everyone - people)}
        seen |= {fingerprint(w) for w in people}
    return days, seen


def fingerprint(who):
    # Only a short one-way hash of IP + browser is kept, never the IP itself
    return hashlib.sha256(("bijoy|" + who[0] + "|" + who[1]).encode()).hexdigest()[:16]


REPO = "nasirahamed-design/bijoybanglaformac"


def github(previous):
    """Download count, latest version and recent release notes from GitHub.

    Fetched here every 10 minutes, so visitors' browsers never ask GitHub
    themselves (GitHub allows only 60 such requests an hour per address, and
    someone who reloads a lot would otherwise see the count disappear).
    If GitHub can't be reached, the last good figures are kept."""
    try:
        req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases?per_page=100",
                                     headers={"User-Agent": "bijoybanglaformac-stats", "Accept": "application/vnd.github+json"})
        with urllib.request.urlopen(req, timeout=15) as r:
            rels = json.load(r)
    except Exception:
        return previous
    rels = [x for x in rels if not x.get("draft") and not x.get("prerelease")]
    downloads = sum(a.get("download_count", 0) for x in rels for a in x.get("assets", [])
                    if re.search(r"\.(pkg|dmg)$", a.get("name", ""), re.I))
    latest = None
    if rels:
        named = next((a["browser_download_url"] for a in rels[0].get("assets", [])
                      if re.match(r"^BijoyBangla-\d[\d.]*\.pkg$", a.get("name", ""))), None)
        latest = {"tag": rels[0].get("tag_name"), "pkg": named}
    return {"downloads": downloads, "latest": latest,
            "releases": [{"tag_name": x.get("tag_name"), "published_at": x.get("published_at"), "body": x.get("body") or ""} for x in rels[:3]]}


def write_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path))
    with os.fdopen(fd, "w") as f:
        json.dump(data, f)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--log", default="/var/log/nginx/bijoybanglaformac.access.log*")
    ap.add_argument("--state", default="/var/lib/bijoy-stats/days.json")
    ap.add_argument("--out", default="/var/lib/bijoy-stats/stats.json")
    ap.add_argument("--seen", default="/var/lib/bijoy-stats/seen.json")
    ap.add_argument("--chat", default="/var/lib/bijoy-stats/chat.json")
    a = ap.parse_args()

    try:
        with open(a.state) as f:
            saved = json.load(f)
    except (OSError, ValueError):
        saved = {}

    try:
        with open(a.seen) as f:
            seen = set(json.load(f))
    except (OSError, ValueError):
        seen = set()

    fresh, people = count(a.log)
    seen |= people
    write_json(a.seen, sorted(seen))
    if len(fresh) > 1:
        # The oldest day still in the logs may be cut off by log rotation, so
        # trust the saved figure for it when there is one.
        oldest = min(fresh)
        if oldest in saved:
            fresh.pop(oldest)
    saved.update(fresh)
    write_json(a.state, saved)

    # Chat reports are kept per day, like the visits (not published on the website)
    try:
        with open(a.chat) as f:
            chat = json.load(f)
    except (OSError, ValueError):
        chat = {}
    fresh_chat = chat_reports(a.log)
    if len(fresh_chat) > 1:
        oldest = min(fresh_chat)
        if oldest in chat:
            fresh_chat.pop(oldest)
    chat.update(fresh_chat)
    write_json(a.chat, chat)
    # Private: readable only by root and the web server's group (the admin panel shows it)
    os.chmod(a.chat, 0o640)
    try:
        import grp
        os.chown(a.chat, -1, grp.getgrnam("www-data").gr_gid)
    except (KeyError, PermissionError, ImportError):
        pass

    try:
        with open(a.out) as f:
            before = json.load(f).get("github")
    except (OSError, ValueError):
        before = None

    write_json(a.out, {
        "github": github(before),
        "unique": len(seen),
        "visitors": sum(d["visitors"] for d in saved.values()),
        "bots": sum(d["bots"] for d in saved.values()),
        "since": min(saved) if saved else None,
        "updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
    })


if __name__ == "__main__":
    main()
