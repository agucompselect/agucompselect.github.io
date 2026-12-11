"""Epey aday listesindeki her urunun detay sayfasini cekip JSONL'e yazar.

Kaldigi yerden devam eder (data/epey_details.jsonl icindeki id'leri atlar).
Tek tek istek atar (site nezaketi) ve her 50 urunde bir ozet loglar.
"""
import argparse
import json
import os
import re
import sys
import time
from datetime import datetime, timezone

from curl_cffi import requests as cr

from epey_parse import parse_detail

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
CANDS = os.path.join(DATA, "epey_candidates.json")
OUT = os.path.join(DATA, "epey_details.jsonl")
FAIL = os.path.join(DATA, "epey_failed.jsonl")

BRAND_SLUGS = {
    "lenovo": "Lenovo", "acer": "Acer", "asus": "Asus", "apple": "Apple",
    "dell": "Dell", "gigabyte": "Gigabyte", "erazer": "Erazer", "medion": "Medion",
}


def brand_from_url(url, title):
    slug = url.rsplit("/", 1)[-1]
    for k, v in BRAND_SLUGS.items():
        if slug.startswith(k + "-") or slug.startswith(k + "."):
            return v
    t = (title or "").lower()
    for k, v in BRAND_SLUGS.items():
        if t.startswith(k + " "):
            return v
    if "macbook" in t or "macbook" in slug:
        return "Apple"
    return None


def load_done():
    done = set()
    if os.path.exists(OUT):
        with open(OUT) as f:
            for line in f:
                try:
                    done.add(json.loads(line)["id"])
                except Exception:
                    pass
    return done


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--sleep", type=float, default=0.7)
    ap.add_argument("--max-retry", type=int, default=4)
    args = ap.parse_args()

    cands = json.load(open(CANDS))["products"]
    cands = [c for c in cands if c["url"].startswith("https://www.epey.com/laptop/")]
    done = load_done()
    todo = [c for c in cands if c["id"] not in done]
    if args.limit:
        todo = todo[: args.limit]
    print(f"[epey-detail] toplam {len(cands)}, bitti {len(done)}, kalan {len(todo)}", flush=True)

    s = cr.Session(impersonate="chrome")
    t0 = time.time()
    ok = err = 0
    with open(OUT, "a") as fout, open(FAIL, "a") as ferr:
        for i, c in enumerate(todo, 1):
            rec = {"id": c["id"], "list_name": c["name"], "url": c["url"],
                   "list_price_text": c["price_text"], "list_cells": c["cells"],
                   "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
            try:
                d = None
                for attempt in range(args.max_retry + 1):
                    try:
                        r = s.get(c["url"], timeout=45)
                    except Exception as e:
                        if attempt == args.max_retry:
                            raise
                        time.sleep(5 * (attempt + 1))
                        continue
                    if r.status_code == 429:  # rate limit -> backoff
                        wait = 30 * (attempt + 1)
                        print(f"[epey-detail] 429, {wait}s bekleniyor", flush=True)
                        time.sleep(wait)
                        continue
                    if r.status_code != 200:
                        raise RuntimeError(f"HTTP {r.status_code}")
                    d = parse_detail(r.text)
                    break
                if d is None:
                    raise RuntimeError("HTTP 429 (rate limit)")
                if not d["specs"]:
                    raise RuntimeError("ozellik tablosu bulunamadi")
                rec.update({
                    "title": d["title"],
                    "brand": brand_from_url(c["url"], d["title"]) or d["brand_guess"],
                    "price_text": d["price_text"] or c["price_text"],
                    "specs": {k: v["value"] for k, v in d["specs"].items()},
                    "spec_fids": {k: v["fid"] for k, v in d["specs"].items()},
                })
                fout.write(json.dumps(rec, ensure_ascii=False) + "\n")
                ok += 1
            except Exception as e:
                rec["error"] = str(e)[:200]
                ferr.write(json.dumps(rec, ensure_ascii=False) + "\n")
                err += 1
            if i % 50 == 0:
                fout.flush(); ferr.flush()
                el = time.time() - t0
                rate = i / el if el else 0
                eta = (len(todo) - i) / rate / 60 if rate else 0
                print(f"[epey-detail] {i}/{len(todo)} ok={ok} err={err} "
                      f"({rate:.2f} urun/sn, kalan ~{eta:.0f} dk)", flush=True)
            time.sleep(args.sleep)
    print(f"[epey-detail] bitti ok={ok} err={err}", flush=True)


if __name__ == "__main__":
    main()
