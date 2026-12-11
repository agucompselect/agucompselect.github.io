"""Akakce laptop listelerini ceker (marka sayfalari + sayfalama, JSON-LD uzerinden).

Sayfadaki <script type="application/ld+json"> bloklarinda ItemList/Product verisi var:
isim, url, fiyat, marka ve bazi teknik ozellikler (orn. "Panel Tipi": "IPS").
Coklu filtre URL'leri (/laptop-notebook.html/<id>,<id>) JSON-LD icermedigi icin
marka sayfalari cekilip RAM/SSD/CPU/panel bilgisi ada gore yerelde suzulur.
"""
import json
import os
import re
import time

from curl_cffi import requests as cr

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "akakce_products.jsonl")

BASE = "https://www.akakce.com"
BRANDS = {"lenovo": "Lenovo", "acer": "Acer", "apple": "Apple", "dell": "Dell",
          "asus": "Asus", "medion": "Medion"}
LD_RE = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)


def page_url(slug, page):
    return f"{BASE}/laptop-notebook/{slug}.html" if page == 1 else f"{BASE}/laptop-notebook/{slug},{page}.html"


def parse_products(html):
    out = []
    for raw in LD_RE.findall(html):
        try:
            data = json.loads(raw)
        except Exception:
            continue
        nodes = data.get("@graph", [data]) if isinstance(data, dict) else []
        for node in nodes:
            if node.get("@type") != "ItemList":
                continue
            for el in node.get("itemListElement", []):
                it = el.get("item") or {}
                if it.get("@type") != "Product":
                    continue
                props = {p.get("name"): p.get("value") for p in it.get("additionalProperty", []) or []}
                out.append({
                    "name": it.get("name"),
                    "url": it.get("url"),
                    "price": (it.get("offers") or {}).get("price"),
                    "brand": (it.get("brand") or {}).get("name"),
                    "props": props,
                    "image": it.get("image"),
                })
    return out


def main(max_pages=60, brands=None, start=1):
    s = cr.Session(impersonate="chrome")
    seen, rows = set(), []
    todo = {k: v for k, v in BRANDS.items() if not brands or k in brands}
    for slug, brand in todo.items():
        got = 0
        for page in range(start, max_pages + 1):
            url = page_url(slug, page)
            try:
                r = s.get(url, timeout=45)
            except Exception as e:
                print(f"[akakce] {slug} s{page} HATA {e}", flush=True)
                break
            if r.status_code != 200:
                break
            items = parse_products(r.text)
            new = 0
            for it in items:
                u = it.get("url")
                if not u or u in seen:
                    continue
                seen.add(u)
                it["brand_slug"] = slug
                it["brand"] = it.get("brand") or brand
                it["page"] = page
                rows.append(it)
                new += 1
            got += new
            print(f"[akakce] {slug} s{page}: {new} yeni (marka {got})", flush=True)
            if new == 0:
                break
            time.sleep(0.35)
    mode = "a" if os.path.exists(OUT) and brands else "w"
    with open(OUT, mode) as f:
        for r_ in rows:
            f.write(json.dumps(r_, ensure_ascii=False) + "\n")
    print(f"[akakce] toplam {len(rows)} urun -> {OUT}", flush=True)


if __name__ == "__main__":
    import sys
    kw = {}
    if len(sys.argv) > 1:
        kw["brands"] = sys.argv[1].split(",")
    if len(sys.argv) > 2:
        kw["max_pages"] = int(sys.argv[2])
    if len(sys.argv) > 3:
        kw["start"] = int(sys.argv[3])
    main(**kw)
