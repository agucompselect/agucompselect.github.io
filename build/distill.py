"""Kriterlere uyan laptoplarin kisa 'distill' listesini uretir.

Girdi : data/laptops_cpu_filtered.json (kriter + islemci filtresi), data/laptops_all.json
Cikti : oneriler/kisa_liste.md + oneriler/katalog.json (site icin hafif kopya)
"""
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "oneriler")


def gpu_short(r):
    model = re.sub(r"\s*\d{2,3}\s*W\b", "", r["gpu"].get("model") or "")
    model = model.replace("NVIDIA GeForce ", "").replace("AMD ", "").strip()
    vram = r["gpu"].get("vram_gb")
    return (model[:22] + (f" {int(vram)}GB" if vram else "")) if model else "-"


def cpu_short(r):
    cpu = r["cpu"]
    t = cpu.get("raw") or ""
    t = re.sub(r"^(Intel|AMD|Apple)\s+", "", t)
    t = t.replace("Core ", "").replace("Ryzen ", "")
    return t[:24]


def fmt_price(p):
    return f"{p:,.0f}".replace(",", ".") + " TL" if p else "-"


def line(r):
    return (f'| {r.get("brand")} {(r.get("name") or "")[:46]} | {cpu_short(r)} | '
            f'{int(r.get("ram_gb") or 0)}/{int(r.get("storage_gb") or 0)} GB | {r.get("panel")} '
            f'{int(r.get("screen_in") or 0)}" | {r.get("battery_wh")} Wh | {gpu_short(r)} | '
            f'{fmt_price(r.get("price_try"))} | {r["source"]} |')


HEADER = ("| Model | CPU | RAM/SSD | Panel | Batarya | GPU | Fiyat | Kaynak |\n"
          "|---|---|---|---|---|---|---|---|")


def pick(rows, n, key, **f):
    out = [r for r in rows if all(f.get(k) is None or (r.get(k) is not None and f[k](r.get(k)))
                                 for k in f)]
    out.sort(key=key)
    return out[:n]


def main():
    feed = json.load(open(os.path.join(DATA, "laptops_cpu_filtered.json")))
    allr = json.load(open(os.path.join(DATA, "laptops_all.json")))
    seen = set()

    def uniq(rows, n):
        res = []
        for r in rows:
            k = (r.get("brand"), r.get("family"), round(r.get("screen_in") or 0))
            if k in seen:
                continue
            seen.add(k)
            res.append(r)
            if len(res) >= n:
                break
        return res

    sections = []
    price = lambda r: r.get("price_try") or 10 ** 9

    budget = uniq(pick(feed, 8, price, price_try=lambda p: p <= 55000), 6)
    sections.append(("Butce / ders + ofis (<= 55.000 TL)", budget))

    portable = uniq(pick([r for r in feed if r.get("weight_kg") and r["weight_kg"] <= 1.8
                          and 50000 <= (r.get("price_try") or 0) <= 85000], 8, price), 6)
    sections.append(("Tasinabilir / not tutma (<= 1,8 kg, 50-85 bin TL)", portable))

    work = uniq(pick([r for r in feed if 60000 <= (r.get("price_try") or 0) <= 100000
                      and r["gpu"].get("type") != "harici"], 10, price), 6)
    sections.append(("Is / muhendislik (60-100 bin TL, IPS)", work))

    creative = uniq(pick([r for r in feed if r["gpu"].get("type") == "harici"
                          and (r["gpu"].get("vram_gb") or 0) >= 6], 8, price), 6)
    sections.append(("CAD / render / oyun (harici GPU >= 6 GB)", creative))

    bigram = uniq(pick([r for r in feed if (r.get("ram_gb") or 0) >= 32], 8, price), 6)
    sections.append(("Yazilim / veri bilimi / AI (32 GB+ RAM)", bigram))

    oled = uniq(pick([r for r in feed if r.get("panel") == "OLED"], 8, price), 5)
    sections.append(("OLED ekran isteyenler", oled))

    apple = []
    for r in allr:
        if r["source"] != "epey" and r.get("brand") != "Apple":
            continue
        if r.get("brand") == "Apple" and (r.get("ram_gb") or 0) >= 16 and r.get("battery_wh"):
            apple.append(r)
    apple.sort(key=price)
    apple = uniq([r for r in apple if (r.get("price_try") or 0) <= 140000], 4)
    sections.append(("Apple (islemci filtresi disi, marka listende)", apple))

    lines = ["# Kisa liste — filtreleri gecen laptoplar", "",
             "Kriterler: panel IPS/OLED/MiniLED, pil >= 45 Wh, RAM >= 16 GB, SSD >= 256 GB, "
             "marka = Lenovo/Acer/Apple/Asus/Dell/Gigabyte/Erazer/Medion, "
             "CPU = Intel Core 100/200/300 + Core Ultra, Ryzen AI 100/200/300.", ""]
    for title, rows in sections:
        if not rows:
            continue
        lines += [f"## {title}", "", HEADER]
        lines += [line(r) for r in rows]
        lines.append("")
    md = "\n".join(lines)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, "kisa_liste.md"), "w", encoding="utf-8").write(md)
    shutil.copyfile(os.path.join(DATA, "catalog_min.json"),
                    os.path.join(OUT, "katalog.json"))
    print(md)


if __name__ == "__main__":
    main()
