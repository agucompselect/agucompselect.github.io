"""Akakce urun listesi (Qwik 'productList' payload) ayristiricisi.

Her urun icin: kod, ad, fiyat, url, marka ve "descriptiveText" alanindan
cozulen teknik ozellikler (Panel Tipi, Pil Gucu, RAM, SSD, Islemci Modeli,
Ekran Karti Modeli, Ekran Boyutu, Agirlik ...).
"""
import html
import re

ENTRY_START = re.compile(r'\[0,\{"code":\[0,(\d+)\]')
STR = r'"((?:[^"\\]|\\.)*)"'
FIELD = {k: re.compile(rf'"{k}":\[0,{STR}\]') for k in
         ("name", "imageUrl", "url", "descriptiveText", "mkName", "textVariant")}
NUM = {k: re.compile(rf'"{k}":\[0,([\d.]+)\]') for k in ("price", "countOfPrices", "followCount")}


def _unescape(s):
    return s.encode().decode("unicode_escape") if "\\" in s else s


def parse_desc(text):
    """'Panel Tipi: IPS, Pil Gucu: 60 Wh, Bluetooth' -> dict (bayraklar True)"""
    out = {}
    if not text:
        return out
    for part in text.split(", "):
        part = part.strip()
        if not part:
            continue
        if ": " in part:
            k, v = part.split(": ", 1)
            out[k.strip()] = v.strip()
        elif ":" in part:
            k, v = part.split(":", 1)
            out[k.strip()] = v.strip()
        else:
            out[part] = True
    return out


def parse_products(page_html):
    i = page_html.find('&quot;type&quot;:[0,&quot;productList&quot;]')
    if i < 0:
        return []
    j = page_html.find('&quot;type&quot;', i + 12)
    seg = html.unescape(page_html[i:j if j > 0 else i + 500000])
    starts = [m.start() for m in ENTRY_START.finditer(seg)] + [len(seg)]
    out = []
    for a, b in zip(starts, starts[1:]):
        chunk = seg[a:b]
        name = FIELD["name"].search(chunk)
        url = FIELD["url"].search(chunk)
        if not name or not url:
            continue
        desc = FIELD["descriptiveText"].search(chunk)
        price = NUM["price"].search(chunk)
        out.append({
            "code": ENTRY_START.search(chunk).group(1),
            "name": _unescape(name.group(1)),
            "url": "https://www.akakce.com" + _unescape(url.group(1)),
            "price": float(price.group(1)) if price else None,
            "brand": _unescape(FIELD["mkName"].search(chunk).group(1))
                     if FIELD["mkName"].search(chunk) else None,
            "props": parse_desc(_unescape(desc.group(1))) if desc else {},
            "variant_text": _unescape(FIELD["textVariant"].search(chunk).group(1))
                            if FIELD["textVariant"].search(chunk) else None,
            "image": _unescape(FIELD["imageUrl"].search(chunk).group(1))
                     if FIELD["imageUrl"].search(chunk) else None,
            "offer_count": int(NUM["countOfPrices"].search(chunk).group(1))
                           if NUM["countOfPrices"].search(chunk) else None,
        })
    return out
