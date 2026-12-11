"""Epey urun detay sayfasindan tam teknik ozellik tablosunu cikarir."""
import re

from bs4 import BeautifulSoup


def _cell_values(span):
    vals = []
    for sp in span.find_all("span", recursive=True):
        txt = sp.get_text(" ", strip=True)
        if txt and txt not in vals:
            vals.append(txt)
    if not vals:
        txt = span.get_text(" ", strip=True)
        if txt:
            vals.append(txt)
    return vals


def parse_detail(html):
    soup = BeautifulSoup(html, "lxml")
    specs = {}
    for li in soup.find_all("li"):
        strong = li.find("strong", class_=re.compile(r"^ozellik\d+$"))
        if not strong:
            continue
        fid = re.search(r"\d+", " ".join(strong.get("class", [])))
        name = strong.get_text(" ", strip=True).rstrip(":").strip()
        span = li.find("span", class_="cs1") or li.find("span", class_="cell")
        if not span:
            continue
        vals = _cell_values(span)
        if not name or not vals:
            continue
        specs[name] = {"value": " | ".join(vals), "values": vals,
                       "fid": fid.group(0) if fid else None}

    title = None
    h1 = soup.find("h1")
    if h1:
        title = h1.get_text(" ", strip=True)
    if not title:
        t = soup.find("title")
        title = t.get_text(" ", strip=True).split(" Fiyat")[0] if t else None

    price = None
    pr = soup.select_one("span.urun_fiyat")
    if pr:
        m = re.search(r"([\d.]+,\d{2})\s*TL", pr.get_text(" ", strip=True))
        if m:
            price = m.group(1)

    # marka: puanlama/blog linklerinden degil, urun basligindan bagimsiz olarak
    # sayfadaki marka filtresi baglantisindan alinir
    brand = None
    for a in soup.select('a[href*="/laptop/"][href$="/"]'):
        txt = a.get_text(" ", strip=True)
        if txt and len(txt) < 25 and "/laptop/" + txt.lower() in a["href"]:
            brand = txt
            break
    votes = soup.select_one("#oylamalar")
    return {"title": title, "price_text": price, "brand_guess": brand,
            "vote_block": bool(votes), "specs": specs}


if __name__ == "__main__":
    import json
    import sys
    d = parse_detail(open(sys.argv[1]).read())
    print(json.dumps(d, ensure_ascii=False, indent=1)[:4000])
