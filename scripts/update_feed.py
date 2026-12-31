#!/usr/bin/env python3
"""Fetch enabled RSS/Atom feeds from data/sources.json and merge into data/opportunities.json."""

from __future__ import annotations

import hashlib
import html
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "opportunities.json"
SOURCES_FILE = ROOT / "data" / "sources.json"

MAX_ITEMS_PER_FEED = 10
USER_AGENT = "EduPulseDashboardBot/1.0 (+https://github.com)"


def strip_html(raw: str) -> str:
    text = html.unescape(raw or "")
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:220] + ("..." if len(text) > 220 else "")


def make_id(url: str) -> str:
    digest = hashlib.sha1(url.encode("utf-8")).hexdigest()[:10]
    return f"feed-{digest}"


def parse_feed(xml_bytes: bytes, feed_meta: dict) -> list[dict]:
    root = ET.fromstring(xml_bytes)
    entries: list[dict] = []

    # RSS 2.0 (<channel><item>...)
    rss_items = root.findall(".//channel/item")
    if rss_items:
        for item in rss_items[:MAX_ITEMS_PER_FEED]:
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            desc = strip_html(item.findtext("description") or "")
            if not title or not link:
                continue
            entries.append(
                {
                    "id": make_id(link),
                    "title": title,
                    "category": feed_meta["category"],
                    "organization": feed_meta["name"],
                    "summary": desc or "See full details at the source link.",
                    "deadline": None,
                    "grade_level": "See details",
                    "award_or_cost": "See details",
                    "location": "See details",
                    "tags": ["feed", feed_meta["category"]],
                    "url": link,
                    "source": feed_meta["name"],
                }
            )
        return entries

    # Atom (<feed><entry>...)
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    atom_entries = root.findall(".//atom:entry", ns) or root.findall(".//entry")
    for entry in atom_entries[:MAX_ITEMS_PER_FEED]:
        title = (entry.findtext("atom:title", namespaces=ns) or entry.findtext("title") or "").strip()
        link_el = entry.find("atom:link", ns) or entry.find("link")
        link = link_el.attrib.get("href", "").strip() if link_el is not None else ""
        summary = strip_html(
            entry.findtext("atom:summary", namespaces=ns)
            or entry.findtext("summary")
            or entry.findtext("atom:content", namespaces=ns)
            or ""
        )
        if not title or not link:
            continue
        entries.append(
            {
                "id": make_id(link),
                "title": title,
                "category": feed_meta["category"],
                "organization": feed_meta["name"],
                "summary": summary or "See full details at the source link.",
                "deadline": None,
                "grade_level": "See details",
                "award_or_cost": "See details",
                "location": "See details",
                "tags": ["feed", feed_meta["category"]],
                "url": link,
                "source": feed_meta["name"],
            }
        )
    return entries


def fetch_url(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()


def main() -> int:
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    sources = json.loads(SOURCES_FILE.read_text(encoding="utf-8"))

    existing_items = data.get("items", [])
    seen_urls = {item.get("url") for item in existing_items if item.get("url")}
    added = 0

    for feed in sources.get("feeds", []):
        if not feed.get("enabled"):
            continue
        try:
            xml_bytes = fetch_url(feed["url"])
            parsed = parse_feed(xml_bytes, feed)
            for entry in parsed:
                if entry["url"] not in seen_urls:
                    existing_items.append(entry)
                    seen_urls.add(entry["url"])
                    added += 1
            print(f"[OK] {feed['name']}: checked {len(parsed)} items")
        except Exception as exc:  # noqa: BLE001
            print(f"[WARN] {feed['name']}: skipped ({exc})")

    data["items"] = existing_items
    data["last_updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    DATA_FILE.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Done. Added {added} new items. Total items: {len(existing_items)}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
