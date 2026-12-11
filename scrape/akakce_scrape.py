"""Akakce marka sayfalarini (sayfa sayfa) cekip productList payload'ini kaydeder.

Kullanim: python3 akakce_scrape.py <marka> <ilk_sayfa> <son_sayfa>
Ornek   : python3 akakce_scrape.py lenovo 1 15
Sonuclar data/akakce_products.jsonl dosyasina eklenir (kod bazinda tekilleştirme).
"""
import json
import os
import sys
import time

from curl_cffi import requests as cr

from akakce_parse import parse_products

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "akakce_products_rich.jsonl")
BASE = "https://www.akakce.com"
BRANDS = {"lenovo": "Lenovo", "acer": "Acer", "apple": "Apple", "dell": "Dell",
          "asus": "Asus", "medion": "Medion"}


def url_for(slug, page):
    return f"{BASE}/laptop-notebook/{slug}.html" if page == 1 else f"{BASE}/laptop-notebook/{slug},{page}.html"


def load_codes():
    codes = set()
    if os.path.exists(OUT):
        with open(OUT) as f:
            for line in f:
                try:
                    codes.add(json.loads(line)["code"])
                except Exception:
                    pass
    return codes


def main(slug, start, end, sleep=1.1):
    seen = load_codes()
    s = cr.Session(impersonate="chrome")
    added = 0
    with open(OUT, "a") as f:
        for page in range(start, end + 1):
            r = None
            for attempt in range(4):
                try:
                    r = s.get(url_for(slug, page), timeout=45)
                except Exception as e:
                    print(f"[akakce] {slug} s{page} HATA {e}", flush=True)
                    time.sleep(5 * (attempt + 1))
                    continue
                if r.status_code == 429:
                    wait = 40 * (attempt + 1)
                    print(f"[akakce] {slug} s{page} 429, {wait}s bekleniyor", flush=True)
                    time.sleep(wait)
                    continue
                break
            if r is None:
                break
            if r.status_code != 200:
                print(f"[akakce] {slug} s{page} HTTP {r.status_code} -> dur", flush=True)
                break
            items = parse_products(r.text)
            new = 0
            for it in items:
                if it["code"] in seen:
                    continue
                seen.add(it["code"])
                it.update({"brand_slug": slug, "page": page, "source": "akakce"})
                f.write(json.dumps(it, ensure_ascii=False) + "\n")
                new += 1
            added += new
            print(f"[akakce] {slug} s{page}: {len(items)} urun, {new} yeni", flush=True)
            if not items:
                break
            time.sleep(sleep)
    print(f"[akakce] {slug} {start}-{end}: +{added} urun (toplam dosya satiri {len(seen)})", flush=True)


if __name__ == "__main__":
    main(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]))
