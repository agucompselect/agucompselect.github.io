"""Site için ürün görsellerini indirir ve WebP olarak küçültür.

Kaynaklar:
  - akakce: ham ürün kayıtlarındaki `image` alanı (URL ile eşleştirilir)
  - epey:   ürün detay sayfasındaki og:image (kayda image alanı yoktur)

Aşamalar:
  1) URL haritası: data/image_urls.json  (epey sayfaları tek tek taranır, cache'lenir)
  2) İndirme: docs/data/img/<id>.webp + docs/data/images.json

Kullanim:
  python3 scrape/product_images.py                # ikisi de
  python3 scrape/product_images.py --cache-only   # sadece URL haritasi
  python3 scrape/product_images.py --images-only  # sadece indirme (cache varsa)
  python3 scrape/product_images.py --limit 50     # bu turda en fazla 50 epey sayfasi

Not: Gorselleri kendi sunucumuza kopyaliyoruz; ziyaretci tarayicisi baska bir
siteye istek atmaz (KVKK icin iyi). Ticari yayinda urun gorsellerinin telif/
kullanim kosullarini gozden gecirmek gerekir.
"""
import argparse
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from io import BytesIO

from curl_cffi import requests as cr
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
DOCS_DATA = os.path.join(ROOT, "docs", "data")
IMG_DIR = os.path.join(DOCS_DATA, "img")
CATALOG = os.path.join(DOCS_DATA, "catalog.json")
URL_CACHE = os.path.join(DATA, "image_urls.json")
OUT_MAP = os.path.join(DOCS_DATA, "images.json")

MAX_WIDTH = 320
QUALITY = 74


def jload(path, default):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    return default


def jsave(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)


def akakce_image_map():
    """akakce ham kayitlarindan URL -> gorsel URL haritasi."""
    mapping = {}
    for name in ("akakce_products_rich.jsonl", "akakce_gaming_products.jsonl"):
        path = os.path.join(DATA, name)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            for line in f:
                try:
                    p = json.loads(line)
                except Exception:
                    continue
                if p.get("image"):
                    mapping[p.get("url", "")] = p["image"]
    return mapping


def medium_epey(url):
    """z_ (buyuk) veya s_ (kucuk) on ekini m_ (320px) yapar."""
    base, name = url.rsplit("/", 1)
    name = re.sub(r"^[zs]_", "m_", name)
    return base + "/" + name


def fetch_epey_urls(catalog, cache, limit):
    session = cr.Session(impersonate="chrome")
    targets = [x for x in catalog if x["source"] == "epey" and x["id"] not in cache]
    if limit:
        targets = targets[:limit]
    print(f"[epey] {len(targets)} sayfa taranacak ({len(cache)} kayit cache'te)", flush=True)
    added = failed = 0
    for i, rec in enumerate(targets, 1):
        r = None
        for attempt in range(4):
            try:
                r = session.get(rec["url"], timeout=35)
            except Exception as e:
                print(f"[epey] {rec['id']} hata: {e}", flush=True)
                time.sleep(4 * (attempt + 1))
                continue
            if r.status_code == 429:
                wait = 35 * (attempt + 1)
                print(f"[epey] 429, {wait}s bekleme", flush=True)
                time.sleep(wait)
                continue
            break
        img = None
        if r is not None and r.status_code == 200:
            m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', r.text)
            if not m:
                m = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image', r.text)
            if m:
                img = medium_epey(m.group(1))
        if img:
            cache[rec["id"]] = img
            added += 1
        else:
            failed += 1
        if i % 25 == 0:
            jsave(URL_CACHE, cache)
            print(f"[epey] {i}/{len(targets)} (+{added}, -{failed})", flush=True)
        time.sleep(0.8)
    jsave(URL_CACHE, cache)
    print(f"[epey] bitti: +{added} URL, {failed} bulunamadi", flush=True)


def build_urls(catalog, cache, limit):
    akmap = akakce_image_map()
    for rec in catalog:
        if rec["source"] == "akakce" and rec["id"] not in cache:
            url = akmap.get(rec.get("url", ""))
            if url:
                cache[rec["id"]] = url
    jsave(URL_CACHE, cache)
    print(f"[akakce] {sum(1 for x in catalog if x['source'] == 'akakce' and x['id'] in cache)} görsel URL'si hazır", flush=True)
    fetch_epey_urls(catalog, cache, limit)


def safe_name(rec_id):
    return re.sub(r"[^a-zA-Z0-9_-]+", "_", rec_id)


def download_one(item):
    rec_id, url = item
    path = os.path.join(IMG_DIR, safe_name(rec_id) + ".webp")
    if os.path.exists(path) and os.path.getsize(path) > 500:
        return rec_id, "data/img/" + os.path.basename(path), None
    last = None
    for attempt in range(3):
        try:
            r = cr.get(url, impersonate="chrome", timeout=30)
            if r.status_code != 200:
                last = f"HTTP {r.status_code}"
                time.sleep(2 * (attempt + 1))
                continue
            im = Image.open(BytesIO(r.content)).convert("RGB")
            if im.width > MAX_WIDTH:
                h = round(im.height * MAX_WIDTH / im.width)
                im = im.resize((MAX_WIDTH, h), Image.LANCZOS)
            im.save(path, "WEBP", quality=QUALITY, method=5)
            return rec_id, "data/img/" + os.path.basename(path), None
        except Exception as e:
            last = str(e)
            time.sleep(2 * (attempt + 1))
    return rec_id, None, last


def download_images(catalog, cache, workers):
    os.makedirs(IMG_DIR, exist_ok=True)
    missing = [x for x in catalog if x["id"] not in cache]
    if missing:
        print(f"[img] {len(missing)} kayıt için URL yok (önce --cache-only)", flush=True)
    out = jload(OUT_MAP, {})
    todo = [(x["id"], cache[x["id"]]) for x in catalog if x["id"] in cache]
    print(f"[img] {len(todo)} görsel indirilecek/kontrol edilecek", flush=True)
    ok = fail = 0
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futures = {ex.submit(download_one, item): item for item in todo}
        for fut in as_completed(futures):
            rec_id, rel, err = fut.result()
            if rel:
                out[rec_id] = rel
                ok += 1
            else:
                fail += 1
            if (ok + fail) % 50 == 0:
                jsave(OUT_MAP, out)
                print(f"[img] {ok + fail}/{len(todo)} (indirilen {ok}, hata {fail})", flush=True)
    jsave(OUT_MAP, out)
    print(f"[img] bitti: {ok} görsel, {fail} hata. Toplam {len(out)} kayıt eşleşti.", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache-only", action="store_true")
    ap.add_argument("--images-only", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()
    if not os.path.exists(CATALOG):
        print("docs/data/catalog.json bulunamadi", file=sys.stderr)
        return 1
    with open(CATALOG, encoding="utf-8") as f:
        catalog = json.load(f)
    cache = jload(URL_CACHE, {})
    if not args.images_only:
        build_urls(catalog, cache, args.limit)
    if not args.cache_only:
        download_images(catalog, cache, args.workers)
    return 0


if __name__ == "__main__":
    sys.exit(main())
