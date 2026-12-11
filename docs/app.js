/* ============================================================
   Laptop Rehberi — filtre motoru ve arayüz mantığı
   Tüm filtreleme/skorlama tarayıcıda yapılır; sunucuya veri gönderilmez.
   ============================================================ */

(function () {
  "use strict";

  const CFG = window.SITE_CONFIG || {};
  const DEPTS = window.DEPARTMENTS || [];
  const $ = (sel) => document.querySelector(sel);

  const nf = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  /* ------------------- Anonim analitik (opsiyonel) ------------------- */
  const analytics = (function () {
    const cfg = CFG.analytics || { mode: "off" };
    const mode = cfg.mode || "off";
    let ready = mode !== "off" && mode !== "goatcounter";
    const gcQueue = [];

    function loadScript(src, attrs) {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      Object.entries(attrs || {}).forEach(([k, v]) => s.setAttribute(k, v));
      s.onload = () => { ready = true; gcQueue.splice(0).forEach((fn) => fn()); };
      document.head.appendChild(s);
    }

    function gcCall(payload) {
      const fn = () => { if (window.goatcounter && typeof window.goatcounter.count === "function") window.goatcounter.count(payload); };
      if (ready) fn(); else gcQueue.push(fn);
    }

    function init() {
      if (mode === "off") return;
      if (mode === "goatcounter") {
        const domain = (cfg.goatcounter && cfg.goatcounter.domain || "").trim();
        if (!domain) return;
        window.goatcounter = window.goatcounter || { no_onload: true };
        loadScript("https://gc.zgo.at/count.js", { "data-goatcounter": "https://" + domain + "/count" });
      } else if (mode === "plausible") {
        const domain = (cfg.plausible && cfg.plausible.domain || "").trim();
        if (!domain) return;
        // Kuyruk: script yüklenmeden önce yapılan çağrılar kaybolmasın.
        window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
        const host = (cfg.plausible.apiHost || "https://plausible.io").replace(/\/$/, "");
        loadScript(host + "/js/script.js", { "data-domain": domain });
      } else if (mode === "custom") {
        ready = Boolean(cfg.custom && cfg.custom.endpoint);
      }
    }

    function postCustom(payload) {
      if (!ready) return;
      try {
        fetch(cfg.custom.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true
        }).catch(function () {});
      } catch (e) { /* sayaç kritik değil, sessizce geç */ }
    }

    return {
      init: init,
      pageView: function () {
        if (mode === "goatcounter") gcCall({ path: window.location.pathname });
        else if (mode === "custom") postCustom({ event: "page_view", ts: Date.now() });
        // plausible kendi script'i sayfa görüntülemeyi otomatik gönderir.
      },
      department: function (id) {
        if (mode === "off" || !id) return;
        if (mode === "goatcounter") gcCall({ path: "bolum:" + id, event: true });
        else if (mode === "plausible") window.plausible("bolum_secildi", { props: { department: id } });
        else if (mode === "custom") postCustom({ event: "department_selected", department: id, ts: Date.now() });
      }
    };
  })();

  /* ------------------- Durum ------------------- */
  const state = {
    catalog: [],
    images: {},
    compare: [],
    deptId: "",
    programs: new Set(),
    priceLo: 20000,
    priceHi: 650000,
    priceMin: 20000,
    priceMax: 650000,
    brands: new Set(),
    cpuFamilies: new Set(),
    cpuModels: new Set(),
    gpuModels: new Set(),
    ram: 0,
    storage: 0,
    gpu: "any",
    gpuWatt: 0,
    vram: 0,
    panel: "any",
    battery: 0,
    weight: 5,          // 5 kg = sınır yok (veride 1000 kg gibi hatalı kayıtlar var)
    screen: 0,
    sliders: {},
    showNear: true,
    sort: "score"
  };

  const dom = {};
  let priceBoundsReady = false;

  /* ------------------- Skor yardımcıları ------------------- */
  function cpuRank(l) {
    const tier = (l.cpu && l.cpu.tier) || "";
    const m = tier.match(/(\d+)/);
    let rank = m ? Number(m[1]) : 0;
    if (!rank) {
      const raw = (l.cpu && l.cpu.raw) || (l.name || "");
      const m2 = raw.match(/(?:Core\s*)?i([3579])-/i) || raw.match(/Ryzen\s*([3579])/i)
        || raw.match(/(?:Core|Ryzen)\s*([3579])/i);
      rank = m2 ? Number(m2[1]) : 3;
      if (/i[3579]-(13|14)\d{3}/i.test(raw) || /Ryzen\s*[57]\s*[78]\d{3}/i.test(raw)) rank += 1;
    }
    const family = (l.cpu && l.cpu.family) || "";
    if (/Ultra|Ryzen AI/i.test(family)) rank += 1;
    rank += Math.min(num(l.cpu && l.cpu.gen, 0), 3) * 0.5;
    return rank;
  }

  function gpuScore(l) {
    const type = (l.gpu && l.gpu.type) || "";
    const vram = num(l.gpu && l.gpu.vram_gb, 0);
    if (type === "harici") {
      if (vram >= 12) return 1;
      if (vram >= 8) return 0.92;
      if (vram >= 6) return 0.82;
      if (vram >= 4) return 0.7;
      return 0.6;
    }
    return 0.5;
  }

  function panelScore(l) {
    if (l.panel === "OLED") return 1;
    if (l.panel === "MiniLED") return 0.95;
    if (l.panel === "IPS") return 0.8;
    return 0.4;
  }

  function portabilityScore(l, rec) {
    const battery = clamp(num(l.battery_wh, 0) / (rec.battery_wh || 55), 0, 1);
    const limit = rec.weight_kg_max || 2;
    const weight = l.weight_kg == null ? 0.5 : clamp((limit + 0.5 - num(l.weight_kg, limit)) / 1.5, 0, 1);
    return (battery + weight) / 2;
  }

  function scoreFor(l, eff) {
    const w = (eff && eff.dept && eff.dept.weights) || { ram: 0.3, gpu: 0.2, cpu: 0.2, panel: 0.1, portability: 0.2 };
    const rec = (eff && eff.dept && eff.dept.recommended) || {};
    const parts = {
      ram: clamp(num(l.ram_gb) / (rec.ram_gb || 32), 0, 1),
      gpu: gpuScore(l),
      cpu: clamp(cpuRank(l) / (rec.cpu_rank || 7), 0, 1),
      panel: panelScore(l),
      portability: portabilityScore(l, rec)
    };
    let sum = 0, wsum = 0;
    Object.keys(parts).forEach(function (k) {
      const wt = Math.max(0, num(w[k], 0));
      sum += parts[k] * wt;
      wsum += wt;
    });
    return Math.round(100 * (wsum ? sum / wsum : 0.5));
  }

  function effectiveMinimums() {
    const dept = DEPTS.find(function (d) { return d.id === state.deptId; });
    if (!dept) return null;
    const min = Object.assign({}, dept.minimums || {});
    state.programs.forEach(function (id) {
      const p = (dept.programs || []).find(function (x) { return x.id === id; });
      if (!p || !p.min) return;
      Object.entries(p.min).forEach(function (entry) {
        const key = entry[0], value = entry[1];
        if (key === "gpu_type") {
          if (value === "dedicated") min.gpu_type = "dedicated";
        } else if (key === "panel") {
          if (value !== "any") min.panel = value;
        } else if (key === "weight_kg_max") {
          // Ağırlıkta küçük değer daha sıkıdır: min alınır.
          min[key] = min[key] == null ? value : Math.min(num(min[key], value), num(value, value));
        } else if (typeof value === "number") {
          min[key] = Math.max(num(min[key], 0), value);
        } else {
          min[key] = value;
        }
      });
    });
    return { dept: dept, min: min };
  }

  /* ------------------- Filtreleme ------------------- */
  function evaluate(l, eff) {
    const reasons = [];

    if (eff) {
      const m = eff.min;
      if (num(l.ram_gb) < num(m.ram_gb)) reasons.push("RAM ≥ " + m.ram_gb + " GB");
      if (num(l.storage_gb) < num(m.storage_gb)) reasons.push("SSD ≥ " + (m.storage_gb >= 1024 ? nf1.format(m.storage_gb / 1024) + " TB" : m.storage_gb + " GB"));
      if (cpuRank(l) < num(m.cpu_rank)) reasons.push("İşlemci seviyesi ≥ " + m.cpu_rank);
      const gtype = (l.gpu && l.gpu.type) || "";
      if (m.gpu_type === "dedicated" && gtype !== "harici") reasons.push("Harici GPU");
      if (m.gpu_type === "integrated" && gtype !== "dahili") reasons.push("Dahili GPU");
      if (num(l.gpu && l.gpu.vram_gb) < num(m.gpu_vram_gb)) reasons.push("GPU belleği ≥ " + m.gpu_vram_gb + " GB");
      if (m.panel && m.panel !== "any" && l.panel !== m.panel) reasons.push(m.panel + " ekran");
      if (num(l.battery_wh) < num(m.battery_wh)) reasons.push("Batarya ≥ " + m.battery_wh + " Wh");
      if (m.weight_kg_max != null && l.weight_kg != null && num(l.weight_kg) > num(m.weight_kg_max)) reasons.push("Ağırlık ≤ " + nf1.format(m.weight_kg_max) + " kg");
      if (m.screen_in != null && num(l.screen_in) < num(m.screen_in)) reasons.push("Ekran ≥ " + m.screen_in + '"');
    }

    // Kullanıcı filtreleri (Katman A) her zaman kesin: "yakın kaçan" değil.
    const price = num(l.price_try);
    if (price < state.priceMin || price > state.priceMax) return { ok: false, near: false, reasons: reasons };
    if (state.brands.size && !state.brands.has(l.brand)) return { ok: false, near: false, reasons: reasons };
    if (state.ram && num(l.ram_gb) < state.ram) return { ok: false, near: false, reasons: reasons };
    if (state.storage && num(l.storage_gb) < state.storage) return { ok: false, near: false, reasons: reasons };
    if (state.cpuFamilies.size && !state.cpuFamilies.has((l.cpu && l.cpu.family) || "")) return { ok: false, near: false, reasons: reasons };
    if (state.cpuModels.size && !state.cpuModels.has((l.cpu && l.cpu.series) || "")) return { ok: false, near: false, reasons: reasons };
    const gtype = (l.gpu && l.gpu.type) || "";
    if (state.gpu === "dedicated" && gtype !== "harici") return { ok: false, near: false, reasons: reasons };
    if (state.gpu === "integrated" && gtype !== "dahili") return { ok: false, near: false, reasons: reasons };
    if (state.gpuModels.size && !state.gpuModels.has((l.gpu && l.gpu.model) || "")) return { ok: false, near: false, reasons: reasons };
    if (state.gpuWatt && num(l.gpu && l.gpu.tdp_w) < state.gpuWatt) return { ok: false, near: false, reasons: reasons };
    if (state.vram && num(l.gpu && l.gpu.vram_gb) < state.vram) return { ok: false, near: false, reasons: reasons };
    if (state.panel !== "any" && l.panel !== state.panel) return { ok: false, near: false, reasons: reasons };
    if (state.battery && num(l.battery_wh) < state.battery) return { ok: false, near: false, reasons: reasons };
    if (state.weight && state.weight < 5 && l.weight_kg != null && num(l.weight_kg) > state.weight) return { ok: false, near: false, reasons: reasons };
    if (state.screen && num(l.screen_in) < state.screen) return { ok: false, near: false, reasons: reasons };

    const ok = reasons.length === 0;
    const near = !ok && reasons.length === 1 && state.showNear;
    return { ok: ok, near: near, reasons: reasons };
  }

  /* ------------------- Arayüz kurulumu ------------------- */
  function setupPriceBounds() {
    const prices = state.catalog.map(function (l) { return num(l.price_try, NaN); }).filter(Number.isFinite);
    if (!prices.length) return;
    state.priceLo = Math.floor(Math.min.apply(null, prices) / 5000) * 5000;
    // Öğrenci bütçesi: slider üst sınırı 300.000 TL ile sınırlı.
    state.priceHi = 300000;
    state.priceMin = state.priceLo;
    state.priceMax = state.priceHi;
    [dom.priceMin, dom.priceMax].forEach(function (input) {
      input.min = String(state.priceLo);
      input.max = String(state.priceHi);
      input.step = "5000";
    });
    dom.priceMin.value = String(state.priceLo);
    dom.priceMax.value = String(state.priceHi);
    priceBoundsReady = true;
    updatePriceLabels();
    buildPricePresets();
  }

  function markPreset(clicked) {
    Array.from(dom.pricePresets.children).forEach(function (b) { b.setAttribute("aria-pressed", String(b === clicked)); });
  }

  function updatePriceLabels() {
    dom.priceMinLabel.textContent = nf.format(state.priceMin) + " TL";
    dom.priceMaxLabel.textContent = nf.format(state.priceMax) + " TL";
    const span = Math.max(state.priceHi - state.priceLo, 1);
    const lo = clamp((state.priceMin - state.priceLo) / span * 100, 0, 100);
    const hi = clamp((state.priceMax - state.priceLo) / span * 100, 0, 100);
    dom.rangeFill.style.left = lo + "%";
    dom.rangeFill.style.width = Math.max(hi - lo, 0) + "%";
  }

  function buildPricePresets() {
    const ranges = [
      [20000, 40000, "20–40 bin"],
      [40000, 70000, "40–70 bin"],
      [70000, 100000, "70–100 bin"],
      [100000, 150000, "100–150 bin"],
      [150000, 300000, "150–300 bin"],
      [state.priceLo, state.priceHi, "Tümü"]
    ];
    ranges.forEach(function (r) {
      if (r[1] < state.priceLo || r[0] > state.priceHi) return;
      const b = el("button", "chip chip-price", r[2]);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        state.priceMin = Math.max(state.priceLo, r[0]);
        state.priceMax = Math.min(state.priceHi, r[1]);
        dom.priceMin.value = String(state.priceMin);
        dom.priceMax.value = String(state.priceMax);
        markPreset(b);
        updatePriceLabels();
        render();
      });
      dom.pricePresets.appendChild(b);
    });
  }

  function buildDepartments() {
    DEPTS.forEach(function (d) {
      const opt = el("option", null, d.name);
      opt.value = d.id;
      dom.department.appendChild(opt);
    });
    state.deptId = DEPTS.length ? DEPTS[0].id : "";
    dom.department.value = state.deptId;
    buildPrograms();
  }

  function buildPrograms() {
    dom.programList.textContent = "";
    state.programs.clear();
    const dept = DEPTS.find(function (d) { return d.id === state.deptId; });
    if (!dept) {
      dom.programList.appendChild(el("p", "hint", "Önce bir bölüm seç."));
      return;
    }
    (dept.programs || []).forEach(function (p) {
      const b = el("button", "chip", p.name);
      b.type = "button";
      b.dataset.id = p.id;
      b.setAttribute("aria-pressed", "false");
      if (p.min) b.title = "Seçilirse asgari şartlar yükselir";
      dom.programList.appendChild(b);
    });
  }

  function buildBrands() {
    const counts = {};
    state.catalog.forEach(function (l) { if (l.brand) counts[l.brand] = (counts[l.brand] || 0) + 1; });
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b, "tr"); }).forEach(function (brand) {
      const label = el("label", "check-item");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = brand;
      label.appendChild(box);
      label.appendChild(el("span", null, brand + " (" + counts[brand] + ")"));
      dom.brandFilters.appendChild(label);
    });
  }

  function buildCpuFamilyChips() {
    const counts = {};
    state.catalog.forEach(function (l) {
      const f = (l.cpu && l.cpu.family) || "Diğer";
      counts[f] = (counts[f] || 0) + 1;
    });
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b, "tr"); }).forEach(function (family) {
      const b = el("button", "chip", family + " (" + counts[family] + ")");
      b.type = "button";
      b.dataset.value = family;
      b.setAttribute("aria-pressed", "false");
      dom.cpuFamilyList.appendChild(b);
    });
  }

  function buildCheckOptions(container, options, searchInput, countEl) {
    options.forEach(function (o) {
      const label = el("label", "check-item");
      label.dataset.search = o.label.toLocaleLowerCase("tr");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = o.value;
      label.appendChild(box);
      label.appendChild(el("span", null, o.label));
      container.appendChild(label);
    });
    if (countEl) countEl.textContent = options.length + " seçenek";
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        const q = searchInput.value.trim().toLocaleLowerCase("tr");
        Array.from(container.children).forEach(function (label) {
          label.hidden = Boolean(q) && !label.dataset.search.includes(q);
        });
      });
    }
  }

  function buildModelLists() {
    const cpuMap = new Map();
    const gpuMap = new Map();
    state.catalog.forEach(function (l) {
      const cpu = l.cpu || {};
      if (cpu.series) {
        const label = cpu.gen_label ? cpu.series + " · " + cpu.gen_label : cpu.series;
        cpuMap.set(cpu.series, label);
      }
      const gpu = l.gpu || {};
      if (gpu.model) gpuMap.set(gpu.model, gpu.model + (gpu.tdp_w ? " · " + gpu.tdp_w + " W" : ""));
    });
    const cpuOptions = Array.from(cpuMap).sort(function (a, b) { return a[0].localeCompare(b[0], "tr"); })
      .map(function (x) { return { value: x[0], label: x[1] }; });
    const gpuOptions = Array.from(gpuMap).sort(function (a, b) { return a[0].localeCompare(b[0], "tr"); })
      .map(function (x) { return { value: x[0], label: x[1] }; });
    buildCheckOptions(dom.cpuModelList, cpuOptions, dom.cpuModelSearch, dom.cpuModelCount);
    buildCheckOptions(dom.gpuModelList, gpuOptions, dom.gpuModelSearch, dom.gpuModelCount);
  }

  const SLIDER_CONFIGS = [
    { key: "ram", label: "RAM (en az)", min: 0, max: 96, step: 4,
      fmt: function (v) { return v ? v + " GB" : "Farketmez"; } },
    { key: "storage", label: "SSD (en az)", min: 0, max: 8192, step: 256,
      fmt: function (v) { return v >= 1024 ? nf1.format(v / 1024) + " TB" : (v ? v + " GB" : "Farketmez"); } },
    { key: "vram", label: "GPU belleği (en az)", min: 0, max: 24, step: 2,
      fmt: function (v) { return v ? v + " GB" : "Farketmez"; } },
    { key: "gpuWatt", label: "GPU gücü (en az)", min: 0, max: 180, step: 5,
      fmt: function (v) { return v ? v + " W" : "Farketmez"; } },
    { key: "battery", label: "Batarya (en az)", min: 0, max: 100, step: 5,
      fmt: function (v) { return v ? v + " Wh" : "Farketmez"; } },
    { key: "weight", label: "Ağırlık (en fazla)", min: 1, max: 5, step: 0.1,
      fmt: function (v) { return v >= 5 ? "Farketmez" : "≤ " + nf1.format(v) + " kg"; } },
    { key: "screen", label: "Ekran (en az)", min: 0, max: 18, step: 0.5,
      fmt: function (v) { return v ? nf1.format(v) + '"' : "Farketmez"; } }
  ];

  function buildSliders() {
    SLIDER_CONFIGS.forEach(function (cfg) {
      const wrap = el("div", "slider-field");
      const head = el("div", "slider-head");
      head.appendChild(el("label", null, cfg.label));
      const value = el("span", "slider-value", cfg.fmt(state[cfg.key]));
      head.appendChild(value);
      wrap.appendChild(head);
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(cfg.min);
      input.max = String(cfg.max);
      input.step = String(cfg.step);
      input.value = String(state[cfg.key]);
      input.setAttribute("aria-label", cfg.label);
      input.addEventListener("input", function () {
        state[cfg.key] = Number(input.value);
        value.textContent = cfg.fmt(state[cfg.key]);
        render();
      });
      wrap.appendChild(input);
      dom.sliderFilters.appendChild(wrap);
      state.sliders[cfg.key] = input;
      dom.sliderValues[cfg.key] = value;
    });
  }

  function renderMinSummary(eff) {
    dom.minSummary.textContent = "";
    if (!eff) {
      dom.minSummary.appendChild(el("p", "hint", "Bölüm seçilmedi; sadece kendi filtrelerin uygulanıyor."));
      return;
    }
    dom.minSummary.appendChild(el("span", "min-title", "Bölümün asgari şartları"));
    const m = eff.min;
    const items = [
      "RAM ≥ " + m.ram_gb + " GB",
      "SSD ≥ " + (m.storage_gb >= 1024 ? nf1.format(m.storage_gb / 1024) + " TB" : m.storage_gb + " GB"),
      "İşlemci seviyesi ≥ " + m.cpu_rank,
      (m.gpu_type === "dedicated" ? "Harici GPU şart" : (m.gpu_type === "integrated" ? "Dahili GPU" : "Harici GPU şart değil")),
      m.gpu_vram_gb ? "GPU belleği ≥ " + m.gpu_vram_gb + " GB" : null,
      m.panel && m.panel !== "any" ? m.panel + " ekran" : "Panel: farketmez",
      "Batarya ≥ " + m.battery_wh + " Wh",
      m.weight_kg_max != null ? "Ağırlık ≤ " + nf1.format(m.weight_kg_max) + " kg" : "Ağırlık sınırı yok",
      m.screen_in != null ? 'Ekran ≥ ' + m.screen_in + '"' : null
    ];
    items.filter(Boolean).forEach(function (t) { dom.minSummary.appendChild(el("div", "min-item", t)); });
    dom.minSummary.appendChild(el("p", "hint", "Bunlar aşağı indirilemez. Program seçerek veya başka bölüme geçerek değiştirebilirsin."));
  }

  /* ------------------- Kartlar ------------------- */
  const TAG_LABELS = {
    yazilim_ai: "Yazılım / AI",
    veri_bilimi: "Veri Bilimi",
    muhendislik_cad: "CAD / Mühendislik",
    tasarim_medya: "Tasarım / Medya",
    ofis_ogrenci: "Ofis / Öğrenci",
    arastirma_hesap: "Araştırma / Hesaplama",
    ai_pc: "AI PC"
  };

  function gbText(gb) {
    const n = num(gb, 0);
    return n >= 1024 ? nf1.format(n / 1024) + " TB" : nf.format(n) + " GB";
  }

  function spec(label, value, title) {
    const d = el("div");
    d.appendChild(el("b", null, label + ": "));
    const s = el("span", null, value || "—");
    if (title) s.title = String(title);
    d.appendChild(s);
    d.title = title || "";
    return d;
  }

  function buildThumb(l) {
    const wrap = el("div", "card-thumb");
    const rel = state.images[l.id];
    const initial = el("span", "thumb-initial", (l.brand || "?").trim().charAt(0).toUpperCase());
    if (rel) {
      const img = document.createElement("img");
      img.src = rel;
      img.alt = l.name || "";
      img.loading = "lazy";
      img.decoding = "async";
      initial.style.display = "none";
      img.addEventListener("error", function () {
        img.style.display = "none";
        initial.style.display = "";
      });
      wrap.appendChild(img);
      wrap.appendChild(initial);
    } else {
      wrap.appendChild(initial);
    }
    return wrap;
  }

  function detailValue(v) {
    return (v === null || v === undefined || v === "") ? "—" : String(v);
  }

  function detailRow(label, value) {
    const row = el("div", "detail-row");
    row.appendChild(el("span", "detail-label", label));
    row.appendChild(el("span", "detail-value", value));
    return row;
  }

  function detailGroup(title, rows) {
    const group = el("div", "detail-group");
    group.appendChild(el("h4", null, title));
    rows.forEach(function (r) { group.appendChild(detailRow(r[0], r[1])); });
    return group;
  }

  function buildDetails(l) {
    const box = el("div", "card-details");
    box.hidden = true;
    const cpu = l.cpu || {};
    const gpu = l.gpu || {};

    box.appendChild(detailGroup("İşlemci", [
      ["Model", detailValue(cpu.raw)],
      ["Aile", detailValue(cpu.family)],
      ["Segment", detailValue(cpu.tier)],
      ["Nesil", detailValue(cpu.gen_label)],
      ["Seri", detailValue(cpu.series)],
      ["NPU", cpu.npu_tops ? cpu.npu_tops + " TOPS" : "—"]
    ]));
    const igpuRow = l.igpu && l.igpu !== gpu.model ? ["Dahili GPU", l.igpu] : null;
    box.appendChild(detailGroup("Grafik", [
      ["GPU", detailValue(gpu.model || l.igpu)],
      ["Tür", gpu.type === "harici" ? "Harici" : (gpu.type === "dahili" ? "Dahili" : detailValue(gpu.type))],
      ["Bellek", gpu.vram_gb ? gpu.vram_gb + " GB" : "—"],
      ["Güç (TDP)", gpu.tdp_w ? gpu.tdp_w + " W" : "—"]
    ].concat(igpuRow ? [igpuRow] : [])));
    box.appendChild(detailGroup("Bellek ve depolama", [
      ["RAM", l.ram_gb ? l.ram_gb + " GB" : "—"],
      ["RAM türü", detailValue(l.ram_type)],
      ["En fazla RAM", l.ram_max_gb ? nf1.format(l.ram_max_gb) + " GB" : "—"],
      ["SSD", gbText(l.storage_gb)],
      ["SSD türü", detailValue(l.storage_type)]
    ]));
    box.appendChild(detailGroup("Ekran", [
      ["Panel", detailValue(l.panel)],
      ["Boyut", l.screen_in ? nf1.format(l.screen_in) + '"' : "—"],
      ["Çözünürlük", detailValue(l.resolution)],
      ["Format", detailValue(l.res_format)],
      ["Yenileme", l.refresh_hz ? nf1.format(l.refresh_hz) + " Hz" : "—"],
      ["Parlaklık", l.brightness_nit ? l.brightness_nit + " nit" : "—"],
      ["Dokunmatik", l.touch ? "Evet" : "Hayır"],
      ["Mat", l.matte ? "Evet" : "Hayır"]
    ]));
    box.appendChild(detailGroup("Gövde ve diğer", [
      ["Batarya", l.battery_wh ? nf1.format(l.battery_wh) + " Wh" : "—"],
      ["Ağırlık", l.weight_kg != null ? nf1.format(l.weight_kg) + " kg" : "—"],
      ["Kalınlık", l.thickness_mm ? nf1.format(l.thickness_mm) + " mm" : "—"],
      ["İşletim sistemi", detailValue(l.os)],
      ["Kullanım amacı", detailValue(l.purpose)],
      ["Kaynak", l.source === "epey" ? "epey.com" : "akakçe.com"],
      ["Kayıt", detailValue(l.id)]
    ]));
    if ((l.tags || []).length) {
      const group = el("div", "detail-group");
      group.appendChild(el("h4", null, "Etiketler"));
      const tags = el("div", "detail-tags");
      l.tags.forEach(function (t) {
        if (TAG_LABELS[t]) tags.appendChild(el("span", "badge", TAG_LABELS[t]));
      });
      group.appendChild(tags);
      box.appendChild(group);
    }
    return box;
  }

  function buildCard(l, result, score) {
    const card = el("article", "card" + (result.near ? " near" : ""));

    // Sol: ürün görseli + model adı ve rozetler
    const main = el("div", "card-main");
    main.appendChild(buildThumb(l));
    const info = el("div", "card-info");
    const badges = el("div", "badge-row");
    badges.appendChild(el("span", "badge brand", l.brand || "—"));
    badges.appendChild(el("span", "badge source", l.source === "epey" ? "epey" : "akakçe"));
    (l.tags || []).slice(0, 2).forEach(function (t) {
      if (TAG_LABELS[t]) badges.appendChild(el("span", "badge", TAG_LABELS[t]));
    });
    info.appendChild(badges);

    const h = el("h3", null, l.name || "İsimsiz model");
    h.title = l.name || "";
    info.appendChild(h);

    if (result.near) info.appendChild(el("div", "near-note", "Eksik: " + result.reasons.join(", ")));
    main.appendChild(info);
    card.appendChild(main);

    // Orta: özellikler
    const specs = el("div", "card-specs");
    const grid = el("div", "spec-grid");
    const cpu = (l.cpu && l.cpu.raw) || "—";
    grid.appendChild(spec("CPU", cpu, cpu));
    grid.appendChild(spec("RAM", num(l.ram_gb) + " GB" + (l.ram_type ? " " + l.ram_type : "")));
    grid.appendChild(spec("SSD", gbText(l.storage_gb)));
    const gpu = (l.gpu && l.gpu.model) || l.igpu || "—";
    const gpuText = gpu + (l.gpu && l.gpu.tdp_w ? " · " + l.gpu.tdp_w + " W" : "");
    grid.appendChild(spec("GPU", gpuText, gpuText));
    grid.appendChild(spec("Ekran", (num(l.screen_in) ? nf1.format(l.screen_in) + '"' : "—") + (l.panel ? " " + l.panel : "")));
    grid.appendChild(spec("Pil/Ağırlık", num(l.battery_wh) + " Wh · " + (l.weight_kg != null ? nf1.format(l.weight_kg) + " kg" : "—")));
    specs.appendChild(grid);
    card.appendChild(specs);

    // Sağ: skor, fiyat, mağaza bağlantısı
    const side = el("div", "card-side");
    side.appendChild(el("span", "score-label", "Derslere uygunluk"));
    const scoreRow = el("div", "score-row");
    const track = el("div", "score-track");
    const fill = el("div", "score-fill");
    fill.style.width = clamp(score, 0, 100) + "%";
    track.appendChild(fill);
    scoreRow.appendChild(track);
    scoreRow.appendChild(el("span", "score-value", score + "/100"));
    side.appendChild(scoreRow);

    const bottom = el("div", "card-bottom");
    const price = el("div", "price", nf.format(num(l.price_try)));
    price.appendChild(el("small", null, "TL"));
    bottom.appendChild(price);
    if (l.url && /^https?:\/\//i.test(l.url)) {
      const link = el("a", "store-link", "Mağazada gör ↗");
      link.href = l.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      bottom.appendChild(link);
    }
    side.appendChild(bottom);

    const expand = el("button", "expand-btn", "Tüm özellikler ▾");
    expand.type = "button";
    expand.setAttribute("aria-expanded", "false");
    const details = buildDetails(l);
    expand.addEventListener("click", function () {
      const wasOpen = !details.hidden;
      details.hidden = wasOpen;
      expand.setAttribute("aria-expanded", String(!wasOpen));
      expand.textContent = wasOpen ? "Tüm özellikler ▾" : "Detayları gizle ▴";
    });
    side.appendChild(expand);

    const compare = el("button", "compare-btn", state.compare.some(function (x) { return x.id === l.id; }) ? "✓ Ekli" : "+ Karşılaştır");
    compare.type = "button";
    compare.dataset.compareId = l.id;
    compare.setAttribute("aria-pressed", String(state.compare.some(function (x) { return x.id === l.id; })));
    compare.addEventListener("click", function () { toggleCompare(l); });
    side.appendChild(compare);
    card.appendChild(side);
    card.appendChild(details);
    return card;
  }

  /* ------------------- Karşılaştırma ------------------- */
  const CMP_ROWS = [
    { label: "Fiyat", get: function (l) { return num(l.price_try); }, fmt: function (v) { return nf.format(v) + " TL"; }, better: "low" },
    { label: "RAM", get: function (l) { return num(l.ram_gb); }, fmt: function (v) { return v + " GB"; }, better: "high" },
    { label: "SSD", get: function (l) { return num(l.storage_gb); }, fmt: function (v) { return gbText(v); }, better: "high" },
    { label: "İşlemci seviyesi", get: cpuRank, fmt: function (v) { return nf1.format(v); }, better: "high" },
    { label: "GPU belleği", get: function (l) { return num(l.gpu && l.gpu.vram_gb); }, fmt: function (v) { return v ? v + " GB" : "—"; }, better: "high" },
    { label: "GPU gücü", get: function (l) { return num(l.gpu && l.gpu.tdp_w); }, fmt: function (v) { return v ? v + " W" : "—"; }, better: "high" },
    { label: "Batarya", get: function (l) { return num(l.battery_wh); }, fmt: function (v) { return v ? nf1.format(v) + " Wh" : "—"; }, better: "high" },
    { label: "Ağırlık", get: function (l) { return l.weight_kg != null ? num(l.weight_kg) : null; }, fmt: function (v) { return v ? nf1.format(v) + " kg" : "—"; }, better: "low" },
    { label: "Ekran", get: function (l) { return num(l.screen_in); }, fmt: function (v) { return v ? nf1.format(v) + '"' : "—"; }, better: "high" },
    { label: "Yenileme", get: function (l) { return num(l.refresh_hz); }, fmt: function (v) { return v ? nf1.format(v) + " Hz" : "—"; }, better: "high" },
    { label: "Parlaklık", get: function (l) { return num(l.brightness_nit); }, fmt: function (v) { return v ? v + " nit" : "—"; }, better: "high" },
    { label: "İşlemci", get: function (l) { return (l.cpu && l.cpu.raw) || "—"; }, fmt: function (v) { return v; }, better: null },
    { label: "GPU", get: function (l) { return (l.gpu && l.gpu.model) || "—"; }, fmt: function (v) { return v; }, better: null },
    { label: "Panel", get: function (l) { return l.panel || "—"; }, fmt: function (v) { return v; }, better: null }
  ];

  function updateCompareBar() {
    dom.compareBar.hidden = state.compare.length === 0;
    dom.compareCount.textContent = state.compare.length + " / 2";
    dom.compareNames.textContent = "";
    state.compare.forEach(function (l) {
      dom.compareNames.appendChild(el("span", "compare-name", (l.brand || "") + " " + (l.series || l.name || "")));
    });
    dom.compareOpen.disabled = state.compare.length !== 2;
    Array.from(dom.cards.querySelectorAll("[data-compare-id]")).forEach(function (btn) {
      const on = state.compare.some(function (x) { return x.id === btn.dataset.compareId; });
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "✓ Ekli" : "+ Karşılaştır";
    });
  }

  function toggleCompare(l) {
    const idx = state.compare.findIndex(function (x) { return x.id === l.id; });
    if (idx >= 0) state.compare.splice(idx, 1);
    else {
      if (state.compare.length >= 2) { toast("En fazla 2 laptop karşılaştırabilirsin."); return; }
      state.compare.push(l);
    }
    updateCompareBar();
  }

  function buildCompareTable() {
    const a = state.compare[0], b = state.compare[1];
    dom.cmpTable.textContent = "";
    const table = el("table", "cmp-table");
    const head = el("tr");
    head.appendChild(el("th", null, "Özellik"));
    [a, b].forEach(function (l) {
      const th = el("th", null, (l.brand || "") + " " + (l.name || ""));
      th.title = l.name || "";
      head.appendChild(th);
    });
    const thead = el("thead"); thead.appendChild(head); table.appendChild(thead);
    const tbody = el("tbody");
    CMP_ROWS.forEach(function (row) {
      const va = row.get(a), vb = row.get(b);
      const tr = el("tr");
      tr.appendChild(el("td", "cmp-label", row.label));
      let clsA = "", clsB = "";
      if (row.better && va != null && vb != null && va !== vb) {
        const aWins = row.better === "low" ? va < vb : va > vb;
        clsA = aWins ? "cmp-better" : "cmp-worse";
        clsB = aWins ? "cmp-worse" : "cmp-better";
      }
      [[va, clsA], [vb, clsB]].forEach(function (pair) {
        const v = pair[0];
        tr.appendChild(el("td", "cmp-value " + pair[1], (v === null || v === undefined || v === "") ? "—" : row.fmt(v)));
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    dom.cmpTable.appendChild(table);
    dom.cmpHint.textContent = "Yeşil = bu özellikte üstün, kırmızı = geride, renksiz = eşit veya karşılaştırılamıyor. Fiyat ve ağırlıkta düşük değer iyidir.";
  }

  function openCompare() {
    if (state.compare.length !== 2) return;
    buildCompareTable();
    dom.cmpBackdrop.hidden = false;
    dom.cmpModal.hidden = false;
    document.body.classList.add("modal-open");
  }
  function closeCompare() {
    dom.cmpBackdrop.hidden = true;
    dom.cmpModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  /* ------------------- Ana render ------------------- */
  function render() {
    const eff = effectiveMinimums();
    renderMinSummary(eff);
    updatePriceLabels();

    const scored = [];
    let exact = 0, near = 0;
    state.catalog.forEach(function (l) {
      const res = evaluate(l, eff);
      if (!res.ok && !res.near) return;
      if (res.ok) exact++; else near++;
      const score = scoreFor(l, eff);
      scored.push({ laptop: l, result: res, score: score, value: score / Math.max(num(l.price_try, 1), 1) * 100000 });
    });

    scored.sort(function (a, b) {
      if (state.sort === "price-asc") return num(a.laptop.price_try) - num(b.laptop.price_try) || b.score - a.score;
      if (state.sort === "price-desc") return num(b.laptop.price_try) - num(a.laptop.price_try) || b.score - a.score;
      if (state.sort === "value") return b.value - a.value || b.score - a.score;
      return (b.score - a.score) || (num(a.laptop.price_try) - num(b.laptop.price_try));
    });

    // Yakın kaçanlar her zaman tam uygunların altında gösterilir.
    const full = scored.filter(function (x) { return x.result.ok; });
    const close = scored.filter(function (x) { return x.result.near; });
    const ordered = full.concat(close);

    dom.cards.textContent = "";
    ordered.slice(0, 120).forEach(function (x) {
      dom.cards.appendChild(buildCard(x.laptop, x.result, x.score));
    });

    const more = ordered.length > 120 ? " (ilk 120'si gösteriliyor)" : "";
    dom.summary.textContent = ordered.length
      ? nf.format(ordered.length) + " laptop" + more + " · " + nf.format(exact) + " tam uygun · " + nf.format(near) + " yakın kaçan"
      : "Filtrelere uyan laptop yok";
    dom.empty.hidden = ordered.length !== 0;
    dom.cards.hidden = ordered.length === 0;
    updateActiveCount();
    updateCompareBar();
  }

  function updateActiveCount() {
    let n = 0;
    if (priceBoundsReady && (state.priceMin !== state.priceLo || state.priceMax !== state.priceHi)) n++;
    [state.brands, state.cpuFamilies, state.cpuModels, state.gpuModels].forEach(function (s) { if (s.size) n++; });
    ["ram", "storage", "vram", "gpuWatt", "battery", "screen"].forEach(function (k) { if (state[k]) n++; });
    if (state.weight < 5) n++;
    if (state.gpu !== "any") n++;
    if (state.panel !== "any") n++;
    dom.activeCount.textContent = String(n);
  }

  /* ------------------- Olaylar ------------------- */
  function bind() {
    dom.department.addEventListener("change", function () {
      state.deptId = dom.department.value;
      buildPrograms();
      analytics.department(state.deptId);
      render();
    });

    dom.programList.addEventListener("click", function (ev) {
      const btn = ev.target.closest("button.chip");
      if (!btn) return;
      const id = btn.dataset.id;
      if (state.programs.has(id)) state.programs.delete(id); else state.programs.add(id);
      btn.setAttribute("aria-pressed", String(state.programs.has(id)));
      render();
    });

    dom.priceMin.addEventListener("input", function () {
      state.priceMin = Math.min(num(dom.priceMin.value, state.priceLo), state.priceMax);
      dom.priceMin.value = String(state.priceMin);
      markPreset(null);
      render();
    });
    dom.priceMax.addEventListener("input", function () {
      state.priceMax = Math.max(num(dom.priceMax.value, state.priceHi), state.priceMin);
      dom.priceMax.value = String(state.priceMax);
      markPreset(null);
      render();
    });

    [[dom.gpu, "gpu"], [dom.panel, "panel"], [dom.sort, "sort"]].forEach(function (item) {
      item[0].addEventListener("change", function () { state[item[1]] = item[0].value; render(); });
    });

    dom.cpuFamilyList.addEventListener("click", function (ev) {
      const btn = ev.target.closest("button.chip");
      if (!btn) return;
      const value = btn.dataset.value;
      if (state.cpuFamilies.has(value)) state.cpuFamilies.delete(value); else state.cpuFamilies.add(value);
      btn.setAttribute("aria-pressed", String(state.cpuFamilies.has(value)));
      render();
    });

    [[dom.cpuModelList, state.cpuModels], [dom.gpuModelList, state.gpuModels]].forEach(function (pair) {
      pair[0].addEventListener("change", function (ev) {
        const box = ev.target;
        if (box.type !== "checkbox") return;
        if (box.checked) pair[1].add(box.value); else pair[1].delete(box.value);
        render();
      });
    });

    dom.brandFilters.addEventListener("change", function (ev) {
      const box = ev.target;
      if (box.type !== "checkbox") return;
      if (box.checked) state.brands.add(box.value); else state.brands.delete(box.value);
      render();
    });

    dom.showNear.addEventListener("change", function () { state.showNear = dom.showNear.checked; render(); });

    function reset() {
      state.programs.clear();
      state.brands.clear();
      state.cpuFamilies.clear();
      state.cpuModels.clear();
      state.gpuModels.clear();
      state.priceMin = state.priceLo;
      state.priceMax = state.priceHi;
      state.gpu = "any"; state.panel = "any"; state.sort = "score"; state.showNear = true;
      SLIDER_CONFIGS.forEach(function (cfg) {
        const def = cfg.key === "weight" ? 5 : 0;
        state[cfg.key] = def;
        state.sliders[cfg.key].value = String(def);
        dom.sliderValues[cfg.key].textContent = cfg.fmt(def);
      });
      dom.priceMin.value = String(state.priceLo);
      dom.priceMax.value = String(state.priceHi);
      dom.gpu.value = "any"; dom.panel.value = "any";
      dom.sort.value = "score"; dom.showNear.checked = true;
      dom.cpuModelSearch.value = ""; dom.gpuModelSearch.value = "";
      [dom.cpuModelList, dom.gpuModelList].forEach(function (list) {
        Array.from(list.children).forEach(function (label) { label.hidden = false; });
      });
      Array.from(dom.programList.querySelectorAll("button.chip")).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      Array.from(dom.cpuFamilyList.children).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      [dom.cpuModelList, dom.gpuModelList, dom.brandFilters].forEach(function (list) {
        Array.from(list.querySelectorAll("input")).forEach(function (b) { b.checked = false; });
      });
      markPreset(null);
      render();
      toast("Filtreler sıfırlandı (bölüm seçimin kaldı).");
    }
    dom.reset.addEventListener("click", reset);
    dom.emptyReset.addEventListener("click", reset);

    dom.toggle.addEventListener("click", openDrawer);
    dom.close.addEventListener("click", closeDrawer);
    dom.overlay.addEventListener("click", closeDrawer);
    dom.apply.addEventListener("click", function () { closeDrawer(); $(".results").scrollIntoView({ behavior: "smooth", block: "start" }); });
    dom.compareClear.addEventListener("click", function () { state.compare = []; updateCompareBar(); });
    dom.compareOpen.addEventListener("click", openCompare);
    dom.cmpClose.addEventListener("click", closeCompare);
    dom.cmpBackdrop.addEventListener("click", closeCompare);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { closeCompare(); closeDrawer(); }
    });
  }

  function openDrawer() {
    dom.sidebar.classList.add("open");
    dom.overlay.hidden = false;
    dom.overlay.classList.add("visible");
    document.body.classList.add("drawer-open");
    dom.toggle.setAttribute("aria-expanded", "true");
  }
  function closeDrawer() {
    dom.sidebar.classList.remove("open");
    dom.overlay.classList.remove("visible");
    document.body.classList.remove("drawer-open");
    dom.toggle.setAttribute("aria-expanded", "false");
  }
  function toast(msg) {
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    window.setTimeout(function () { dom.toast.hidden = true; }, 2200);
  }

  /* ------------------- Başlatma ------------------- */
  async function init() {
    dom.department = $("#department");
    dom.programList = $("#program-list");
    dom.minSummary = $("#min-summary");
    dom.pricePresets = $("#price-presets");
    dom.priceMin = $("#price-min");
    dom.priceMax = $("#price-max");
    dom.priceMinLabel = $("#price-min-label");
    dom.priceMaxLabel = $("#price-max-label");
    dom.rangeFill = $("#range-fill");
    dom.brandFilters = $("#brand-filters");
    dom.cpuFamilyList = $("#cpu-family-list");
    dom.cpuModelList = $("#cpu-model-list");
    dom.cpuModelSearch = $("#cpu-model-search");
    dom.cpuModelCount = $("#cpu-model-count");
    dom.gpuModelList = $("#gpu-model-list");
    dom.gpuModelSearch = $("#gpu-model-search");
    dom.gpuModelCount = $("#gpu-model-count");
    dom.sliderFilters = $("#slider-filters");
    dom.sliderValues = {};
    dom.gpu = $("#gpu-type");
    dom.panel = $("#panel-filter");
    dom.sort = $("#sort");
    dom.showNear = $("#show-near");
    dom.cards = $("#sonuc-listesi");
    dom.summary = $("#result-summary");
    dom.empty = $("#empty-state");
    dom.emptyReset = $("#empty-reset");
    dom.reset = $("#reset-filters");
    dom.toggle = $("#filter-toggle");
    dom.close = $("#filter-close");
    dom.overlay = $("#overlay");
    dom.sidebar = $("#sidebar");
    dom.apply = $("#apply-filters");
    dom.activeCount = $("#active-count");
    dom.toast = $("#toast");
    dom.compareBar = $("#compare-bar");
    dom.compareCount = $("#compare-count");
    dom.compareNames = $("#compare-names");
    dom.compareClear = $("#compare-clear");
    dom.compareOpen = $("#compare-open");
    dom.cmpBackdrop = $("#cmp-backdrop");
    dom.cmpModal = $("#cmp-modal");
    dom.cmpClose = $("#cmp-close");
    dom.cmpHint = $("#cmp-hint");
    dom.cmpTable = $("#cmp-table");

    const dateText = CFG.dataDate || "—";
    $("#footer-date").textContent = dateText;
    dom.showNear.checked = state.showNear;

    try {
      const res = await fetch(CFG.dataUrl || "oneriler/katalog.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      state.catalog = await res.json();
      if (!Array.isArray(state.catalog) || !state.catalog.length) throw new Error("Boş katalog");
    } catch (err) {
      dom.summary.textContent = "Veri yüklenemedi: " + err.message + ". Dosyayı doğrudan çift tıklayarak açmayın; klasörde `python3 -m http.server 8000` çalıştırıp http://localhost:8000 adresine gidin.";
      dom.empty.hidden = true;
      return;
    }

    // Görseller opsiyonel: dosya yoksa kartlarda marka harfi gösterilir.
    try {
      const imgRes = await fetch(CFG.imagesUrl || "data/images.json", { cache: "no-cache" });
      if (imgRes.ok) state.images = await imgRes.json();
    } catch (e) { state.images = {}; }

    $("#hero-count").textContent = nf.format(state.catalog.length);
    setupPriceBounds();
    buildDepartments();
    buildBrands();
    buildCpuFamilyChips();
    buildModelLists();
    buildSliders();
    bind();
    analytics.init();
    analytics.pageView();
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
