"""Epey laptop aday listesini ceker (marka + RAM>=16 + SSD>=256 filtreleriyle)."""
import json
import os
import re
import time

from bs4 import BeautifulSoup

from epey_common import new_session, post_listele, total_count

# epey marka id'leri (filtre panelinden bulundu)
BRANDS = {
    "Lenovo": 36, "Acer": 45, "Asus": 51, "Apple": 2,
    "Dell": 50, "Gigabyte": 14, "Erazer": 12184, "Medion": 4974,
}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
FILTERS = [f"marka:{v}" for v in BRANDS.values()] + ["1027:16[e]192", "1422:256[e]16384"]


def parse_listing(html):
    soup = BeautifulSoup(html, "lxml")
    out = []
    for li in soup.select("ul.metin.row"):
        a = li.select_one("a.urunadi")
        if not a:
            continue
        href = a.get("href", "")
        pid = li.get("id")
        if not href or not pid:
            continue
        title = a.get("title") or a.get_text(" ", strip=True)
        price = None
        pr = li.select_one("li.fiyat")
        if pr:
            m = re.search(r"([\d.]+,\d{2})\s*TL", pr.get_text(" ", strip=True))
            if m:
                price = m.group(1)
        specs = [x.get_text(" ", strip=True) for x in li.select("li.ozellik")]
        out.append({"id": pid, "name": title, "url": href, "price_text": price, "cells": specs})
    return out


def main(limit=2000, max_pages=6):
    products, seen = [], set()
    s, ts, _ = new_session()
    html = post_listele(s, ts, FILTERS, limit=limit)
    total = total_count(html)
    print(f"[epey] filtre toplam: {total}", flush=True)
    for page in range(1, max_pages + 1):
        if page > 1:
            s, ts, _ = new_session()
            html = post_listele(s, ts, FILTERS, limit=limit, sayfa=page)
        rows = parse_listing(html)
        new = 0
        for r in rows:
            if r["id"] in seen:
                continue
            seen.add(r["id"])
            products.append(r)
            new += 1
        print(f"[epey] sayfa {page}: {new} yeni (toplam {len(products)})", flush=True)
        if new == 0 or (total and len(products) >= total):
            break
        time.sleep(0.4)
    with open(os.path.join(DATA, "epey_candidates.json"), "w") as f:
        json.dump({"total": total, "filters": FILTERS, "products": products},
                  f, ensure_ascii=False, indent=1)
    print(f"[epey] yazildi: {len(products)} aday", flush=True)


if __name__ == "__main__":
    main()
