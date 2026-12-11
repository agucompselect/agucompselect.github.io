"""Epey + Akakce ham verilerini tek, normalize edilmis laptop kataloguna cevirir.

Girdi : data/epey_details.jsonl, data/akakce_products_rich.jsonl
Cikti : data/laptops_all.json        -> iki kaynak, normalize + birlesik
        data/laptops_filtered.json   -> kullanicinin filtrelerini gecenler
        data/stats.json              -> dagilim ozeti
"""
import json
import os
import re
import unicodedata
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

# --------------------------------------------------------------------------- #
# yardimcilar
# --------------------------------------------------------------------------- #
NUM_RE = re.compile(r"(\d[\d.]*(?:,\d+)?)")
THOUSANDS_RE = re.compile(r"\d{1,3}(\.\d{3})+")


def num(text, default=None):
    """Turkce sayi bicimi: '1.234,5' -> 1234.5 ; '99.9' -> 99.9 ; '16 GB' -> 16"""
    if text is None:
        return default
    if isinstance(text, (int, float)):
        return float(text)
    m = NUM_RE.search(str(text))
    if not m:
        return default
    raw = m.group(1)
    if "," in raw:
        raw = raw.replace(".", "").replace(",", ".")
    elif THOUSANDS_RE.fullmatch(raw):
        raw = raw.replace(".", "")
    try:
        return float(raw)
    except ValueError:
        return default


def to_gb(text):
    """'2 TB' -> 2048, '512 GB' -> 512, '1 TB SSD' -> 1024"""
    if not text:
        return None
    v = num(text)
    if v is None:
        return None
    t = str(text).upper()
    if "TB" in t:
        return int(round(v * 1024))
    return int(round(v))


def norm_panel(*vals):
    """Panel tipini tek bir etikete indirger."""
    txt = " ".join(str(v) for v in vals if v and v is not True).upper()
    if not txt:
        return None
    if "LIQUID RETINA XDR" in txt or "MINILED" in txt or "MINI LED" in txt:
        return "MiniLED"
    if "OLED" in txt:
        return "OLED"
    if "IPS" in txt:
        return "IPS"
    if "WVA" in txt or "VA " in txt or txt.strip() == "VA":
        return "VA"
    if "TN" in txt:
        return "TN"
    if "LCD" in txt:
        return "LCD"
    return "Diğer"


def slugify(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def clean_name(name, brand):
    """'Lenovo Lenovo ThinkBook ...' -> 'ThinkBook ...'; konfig parantezlerini atar."""
    n = (name or "").strip()
    if brand and n.lower().startswith(brand.lower() + " "):
        n = n[len(brand) + 1:]
    if brand and n.lower().startswith(brand.lower() + " "):
        n = n[len(brand) + 1:]
    n = re.sub(r"\s*\((?:[^)]*(?:GB|TB|W11|W10|SSD)[^)]*)\)", "", n)
    return re.sub(r"\s+", " ", n).strip()


def model_family(name, brand):
    """Ayni model ailesinin konfigurasyonlarini gruplamak icin kisa anahtar."""
    n = clean_name(name, brand)
    n = re.sub(r"\b(?:\d+\s*(?:GB|TB)|\d+(?:\.[0-9])?\s*(?:inç|\")|W1[01][A-Z]*|FreeDOS|SSD|RAM)\b",
               "", n, flags=re.I)
    n = re.sub(r"[^\w\s]", " ", n)
    tokens = [t for t in n.split() if len(t) > 1][:4]
    return " ".join(tokens).lower()


# --------------------------------------------------------------------------- #
# CPU normalizasyonu
# --------------------------------------------------------------------------- #
CPU_RE_INTEL_ULTRA = re.compile(r"core\s*ultra\s*(x?)\s*([3579])\s*[- ]?(\d{3})", re.I)
CPU_RE_INTEL_CORE_NEW = re.compile(r"core\s*([3579])\s*[- ]?(\d{3})", re.I)
CPU_RE_INTEL_I = re.compile(r"core\s*i([3579])\s*[- ]?(\d{3,5})", re.I)
# Bazı listinglerde "Core" yazılmaz: "Lenovo LOQ ... i5-13450HX"
CPU_RE_INTEL_BARE_I = re.compile(r"\bi([3579])\s*[- ]?(\d{4,5})\b", re.I)
CPU_RE_RYZEN_AI = re.compile(r"ryzen\s*ai\s*(max\+?)?\s*([3579])?\s*(\d{3})", re.I)
CPU_RE_RYZEN = re.compile(r"ryzen\s*([3579])\s*(pro)?\s*(\d{3,4})", re.I)
CPU_RE_APPLE = re.compile(r"\bm([1-9])\s*(pro|max|ultra)?\b", re.I)


def _intel_gen_series(num3):
    """100/2xx/3xx -> 1/2/3 (yeni Core ve Core Ultra adlandirmasi)."""
    return int(str(num3)[0])


def _intel_legacy_gen(digits):
    d = str(digits)
    if len(d) >= 5:
        return int(d[:2])
    if len(d) == 4:
        first2 = int(d[:2])
        return first2 if 10 <= first2 <= 14 else int(d[0])
    return None


def parse_cpu(raw):
    """Islemci metninden aile / seri / nesil / segment bilgisi cikarir."""
    out = {"raw": raw, "brand": None, "family": None, "tier": None,
           "gen": None, "gen_label": None, "suffix": None,
           "series": None, "is_apu_strong": False}
    if not raw:
        return out
    t = raw.strip()

    m = CPU_RE_INTEL_ULTRA.search(t)
    if m:
        out.update(brand="Intel", family="Intel Core Ultra", tier=f"Ultra {m.group(2)}")
        out["gen"] = _intel_gen_series(m.group(3))
        out["gen_label"] = f"Core Ultra {out['gen']}00 serisi"
        out["series"] = f"Ultra {m.group(2)} {m.group(3)}"
        suf = re.search(r"\d{3}([A-Za-z]{1,2})", t)
        out["suffix"] = suf.group(1).upper() if suf else None
        return out

    m = CPU_RE_INTEL_I.search(t)
    if m:
        out.update(brand="Intel", family="Intel Core i", tier=f"i{m.group(1)}")
        out["gen"] = _intel_legacy_gen(m.group(2))
        out["gen_label"] = f"{out['gen']}. nesil" if out["gen"] else None
        out["series"] = f"i{m.group(1)}-{m.group(2)}"
        suf = re.search(r"\d{3,5}([A-Za-z]{1,2})\d?$", t)
        out["suffix"] = suf.group(1).upper() if suf else None
        return out

    m = CPU_RE_INTEL_BARE_I.search(t)
    if m:
        out.update(brand="Intel", family="Intel Core i", tier=f"i{m.group(1)}")
        out["gen"] = _intel_legacy_gen(m.group(2))
        out["gen_label"] = f"{out['gen']}. nesil" if out["gen"] else None
        out["series"] = f"i{m.group(1)}-{m.group(2)}"
        return out

    m = CPU_RE_INTEL_CORE_NEW.search(t)
    if m:
        out.update(brand="Intel", family="Intel Core", tier=f"Core {m.group(1)}")
        out["gen"] = _intel_gen_series(m.group(2))
        out["gen_label"] = f"Core {out['gen']}00 serisi"
        out["series"] = f"Core {m.group(1)} {m.group(2)}"
        return out

    m = CPU_RE_RYZEN_AI.search(t)
    if m:
        is_max = bool(m.group(1))
        tier = m.group(2) or ""
        digits = m.group(3)
        out.update(brand="AMD", family="Ryzen AI Max" if is_max else "Ryzen AI",
                   tier=f"AI {tier}".strip() if tier else ("AI Max" if is_max else "AI"))
        out["gen"] = _intel_gen_series(digits)
        out["gen_label"] = f"Ryzen AI {out['gen']}00 serisi"
        out["series"] = digits
        out["is_apu_strong"] = True
        return out

    m = CPU_RE_RYZEN.search(t)
    if m:
        digits = m.group(3)
        out.update(brand="AMD", family="AMD Ryzen", tier=f"Ryzen {m.group(1)}")
        out["gen"] = int(digits[0]) if len(digits) == 4 else None
        out["gen_label"] = f"Ryzen {out['gen']}000 serisi" if out["gen"] else None
        out["series"] = digits
        out["is_apu_strong"] = digits[:1] in "6789"
        return out

    if "snapdragon" in t.lower():
        out.update(brand="Qualcomm", family="Snapdragon X", tier="Snapdragon X")
        return out

    m = CPU_RE_APPLE.search(t) or re.search(r"\bm([1-9])", t.lower())
    if m and ("apple" in t.lower() or t.lower().startswith("m")):
        out.update(brand="Apple", family="Apple Silicon", tier=f"M{m.group(1)}")
        out["gen"] = int(m.group(1))
        out["gen_label"] = f"M{m.group(1)}"
        out["is_apu_strong"] = True
        if len(m.groups()) > 1 and m.group(2):
            out["tier"] += f" {m.group(2).capitalize()}"
        return out

    return out


def user_cpu_match(cpu):
    """Kullanicinin istedigi islemci ailesinde mi?

    Yeni nesiller (Core/Core Ultra 100-300, Ryzen AI 100-300) serbest.
    Eski nesillerden ise SINIRLI olarak izin verilir:
      - Intel Core i5 / i7, 13. ve 14. nesil (i9 ve 12. nesil ve altı hariç)
      - AMD Ryzen 5 / Ryzen 7, 7000 ve 8000 serisi
    Diger eski nesiller (cok güç tükettigi icin) listede tutulmaz.
    """
    fam = (cpu.get("family") or "")
    gen = cpu.get("gen")
    tier = (cpu.get("tier") or "")
    if fam in ("Intel Core Ultra", "Intel Core") and gen in (1, 2, 3):
        return True
    if fam in ("Ryzen AI", "Ryzen AI Max") and gen in (1, 2, 3):
        return True
    if fam == "Intel Core i" and gen in (13, 14) and tier in ("i5", "i7"):
        return True
    if fam == "AMD Ryzen" and gen in (7, 8) and tier in ("Ryzen 5", "Ryzen 7"):
        return True
    return False


# --------------------------------------------------------------------------- #
# GPU normalizasyonu
# --------------------------------------------------------------------------- #
def parse_gpu(model, vram, has_dedicated, igpu=None):
    out = {"model": model, "vram_gb": num(vram), "type": "yok"}
    if not model:
        if igpu:
            out.update(model=igpu, type="dahili")
        return out
    m_up = model.upper()
    if re.search(r"RTX|GTX|RADEON RX|ARC A|QUADRO|RTX PRO|RADEON PRO", m_up):
        out["type"] = "harici"
    elif has_dedicated and str(has_dedicated).upper().strip() in ("VAR", "YES"):
        out["type"] = "harici"
    elif model:
        out["type"] = "dahili"
    watt = re.search(r"(\d{2,3})\s*W\b", model)
    if watt:
        out["tdp_w"] = int(watt.group(1))
    return out


# --------------------------------------------------------------------------- #
# Epey kaydi
# --------------------------------------------------------------------------- #
def norm_epey(row):
    sp = row.get("specs") or {}
    cpu = parse_cpu(sp.get("İşlemci Modeli") or sp.get("İşlemci Serisi"))
    gpu = parse_gpu(sp.get("GPU Modeli"), sp.get("GPU Bellek Miktarı"),
                    sp.get("Harici Grafik İşlemcisi (GPU)"), sp.get("Dahili Grafik Modeli"))
    battery = num(sp.get("Pil Gücü"))
    ram = num(sp.get("Bellek (RAM)"))
    ssd = to_gb(sp.get("Sabit Disk (SSD) Boyutu"))
    screen_in = num(sp.get("Ekran Boyutu"))
    rec = {
        "id": f"epey:{row['id']}",
        "source": "epey",
        "source_id": row["id"],
        "url": row["url"],
        "name": clean_name(row.get("title") or row.get("list_name"), row.get("brand")),
        "name_raw": row.get("title") or row.get("list_name"),
        "brand": row.get("brand"),
        "series": sp.get("Ürün Ailesi") or sp.get("Ürün Serisi"),
        "purpose": sp.get("Ürün Amacı"),
        "cpu": cpu,
        "gpu": gpu,
        "igpu": sp.get("Dahili Grafik Modeli"),
        "ram_gb": int(ram) if ram else None,
        "ram_type": sp.get("Bellek Türü"),
        "ram_max_gb": num(sp.get("Azami Bellek Desteği")),
        "ram_slots": num(sp.get("Toplam Bellek Yuvası")),
        "storage_gb": ssd,
        "storage_type": sp.get("Sabit Disk (SSD) Tipi"),
        "panel": norm_panel(sp.get("Panel Tipi"), sp.get("Görüntü Teknolojisi")),
        "panel_raw": sp.get("Panel Tipi"),
        "screen_in": screen_in,
        "resolution": sp.get("Ekran Çözünürlüğü"),
        "res_format": sp.get("Ekran Çözünürlük Biçimi"),
        "refresh_hz": num(sp.get("Ekran Yenileme Hızı")),
        "brightness_nit": num(sp.get("Ekran Parlaklığı")),
        "touch": (sp.get("Dokunmatik Ekran") or "").lower().startswith("var"),
        "matte": (sp.get("Yansımasız Mat Ekran") or "").lower().startswith("var"),
        "battery_wh": battery,
        "fast_charge": sp.get("Hızlı Şarj Özellikleri"),
        "weight_kg": num(sp.get("Ağırlık")),
        "thickness_mm": num(sp.get("Kalınlık")),
        "os": sp.get("İşletim Sistemi"),
        "npu_tops": num(sp.get("NPU TOPS (Int8)")),
        "keyboard_backlight": (sp.get("Klavye Arka Aydınlatması") or "").lower().startswith("var"),
        "fingerprint": (sp.get("Parmak İzi Okuyucu") or "").lower().startswith("var"),
        "usb_c_count": num(sp.get("USB Type-C Adedi")),
        "hdmi": sp.get("HDMI"),
        "ethernet": sp.get("Ethernet (LAN/RJ45)"),
        "card_reader": sp.get("Kart Okuyucu"),
        "wifi": sp.get("Wi-Fi Teknolojisi"),
        "price_try": num(row.get("price_text")),
        "price_updated": row.get("fetched_at"),
        "specs_raw": sp,
    }
    rec["spec_count"] = len(sp)
    return rec


# --------------------------------------------------------------------------- #
# Akakce kaydi
# --------------------------------------------------------------------------- #
def norm_akakce(row):
    p = row.get("props") or {}
    model = p.get("İşlemci Modeli") or ""
    series = p.get("İşlemci Serisi") or ""
    cpu = parse_cpu(f"{series} {model}".strip())
    if not cpu.get("brand"):
        cpu = parse_cpu(model or series)
    if not cpu.get("brand"):
        cpu = parse_cpu(row.get("name"))
    gpu_model = p.get("Ekran Kartı Modeli")
    gpu_type = (p.get("Ekran Kartı Tipi") or "").lower()
    gpu = parse_gpu(gpu_model, None, "var" if "harici" in gpu_type or
                    (p.get("Ekran Kartı") or "").upper() in ("NVIDIA", "AMD") else None)
    if gpu_model and gpu_type.startswith("paylaş"):
        cpu["is_apu_strong"] = cpu.get("is_apu_strong") or True
    rec = {
        "id": f"akakce:{row['code']}",
        "source": "akakce",
        "source_id": row["code"],
        "url": row["url"],
        "name": clean_name(row.get("name"), row.get("brand")),
        "name_raw": row.get("name"),
        "brand": row.get("brand"),
        "series": p.get("Seri"),
        "purpose": None,
        "cpu": cpu,
        "gpu": gpu,
        "igpu": gpu_model if gpu.get("type") != "harici" else None,
        "ram_gb": num(p.get("RAM")),
        "ram_type": p.get("RAM Türü"),
        "ram_max_gb": None,
        "ram_slots": None,
        "storage_gb": to_gb(p.get("SSD")),
        "storage_type": None,
        "panel": norm_panel(p.get("Panel Tipi"), p.get("Görüntü Teknolojisi")),
        "panel_raw": p.get("Panel Tipi") or p.get("Görüntü Teknolojisi"),
        "screen_in": num(p.get("Ekran Boyutu")),
        "resolution": p.get("Ekran Çözünürlüğü"),
        "res_format": p.get("Çözünürlük Formatı"),
        "refresh_hz": num(p.get("Ekran Yenileme Hızı")),
        "brightness_nit": None,
        "touch": bool(p.get("Dokunmatik")),
        "matte": bool(p.get("Anti-Glare")),
        "battery_wh": num(p.get("Pil Gücü")),
        "fast_charge": None,
        "weight_kg": num(p.get("Ağırlık")),
        "thickness_mm": num(p.get("Kalınlık")),
        "os": row.get("variant_text"),
        "npu_tops": None,
        "keyboard_backlight": bool(p.get("Klavye Aydınlatması")),
        "fingerprint": bool(p.get("Parmak İzi Okuyucu")),
        "usb_c_count": None,
        "hdmi": None,
        "ethernet": None,
        "card_reader": p.get("Kart Okuyucu") or None,
        "wifi": None,
        "price_try": row.get("price"),
        "price_updated": None,
        "offer_count": row.get("offer_count"),
        "specs_raw": p,
    }
    rec["spec_count"] = len(p)
    return rec


# --------------------------------------------------------------------------- #
# filtre / etiketleme
# --------------------------------------------------------------------------- #
USER_CRITERIA = {
    "panel": {"IPS", "OLED", "MiniLED"},
    "ram_min": 16,
    "storage_min": 256,
    "battery_min": 45,
    # Bilinçli kısıt: MSI, Casper, Monster, HP, Huawei, GameRaider, Game Garaj
    # gibi markalar güvenilirlik/güç tüketimi gerekçesiyle listeye alınmaz.
    "brands": {"Lenovo", "Acer", "Asus", "Apple", "Dell", "Gigabyte", "Erazer", "Medion"},
}


def profile_tags(r):
    """Bolum/ogrenci profiline gore etiketler (site tarafinda puanlamaya hazir)."""
    tags = []
    cpu, gpu = r["cpu"], r["gpu"]
    ram, bat, w = r.get("ram_gb") or 0, r.get("battery_wh") or 0, r.get("weight_kg") or 99
    dgpu = gpu.get("type") == "harici"
    vram = gpu.get("vram_gb") or 0
    top_cpu = (cpu.get("tier") or "") in ("Ultra 9", "Ultra 7", "i9", "i7", "Core 7", "Core 9",
                                          "AI 9", "AI 7", "M4", "M5", "M4 Pro", "M4 Max")
    if ram >= 32 and (dgpu or cpu.get("is_apu_strong")):
        tags.append("yazilim_ai")          # bilgisayar muh. / yapay zeka
    if ram >= 32:
        tags.append("veri_bilimi")         # veri bilimi / istatistik
    if dgpu and vram >= 6:
        tags.append("muhendislik_cad")     # makine/insaat/mimarlik (CAD-CAE)
    if r.get("panel") == "OLED" or (r.get("brightness_nit") or 0) >= 400 or dgpu:
        tags.append("tasarim_medya")       # gorsel iletisim / mimarlik render
    if w <= 1.6 and bat >= 50:
        tags.append("ofis_ogrenci")        # genel / hukuk / iktisat / tip
    if top_cpu and ram >= 16:
        tags.append("arastirma_hesap")     # arastirma, simulasyon
    if r.get("npu_tops") and (r.get("npu_tops") or 0) >= 40:
        tags.append("ai_pc")
    return tags


def matches_criteria(r):
    reasons = []
    ok = True
    checks = [
        ("panel", r.get("panel") in USER_CRITERIA["panel"],
         f"panel={r.get('panel')}"),
        ("battery", (r.get("battery_wh") or 0) >= USER_CRITERIA["battery_min"],
         f"batarya={r.get('battery_wh')}"),
        ("ram", (r.get("ram_gb") or 0) >= USER_CRITERIA["ram_min"], f"ram={r.get('ram_gb')}"),
        ("storage", (r.get("storage_gb") or 0) >= USER_CRITERIA["storage_min"],
         f"ssd={r.get('storage_gb')}"),
        ("brand", r.get("brand") in USER_CRITERIA["brands"], f"marka={r.get('brand')}"),
    ]
    for key, passed, label in checks:
        if not passed:
            ok = False
            reasons.append(label)
    return ok, reasons


def main():
    laptops = []
    for line in open(os.path.join(DATA, "epey_details.jsonl")):
        try:
            laptops.append(norm_epey(json.loads(line)))
        except Exception as e:
            print("epey hata:", e)
    n_epey = len(laptops)
    for fname in ("akakce_products_rich.jsonl", "akakce_gaming_products.jsonl"):
        path = os.path.join(DATA, fname)
        if not os.path.exists(path):
            continue
        for line in open(path):
            try:
                row = json.loads(line)
                rec = norm_akakce(row)
                if row.get("purpose"):
                    rec["purpose"] = row["purpose"]
                laptops.append(rec)
            except Exception as e:
                print("akakce hata:", e)

    for r in laptops:
        r["family"] = model_family(r.get("name_raw") or r.get("name"), r.get("brand"))
        # Apple'da panel bilgisi cogu listingde yok: modelden cikarilir
        if r.get("brand") == "Apple" and not r.get("panel"):
            nm = (r.get("name_raw") or "").lower()
            if "macbook air" in nm:
                r["panel"] = "IPS"
            elif "macbook pro" in nm:
                r["panel"] = "MiniLED"
        ok, reasons = matches_criteria(r)
        r["criteria_ok"] = ok
        r["criteria_missing"] = reasons
        r["cpu_user_match"] = user_cpu_match(r["cpu"])
        r["tags"] = profile_tags(r)

    # kaynaklar ayri tutulur; sadece oneri akisinda ayni konfigurasyon tekillestirilir
    def dedupe_key(r):
        gpu = re.sub(r"\s*\d{2,3}\s*W\b", "", (r["gpu"].get("model") or "")).lower()
        return (
            (r.get("brand") or "").lower(),
            round(r.get("screen_in") or 0, 1),
            r.get("ram_gb"),
            r.get("storage_gb"),
            (r["cpu"].get("series") or "").lower(),
            gpu.strip()[:18],
        )

    merged = list(laptops)
    buckets = {}
    for r in merged:
        buckets.setdefault(dedupe_key(r), []).append(r)
    for group in buckets.values():
        if len(group) < 2:
            continue
        group.sort(key=lambda x: (x["source"] != "epey", -(x.get("spec_count") or 0)))
        base = group[0]
        base["also_seen_on"] = sorted({g["source"] for g in group[1:]})
        base["alt_prices"] = [{"source": g["source"], "url": g["url"],
                               "price_try": g["price_try"]} for g in group[1:]]

    def score(r):
        return (r["criteria_ok"], r["cpu_user_match"], r.get("spec_count") or 0)

    # oneri akisi: kriteri gecenler, konfigurasyon bazinda tek
    feed = []
    for group in buckets.values():
        group.sort(key=score, reverse=True)
        best = group[0]
        if best["criteria_ok"] and best["cpu_user_match"]:
            feed.append(best)
    feed.sort(key=lambda r: (r.get("price_try") or 10 ** 9))
    strict = [r for r in laptops if r["criteria_ok"] and r["cpu_user_match"]]

    json.dump(laptops, open(os.path.join(DATA, "laptops_all.json"), "w"),
              ensure_ascii=False, indent=1)
    json.dump(strict, open(os.path.join(DATA, "laptops_filtered.json"), "w"),
              ensure_ascii=False, indent=1)
    json.dump(feed, open(os.path.join(DATA, "laptops_cpu_filtered.json"), "w"),
              ensure_ascii=False, indent=1)

    # site icin hafif katalog (specs_raw ve uzun alanlar atilir)
    kisa_alanlar = ("id", "source", "url", "name", "brand", "family", "series", "purpose",
                    "cpu", "gpu", "igpu", "ram_gb", "ram_type", "ram_max_gb", "storage_gb",
                    "storage_type", "panel", "screen_in", "resolution", "res_format",
                    "refresh_hz", "brightness_nit", "touch", "matte", "battery_wh",
                    "weight_kg", "thickness_mm", "os", "npu_tops", "price_try",
                    "criteria_ok", "criteria_missing", "cpu_user_match", "tags")
    katalog = [{k: r.get(k) for k in kisa_alanlar} for r in feed]
    json.dump(katalog, open(os.path.join(DATA, "catalog_min.json"), "w"),
              ensure_ascii=False, separators=(",", ":"))

    stats = {
        "toplam_kayit": len(laptops),
        "epey_ham": n_epey,
        "filtre_gecen_ham": len(strict),
        "oneri_akisi_tekil": len(feed),
        "kaynak": dict(Counter(r["source"] for r in laptops)),
        "marka": dict(Counter(r.get("brand") for r in laptops).most_common()),
        "marka_filtre_gecen": dict(Counter(r.get("brand") for r in feed).most_common()),
        "panel": dict(Counter(r.get("panel") for r in laptops).most_common()),
        "panel_filtre_gecen": dict(Counter(r.get("panel") for r in feed).most_common()),
        "cpu_aile": dict(Counter(r["cpu"].get("family") for r in laptops).most_common()),
        "cpu_aile_filtre_gecen": dict(Counter(r["cpu"].get("family") for r in feed).most_common()),
        "gpu_tip": dict(Counter(r["gpu"].get("type") for r in laptops).most_common()),
        "etiket": dict(Counter(t for r in feed for t in r["tags"]).most_common()),
        "fiyat_ozet": None,
    }
    prices = sorted(r["price_try"] for r in feed if r.get("price_try"))
    if prices:
        stats["fiyat_ozet"] = {
            "min": prices[0], "p25": prices[len(prices) // 4],
            "median": prices[len(prices) // 2], "p75": prices[3 * len(prices) // 4],
            "max": prices[-1], "adet": len(prices)}
    json.dump(stats, open(os.path.join(DATA, "stats.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in stats.items() if k != "fiyat_ozet"},
                     ensure_ascii=False, indent=1))
    print("fiyat:", stats["fiyat_ozet"])


if __name__ == "__main__":
    main()
