# Laptop veri seti — epey.com + akakce.com

Üniversitede bölüme/ders içeriğine göre laptop öneren bir site için hazırlanmış
veri toplama + normalizasyon hattı. **10.184 kayıt** (epey 4.730 + akakce 5.454),
bunlardan **3.023**'ü donanım filtrelerini geçiyor, **1.104 tekil konfigürasyon**
öneri akışına hazır. CPU listesi sınırlı genişletildi: 13./14. nesil Core i5/i7
ve Ryzen 5/7 7000/8000 serisi de kabul ediliyor; MSI, Casper, Monster, HP,
Huawei gibi markalar bilinçli olarak listede yok.

```
docs/      → Üniversite öğrencilerine yönelik site (GitHub Pages: https://agucompselect.github.io/, bkz. docs/README.md)
scrape/    → ağdan veri çeken betikler (epey + akakce)
build/     → normalizasyon, filtreleme, kısa liste
data/      → çıktılar (JSON / JSONL / Markdown)
_scratch/  → geliştirme sırasında kullanılan geçici HTML/deneme dosyaları
```

## 1. Filtreler ve sitedeki alan karşılıkları

| İstediğin filtre | Epey (filtre ID) | Akakce (facet ID) | Veri setindeki alan |
|---|---|---|---|
| Ekran türü IPS / OLED | `1449` (+ `Görüntü Teknolojisi`) | IPS `1112830`, OLED `1241454` | `panel` |
| İşlemci (Intel Core/Ultra 100-200-300, Ryzen AI 100-200-300) | `1369` (kaba: aile) → nesil modelden ayrıştırılır | `İşlemci Serisi` 152391… , `İşlemci Nesli` 1239345… | `cpu.family`, `cpu.gen`, `cpu_user_match` |
| Batarya ≥ 45 Wh | `1430` (`1430:45[e]120` aralığı) | `Pil Gücü` (descriptiveText) | `battery_wh` |
| RAM ≥ 16 GB | `1027` (`1027:16[e]192`) | `RAM` 46519=16 GB, 46521=32 GB | `ram_gb` |
| Marka (Lenovo, Acer, Apple, Asus, Dell, Gigabyte, Erazer, Medion) | `marka:36/45/51/2/50/14/12184/4974` | `Markası` 137645/133815/134220/134091/135513/137994 | `brand` |
| SSD ≥ 256 GB | `1422` (`1422:256[e]16384`) | `SSD` / başlıktaki "512 GB SSD" | `storage_gb` |
| Harici GPU 6-12 GB | `1410` (GPU bellek) + `1401` (GPU serisi) | `Ekran Kartı`, `Ekran Kartı Hafızası`, `Ekran Kartı Modeli` | `gpu.type`, `gpu.vram_gb` |

Epey'in tüm filter ID'leri: `data/epey_filters.json`, akakce'ninkiler
`data/akakce_facets.json`.

**CPU listesi (genişletilmiş):** Core/Core Ultra 100-200-300 ve Ryzen AI
100-200-300 serbest; ayrıca **13./14. nesil Core i5/i7** ve **Ryzen 5/7
7000/8000** serisi kabul ediliyor (güç tüketimi yüksek olduğu için i9, Ryzen 9
ve 12. nesil ve altı hariç). Eski nesil CPU'lar `parse_cpu()` içindeki
`CPU_RE_INTEL_BARE_I` ile "Core" yazılmadan gelen listinglerden de çıkarılır.

**Not:** akakce'de Gigabyte ve Erazer marka facet'i yok, Medion'da 3 ürün var
(bu markalar epey'den geliyor). akakce'de ayrıca `oyun-bilgisayari` kategorisi
var; gaming laptoplar oradan da çekildi (`purpose = "oyun"`).

## 2. Çıktı dosyaları

| Dosya | İçerik |
|---|---|
| `data/epey_details.jsonl` | Epey ham verisi (4.730 ürün, ürün başına ~85-91 özellik + fiyat) |
| `data/akakce_products_rich.jsonl` | akakce marka/RAM facet sayfaları (4.375 ürün) |
| `data/akakce_gaming_products.jsonl` | akakce oyun kategorisi gaming laptoplar (1.079 ürün) |
| `data/laptops_all.json` | Hepsini normalize edilmiş hâli (10.184 kayıt, filtre bayraklarıyla) |
| `data/laptops_filtered.json` | Donanım kriterlerini geçenler (CPU şartı aranmadan) |
| `data/laptops_cpu_filtered.json` | Donanım + CPU listesini geçenler (1.104 tekil konfigürasyon) |
| `data/catalog_min.json` | Site için hafif katalog (1.104 kayıt, `specs_raw` yok) |
| `docs/data/catalog.json` | Yukarıdakinin site kopyası (Pages `/docs` klasöründen yayınlanır) |
| `docs/data/images.json` + `docs/data/img/` | 320 px WebP ürün görselleri (~3 MB, 580+ kayıt) |
| `oneriler/kisa_liste.md` | Kategorilere ayrılmış kısa öneri listesi (distill çıktısı) |
| `oneriler/katalog.json` | Aynı kayıtların site için hafif kopyası (`catalog_min.json` kopyası) |
| `data/stats.json` | Dağılımlar, fiyat çeyreklikleri |

### Kayıt şeması (özet)

```jsonc
{
  "id": "epey:1078678", "source": "epey", "url": "…",
  "name": "Legion 9 18IAX10 83EY0070TR", "name_raw": "…", "brand": "Lenovo",
  "family": "legion 9 18iax10",        // aynı modelin konfigürasyonlarını gruplar
  "series": "Legion 9 18IAX10", "purpose": "Oyun",   // epey: Oyun / İş/Mobil / Genel Kullanım
  "cpu": { "raw": "Intel Core Ultra 9 290HX Plus", "brand": "Intel",
           "family": "Intel Core Ultra", "tier": "Ultra 9", "gen": 2,
           "gen_label": "Core Ultra 200 serisi", "series": "Ultra 9 290",
           "suffix": "HX", "is_apu_strong": false },
  "gpu": { "model": "NVIDIA GeForce RTX 5090 175 W", "vram_gb": 24,
           "type": "harici", "tdp_w": 175 },
  "igpu": "Intel HD Graphics",
  "ram_gb": 64, "ram_type": "DDR5", "ram_max_gb": 192, "ram_slots": 4,
  "storage_gb": 2048, "storage_type": "NVMe M.2 (PCIe 5.0)",
  "panel": "IPS", "panel_raw": "IPS (LED)", "screen_in": 18.0,
  "resolution": "3840 x 2400", "refresh_hz": 240, "brightness_nit": 520,
  "touch": false, "matte": true,
  "battery_wh": 99.9, "weight_kg": 3.5, "thickness_mm": 27.95,
  "os": "Windows 11 Home", "npu_tops": 13,
  "price_try": 409999.0,
  "criteria_ok": true, "criteria_missing": [], "cpu_user_match": true,
  "tags": ["yazilim_ai", "veri_bilimi", "muhendislik_cad", "tasarim_medya", "arastirma_hesap"],
  "specs_raw": { "Pil Gücü": "99.9 Wh", "…": "…" }   // sadece laptops_all.json'da
}
```

`criteria_missing` hangi filtrenin tutmadığını yazar (`panel=VA`, `batarya=41.0`,
`ram=8` …) — site tarafında "neden elendi" açıklaması için kullanışlı.

## 3. Veri kalitesi notları

- **Marka kısıtı bilinçli:** Lenovo / Acer / Asus / Apple / Dell / Gigabyte /
  Erazer / Medion dışındaki markalar (MSI, Casper, Monster, HP, Huawei,
  GameRaider, Game Garaj…) güvenilirlik gerekçesiyle listeye alınmaz.
- **Epey**: 8 marka + RAM ≥ 16 GB + SSD ≥ 256 GB filtresiyle 4.730 aday çekildi,
  hepsinin detay sayfası tarandı (0 hata). Panel tipi, pil Wh, GPU VRAM, NPU TOPS,
  RAM slotu/max, portlar bu kaynaktan geliyor — en zengin kaynak.
- **akake**: liste sayfalarındaki `productList` payload'ı ürün adı, fiyat, teklif
  sayısı ve `descriptiveText` (Panel Tipi, Pil Gücü, RAM, SSD, işlemci, GPU, ağırlık)
  veriyor. Filtreli URL'lerde (`/laptop-notebook.html/<id>,<id>`) sayfalama yok,
  bu yüzden marka sayfaları + `16gb-ram`/`32gb-ram` facet sayfaları tarandı ve
  facet başına 50 sayfa sınırı var (çok satanlar öncelikli).
- akakce'de panel bilgisi her üründe yok (boş `panel` olan kayıtlar donanım
  filtresini geçemez; epey tarafı bu boşluğu dolduruyor).
- Apple satırlarında akakce panel vermiyor → `panel` MacBook Air için IPS,
  MacBook Pro için MiniLED olarak **çıkarıldı** (kural `build/normalize.py` içinde).
- Fiyatlar tarama anındaki en düşük teklif; kampanya ile saatte değişebilir.
- Aynı ürün iki sitede farklı granularitede: `laptops_all.json` kaynakları
  birleştirmez; öneri akışında (marka + ekran + RAM + SSD + CPU + GPU) anahtarıyla
  tekilleştirilir ve epey kaydı tercih edilir (`also_seen_on`, `alt_prices`).
- Bilinen sınır: epey'de "Belirtilmemiş" RAM'li ~1.200 ürün kapsam dışı;
  akakce'de 50 sayfa sınırı nedeniyle derin katalogun tamamı değil, popüler kısım var.

## 4. Yeniden çalıştırma

```bash
# 1) epey aday listesi (marka + RAM + SSD filtreleri)
cd scrape && python3 epey_list.py
# 2) epey detay taraması (kaldığı yerden devam eder, 0,7 sn/istek + 429 backoff)
python3 epey_detail.py --limit 800
# 3) akakce: marka sayfaları ve RAM facet sayfaları
python3 akakce_scrape.py lenovo 1 25
python3 akakce_scrape.py 16gb-ram 1 25
# 4) akakce oyun kategorisi (gaming laptoplar; 25. sayfadan sonra tekrar var)
python3 akakce_gaming.py 16gb-ram 1 24
# 5) normalize + kısa liste
cd .. && python3 build/normalize.py && python3 build/distill.py
# 6) site kataloğunu güncelle + ürün görsellerini indir
cp oneriler/katalog.json docs/data/catalog.json
python3 scrape/product_images.py                 # URL haritası + WebP indirme
```

Görseller: epey ürün sayfasındaki `og:image` (320 px `m_` versiyonu), akakce
ham kayıtlarındaki `image` alanı kullanılır. URL haritası `data/image_urls.json`
içinde cache'lenir; görseller `docs/data/img/*.webp` altında toplam ~3-4 MB'dir.
Ziyaretçinin tarayıcısı görsel için başka siteye istek atmaz (KVKK açısından
iyi), ancak **ticari yayında ürün görsellerinin telif/kullanım koşulları
ayrıca değerlendirilmelidir**.

Tüm istekler `curl_cffi` + `impersonate="chrome"` ile (Cloudflare/403 için),
tek tek ve gecikmeli atılıyor; 429 gelirse artan beklemeyle yeniden deneniyor.

## 5. Site tarafı için öneriler

1. **Bölüm → ağırlık tablosu** (sayısal, sonra ayarlanabilir):
   | Profil | RAM | GPU | CPU | Panel | Pil/ağırlık |
   |---|---|---|---|---|---|
   | Bilgisayar/Yazılım/AI | 0.35 (32 GB+) | 0.15 (CUDA varsa +) | 0.25 | 0.05 | 0.20 |
   | Makine/İnşaat/Mimarlık (CAD-CAE) | 0.25 | 0.35 (≥6 GB VRAM) | 0.25 | 0.10 | 0.05 |
   | Grafik/İletişim Tasarımı | 0.20 | 0.25 | 0.15 | 0.35 (OLED/parlaklık) | 0.05 |
   | Veri Bilimi/İstatistik | 0.40 (32-64 GB) | 0.10 | 0.25 | 0.05 | 0.20 |
   | Hukuk/İktisat/İşletme/Tıp | 0.20 | 0.0 | 0.15 | 0.15 | 0.50 (≤1,6 kg, ≥50 Wh) |
   | Mimarlık render / video | 0.25 | 0.35 | 0.20 | 0.15 | 0.05 |
2. `tags` alanı bu profillere hazır işaretler içeriyor (`yazilim_ai`,
   `veri_bilimi`, `muhendislik_cad`, `tasarim_medya`, `ofis_ogrenci`,
   `arastirma_hesap`, `ai_pc`) — filtre + sıralama için doğrudan kullanılabilir.
3. "Ders → yazılım" eşlemesi yaparken RAM eşiğini yazılıma bağla:
   MATLAB/SolidWorks/Revit ≥ 16 GB (önerilen 32 GB), Docker/WSL2 + Android
   Studio ≥ 32 GB, LLM fine-tune/yüklü model yerelde ≥ 32 GB + CUDA.
4. `battery_wh`, `weight_kg`, `refresh_hz`, `brightness_nit`, `npu_tops` sayısal
   alanlar; "kampüs kullanımı" skorunda ağırlıklandırılabilir.
5. Tek fiyat yerine `price_try` + `alt_prices` + `offer_count` kullan; fiyat
   güncelliği için `price_updated` alanı var (ISO 8601).
6. Kısa vadede: aynı `family` altındaki konfigürasyonları tek kartta grupla
   (16/512 vs 32/1TB), kullanıcı RAM/SSD seçsin.
