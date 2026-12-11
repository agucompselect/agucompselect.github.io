"""Epey.com icin ortak yardimcilar (oturum, liste AJAX'u)."""
import base64
import random
import re
import urllib.parse

from curl_cffi import requests as cr

BASE = "https://www.epey.com"
LAPTOP_CAT_ID = 15


def new_session():
    """Her istekte temiz filtre durumu icin yeni oturum (yeni PHPSESSID)."""
    s = cr.Session(impersonate="chrome")
    r = s.get(f"{BASE}/laptop/", timeout=40)
    r.raise_for_status()
    ts = re.search(r"tarih:(\d+)", r.text).group(1)
    return s, ts, r.text


def post_listele(s, ts, filters=None, limit=32, sayfa=None, sirala=None, cerez=None):
    """POST /kat/listele/ -> filtre uygulanmis urun listesi HTML'i."""
    cerez = cerez or base64.b64encode(str(random.randint(100000, 999999)).encode()).decode()
    body = f"tarih={ts}&kategori_id={LAPTOP_CAT_ID}&cerez={cerez}&limit={limit}"
    if sayfa:
        body += f"&sayfa={sayfa}"
    if sirala:
        body += f"&sirala={sirala}"
    for f in filters or []:
        body += "&filtrele[]=" + urllib.parse.quote(str(f), safe="")
    r = s.post(
        f"{BASE}/kat/listele/",
        data=body.encode(),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=90,
    )
    r.raise_for_status()
    return r.text


def total_count(html):
    m = re.search(r'<span class="toplam">([\d.]+)\s', html)
    return int(m.group(1).replace(".", "")) if m else None
