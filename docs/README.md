# Site (prototip) — kullanım kılavuzu

Vanilla HTML/CSS/JS. Build adımı, npm, bağımlılık yok. Tüm filtreleme ve skorlama **tarayıcıda** olur; ziyaretçinin seçtiği bölüm/program hiçbir yere gönderilmez.

> Bu bir **eğitim amaçlı prototiptir**; ticari kazanç amaçlı değildir. Ürün verileri ve görselleri epey.com / akakce.com'dan alınmıştır; sitelerle resmî bir ilişki yoktur. Gerçek bir yayına geçilirse telif/kullanım koşulları ayrıca değerlendirilmelidir.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Ana sayfa (filtreler + sonuçlar) |
| `styles.css` | Masaüstü / mobil / koyu tema stilleri |
| `app.js` | Filtre motoru, skorlama, kartlar, analitik adaptörü |
| `departments.js` | **Senin dolduracağın dosya:** bölümler, programlar, asgari şartlar, skor ağırlıkları |
| `config.js` | Veri yolu, veri tarihi, analitik ayarı |
| `gizlilik.html` | Gizlilik notu / Aydınlatma Metni (analitik moduna göre otomatik değişir) |
| `data/catalog.json` | Site tarayıcısının okuduğu **1.104 kayıtlık** katalog (`../oneriler/katalog.json`'un kopyası) |
| `data/images.json` | Ürün ID → görsel dosyası eşlemesi (yoksa kartta marka harfi gösterilir) |
| `data/img/*.webp` | 320 px ürün görselleri, lazy-load (toplam ~3-4 MB) |

Site kodu tamamen bu `docs/` klasöründedir; scrape/build dosyaları repo kökündeki `scrape/`, `build/`, `data/`, `oneriler/` klasörlerinde durur ve karışmaz.

## Yerelde çalıştırma

`fetch` nedeniyle dosyayı çift tıklayarak (`file://`) açmak çalışmaz. Bu klasörde:

```bash
cd docs
python3 -m http.server 8000
```

Ardından `http://localhost:8000` adresine git. (Repo kökünde sunucu açtıysan adres `http://localhost:8000/docs/` olur.)

## GitHub Pages'e yayınlama

1. Depoyu GitHub'da oluştur (henüz `git init` yapılmamış).
2. Tüm dosyaları push et.
3. Repo → **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, Folder = **`/docs`**, Kaydet.
4. `.nojekyll` dosyası zaten var; Jekyll işlemini atlar, JSON doğrudan servis edilir.
5. Adres: `https://<kullanıcı>.github.io/<repo>/` (Pages, `/docs` içini site kökü gibi yayınlar).

Kod değişikliği veya veri güncellemesi için `git push` yeterli; otomatik dağıtım olur. (İlk yayın 1–2 dakika sürebilir.)

## Filtreler

**Katman B (bölüm asgari şartları)** otomatik gelir; **Katman A** şunlardır:

- Bütçe: iki slider + hazır aralık çipleri.
- Marka, **işlemci ailesi** (çoklu seçim), **işlemci modeli** (62 seçenek, aranabilir; örn. `i5-13420`, `Ultra 7 255`, `7735`), **GPU modeli** (71 seçenek, aranabilir; watt bilgisi varsa yanında yazılır).
- Ekran kartı tipi (dahili/harici), panel.
- Slider'lar: RAM, SSD, GPU belleği, **GPU gücü (W)**, batarya, ağırlık (5 kg = sınır yok), ekran boyutu.

İşlemci modeli eşleşmesi `cpu.series` alanı üzerinden yapılır; GPU modeli eşleşmesi `gpu.model` (watt suffix dahil) üzerindendir. Çoklu seçimlerde "solda listede bulunanlardan en az biri" kuralı uygulanır.

> Veride ağırlığı 1000 kg gibi yazılmış 7 hatalı kayıt var; ağırlık slider'ı 5 kg'da "Farketmez" sayılır ve bu kayıtlar listede kalır.

## Bölüm ve program listesini girme

`departments.js` içindeki her bölüm şu alanlardan oluşur:

```js
{
  id: "bilgisayar",              // analitikte görünen kısa anahtar
  name: "Bilgisayar / Yazılım",  // arayüzdeki ad
  icon: "💻", note: "…",
  minimums: {                    // bare minimum — kullanıcı aşağı indiremez
    ram_gb: 16, storage_gb: 256, cpu_rank: 5,
    gpu_type: "any", gpu_vram_gb: 0, panel: "any",
    battery_wh: 45, weight_kg_max: 2.0, screen_in: null
  },
  recommended: { ram_gb: 32, cpu_rank: 7, battery_wh: 50, weight_kg_max: 1.8 },
  programs: [
    { id: "docker", name: "Docker + WSL2", min: { ram_gb: 32, storage_gb: 512 } }
  ],
  weights: { ram: .35, gpu: .15, cpu: .25, panel: .05, portability: .20 }
}
```

- `minimums` sayısal alanlar **en az**, `weight_kg_max` **en fazla** demektir. `null` = sınır yok.
- `cpu_rank` yaklaşık seviye: `3` = i3/Ryzen 3, `5` = i5/Ryzen 5/Core Ultra 5, `7` = i7/Ultra 7, `9` = i9/Ultra 9. Nesil farkı otomatik eklenir. Eski nesil CPU'lar (13./14. nesil i5/i7, Ryzen 5/7 7000/8000) isimden tanınıp puanlanır.
- Marka listesi bilinçli olarak sınırlı: MSI, Casper, Monster, HP, Huawei vb. katalogda **yok**; istersen `build/normalize.py` içindeki `USER_CRITERIA["brands"]` alanına ekleyebilirsin.
- Kullanıcı bir program seçerse o programın `min` değerleri bölüm minimumu ile **maksimum** alınarak birleşir. Örn. SolidWorks seçilirse RAM 32 GB, GPU 6 GB VRAM'a çıkar.
- `recommended` sadece sıralamayı (skoru) etkiler, kullanıcıyı elemez.
- `weights` skor ağırlıklarıdır; toplamın 1 olması gerekmez, oranlar önemlidir.

Şu anki 6 profil **örnektir**; senin bölüm-program listesi gelince sadece bu dosyayı düzenlemen yeterli.

## Veriyi güncelleme (şimdilik manuel)

```bash
cd scrape && python3 epey_list.py && python3 epey_detail.py --limit 800
python3 akakce_scrape.py lenovo 1 25
python3 akakce_gaming.py 16gb-ram 1 24
cd .. && python3 build/normalize.py && python3 build/distill.py
python3 scrape/product_images.py
```

Sonrasında:

1. `oneriler/katalog.json` güncellenir; site `docs/data/catalog.json`'u okuduğu için kopyala:
   `cp oneriler/katalog.json docs/data/catalog.json`
2. Yeni ürünler için görselleri al: `python3 scrape/product_images.py` (cache + indirme; var olan dosyalar atlanır).
3. `docs/config.js` içindeki `dataDate` değerini o günün tarihiyle değiştir.
3. `git add . && git commit -m "veri güncellemesi" && git push`.

İstersen bunu daha sonra GitHub Actions ile haftalık otomatikleştirebiliriz; şimdilik manuel tutuyoruz.

## Analitik (bölüm sayacı) — şu an kapalı

`config.js` → `analytics.mode` varsayılan `"off"`. Bu durumda hiçbir istek atılmaz, çerez yoktur.

Açmak için **iki adım**:

1. `mode: "goatcounter"` yap ve `goatcounter.domain = "siteadın.goatcounter.com"` yaz (ücretsiz: goatcounter.com). Alternatif olarak `mode: "plausible"` + `plausible.domain`, ya da kendi IP'siz endpoint'in için `mode: "custom"`.
2. `gizlilik.html` içindeki `[VERİ SORUMLUSU]`, `[E-POSTA]`, `[SÜRE]` alanlarını doldur; hukuki kontrol yaptır.

Sonrasında her bölüm değişiminde `bolum:<id>` olayı (GoatCounter) veya `bolum_secildi` olayı + `department` özelliği (Plausible) gönderilir. IP saklanmaz, kalıcı tanımlayıcı kullanılmaz. Bu yüzden açık rıza banner'ı gerekmez; yine de aydınlatma metni yayında kalır.

> Not: Bu belge hukuki tavsiye değildir. Gerçek yayına geçmeden önce KVKK açısından bir uzmana danışmak en güvenli yoldur.

## Bilinen sınırlar

- Katalogda 16 GB+ RAM ve 256 GB+ SSD olan laptoplar var; 8 GB eşikleri anlamsız olurdu.
- Kart görselleri 320 px WebP ve `loading="lazy"` ile gelir; dosya yoksa marka harfi gösterilir. Fiyat görüntülenme anındaki en düşük tekliftir; `dataDate` uyarısı footer'da gösterilir.
- Katalog 991 epey / 113 akakçe kaydı içerir ve Lenovo ağırlıklıdır. Gerekirse "her markadan en iyi 2" gibi bir çeşitlilik anahtarı sonradan eklenir.
- Ürün görselleri epey/akakçe'den kopyalanmıştır; ticari yayında telif/kullanım koşullarını kontrol et.
- Kartlar en fazla 120 tane gösterilir (performans için); filtreler daraldıkça liste güncellenir.
