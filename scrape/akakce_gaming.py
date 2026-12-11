"""Akakce 'Oyun Bilgisayari' kategorisindeki GAMING LAPTOPLARI ceker.

Kategori hem masaustu hem laptop iceriyor; sadece "Tipi: Laptop / Notebook"
olanlar (veya adi/url'i laptop-notebook/gaming-laptop icerenler) alinir ve
purpose="oyun" olarak etiketlenir.

Kullanim: python3 akakce_gaming.py <facet> <ilk> <son>
Ornek   : python3 akakce_gaming.py 16gb-ram 1 25
"""
import json
import os
import sys
import time

from curl_cffi import requests as cr

from akakce_parse import parse_products

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "akakce_gaming_products.jsonl")
BASE = "https://www.akakce.com"
CAT = "oyun-bilgisayari"


def url_for(facet, page):
    base = f"{BASE}/{CAT}/{facet}.html" if facet else f"{BASE}/{CAT}.html"
    return base if page == 1 else base.replace(".html", f",{page}.html")


def is_laptop(p):
    tipi = (p.get("props", {}).get("Tipi") or "").lower()
    nm = (p.get("name") or "").lower()
    u = (p.get("url") or "").lower()
    if "masaüstü" in nm or "masaustu" in nm:
        return False
    return ("laptop" in tipi or "notebook" in tipi or "laptop" in nm or "notebook" in nm
            or "gaming-laptop" in u)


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


def main(facet, start, end, sleep=1.1):
    seen = load_codes()
    s = cr.Session(impersonate="chrome")
    added = skipped = 0
    with open(OUT, "a") as f:
        for page in range(start, end + 1):
            r = None
            for attempt in range(4):
                try:
                    r = s.get(url_for(facet, page), timeout=45)
                except Exception as e:
                    print(f"[gaming] s{page} HATA {e}", flush=True)
                    time.sleep(5 * (attempt + 1))
                    continue
                if r.status_code == 429:
                    wait = 40 * (attempt + 1)
                    print(f"[gaming] s{page} 429, {wait}s bekleniyor", flush=True)
                    time.sleep(wait)
                    continue
                break
            if r is None or r.status_code != 200:
                print(f"[gaming] s{page} durdu ({getattr(r, 'status_code', '?')})", flush=True)
                break
            items = parse_products(r.text)
            new = 0
            for it in items:
                if not is_laptop(it):
                    skipped += 1
                    continue
                if it["code"] in seen:
                    continue
                seen.add(it["code"])
                it.update({"brand_slug": (it.get("brand") or "").lower(), "page": page,
                           "source": "akakce", "purpose": "oyun", "category": CAT})
                f.write(json.dumps(it, ensure_ascii=False) + "\n")
                new += 1
            added += new
            print(f"[gaming] {facet} s{page}: {len(items)} urun, {new} laptop", flush=True)
            if not items:
                break
            time.sleep(sleep)
    print(f"[gaming] {facet} {start}-{end}: +{added} laptop ({skipped} laptop-disi atlandi)", flush=True)


if __name__ == "__main__":
    main(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]))
