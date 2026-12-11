/*
 * BÖLÜM VE PROGRAM TANIMLARI  (site tarafı)
 * ------------------------------------------------------------------
 * Bu dosyayı düzenleyerek bölümleri ve o bölümlerde kullanılan
 * programları ekleyebilirsin. app.js bu dosyayı otomatik okur;
 * başka bir yere dokunmana gerek yok.
 *
 * ALANLAR:
 *   id        : kısa İngilizce anahtar (analitikte de görünür, boşluk olmasın)
 *   name      : arayüzde görünen bölüm adı
 *   short     : liste için kısa ad
 *   icon      : emoji (opsiyonel)
 *   note      : kullanıcıya gösterilen kısa açıklama
 *
 *   minimums  : Bölümün "bare minimum" şartları. Bunlar KULLANICI TARAFINDAN
 *               AŞAĞI ÇEKİLEMEZ. Sayılar "en az", ağırlık "en fazla" demektir.
 *     ram_gb        : en az RAM (GB)
 *     storage_gb    : en az SSD (GB)
 *     cpu_rank      : en az işlemci seviyesi. Yaklaşık: 3=i3/Ryzen 3,
 *                     5=i5/Ryzen 5/Core Ultra 5, 7=i7/Ryzen 7/Ultra 7,
 *                     9=i9/Ryzen 9/Ultra 9. (Nesil +0.5 eklenir)
 *     gpu_type      : "any" | "integrated" | "dedicated"
 *     gpu_vram_gb   : en az harici GPU belleği (GB). 0 = harici kart şart değil
 *     panel         : "any" | "IPS" | "OLED" | "MiniLED"
 *     battery_wh    : en az batarya (Wh)
 *     weight_kg_max : en fazla ağırlık (kg). null = sınır yok
 *     screen_in     : en az ekran boyutu (inç). null = sınır yok
 *
 *   recommended : Sadece skorlama/gösterim için "ideal" değerler.
 *                 Kullanıcıyı elemez, sıralamayı etkiler.
 *
 *   programs  : Bölümde kullanılan programlar. Kullanıcı bunlardan birini
 *               seçerse min alanındaki değerler minimums ile MAKSİMUM
 *               alınarak birleştirilir. Yani SolidWorks seçilirse RAM
 *               şartı otomatik 32 GB'a, GPU şartı 6 GB VRAM'a çıkar.
 *               (Şimdilik örnek programlar; senin listeni yazınca
 *                sadece burayı güncelle.)
 *
 *   weights   : Skor ağırlıkları. Toplamın 1 olması şart değil, oranlar önemli.
 * ------------------------------------------------------------------
 */

window.DEPARTMENTS = [
  {
    id: "bilgisayar",
    name: "Bilgisayar / Yazılım / Yapay Zekâ",
    short: "Yazılım",
    icon: "💻",
    note: "Docker, sanal makine ve küçük AI modelleri için RAM öne çıkar. Harici GPU şart değil; CUDA kullanacaksan aşağıdan seç.",
    minimums: {
      ram_gb: 16, storage_gb: 256, cpu_rank: 5,
      gpu_type: "any", gpu_vram_gb: 0, panel: "any",
      battery_wh: 45, weight_kg_max: 2.0, screen_in: null
    },
    recommended: { ram_gb: 32, cpu_rank: 7, battery_wh: 50, weight_kg_max: 1.8 },
    programs: [
      { id: "python", name: "Python / VS Code", min: { ram_gb: 16, storage_gb: 256 } },
      { id: "docker", name: "Docker + WSL2", min: { ram_gb: 32, storage_gb: 512 } },
      { id: "android", name: "Android Studio / Emülatör", min: { ram_gb: 32, storage_gb: 512 } },
      { id: "llm", name: "Yerel AI modeli (CUDA)", min: { ram_gb: 32, gpu_type: "dedicated", gpu_vram_gb: 6 } }
    ],
    weights: { ram: 0.35, gpu: 0.15, cpu: 0.25, panel: 0.05, portability: 0.20 }
  },
  {
    id: "muhendislik",
    name: "Makine / İnşaat / Elektrik (CAD-CAE)",
    short: "Mühendislik",
    icon: "⚙️",
    note: "SolidWorks, Revit, ANSYS gibi programlarda harici GPU ve 16 GB+ RAM asgari kabul edilir.",
    minimums: {
      ram_gb: 16, storage_gb: 512, cpu_rank: 5,
      gpu_type: "dedicated", gpu_vram_gb: 6, panel: "IPS",
      battery_wh: 50, weight_kg_max: null, screen_in: 14
    },
    recommended: { ram_gb: 32, cpu_rank: 7, battery_wh: 60, weight_kg_max: 2.5 },
    programs: [
      { id: "autocad", name: "AutoCAD / Revit", min: { ram_gb: 16, gpu_vram_gb: 6 } },
      { id: "solidworks", name: "SolidWorks", min: { ram_gb: 32, gpu_vram_gb: 6 } },
      { id: "matlab", name: "MATLAB / Simulink", min: { ram_gb: 32 } },
      { id: "ansys", name: "ANSYS / CAE", min: { ram_gb: 32, cpu_rank: 7 } }
    ],
    weights: { ram: 0.25, gpu: 0.35, cpu: 0.25, panel: 0.10, portability: 0.05 }
  },
  {
    id: "mimarlik",
    name: "Mimarlık / İç Mimarlık / Video",
    short: "Mimarlık",
    icon: "🏛️",
    note: "Render ve video işleri GPU'yu zorlar. Ekran doğruluğu da render önizlemede işini kolaylaştırır.",
    minimums: {
      ram_gb: 16, storage_gb: 512, cpu_rank: 5,
      gpu_type: "dedicated", gpu_vram_gb: 6, panel: "IPS",
      battery_wh: 50, weight_kg_max: null, screen_in: null
    },
    recommended: { ram_gb: 32, cpu_rank: 7, battery_wh: 60, weight_kg_max: 2.5 },
    programs: [
      { id: "revit", name: "Revit / Archicad", min: { ram_gb: 32, gpu_vram_gb: 6 } },
      { id: "lumion", name: "Lumion / Enscape (render)", min: { ram_gb: 32, gpu_vram_gb: 8 } },
      { id: "premiere", name: "Premiere / After Effects", min: { ram_gb: 32, gpu_vram_gb: 6 } }
    ],
    weights: { ram: 0.25, gpu: 0.35, cpu: 0.20, panel: 0.15, portability: 0.05 }
  },
  {
    id: "tasarim",
    name: "Grafik / İletişim Tasarımı",
    short: "Tasarım",
    icon: "🎨",
    note: "Ekran kalitesi (IPS/OLED ve parlaklık) burada daha önemli. Taşınabilirlik ikinci planda.",
    minimums: {
      ram_gb: 16, storage_gb: 512, cpu_rank: 5,
      gpu_type: "any", gpu_vram_gb: 0, panel: "IPS",
      battery_wh: 45, weight_kg_max: 1.8, screen_in: null
    },
    recommended: { ram_gb: 32, cpu_rank: 5, battery_wh: 50, weight_kg_max: 1.6 },
    programs: [
      { id: "adobe", name: "Photoshop / Illustrator", min: { ram_gb: 16 } },
      { id: "aftereffects", name: "After Effects", min: { ram_gb: 32, gpu_type: "dedicated", gpu_vram_gb: 4 } },
      { id: "figma", name: "Figma / UI tasarımı", min: { ram_gb: 16 } }
    ],
    weights: { ram: 0.20, gpu: 0.25, cpu: 0.15, panel: 0.35, portability: 0.05 }
  },
  {
    id: "veri",
    name: "Veri Bilimi / İstatistik",
    short: "Veri Bilimi",
    icon: "📊",
    note: "Veri seti RAM'de durduğu için RAM ilk sırada. CUDA kullanacaksan programdan seç.",
    minimums: {
      ram_gb: 32, storage_gb: 512, cpu_rank: 5,
      gpu_type: "any", gpu_vram_gb: 0, panel: "IPS",
      battery_wh: 50, weight_kg_max: 2.0, screen_in: null
    },
    recommended: { ram_gb: 64, cpu_rank: 7, battery_wh: 60, weight_kg_max: 1.8 },
    programs: [
      { id: "pandas", name: "Python / pandas / Jupyter", min: { ram_gb: 32 } },
      { id: "bigdata", name: "Büyük veri / Spark", min: { ram_gb: 64 } },
      { id: "finetune", name: "Model eğitimi (CUDA)", min: { ram_gb: 32, gpu_type: "dedicated", gpu_vram_gb: 8 } }
    ],
    weights: { ram: 0.40, gpu: 0.10, cpu: 0.25, panel: 0.05, portability: 0.20 }
  },
  {
    id: "ofis",
    name: "Hukuk / İktisat / İşletme / Tıp / Edebiyat",
    short: "Ofis / Ders",
    icon: "📚",
    note: "Ders, ödev, sunum ve online toplantı odaklı. Hafiflik ve batarya en çok işe yarar.",
    minimums: {
      ram_gb: 16, storage_gb: 256, cpu_rank: 3,
      gpu_type: "any", gpu_vram_gb: 0, panel: "IPS",
      battery_wh: 45, weight_kg_max: 1.6, screen_in: null
    },
    recommended: { ram_gb: 16, cpu_rank: 5, battery_wh: 60, weight_kg_max: 1.4 },
    programs: [
      { id: "office", name: "Office / Google Docs", min: { ram_gb: 16 } },
      { id: "meeting", name: "Zoom / Teams + çoklu sekme", min: { ram_gb: 16 } },
      { id: "online", name: "Online ders / LMS", min: { ram_gb: 16, battery_wh: 50 } }
    ],
    weights: { ram: 0.20, gpu: 0.00, cpu: 0.15, panel: 0.15, portability: 0.50 }
  }
];
