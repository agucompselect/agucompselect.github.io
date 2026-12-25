/* Türkçe / İngilizce dil desteği. Tercih yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";

  var KEY = "laptop-rehberi-lang";

  var STRINGS = {
    tr: {
      page_title: "Dersine Uygun Laptop Rehberi",
      privacy_page_title: "Gizlilik ve Aydınlatma Metni — Laptop Rehberi",
      skip_link: "Sonuçlara geç",
      brand_title: "Laptop Rehberi",
      brand_sub: "bölümün + bütçen = doğru laptop",
      nav_label: "Site menüsü",
      nav_how: "Nasıl çalışır?",
      nav_privacy: "Gizlilik",
      nav_list: "Laptop listesi",
      lang_aria: "Dil değiştir",
      theme_dark: "Koyu tema",
      theme_light: "Açık tema",
      theme_dark_aria: "Koyu temaya geç",
      theme_light_aria: "Açık temaya geç",
      hero_eyebrow: "ÜNİVERSİTE ÖĞRENCİLERİ İÇİN",
      hero_h1_pre: "Dersine ",
      hero_h1_em: "yetecek",
      hero_h1_post: " laptop'ı bul, fazlasına para verme.",
      hero_p: "Bölümünü ve kullandığın programları seç; bütçene uyan, o derslerin gereksinimlerini karşılayan laptopları sıralayalım.",
      hero_card_label: "tekil konfigürasyon<br>incelendi",
      how_summary: "Nasıl çalışır? (kısaca)",
      how_p1: "<strong>1. Katman — Bölümün asgari şartları:</strong> Bölüm seçtiğinde RAM, SSD, işlemci, GPU ve ekran için o bölüme ait minimumlar otomatik gelir. Bunlar \"bu dersleri görecek laptop\" çizgisidir; aşağı indirilemez, yukarı çıkarılabilir.",
      how_p2: "<strong>2. Katman — Kendi filtrelerin:</strong> Bütçe, marka, batarya, ağırlık gibi şartları sen eklemek istersin. İki katman birlikte uygulanır.",
      how_p3: "<strong>Sıralama:</strong> Her laptop bölümüne göre bir \"yeterlilik skoru\" alır. Ayrıca fiyatına göre en iyi sıralaması da vardır. 1 kriteri kaçıranlar \"yakın kaçanlar\" olarak ayrı gösterilir; neden elendiği yazılır.",
      how_note: "Tüm filtreler senin tarayıcında çalışır. Seçimlerin hiçbir yere gönderilmez.",
      mobile_filters: "Filtreler",
      sidebar_aria: "Filtreler",
      sidebar_title: "Filtreler",
      filter_close_aria: "Filtreleri kapat",
      sec1_title: "Bölümün ve ihtiyaçların",
      dept_label: "Bölüm",
      dept_none: "Bölüm seçilmedi (serbest filtre)",
      programs_label: "Kullandığın programlar",
      programs_small: "(isteğe bağlı, birden fazla seç)",
      programs_pick_dept: "Önce bir bölüm seç.",
      programs_title: "Seçilirse asgari şartlar yükselir",
      min_empty: "Bölüm seçtiğinde asgari şartlar burada görünür.",
      min_none: "Bölüm seçilmedi; sadece kendi filtrelerin uygulanıyor.",
      min_title: "Bölümün asgari şartları",
      min_note: "Bunlar aşağı indirilemez. Program seçerek veya başka bölüme geçerek değiştirebilirsin.",
      sec2_title: "Bütçe",
      price_min_text: "En az",
      price_max_text: "En fazla",
      price_min_aria: "En az fiyat",
      price_max_aria: "En fazla fiyat",
      preset_all: "Tümü",
      preset_k: "bin",
      sec3_title: "Laptop özellikleri",
      brand_label: "Marka",
      cpu_family_label: "İşlemci ailesi",
      cpu_family_small: "(çoklu seçim)",
      cpu_model_summary: "İşlemci modeli",
      cpu_model_placeholder: "Ara: 13420, Ultra 7, 7735…",
      cpu_model_aria: "İşlemci modeli ara",
      gpu_type_label: "Ekran kartı tipi",
      gpu_any: "Farketmez",
      gpu_integrated: "Dahili (yeterli)",
      gpu_dedicated: "Harici GPU",
      gpu_model_summary: "GPU modeli",
      gpu_model_placeholder: "Ara: RTX 5060, Arc, 680M…",
      gpu_model_aria: "GPU modeli ara",
      panel_label: "Ekran paneli",
      panel_any: "Farketmez",
      sliders_label: "Sayısal aralıklar",
      options_count: "seçenek",
      other_label: "Diğer",
      any_label: "Farketmez",
      reset_btn: "Sıfırla",
      apply_btn: "Sonuçları göster",
      results_aria: "Laptop sonuçları",
      results_title: "Sana uygun laptoplar",
      loading: "Yükleniyor…",
      sort_label: "Sırala",
      sort_score: "Yeterlilik skoru",
      sort_value: "Fiyat / performans",
      sort_price_asc: "En düşük fiyat",
      sort_price_desc: "En yüksek fiyat",
      show_near_text: "Yakın kaçanları da göster",
      show_near_small: "(sadece 1 şartı eksik olanlar)",
      empty_title: "Bu filtrelerle laptop bulunamadı",
      empty_desc: "Bütçe aralığını genişletmeyi veya RAM / GPU / ağırlık şartını biraz gevşetmeyi dene.",
      empty_reset: "Filtreleri sıfırla",
      compare_bar_aria: "Karşılaştırma seçimi",
      compare_clear: "Temizle",
      compare_open: "Karşılaştır",
      compare_modal_aria: "Laptop karşılaştırma",
      compare_title: "Karşılaştırma",
      compare_close_aria: "Kapat",
      compare_feature: "Özellik",
      compare_hint: "Yeşil = bu özellikte üstün, kırmızı = geride, renksiz = eşit veya karşılaştırılamıyor. Fiyat ve ağırlıkta düşük değer iyidir.",
      compare_max_toast: "En fazla 2 laptop karşılaştırabilirsin.",
      compare_add: "+ Karşılaştır",
      compare_added: "✓ Ekli",
      score_label: "Derslere uygunluk",
      store_link: "Mağazada gör ↗",
      expand_more: "Tüm özellikler ▾",
      expand_less: "Detayları gizle ▴",
      near_missing: "Eksik: ",
      unnamed_model: "İsimsiz model",
      summary_none: "Filtrelere uyan laptop yok",
      summary_page_of: "sayfa",
      pagination_aria: "Sayfalama",
      page_prev: "← Önceki",
      page_next: "Sonraki →",
      page_prev_aria: "Önceki sayfa",
      page_next_aria: "Sonraki sayfa",
      page_num_aria: "Sayfa ",
      page_range_sep: " / ",
      summary_laptop: "laptop",
      seller_singular: "satıcı",
      seller_plural: "satıcı",
      stock_checked_label: "Stokta",
      // Askida Laptop (mode switcher + student + donor)
      mode_aria: "Görünüm modu",
      mode_normal: "Normal Bakış",
      mode_student: "Öğrenci (Askıda)",
      mode_donor: "Hayırsever (Askıda)",
      askida_student_title: "Askıda Laptop — Öğrenci Modu (Prototip)",
      askida_student_desc: "İhtiyacın olan laptopu \"Askıya işaretle\" ile seçip e-posta ve kısa notunu ekleyebilirsin. Bu sürüm GitHub Pages üzerinde statik çalıştığı için kayıtlar yalnızca senin tarayıcında (localStorage) tutulur ve gerçek kimseye gönderilmez.",
      askida_donor_title: "Askıda Laptop — Hayırsever Modu (Prototip)",
      askida_donor_desc: "Aşağıda öğrencilerin işaretlediği laptoplar (kendi eklediklerin + 3 örnek demo talep) listelenir. Gizlilik için e-postalar listede maskelenir; \"Destek ol\" butonuna basarak iletişim penceresini açabilirsin. Gerçek yayında e-postalar statik sitede tutulmaz, doğrulanmış bir aracı/sunucu üzerinden paylaşılır.",
      askida_flag_add: "Askıya işaretle",
      askida_flag_added: "✓ Askıda işaretli",
      askida_flag_badge: "🚩 Askıda işaretli",
      askida_demo_badge: "Demo talep",
      askida_contacted_badge: "✓ İletişime geçildi",
      askida_contact_btn: "İletişime geç / Destek ol",
      askida_contacted_btn: "İletişim detayı",
      askida_req_title: "Laptopu Askıya İşaretle",
      askida_req_email_label: "Öğrenci e-posta adresi",
      askida_req_email_ph: "ornek@agu.edu.tr",
      askida_req_note_label: "Kısa ihtiyaç notu (isteğe bağlı)",
      askida_req_note_ph: "Örn: 1. sınıf yazılım mühendisliği, dersler ve ödevler için gerekli.",
      askida_req_privacy: "Prototip notu: Bu kayıt yalnızca bu tarayıcıda saklanır. Gerçek sistemde e-posta adresin halka açık yayınlanmaz; yalnızca doğrulanmış hayırseverlere aracı/kulüp üzerinden iletilir.",
      askida_req_cancel: "Vazgeç",
      askida_req_remove: "İşareti kaldır",
      askida_req_save: "Askıya ekle",
      askida_req_invalid_email: "Lütfen geçerli bir e-posta adresi gir.",
      askida_toast_saved: "Laptop askıda listesine eklendi (yerel demo).",
      askida_toast_removed: "Askıda işareti kaldırıldı.",
      askida_donor_empty_title: "Bu filtrelerle askıda talep yok",
      askida_donor_empty_desc: "Öğrenci modundan yeni bir laptop işaretleyebilir veya filtreleri sıfırlayıp demo talepleri görebilirsin.",
      askida_contact_title: "Hayırsever İletişim (Demo)",
      askida_contact_code: "Talep kodu",
      askida_contact_dept: "Bölüm",
      askida_contact_note: "Öğrenci notu",
      askida_contact_email: "Öğrenci e-postası",
      askida_contact_note_empty: "Not eklenmedi.",
      askida_contact_privacy: "Gizlilik & statik host notu: Bu prototipte e-posta yalnızca bu tarayıcıdaki yerel kayıttan (veya örnek demo verisinden) gösterilir. Canlı sistemde öğrenci mailleri statik HTML/JSON içinde asla açık tutulmamalı; Supabase/Firebase gibi bir backend veya üniversite kulübü/burs ofisi üzerinden kontrollü paylaşılmalıdır.",
      askida_copy_email: "E-postayı kopyala",
      askida_copied_toast: "E-posta panoya kopyalandı.",
      askida_mailto: "E-posta gönder ↗",
      askida_mark_contacted: "İletişime geçildi olarak işaretle",
      askida_unmark_contacted: "İşareti geri al",
      askida_demo_note_1: "1. sınıf dersleri, not alma ve ofis uygulamaları için uygun fiyatlı bir cihaza ihtiyacım var.",
      askida_demo_note_2: "CAD/SolidWorks ödevleri için harici ekran kartlı bir laptop gerekiyor.",
      askida_demo_note_3: "Yazılım ve veri bilimi derslerinde Docker/Python kullanacağım, 16 GB+ RAM önemli.",
      askida_no_dept: "Genel / Belirtilmedi",
      summary_exact: "tam uygun",
      summary_near: "yakın kaçan",
      reset_toast: "Filtreler sıfırlandı (bölüm seçimin kaldı).",
      load_error_prefix: "Veri yüklenemedi: ",
      load_error_suffix: ". Dosyayı doğrudan çift tıklayarak açmayın; klasörde `python3 -m http.server 8000` çalıştırıp http://localhost:8000 adresine gidin.",
      footer_disclaimer: "Veriler <a href=\"https://www.epey.com\" target=\"_blank\" rel=\"noopener noreferrer\">epey.com</a> ve <a href=\"https://www.akakce.com\" target=\"_blank\" rel=\"noopener noreferrer\">akakce.com</a>'dan alındı. Fiyatlar <strong id=\"footer-date\">—</strong> itibarıyla en düşük tekliflerdir; satın almadan önce mağazadan kontrol et. Bu site eğitim amaçlı bir prototiptir, ticari kazanç amaçlı değildir ve söz konusu sitelerle resmî bir ilişkisi yoktur.",
      footer_privacy: "Gizlilik ve Aydınlatma Metni",
      github_aria: "GitHub deposu",
      // Slider labels
      sl_ram: "RAM (en az)",
      sl_storage: "SSD (en az)",
      sl_vram: "GPU belleği (en az)",
      sl_gpuWatt: "GPU gücü (en az)",
      sl_battery: "Batarya (en az)",
      sl_weight: "Ağırlık (en fazla)",
      sl_screen: "Ekran (en az)",
      // Detail groups & labels
      dg_cpu: "İşlemci",
      dg_gpu: "Grafik",
      dg_mem: "Bellek ve depolama",
      dg_screen: "Ekran",
      dg_body: "Gövde ve diğer",
      dg_tags: "Etiketler",
      dl_model: "Model",
      dl_family: "Aile",
      dl_tier: "Segment",
      dl_gen: "Nesil",
      dl_series: "Seri",
      dl_npu: "NPU",
      dl_gpu: "GPU",
      dl_type: "Tür",
      dl_vram: "Bellek",
      dl_tdp: "Güç (TDP)",
      dl_igpu: "Dahili GPU",
      dl_ram: "RAM",
      dl_ram_type: "RAM türü",
      dl_ram_max: "En fazla RAM",
      dl_ssd: "SSD",
      dl_ssd_type: "SSD türü",
      dl_panel: "Panel",
      dl_size: "Boyut",
      dl_res: "Çözünürlük",
      dl_format: "Format",
      dl_refresh: "Yenileme",
      dl_bright: "Parlaklık",
      dl_touch: "Dokunmatik",
      dl_matte: "Mat",
      dl_battery: "Batarya",
      dl_weight: "Ağırlık",
      dl_thick: "Kalınlık",
      dl_os: "İşletim sistemi",
      dl_purpose: "Kullanım amacı",
      dl_source: "Kaynak",
      dl_record: "Kayıt",
      yes: "Evet",
      no: "Hayır",
      gpu_dedicated_short: "Harici",
      gpu_integrated_short: "Dahili",
      spec_screen: "Ekran",
      spec_battery_weight: "Pil/Ağırlık",
      // Min items
      min_cpu: "İşlemci seviyesi ≥ ",
      min_gpu_req: "Harici GPU şart",
      min_gpu_int: "Dahili GPU",
      min_gpu_opt: "Harici GPU şart değil",
      min_vram: "GPU belleği ≥ ",
      min_panel_suffix: " ekran",
      min_panel_any: "Panel: farketmez",
      min_battery: "Batarya ≥ ",
      min_weight: "Ağırlık ≤ ",
      min_weight_none: "Ağırlık sınırı yok",
      min_screen: "Ekran ≥ ",
      // Compare rows
      cmp_score: "Derslere uygunluk",
      cmp_price: "Fiyat",
      cmp_ram: "RAM",
      cmp_ssd: "SSD",
      cmp_cpu_rank: "İşlemci seviyesi",
      cmp_vram: "GPU belleği",
      cmp_tdp: "GPU gücü",
      cmp_gpu_type: "GPU türü",
      cmp_battery: "Batarya",
      cmp_weight: "Ağırlık",
      cmp_screen: "Ekran",
      cmp_refresh: "Yenileme",
      cmp_bright: "Parlaklık",
      cmp_cpu: "İşlemci",
      cmp_gpu: "GPU",
      cmp_panel: "Panel",
      // Tags
      tag_yazilim_ai: "Yazılım / AI",
      tag_veri_bilimi: "Veri Bilimi",
      tag_muhendislik_cad: "CAD / Mühendislik",
      tag_tasarim_medya: "Tasarım / Medya",
      tag_ofis_ogrenci: "Ofis / Öğrenci",
      tag_arastirma_hesap: "Araştırma / Hesaplama",
      tag_ai_pc: "AI PC",
      // Privacy page
      priv_h1: "Gizlilik ve Aydınlatma Metni",
      priv_lead: "Bu sayfa, sitede hangi verilerin işlendiğini sade bir dille anlatır. İki başlıklı kısımdan sadece biri aktiftir; site ayarındaki analitik moduna göre otomatik seçilir.",
      priv_off_tag: "ŞU ANKİ DURUM",
      priv_off_h2: "Hiçbir ziyaretçi verisi toplamıyoruz",
      priv_off_p1: "Bölüm seçimin, filtrelerin ve sıralama hiçbir sunucuya gönderilmez; hepsi senin tarayıcında hesaplanır. Site çerez (cookie) kullanmaz, parmak izi çıkarmaz, buton tıklamalarını kaydetmez.",
      priv_off_p2: "Sitenin yayınlandığı GitHub Pages, teknik olarak gelen bağlantıyı (IP adresi gibi) kendi altyapı güvenliği için işler; bu, sitenin çalışabilmesi için zorunlu bir barındırma işlemidir ve tarafımızca saklanmaz, analiz için kullanılmaz.",
      priv_off_p3: "Açık/koyu tema ve dil tercihin yalnızca kendi tarayıcında (localStorage) saklanır; bize veya üçüncü bir tarafa gönderilmez.",
      priv_off_p4: "Dolayısıyla bu durumda KVKK kapsamında sizin tarafınızdan bize iletilen bir kişisel veri bulunmaz. Yine de şeffaflık için bu sayfayı yayınlıyoruz.",
      priv_prod_h2: "Ürün verileri ve fiyatlar",
      priv_prod_p: "Laptop bilgileri epey.com ve akakce.com'dan alınır. Fiyatlar tarama anındaki en düşük tekliflerdir ve değişebilir; satın almadan önce mağaza sayfasından teyit etmelisin. Site, söz konusu sitelerle resmî bir ilişki içinde değildir.",
      priv_back: "← Laptop listesine dön",
      priv_footer: "Laptop Rehberi — eğitim amaçlı prototip, ticari kazanç yok."
    },
    en: {
      page_title: "Program-Specific Laptop Guide",
      privacy_page_title: "Privacy Notice — Laptop Guide",
      skip_link: "Skip to results",
      brand_title: "Laptop Guide",
      brand_sub: "your program + budget = the right laptop",
      nav_label: "Site navigation",
      nav_how: "How it works?",
      nav_privacy: "Privacy",
      nav_list: "Laptop list",
      lang_aria: "Switch language",
      theme_dark: "Dark mode",
      theme_light: "Light mode",
      theme_dark_aria: "Switch to dark mode",
      theme_light_aria: "Switch to light mode",
      hero_eyebrow: "FOR UNIVERSITY STUDENTS",
      hero_h1_pre: "Find a laptop that ",
      hero_h1_em: "fits",
      hero_h1_post: " your courses, don't overpay.",
      hero_p: "Choose your academic program and the software you use; we'll rank laptops that fit your budget and meet course requirements.",
      hero_card_label: "unique configurations<br>analyzed",
      how_summary: "How it works? (briefly)",
      how_p1: "<strong>Layer 1 — Program minimums:</strong> When you choose a program, minimum RAM, SSD, CPU, GPU, and display requirements are automatically applied. These represent the baseline for your coursework; they cannot be lowered, only raised.",
      how_p2: "<strong>Layer 2 — Your own filters:</strong> Add your own budget, brand, battery, or weight preferences. Both layers work together.",
      how_p3: "<strong>Ranking:</strong> Each laptop receives a suitability score for your program. You can also sort by value for money. Laptops missing just 1 requirement appear separately as \"near misses\" with the missing criterion clearly noted.",
      how_note: "All filtering runs locally in your browser. Your selections are never sent anywhere.",
      mobile_filters: "Filters",
      sidebar_aria: "Filters",
      sidebar_title: "Filters",
      filter_close_aria: "Close filters",
      sec1_title: "Program and course needs",
      dept_label: "Program",
      dept_none: "No program selected (free filter)",
      programs_label: "Software you use",
      programs_small: "(optional, select multiple)",
      programs_pick_dept: "Select a program first.",
      programs_title: "Selecting raises minimum requirements",
      min_empty: "Program minimum requirements will appear here.",
      min_none: "No program selected; only your custom filters are applied.",
      min_title: "Program minimum requirements",
      min_note: "These cannot be lowered. Change them by selecting software or switching programs.",
      sec2_title: "Budget",
      price_min_text: "Min",
      price_max_text: "Max",
      price_min_aria: "Minimum price",
      price_max_aria: "Maximum price",
      preset_all: "All",
      preset_k: "k",
      sec3_title: "Laptop specs",
      brand_label: "Brand",
      cpu_family_label: "CPU family",
      cpu_family_small: "(multi-select)",
      cpu_model_summary: "CPU model",
      cpu_model_placeholder: "Search: 13420, Ultra 7, 7735…",
      cpu_model_aria: "Search CPU model",
      gpu_type_label: "GPU type",
      gpu_any: "Any",
      gpu_integrated: "Integrated (sufficient)",
      gpu_dedicated: "Dedicated GPU",
      gpu_model_summary: "GPU model",
      gpu_model_placeholder: "Search: RTX 5060, Arc, 680M…",
      gpu_model_aria: "Search GPU model",
      panel_label: "Display panel",
      panel_any: "Any",
      sliders_label: "Numeric ranges",
      options_count: "options",
      other_label: "Other",
      any_label: "Any",
      reset_btn: "Reset",
      apply_btn: "Show results",
      results_aria: "Laptop results",
      results_title: "Recommended laptops",
      loading: "Loading…",
      sort_label: "Sort by",
      sort_score: "Suitability score",
      sort_value: "Price / performance",
      sort_price_asc: "Lowest price",
      sort_price_desc: "Highest price",
      show_near_text: "Also show near misses",
      show_near_small: "(missing only 1 requirement)",
      empty_title: "No laptops found with these filters",
      empty_desc: "Try widening your budget range or relaxing the RAM / GPU / weight requirements.",
      empty_reset: "Reset filters",
      compare_bar_aria: "Comparison selection",
      compare_clear: "Clear",
      compare_open: "Compare",
      compare_modal_aria: "Laptop comparison",
      compare_title: "Comparison",
      compare_close_aria: "Close",
      compare_feature: "Specification",
      compare_hint: "Green = better in this spec, red = behind, neutral = equal or unavailable. Lower is better for price and weight.",
      compare_max_toast: "You can compare up to 2 laptops at a time.",
      compare_add: "+ Compare",
      compare_added: "✓ Added",
      score_label: "Course suitability",
      store_link: "View store ↗",
      expand_more: "All specs ▾",
      expand_less: "Hide details ▴",
      near_missing: "Missing: ",
      unnamed_model: "Unnamed model",
      summary_none: "No laptops match your filters",
      summary_page_of: "page",
      pagination_aria: "Pagination",
      page_prev: "← Previous",
      page_next: "Next →",
      page_prev_aria: "Previous page",
      page_next_aria: "Next page",
      page_num_aria: "Page ",
      page_range_sep: " of ",
      summary_laptop: "laptops",
      seller_singular: "seller",
      seller_plural: "sellers",
      stock_checked_label: "In stock",
      // Askida Laptop (mode switcher + student + donor)
      mode_aria: "View mode",
      mode_normal: "Normal View",
      mode_student: "Student (Flag)",
      mode_donor: "Donor (Suspended)",
      askida_student_title: "Suspended Laptop — Student Mode (Prototype)",
      askida_student_desc: "Flag a laptop you need with \"Flag for sponsorship\" and add your email and a short note. Because this site runs statically on GitHub Pages, entries are stored only in your browser (localStorage) and are not sent anywhere.",
      askida_donor_title: "Suspended Laptop — Donor Mode (Prototype)",
      askida_donor_desc: "Below are laptops flagged by students (your own local flags + 3 demo requests). Emails are masked in the list for privacy; click \"Contact / Support\" to open the contact dialog. In production, emails should never live on a static site—use a verified backend or intermediary.",
      askida_flag_add: "Flag for sponsorship",
      askida_flag_added: "✓ Flagged",
      askida_flag_badge: "🚩 Flagged",
      askida_demo_badge: "Demo request",
      askida_contacted_badge: "✓ Contacted",
      askida_contact_btn: "Contact / Support",
      askida_contacted_btn: "Contact details",
      askida_req_title: "Flag Laptop for Sponsorship",
      askida_req_email_label: "Student email address",
      askida_req_email_ph: "name@agu.edu.tr",
      askida_req_note_label: "Short need note (optional)",
      askida_req_note_ph: "e.g., Freshman CS student, needed for coursework and coding labs.",
      askida_req_privacy: "Prototype note: Stored locally in this browser only. In a live system, student emails are never published publicly; they are shared only with verified donors via an intermediary.",
      askida_req_cancel: "Cancel",
      askida_req_remove: "Remove flag",
      askida_req_save: "Add request",
      askida_req_invalid_email: "Please enter a valid email address.",
      askida_toast_saved: "Laptop added to the suspended list (local demo).",
      askida_toast_removed: "Flag removed.",
      askida_donor_empty_title: "No flagged requests match these filters",
      askida_donor_empty_desc: "Switch to Student mode to flag a laptop, or reset filters to see demo requests.",
      askida_contact_title: "Donor Contact (Demo)",
      askida_contact_code: "Request ID",
      askida_contact_dept: "Program",
      askida_contact_note: "Student note",
      askida_contact_email: "Student email",
      askida_contact_note_empty: "No note provided.",
      askida_contact_privacy: "Privacy & static hosting note: In this prototype, the email is shown only from local browser storage (or mock demo data). In production, never store real student emails in static HTML/JSON—mediate contact through a backend (e.g., Supabase/Firebase) or university office.",
      askida_copy_email: "Copy email",
      askida_copied_toast: "Email copied to clipboard.",
      askida_mailto: "Send email ↗",
      askida_mark_contacted: "Mark as contacted",
      askida_unmark_contacted: "Unmark contacted",
      askida_demo_note_1: "I need an affordable laptop for freshman courses, note-taking, and office apps.",
      askida_demo_note_2: "Need a dedicated GPU laptop for CAD/SolidWorks coursework.",
      askida_demo_note_3: "Will run Docker and Python for software & data science courses; 16 GB+ RAM matters.",
      askida_no_dept: "General / Unspecified",
      summary_exact: "exact match",
      summary_near: "near miss",
      reset_toast: "Filters reset (your program selection was kept).",
      load_error_prefix: "Failed to load data: ",
      load_error_suffix: ". Do not open the HTML file directly; run `python3 -m http.server 8000` in this folder and visit http://localhost:8000.",
      footer_disclaimer: "Data collected from <a href=\"https://www.epey.com\" target=\"_blank\" rel=\"noopener noreferrer\">epey.com</a> and <a href=\"https://www.akakce.com\" target=\"_blank\" rel=\"noopener noreferrer\">akakce.com</a>. Prices reflect the lowest listings as of <strong id=\"footer-date\">—</strong>; always verify on the store page before purchasing. This site is a non-commercial educational prototype with no official affiliation to those websites.",
      footer_privacy: "Privacy & Data Notice",
      github_aria: "GitHub repository",
      // Slider labels
      sl_ram: "RAM (min)",
      sl_storage: "SSD (min)",
      sl_vram: "GPU VRAM (min)",
      sl_gpuWatt: "GPU power (min)",
      sl_battery: "Battery (min)",
      sl_weight: "Weight (max)",
      sl_screen: "Screen (min)",
      // Detail groups & labels
      dg_cpu: "Processor",
      dg_gpu: "Graphics",
      dg_mem: "Memory & storage",
      dg_screen: "Display",
      dg_body: "Body & other",
      dg_tags: "Tags",
      dl_model: "Model",
      dl_family: "Family",
      dl_tier: "Tier",
      dl_gen: "Generation",
      dl_series: "Series",
      dl_npu: "NPU",
      dl_gpu: "GPU",
      dl_type: "Type",
      dl_vram: "VRAM",
      dl_tdp: "Power (TDP)",
      dl_igpu: "Integrated GPU",
      dl_ram: "RAM",
      dl_ram_type: "RAM type",
      dl_ram_max: "Max RAM",
      dl_ssd: "SSD",
      dl_ssd_type: "SSD type",
      dl_panel: "Panel",
      dl_size: "Size",
      dl_res: "Resolution",
      dl_format: "Format",
      dl_refresh: "Refresh rate",
      dl_bright: "Brightness",
      dl_touch: "Touchscreen",
      dl_matte: "Matte",
      dl_battery: "Battery",
      dl_weight: "Weight",
      dl_thick: "Thickness",
      dl_os: "Operating system",
      dl_purpose: "Use case",
      dl_source: "Source",
      dl_record: "Record ID",
      yes: "Yes",
      no: "No",
      gpu_dedicated_short: "Dedicated",
      gpu_integrated_short: "Integrated",
      spec_screen: "Screen",
      spec_battery_weight: "Battery/Weight",
      // Min items
      min_cpu: "CPU level ≥ ",
      min_gpu_req: "Dedicated GPU required",
      min_gpu_int: "Integrated GPU",
      min_gpu_opt: "Dedicated GPU optional",
      min_vram: "GPU VRAM ≥ ",
      min_panel_suffix: " display",
      min_panel_any: "Panel: any",
      min_battery: "Battery ≥ ",
      min_weight: "Weight ≤ ",
      min_weight_none: "No weight limit",
      min_screen: "Screen ≥ ",
      // Compare rows
      cmp_score: "Course suitability",
      cmp_price: "Price",
      cmp_ram: "RAM",
      cmp_ssd: "SSD",
      cmp_cpu_rank: "CPU level",
      cmp_vram: "GPU VRAM",
      cmp_tdp: "GPU power",
      cmp_gpu_type: "GPU type",
      cmp_battery: "Battery",
      cmp_weight: "Weight",
      cmp_screen: "Screen",
      cmp_refresh: "Refresh rate",
      cmp_bright: "Brightness",
      cmp_cpu: "Processor",
      cmp_gpu: "GPU",
      cmp_panel: "Panel",
      // Tags
      tag_yazilim_ai: "Software / AI",
      tag_veri_bilimi: "Data Science",
      tag_muhendislik_cad: "CAD / Engineering",
      tag_tasarim_medya: "Design / Media",
      tag_ofis_ogrenci: "Office / Study",
      tag_arastirma_hesap: "Research / Compute",
      tag_ai_pc: "AI PC",
      // Privacy page
      priv_h1: "Privacy Notice",
      priv_lead: "This page explains in plain language what data is processed on this site. Only one of the two sections below is active depending on the site's analytics mode.",
      priv_off_tag: "CURRENT STATUS",
      priv_off_h2: "We do not collect any visitor data",
      priv_off_p1: "Your program choice, filters, and sorting are never sent to any server; everything runs locally in your browser. This site uses no cookies, no fingerprinting, and no click tracking.",
      priv_off_p2: "GitHub Pages, which hosts this site, technically processes incoming connections (such as IP addresses) for infrastructure security; this is required for hosting and is not stored or used for analytics by us.",
      priv_off_p3: "Your light/dark theme and language preferences are stored only in your browser (localStorage) and are never sent to us or third parties.",
      priv_off_p4: "Accordingly, no personal data is transmitted to us under data protection laws. We still publish this notice for transparency.",
      priv_prod_h2: "Product data and prices",
      priv_prod_p: "Laptop specifications and prices are collected from epey.com and akakce.com. Prices represent the lowest listings at scrape time and may change; always confirm on the store page before buying. This site has no official affiliation with those platforms.",
      priv_back: "← Back to laptop list",
      priv_footer: "Laptop Guide — educational prototype, non-commercial."
    }
  };

  var DEPT_EN = {
    bilgisayar: {
      name: "Computer / Software / AI Engineering",
      programs: {
        python: "Python / VS Code",
        docker: "Docker + WSL2",
        android: "Android Studio / Emulator",
        llm: "Local AI model (CUDA)"
      }
    },
    muhendislik: {
      name: "Mechanical / Civil / Electrical (CAD-CAE)",
      programs: {
        autocad: "AutoCAD / Revit",
        solidworks: "SolidWorks",
        matlab: "MATLAB / Simulink",
        ansys: "ANSYS / CAE"
      }
    },
    mimarlik: {
      name: "Architecture / Interior Design / Video",
      programs: {
        revit: "Revit / Archicad",
        lumion: "Lumion / Enscape (render)",
        premiere: "Premiere / After Effects"
      }
    },
    tasarim: {
      name: "Graphic / Communication Design",
      programs: {
        adobe: "Photoshop / Illustrator",
        aftereffects: "After Effects",
        figma: "Figma / UI Design"
      }
    },
    veri: {
      name: "Data Science / Statistics",
      programs: {
        pandas: "Python / pandas / Jupyter",
        bigdata: "Big Data / Spark",
        finetune: "Model training (CUDA)"
      }
    },
    ofis: {
      name: "Law / Economics / Business / Medicine / Humanities",
      programs: {
        office: "Office / Google Docs",
        meeting: "Zoom / Teams + many tabs",
        online: "Online courses / LMS"
      }
    }
  };

  function getLang() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === "tr" || saved === "en") return saved;
    } catch (e) {}
    return document.documentElement.lang === "en" ? "en" : "tr";
  }

  function t(key) {
    var lang = getLang();
    return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.tr[key] || key;
  }

  function deptName(dept) {
    if (!dept) return "";
    if (getLang() === "en" && DEPT_EN[dept.id]) return DEPT_EN[dept.id].name;
    return dept.name || "";
  }

  function progName(deptId, prog) {
    if (!prog) return "";
    if (getLang() === "en" && DEPT_EN[deptId] && DEPT_EN[deptId].programs[prog.id]) {
      return DEPT_EN[deptId].programs[prog.id];
    }
    return prog.name || "";
  }

  function applyStatic() {
    var lang = getLang();
    document.documentElement.lang = lang;

    var titleEl = document.querySelector("title[data-i18n]");
    if (titleEl) titleEl.textContent = t(titleEl.dataset.i18n);

    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      if (node.tagName === "TITLE") return;
      node.textContent = t(node.dataset.i18n);
    });

    document.querySelectorAll("[data-i18n-html]").forEach(function (node) {
      var footerDate = document.getElementById("footer-date");
      var savedDate = footerDate ? footerDate.textContent : null;
      node.innerHTML = t(node.dataset.i18nHtml);
      if (savedDate !== null) {
        var newDate = document.getElementById("footer-date");
        if (newDate) newDate.textContent = savedDate;
      }
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.dataset.i18nAria));
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (node) {
      node.setAttribute("placeholder", t(node.dataset.i18nPlaceholder));
    });

    document.querySelectorAll("[data-i18n-title]").forEach(function (node) {
      node.setAttribute("title", t(node.dataset.i18nTitle));
    });

    document.querySelectorAll(".lang-toggle").forEach(function (btn) {
      btn.textContent = lang === "tr" ? "TR / EN" : "EN / TR";
      btn.setAttribute("aria-label", t("lang_aria"));
      btn.setAttribute("aria-pressed", String(lang === "en"));
      btn.title = lang === "tr" ? "Switch to English" : "Türkçeye geç";
    });
  }

  function setLang(lang) {
    var next = lang === "en" ? "en" : "tr";
    try { localStorage.setItem(KEY, next); } catch (e) {}
    applyStatic();
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: next } }));
  }

  window.I18N = {
    getLang: getLang,
    setLang: setLang,
    t: t,
    deptName: deptName,
    progName: progName,
    applyStatic: applyStatic
  };

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".lang-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLang(getLang() === "tr" ? "en" : "tr");
      });
    });
    applyStatic();
  });
})();
