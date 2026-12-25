/* ============================================================
   Laptop Rehberi — filtre motoru ve arayüz mantığı
   Tüm filtreleme/skorlama tarayıcıda yapılır; sunucuya veri gönderilmez.
   ============================================================ */

(function () {
  "use strict";

  const CFG = window.SITE_CONFIG || {};
  const DEPTS = window.DEPARTMENTS || [];
  const $ = (sel) => document.querySelector(sel);

  const t = (key) => (window.I18N ? window.I18N.t(key) : key);
  const currentLocale = () => (window.I18N && window.I18N.getLang() === "en" ? "en-US" : "tr-TR");
  const fmtInt = (v) => new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 0 }).format(v);
  const fmtDec = (v) => new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 1 }).format(v);

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const optNum = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  let toastTimer = null;

  function formatLaptopTitle(l, useSeries) {
    const brand = (l.brand || "").trim();
    const raw = ((useSeries ? (l.series || l.name) : l.name) || "").trim();
    if (!raw) return brand || t("unnamed_model");
    if (!brand) return raw;
    if (raw.toLowerCase().startsWith(brand.toLowerCase())) return raw;
    return brand + " " + raw;
  }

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

  const PAGE_SIZE = 24;
  const MODE_KEY = "laptop-rehberi-mode";
  const ASKIDA_KEY = "laptop-rehberi-askida-flags";

  /* ------------------- Durum ------------------- */
  const state = {
    catalog: [],
    images: {},
    compare: [],
    page: 1,
    viewMode: "normal",   // "normal" | "student" | "donor"
    askidaFlags: {},      // laptop.id -> { code, email, note, deptId, createdAt, contacted }
    demoFlags: {},        // demo seeded requests keyed by laptop.id
    askidaTargetLaptop: null,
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
      if (num(l.storage_gb) < num(m.storage_gb)) reasons.push("SSD ≥ " + (m.storage_gb >= 1024 ? fmtDec(m.storage_gb / 1024) + " TB" : m.storage_gb + " GB"));
      if (cpuRank(l) < num(m.cpu_rank)) reasons.push(t("min_cpu") + m.cpu_rank);
      const gtype = (l.gpu && l.gpu.type) || "";
      if (m.gpu_type === "dedicated" && gtype !== "harici") reasons.push(t("gpu_dedicated"));
      if (m.gpu_type === "integrated" && gtype !== "dahili") reasons.push(t("gpu_integrated_short"));
      if (num(l.gpu && l.gpu.vram_gb) < num(m.gpu_vram_gb)) reasons.push(t("min_vram") + m.gpu_vram_gb + " GB");
      if (m.panel && m.panel !== "any" && l.panel !== m.panel) reasons.push(m.panel + t("min_panel_suffix"));
      if (num(l.battery_wh) < num(m.battery_wh)) reasons.push(t("min_battery") + m.battery_wh + " Wh");
      if (m.weight_kg_max != null && l.weight_kg != null && num(l.weight_kg) > num(m.weight_kg_max)) reasons.push(t("min_weight") + fmtDec(m.weight_kg_max) + " kg");
      if (m.screen_in != null && num(l.screen_in) < num(m.screen_in)) reasons.push(t("min_screen") + m.screen_in + '"');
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
    dom.priceMinLabel.textContent = fmtInt(state.priceMin) + " TL";
    dom.priceMaxLabel.textContent = fmtInt(state.priceMax) + " TL";
    const span = Math.max(state.priceHi - state.priceLo, 1);
    const lo = clamp((state.priceMin - state.priceLo) / span * 100, 0, 100);
    const hi = clamp((state.priceMax - state.priceLo) / span * 100, 0, 100);
    dom.rangeFill.style.left = lo + "%";
    dom.rangeFill.style.width = Math.max(hi - lo, 0) + "%";
  }

  function buildPricePresets() {
    dom.pricePresets.textContent = "";
    const k = t("preset_k");
    const ranges = [
      [20000, 40000, "20–40" + (k === "k" ? "k" : " " + k)],
      [40000, 70000, "40–70" + (k === "k" ? "k" : " " + k)],
      [70000, 100000, "70–100" + (k === "k" ? "k" : " " + k)],
      [100000, 150000, "100–150" + (k === "k" ? "k" : " " + k)],
      [150000, 300000, "150–300" + (k === "k" ? "k" : " " + k)],
      [state.priceLo, state.priceHi, t("preset_all")]
    ];
    ranges.forEach(function (r) {
      if (r[1] < state.priceLo || r[0] > state.priceHi) return;
      const b = el("button", "chip chip-price", r[2]);
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.priceMin === Math.max(state.priceLo, r[0]) && state.priceMax === Math.min(state.priceHi, r[1])));
      b.addEventListener("click", function () {
        state.priceMin = Math.max(state.priceLo, r[0]);
        state.priceMax = Math.min(state.priceHi, r[1]);
        dom.priceMin.value = String(state.priceMin);
        dom.priceMax.value = String(state.priceMax);
        markPreset(b);
        updatePriceLabels();
        render(true);
      });
      dom.pricePresets.appendChild(b);
    });
  }

  function buildDepartments(preserveSelection) {
    const prev = preserveSelection ? state.deptId : (DEPTS.length ? DEPTS[0].id : "");
    dom.department.textContent = "";
    const noneOpt = el("option", null, t("dept_none"));
    noneOpt.value = "";
    dom.department.appendChild(noneOpt);
    DEPTS.forEach(function (d) {
      const name = window.I18N ? window.I18N.deptName(d) : d.name;
      const opt = el("option", null, name);
      opt.value = d.id;
      dom.department.appendChild(opt);
    });
    state.deptId = prev;
    dom.department.value = state.deptId;
    buildPrograms(preserveSelection);
  }

  function buildPrograms(keepSelected) {
    dom.programList.textContent = "";
    if (!keepSelected) state.programs.clear();
    const dept = DEPTS.find(function (d) { return d.id === state.deptId; });
    if (!dept) {
      dom.programList.appendChild(el("p", "hint", t("programs_pick_dept")));
      return;
    }
    (dept.programs || []).forEach(function (p) {
      const label = window.I18N ? window.I18N.progName(dept.id, p) : p.name;
      const b = el("button", "chip", label);
      b.type = "button";
      b.dataset.id = p.id;
      b.setAttribute("aria-pressed", String(state.programs.has(p.id)));
      if (p.min) b.title = t("programs_title");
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
    if (countEl) countEl.textContent = options.length + " " + t("options_count");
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
    { key: "ram", labelKey: "sl_ram", min: 0, max: 96, step: 4,
      fmt: function (v) { return v ? v + " GB" : t("any_label"); } },
    { key: "storage", labelKey: "sl_storage", min: 0, max: 8192, step: 256,
      fmt: function (v) { return v >= 1024 ? fmtDec(v / 1024) + " TB" : (v ? v + " GB" : t("any_label")); } },
    { key: "vram", labelKey: "sl_vram", min: 0, max: 24, step: 2,
      fmt: function (v) { return v ? v + " GB" : t("any_label"); } },
    { key: "gpuWatt", labelKey: "sl_gpuWatt", min: 0, max: 180, step: 5,
      fmt: function (v) { return v ? v + " W" : t("any_label"); } },
    { key: "battery", labelKey: "sl_battery", min: 0, max: 100, step: 5,
      fmt: function (v) { return v ? v + " Wh" : t("any_label"); } },
    { key: "weight", labelKey: "sl_weight", min: 1, max: 5, step: 0.1,
      fmt: function (v) { return v >= 5 ? t("any_label") : "≤ " + fmtDec(v) + " kg"; } },
    { key: "screen", labelKey: "sl_screen", min: 0, max: 18, step: 0.5,
      fmt: function (v) { return v ? fmtDec(v) + '"' : t("any_label"); } }
  ];

  function buildSliders() {
    dom.sliderFilters.textContent = "";
    dom.sliderLabels = {};
    SLIDER_CONFIGS.forEach(function (cfg) {
      const wrap = el("div", "slider-field");
      const head = el("div", "slider-head");
      const lbl = el("label", null, t(cfg.labelKey));
      head.appendChild(lbl);
      const value = el("span", "slider-value", cfg.fmt(state[cfg.key]));
      head.appendChild(value);
      wrap.appendChild(head);
      const input = document.createElement("input");
      input.type = "range";
      input.min = String(cfg.min);
      input.max = String(cfg.max);
      input.step = String(cfg.step);
      input.value = String(state[cfg.key]);
      input.setAttribute("aria-label", t(cfg.labelKey));
      input.addEventListener("input", function () {
        state[cfg.key] = Number(input.value);
        value.textContent = cfg.fmt(state[cfg.key]);
        render(true);
      });
      wrap.appendChild(input);
      dom.sliderFilters.appendChild(wrap);
      state.sliders[cfg.key] = input;
      dom.sliderValues[cfg.key] = value;
      dom.sliderLabels[cfg.key] = lbl;
    });
  }

  function refreshSliderLocale() {
    SLIDER_CONFIGS.forEach(function (cfg) {
      if (dom.sliderLabels && dom.sliderLabels[cfg.key]) {
        dom.sliderLabels[cfg.key].textContent = t(cfg.labelKey);
      }
      if (state.sliders[cfg.key]) {
        state.sliders[cfg.key].setAttribute("aria-label", t(cfg.labelKey));
      }
      if (dom.sliderValues[cfg.key]) {
        dom.sliderValues[cfg.key].textContent = cfg.fmt(state[cfg.key]);
      }
    });
  }

  function renderMinSummary(eff) {
    dom.minSummary.textContent = "";
    if (!eff) {
      dom.minSummary.appendChild(el("p", "hint", t("min_none")));
      return;
    }
    dom.minSummary.appendChild(el("span", "min-title", t("min_title")));
    const m = eff.min;
    const items = [
      "RAM ≥ " + m.ram_gb + " GB",
      "SSD ≥ " + (m.storage_gb >= 1024 ? fmtDec(m.storage_gb / 1024) + " TB" : m.storage_gb + " GB"),
      t("min_cpu") + m.cpu_rank,
      (m.gpu_type === "dedicated" ? t("min_gpu_req") : (m.gpu_type === "integrated" ? t("min_gpu_int") : t("min_gpu_opt"))),
      m.gpu_vram_gb ? t("min_vram") + m.gpu_vram_gb + " GB" : null,
      m.panel && m.panel !== "any" ? m.panel + t("min_panel_suffix") : t("min_panel_any"),
      t("min_battery") + m.battery_wh + " Wh",
      m.weight_kg_max != null ? t("min_weight") + fmtDec(m.weight_kg_max) + " kg" : t("min_weight_none"),
      m.screen_in != null ? t("min_screen") + m.screen_in + '"' : null
    ];
    items.filter(Boolean).forEach(function (itemText) { dom.minSummary.appendChild(el("div", "min-item", itemText)); });
    dom.minSummary.appendChild(el("p", "hint", t("min_note")));
  }

  /* ------------------- Kartlar ------------------- */
  function tagLabel(key) {
    const k = "tag_" + key;
    const v = t(k);
    return v === k ? null : v;
  }

  function gbText(gb) {
    const n = num(gb, 0);
    return n >= 1024 ? fmtDec(n / 1024) + " TB" : fmtInt(n) + " GB";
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

    box.appendChild(detailGroup(t("dg_cpu"), [
      [t("dl_model"), detailValue(cpu.raw)],
      [t("dl_family"), detailValue(cpu.family)],
      [t("dl_tier"), detailValue(cpu.tier)],
      [t("dl_gen"), detailValue(cpu.gen_label)],
      [t("dl_series"), detailValue(cpu.series)],
      [t("dl_npu"), cpu.npu_tops ? cpu.npu_tops + " TOPS" : "—"]
    ]));
    const igpuRow = l.igpu && l.igpu !== gpu.model ? [t("dl_igpu"), l.igpu] : null;
    box.appendChild(detailGroup(t("dg_gpu"), [
      [t("dl_gpu"), detailValue(gpu.model || l.igpu)],
      [t("dl_type"), gpu.type === "harici" ? t("gpu_dedicated_short") : (gpu.type === "dahili" ? t("gpu_integrated_short") : detailValue(gpu.type))],
      [t("dl_vram"), gpu.vram_gb ? gpu.vram_gb + " GB" : "—"],
      [t("dl_tdp"), gpu.tdp_w ? gpu.tdp_w + " W" : "—"]
    ].concat(igpuRow ? [igpuRow] : [])));
    box.appendChild(detailGroup(t("dg_mem"), [
      [t("dl_ram"), l.ram_gb ? l.ram_gb + " GB" : "—"],
      [t("dl_ram_type"), detailValue(l.ram_type)],
      [t("dl_ram_max"), l.ram_max_gb ? fmtDec(l.ram_max_gb) + " GB" : "—"],
      [t("dl_ssd"), gbText(l.storage_gb)],
      [t("dl_ssd_type"), detailValue(l.storage_type)]
    ]));
    box.appendChild(detailGroup(t("dg_screen"), [
      [t("dl_panel"), detailValue(l.panel)],
      [t("dl_size"), l.screen_in ? fmtDec(l.screen_in) + '"' : "—"],
      [t("dl_res"), detailValue(l.resolution)],
      [t("dl_format"), detailValue(l.res_format)],
      [t("dl_refresh"), l.refresh_hz ? fmtDec(l.refresh_hz) + " Hz" : "—"],
      [t("dl_bright"), l.brightness_nit ? l.brightness_nit + " nit" : "—"],
      [t("dl_touch"), l.touch ? t("yes") : t("no")],
      [t("dl_matte"), l.matte ? t("yes") : t("no")]
    ]));
    box.appendChild(detailGroup(t("dg_body"), [
      [t("dl_battery"), l.battery_wh ? fmtDec(l.battery_wh) + " Wh" : "—"],
      [t("dl_weight"), l.weight_kg != null ? fmtDec(l.weight_kg) + " kg" : "—"],
      [t("dl_thick"), l.thickness_mm ? fmtDec(l.thickness_mm) + " mm" : "—"],
      [t("dl_os"), detailValue(l.os)],
      [t("dl_purpose"), detailValue(l.purpose)],
      [t("dl_source"), l.source === "epey" ? "epey.com" : "akakçe.com"],
      [t("dl_record"), detailValue(l.id)]
    ]));
    if ((l.tags || []).length) {
      const group = el("div", "detail-group");
      group.appendChild(el("h4", null, t("dg_tags")));
      const tags = el("div", "detail-tags");
      l.tags.forEach(function (tg) {
        const lbl = tagLabel(tg);
        if (lbl) tags.appendChild(el("span", "badge", lbl));
      });
      group.appendChild(tags);
      box.appendChild(group);
    }
    return box;
  }

  function loadAskidaState() {
    try {
      const m = localStorage.getItem(MODE_KEY);
      if (m === "normal" || m === "student" || m === "donor") state.viewMode = m;
    } catch (e) {}
    try {
      const raw = localStorage.getItem(ASKIDA_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === "object") state.askidaFlags = parsed;
    } catch (e) { state.askidaFlags = {}; }
  }

  function saveAskidaFlags() {
    try { localStorage.setItem(ASKIDA_KEY, JSON.stringify(state.askidaFlags)); } catch (e) {}
  }

  function setViewMode(mode) {
    if (mode !== "normal" && mode !== "student" && mode !== "donor") return;
    state.viewMode = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    state.page = 1;
    updateModeUI();
    render();
  }

  function maskEmail(email) {
    const s = String(email || "").trim();
    const at = s.indexOf("@");
    if (at <= 0) return "***";
    const local = s.slice(0, at);
    const domain = s.slice(at + 1);
    const visible = local.length <= 2 ? local.charAt(0) : local.slice(0, 2);
    return visible + "***@" + domain;
  }

  function buildDemoFlags() {
    state.demoFlags = {};
    if (!state.catalog.length) return;
    const sortedByPrice = state.catalog.slice().sort(function (a, b) {
      return num(a.price_try, 999999) - num(b.price_try, 999999);
    });
    const pickOffice = sortedByPrice.find(function (l) { return num(l.ram_gb) >= 16 && num(l.price_try) > 0; });
    const pickCad = state.catalog.find(function (l) {
      return l.gpu && l.gpu.type === "harici" && num(l.gpu.vram_gb) >= 6 && l !== pickOffice;
    });
    const pickCs = state.catalog.find(function (l) {
      return num(l.ram_gb) >= 16 && (!l.gpu || l.gpu.type !== "harici") && num(l.weight_kg, 9) <= 1.8 && l !== pickOffice && l !== pickCad;
    });
    const seeds = [
      { laptop: pickOffice, code: "ASK-DEMO-01", email: "ogrenci.demo1@agu.edu.tr", deptId: "ofis", noteKey: "askida_demo_note_1" },
      { laptop: pickCad, code: "ASK-DEMO-02", email: "ogrenci.demo2@agu.edu.tr", deptId: "muhendislik", noteKey: "askida_demo_note_2" },
      { laptop: pickCs, code: "ASK-DEMO-03", email: "ogrenci.demo3@agu.edu.tr", deptId: "bilgisayar", noteKey: "askida_demo_note_3" }
    ];
    seeds.forEach(function (seed) {
      if (!seed.laptop || !seed.laptop.id) return;
      state.demoFlags[seed.laptop.id] = {
        code: seed.code,
        email: seed.email,
        deptId: seed.deptId,
        noteKey: seed.noteKey,
        isDemo: true,
        contacted: false
      };
    });
  }

  function getFlagEntry(laptopId) {
    return state.askidaFlags[laptopId] || state.demoFlags[laptopId] || null;
  }

  function getAllFlaggedIds() {
    const ids = new Set(Object.keys(state.demoFlags));
    Object.keys(state.askidaFlags).forEach(function (id) { ids.add(id); });
    return ids;
  }

  function getDeptLabelById(id) {
    const dept = DEPTS.find(function (d) { return d.id === id; });
    if (!dept) return t("askida_no_dept");
    return window.I18N ? window.I18N.deptName(dept) : dept.name;
  }

  function updateModeUI() {
    if (!dom.modeBtns) return;
    dom.modeBtns.forEach(function (btn) {
      const active = btn.dataset.mode === state.viewMode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const studentCount = Object.keys(state.askidaFlags).length;
    if (dom.studentFlagCount) {
      dom.studentFlagCount.textContent = String(studentCount);
      dom.studentFlagCount.hidden = studentCount === 0;
    }
    if (dom.donorFlagCount) {
      dom.donorFlagCount.textContent = String(getAllFlaggedIds().size);
    }
    if (dom.askidaBanner) {
      if (state.viewMode === "normal") {
        dom.askidaBanner.hidden = true;
      } else {
        dom.askidaBanner.hidden = false;
        dom.askidaBanner.classList.toggle("donor", state.viewMode === "donor");
        dom.askidaBannerTitle.textContent = t(state.viewMode === "donor" ? "askida_donor_title" : "askida_student_title");
        dom.askidaBannerDesc.textContent = t(state.viewMode === "donor" ? "askida_donor_desc" : "askida_student_desc");
      }
    }
  }

  function openAskidaRequestModal(laptop) {
    state.askidaTargetLaptop = laptop;
    const existing = state.askidaFlags[laptop.id] || null;
    dom.askidaReqLaptop.textContent = formatLaptopTitle(laptop, false);
    dom.askidaReqEmail.value = existing ? existing.email : "";
    dom.askidaReqNote.value = existing ? (existing.note || "") : "";
    dom.askidaReqError.hidden = true;
    dom.askidaReqRemove.hidden = !existing;
    dom.askidaReqBackdrop.hidden = false;
    dom.askidaReqModal.hidden = false;
    document.body.classList.add("modal-open");
    dom.askidaReqEmail.focus();
  }

  function closeAskidaRequestModal() {
    dom.askidaReqBackdrop.hidden = true;
    dom.askidaReqModal.hidden = true;
    document.body.classList.remove("modal-open");
    state.askidaTargetLaptop = null;
  }

  function openAskidaContactModal(laptop) {
    const entry = getFlagEntry(laptop.id);
    if (!entry) return;
    state.askidaTargetLaptop = laptop;
    dom.askidaContactLaptop.textContent = formatLaptopTitle(laptop, false);
    dom.askidaContactBox.textContent = "";
    const noteText = entry.noteKey ? t(entry.noteKey) : (entry.note || t("askida_contact_note_empty"));
    const rows = [
      [t("askida_contact_code"), entry.code + (entry.isDemo ? " (" + t("askida_demo_badge") + ")" : "")],
      [t("askida_contact_dept"), getDeptLabelById(entry.deptId)],
      [t("askida_contact_note"), noteText],
      [t("askida_contact_email"), entry.email]
    ];
    rows.forEach(function (r) {
      const row = el("div", "contact-row");
      row.appendChild(el("span", null, r[0]));
      row.appendChild(el("strong", null, r[1]));
      dom.askidaContactBox.appendChild(row);
    });
    const subject = encodeURIComponent("[AGÜ Askıda Laptop] " + entry.code + " — " + formatLaptopTitle(laptop, true));
    dom.askidaMailto.href = "mailto:" + entry.email + "?subject=" + subject;
    dom.askidaContactToggle.textContent = entry.contacted ? t("askida_unmark_contacted") : t("askida_mark_contacted");
    dom.askidaContactBackdrop.hidden = false;
    dom.askidaContactModal.hidden = false;
    document.body.classList.add("modal-open");
    dom.askidaContactClose.focus();
  }

  function closeAskidaContactModal() {
    dom.askidaContactBackdrop.hidden = true;
    dom.askidaContactModal.hidden = true;
    document.body.classList.remove("modal-open");
    state.askidaTargetLaptop = null;
  }

  function buildCard(l, result, score) {
    const card = el("article", "card" + (result.near ? " near" : ""));
    const flagEntry = getFlagEntry(l.id);
    const userFlagged = Boolean(state.askidaFlags[l.id]);

    // Sol: ürün görseli + model adı ve rozetler
    const main = el("div", "card-main");
    main.appendChild(buildThumb(l));
    const info = el("div", "card-info");
    const badges = el("div", "badge-row");
    badges.appendChild(el("span", "badge brand", l.brand || "—"));
    badges.appendChild(el("span", "badge source", l.source === "epey" ? "epey" : "akakçe"));
    if (l.offer_count && l.offer_count > 0) {
      badges.appendChild(el("span", "badge askida-ok", l.offer_count + " " + t(l.offer_count === 1 ? "seller_singular" : "seller_plural")));
    }
    if (userFlagged || (state.viewMode === "donor" && flagEntry)) {
      badges.appendChild(el("span", "badge askida", t("askida_flag_badge")));
    }
    if (state.viewMode === "donor" && flagEntry && flagEntry.isDemo) {
      badges.appendChild(el("span", "badge", t("askida_demo_badge")));
    }
    if (state.viewMode === "donor" && flagEntry && flagEntry.contacted) {
      badges.appendChild(el("span", "badge askida-ok", t("askida_contacted_badge")));
    }
    (l.tags || []).slice(0, 2).forEach(function (tg) {
      const lbl = tagLabel(tg);
      if (lbl) badges.appendChild(el("span", "badge", lbl));
    });
    info.appendChild(badges);

    const h = el("h3", null, l.name || t("unnamed_model"));
    h.title = l.name || "";
    info.appendChild(h);

    if (result.near) info.appendChild(el("div", "near-note", t("near_missing") + result.reasons.join(", ")));

    if (state.viewMode === "donor" && flagEntry) {
      const meta = el("div", "askida-meta");
      meta.appendChild(el("strong", null, flagEntry.code + " · " + getDeptLabelById(flagEntry.deptId)));
      meta.appendChild(el("div", null, t("askida_contact_email") + ": " + maskEmail(flagEntry.email)));
      const noteText = flagEntry.noteKey ? t(flagEntry.noteKey) : flagEntry.note;
      if (noteText) meta.appendChild(el("p", "askida-note-text", noteText));
      info.appendChild(meta);
    }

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
    grid.appendChild(spec(t("spec_screen"), (num(l.screen_in) ? fmtDec(l.screen_in) + '"' : "—") + (l.panel ? " " + l.panel : "")));
    grid.appendChild(spec(t("spec_battery_weight"), (l.battery_wh ? fmtDec(l.battery_wh) + " Wh" : "—") + " · " + (l.weight_kg != null ? fmtDec(l.weight_kg) + " kg" : "—")));
    specs.appendChild(grid);
    card.appendChild(specs);

    // Sağ: skor, fiyat, mağaza bağlantısı
    const side = el("div", "card-side");
    side.appendChild(el("span", "score-label", t("score_label")));
    const scoreRow = el("div", "score-row");
    const track = el("div", "score-track");
    const fill = el("div", "score-fill");
    fill.style.width = clamp(score, 0, 100) + "%";
    track.appendChild(fill);
    scoreRow.appendChild(track);
    scoreRow.appendChild(el("span", "score-value", score + "/100"));
    side.appendChild(scoreRow);

    const bottom = el("div", "card-bottom");
    const price = el("div", "price", fmtInt(num(l.price_try)));
    price.appendChild(el("small", null, "TL"));
    bottom.appendChild(price);
    if (l.url && /^https?:\/\//i.test(l.url)) {
      const link = el("a", "store-link", t("store_link"));
      link.href = l.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      bottom.appendChild(link);
    }
    side.appendChild(bottom);

    const expand = el("button", "expand-btn", t("expand_more"));
    expand.type = "button";
    expand.setAttribute("aria-expanded", "false");
    const details = buildDetails(l);
    expand.addEventListener("click", function () {
      const wasOpen = !details.hidden;
      details.hidden = wasOpen;
      expand.setAttribute("aria-expanded", String(!wasOpen));
      expand.textContent = wasOpen ? t("expand_more") : t("expand_less");
    });
    side.appendChild(expand);

    const inCompare = state.compare.some(function (x) { return x.id === l.id; });
    const compare = el("button", "compare-btn", inCompare ? t("compare_added") : t("compare_add"));
    compare.type = "button";
    compare.dataset.compareId = l.id;
    compare.setAttribute("aria-pressed", String(inCompare));
    compare.addEventListener("click", function () { toggleCompare(l); });
    side.appendChild(compare);

    if (state.viewMode === "student") {
      const flagged = Boolean(state.askidaFlags[l.id]);
      const flagBtn = el("button", "askida-btn", flagged ? t("askida_flag_added") : "🚩 " + t("askida_flag_add"));
      flagBtn.type = "button";
      flagBtn.setAttribute("aria-pressed", String(flagged));
      flagBtn.addEventListener("click", function () { openAskidaRequestModal(l); });
      side.appendChild(flagBtn);
    } else if (state.viewMode === "donor") {
      const entry = getFlagEntry(l.id);
      if (entry) {
        const contactBtn = el("button", "askida-btn donor-cta", entry.contacted ? t("askida_contacted_btn") : t("askida_contact_btn"));
        contactBtn.type = "button";
        contactBtn.addEventListener("click", function () { openAskidaContactModal(l); });
        side.appendChild(contactBtn);
      }
    }

    card.appendChild(side);
    card.appendChild(details);
    return card;
  }

  /* ------------------- Karşılaştırma ------------------- */
  function getCompareRows(eff) {
    return [
      { label: t("cmp_score"), get: function (l) { return scoreFor(l, eff); }, fmt: function (v) { return v + "/100"; }, better: "high" },
      { label: t("cmp_price"), get: function (l) { return optNum(l.price_try); }, fmt: function (v) { return fmtInt(v) + " TL"; }, better: "low" },
      { label: t("cmp_ram"), get: function (l) { return optNum(l.ram_gb); }, fmt: function (v) { return v + " GB"; }, better: "high" },
      { label: t("cmp_ssd"), get: function (l) { return optNum(l.storage_gb); }, fmt: function (v) { return gbText(v); }, better: "high" },
      { label: t("cmp_cpu_rank"), get: cpuRank, fmt: function (v) { return fmtDec(v); }, better: "high" },
      { label: t("cmp_vram"), get: function (l) { return optNum(l.gpu && l.gpu.vram_gb); }, fmt: function (v) { return v + " GB"; }, better: "high" },
      { label: t("cmp_tdp"), get: function (l) { return optNum(l.gpu && l.gpu.tdp_w); }, fmt: function (v) { return v + " W"; }, better: "high" },
      { label: t("cmp_gpu_type"), get: function (l) {
          const g = (l.gpu && l.gpu.type) || "";
          return g === "harici" ? t("gpu_dedicated_short") : (g === "dahili" ? t("gpu_integrated_short") : null);
        }, fmt: function (v) { return v; }, better: null },
      { label: t("cmp_battery"), get: function (l) { return optNum(l.battery_wh); }, fmt: function (v) { return fmtDec(v) + " Wh"; }, better: "high" },
      { label: t("cmp_weight"), get: function (l) { return optNum(l.weight_kg); }, fmt: function (v) { return fmtDec(v) + " kg"; }, better: "low" },
      { label: t("cmp_screen"), get: function (l) { return optNum(l.screen_in); }, fmt: function (v) { return fmtDec(v) + '"'; }, better: "high" },
      { label: t("cmp_refresh"), get: function (l) { return optNum(l.refresh_hz); }, fmt: function (v) { return fmtDec(v) + " Hz"; }, better: "high" },
      { label: t("cmp_bright"), get: function (l) { return optNum(l.brightness_nit); }, fmt: function (v) { return v + " nit"; }, better: "high" },
      { label: t("cmp_cpu"), get: function (l) { return (l.cpu && l.cpu.raw) || null; }, fmt: function (v) { return v; }, better: null },
      { label: t("cmp_gpu"), get: function (l) { return (l.gpu && l.gpu.model) || l.igpu || null; }, fmt: function (v) { return v; }, better: null },
      { label: t("cmp_panel"), get: function (l) { return l.panel || null; }, fmt: function (v) { return v; }, better: null }
    ];
  }

  function updateCompareBar() {
    const hasItems = state.compare.length > 0;
    dom.compareBar.hidden = !hasItems;
    document.body.classList.toggle("has-compare-bar", hasItems);
    dom.compareCount.textContent = state.compare.length + " / 2";
    dom.compareNames.textContent = "";
    state.compare.forEach(function (l) {
      const title = formatLaptopTitle(l, true);
      const pill = el("span", "compare-name", title);
      pill.title = title;
      dom.compareNames.appendChild(pill);
    });
    dom.compareOpen.disabled = state.compare.length !== 2;
    Array.from(dom.cards.querySelectorAll("[data-compare-id]")).forEach(function (btn) {
      const on = state.compare.some(function (x) { return x.id === btn.dataset.compareId; });
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? t("compare_added") : t("compare_add");
    });
  }

  function toggleCompare(l) {
    const idx = state.compare.findIndex(function (x) { return x.id === l.id; });
    if (idx >= 0) state.compare.splice(idx, 1);
    else {
      if (state.compare.length >= 2) { toast(t("compare_max_toast")); return; }
      state.compare.push(l);
    }
    updateCompareBar();
  }

  function buildCompareTable() {
    const a = state.compare[0], b = state.compare[1];
    if (!a || !b) return;
    const eff = effectiveMinimums();
    dom.cmpTable.textContent = "";
    const table = el("table", "cmp-table");
    const colgroup = document.createElement("colgroup");
    colgroup.appendChild(el("col", "cmp-col-label"));
    colgroup.appendChild(el("col", "cmp-col-item"));
    colgroup.appendChild(el("col", "cmp-col-item"));
    table.appendChild(colgroup);

    const head = el("tr");
    head.appendChild(el("th", null, t("compare_feature")));
    [a, b].forEach(function (l) {
      const fullTitle = formatLaptopTitle(l, false);
      const th = el("th", null, fullTitle);
      th.title = fullTitle;
      head.appendChild(th);
    });
    const thead = el("thead"); thead.appendChild(head); table.appendChild(thead);
    const tbody = el("tbody");
    getCompareRows(eff).forEach(function (row) {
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
        const cls = pair[1] ? "cmp-value " + pair[1] : "cmp-value";
        tr.appendChild(el("td", cls, (v === null || v === undefined || v === "") ? "—" : row.fmt(v)));
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    dom.cmpTable.appendChild(table);
    dom.cmpHint.textContent = t("compare_hint");
  }

  function openCompare() {
    if (state.compare.length !== 2) return;
    buildCompareTable();
    dom.cmpBackdrop.hidden = false;
    dom.cmpModal.hidden = false;
    document.body.classList.add("modal-open");
    dom.cmpClose.focus();
  }
  function closeCompare() {
    const wasOpen = !dom.cmpModal.hidden;
    dom.cmpBackdrop.hidden = true;
    dom.cmpModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (wasOpen && dom.compareOpen && !dom.compareOpen.disabled) dom.compareOpen.focus();
  }

  function renderPagination(total, totalPages, startIdx, endIdx) {
    if (!dom.pagination) return;
    dom.pagination.textContent = "";
    if (!total || totalPages <= 1) {
      dom.pagination.hidden = true;
      return;
    }
    dom.pagination.hidden = false;

    const info = el("div", "page-info",
      fmtInt(startIdx + 1) + "–" + fmtInt(endIdx) + t("page_range_sep") + fmtInt(total) + " " + t("summary_laptop"));
    dom.pagination.appendChild(info);

    const controls = el("div", "page-controls");

    function goToPage(p) {
      const next = clamp(p, 1, totalPages);
      if (next === state.page) return;
      state.page = next;
      render();
      const target = $(".results");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const prevBtn = el("button", "page-btn", t("page_prev"));
    prevBtn.type = "button";
    prevBtn.disabled = state.page <= 1;
    prevBtn.setAttribute("aria-label", t("page_prev_aria"));
    prevBtn.addEventListener("click", function () { goToPage(state.page - 1); });
    controls.appendChild(prevBtn);

    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (state.page > 3) pages.push("...");
      const lo = Math.max(2, state.page - 1);
      const hi = Math.min(totalPages - 1, state.page + 1);
      for (let i = lo; i <= hi; i++) pages.push(i);
      if (state.page < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }

    pages.forEach(function (p) {
      if (p === "...") {
        controls.appendChild(el("span", "page-ellipsis", "…"));
        return;
      }
      const btn = el("button", "page-btn" + (p === state.page ? " active" : ""), fmtInt(p));
      btn.type = "button";
      btn.setAttribute("aria-label", t("page_num_aria") + p);
      if (p === state.page) btn.setAttribute("aria-current", "page");
      btn.addEventListener("click", function () { goToPage(p); });
      controls.appendChild(btn);
    });

    const nextBtn = el("button", "page-btn", t("page_next"));
    nextBtn.type = "button";
    nextBtn.disabled = state.page >= totalPages;
    nextBtn.setAttribute("aria-label", t("page_next_aria"));
    nextBtn.addEventListener("click", function () { goToPage(state.page + 1); });
    controls.appendChild(nextBtn);

    dom.pagination.appendChild(controls);
  }

  /* ------------------- Ana render ------------------- */
  function render(resetPage) {
    if (resetPage) state.page = 1;
    const eff = effectiveMinimums();
    renderMinSummary(eff);
    updatePriceLabels();

    const scored = [];
    let exact = 0, near = 0;
    const isDonor = state.viewMode === "donor";
    const flaggedIds = isDonor ? getAllFlaggedIds() : null;
    state.catalog.forEach(function (l) {
      if (isDonor) {
        if (!flaggedIds.has(l.id)) return;
        const score = scoreFor(l, eff);
        exact++;
        scored.push({ laptop: l, result: { ok: true, near: false, reasons: [] }, score: score, value: score / Math.max(num(l.price_try, 1), 1) * 100000 });
        return;
      }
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

    const total = ordered.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    state.page = clamp(state.page, 1, totalPages);
    const startIdx = (state.page - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, total);

    dom.cards.textContent = "";
    ordered.slice(startIdx, endIdx).forEach(function (x) {
      dom.cards.appendChild(buildCard(x.laptop, x.result, x.score));
    });

    renderPagination(total, totalPages, startIdx, endIdx);

    dom.summary.textContent = total
      ? fmtInt(total) + " " + t("summary_laptop") + " · " + fmtInt(exact) + " " + t("summary_exact") + " · " + fmtInt(near) + " " + t("summary_near")
        + (totalPages > 1 ? " · " + t("summary_page_of") + " " + fmtInt(state.page) + "/" + fmtInt(totalPages) : "")
      : t("summary_none");
    dom.empty.hidden = total !== 0;
    dom.cards.hidden = total === 0;
    if (dom.emptyTitle && dom.emptyDesc) {
      dom.emptyTitle.textContent = t(state.viewMode === "donor" ? "askida_donor_empty_title" : "empty_title");
      dom.emptyDesc.textContent = t(state.viewMode === "donor" ? "askida_donor_empty_desc" : "empty_desc");
    }
    updateActiveCount();
    updateCompareBar();
    updateModeUI();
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
      render(true);
    });

    dom.programList.addEventListener("click", function (ev) {
      const btn = ev.target.closest("button.chip");
      if (!btn) return;
      const id = btn.dataset.id;
      if (state.programs.has(id)) state.programs.delete(id); else state.programs.add(id);
      btn.setAttribute("aria-pressed", String(state.programs.has(id)));
      render(true);
    });

    dom.priceMin.addEventListener("input", function () {
      state.priceMin = Math.min(num(dom.priceMin.value, state.priceLo), state.priceMax);
      dom.priceMin.value = String(state.priceMin);
      markPreset(null);
      render(true);
    });
    dom.priceMax.addEventListener("input", function () {
      state.priceMax = Math.max(num(dom.priceMax.value, state.priceHi), state.priceMin);
      dom.priceMax.value = String(state.priceMax);
      markPreset(null);
      render(true);
    });

    [[dom.gpu, "gpu"], [dom.panel, "panel"], [dom.sort, "sort"]].forEach(function (item) {
      item[0].addEventListener("change", function () { state[item[1]] = item[0].value; render(true); });
    });

    dom.cpuFamilyList.addEventListener("click", function (ev) {
      const btn = ev.target.closest("button.chip");
      if (!btn) return;
      const value = btn.dataset.value;
      if (state.cpuFamilies.has(value)) state.cpuFamilies.delete(value); else state.cpuFamilies.add(value);
      btn.setAttribute("aria-pressed", String(state.cpuFamilies.has(value)));
      render(true);
    });

    [[dom.cpuModelList, state.cpuModels], [dom.gpuModelList, state.gpuModels]].forEach(function (pair) {
      pair[0].addEventListener("change", function (ev) {
        const box = ev.target;
        if (box.type !== "checkbox") return;
        if (box.checked) pair[1].add(box.value); else pair[1].delete(box.value);
        render(true);
      });
    });

    dom.brandFilters.addEventListener("change", function (ev) {
      const box = ev.target;
      if (box.type !== "checkbox") return;
      if (box.checked) state.brands.add(box.value); else state.brands.delete(box.value);
      render(true);
    });

    dom.showNear.addEventListener("change", function () { state.showNear = dom.showNear.checked; render(true); });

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
      render(true);
      toast(t("reset_toast"));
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

    dom.modeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () { setViewMode(btn.dataset.mode); });
    });

    dom.askidaReqClose.addEventListener("click", closeAskidaRequestModal);
    dom.askidaReqCancel.addEventListener("click", closeAskidaRequestModal);
    dom.askidaReqBackdrop.addEventListener("click", closeAskidaRequestModal);
    dom.askidaReqForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!state.askidaTargetLaptop) return;
      const email = dom.askidaReqEmail.value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        dom.askidaReqError.textContent = t("askida_req_invalid_email");
        dom.askidaReqError.hidden = false;
        dom.askidaReqEmail.focus();
        return;
      }
      dom.askidaReqError.hidden = true;
      const id = state.askidaTargetLaptop.id;
      const prev = state.askidaFlags[id];
      const nextNum = Object.keys(state.askidaFlags).length + 1;
      state.askidaFlags[id] = {
        code: (prev && prev.code) || ("ASK-" + String(nextNum).padStart(3, "0")),
        email: email,
        note: dom.askidaReqNote.value.trim(),
        deptId: state.deptId || (prev && prev.deptId) || "",
        createdAt: (prev && prev.createdAt) || Date.now(),
        contacted: Boolean(prev && prev.contacted)
      };
      saveAskidaFlags();
      closeAskidaRequestModal();
      updateModeUI();
      render();
      toast(t("askida_toast_saved"));
    });
    dom.askidaReqRemove.addEventListener("click", function () {
      if (!state.askidaTargetLaptop) return;
      delete state.askidaFlags[state.askidaTargetLaptop.id];
      saveAskidaFlags();
      closeAskidaRequestModal();
      updateModeUI();
      render();
      toast(t("askida_toast_removed"));
    });

    dom.askidaContactClose.addEventListener("click", closeAskidaContactModal);
    dom.askidaContactBackdrop.addEventListener("click", closeAskidaContactModal);
    dom.askidaCopyEmail.addEventListener("click", function () {
      if (!state.askidaTargetLaptop) return;
      const entry = getFlagEntry(state.askidaTargetLaptop.id);
      if (!entry) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(entry.email).then(function () {
          toast(t("askida_copied_toast"));
        }).catch(function () {});
      }
    });
    dom.askidaContactToggle.addEventListener("click", function () {
      if (!state.askidaTargetLaptop) return;
      const entry = getFlagEntry(state.askidaTargetLaptop.id);
      if (!entry) return;
      entry.contacted = !entry.contacted;
      if (state.askidaFlags[state.askidaTargetLaptop.id]) saveAskidaFlags();
      dom.askidaContactToggle.textContent = entry.contacted ? t("askida_unmark_contacted") : t("askida_mark_contacted");
      render();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        closeCompare();
        closeAskidaRequestModal();
        closeAskidaContactModal();
        closeDrawer();
      }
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
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { dom.toast.hidden = true; toastTimer = null; }, 2200);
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
    dom.pagination = $("#pagination");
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
    dom.emptyTitle = $("#empty-state h3");
    dom.emptyDesc = $("#empty-state p");
    dom.modeBtns = Array.from(document.querySelectorAll(".mode-btn"));
    dom.studentFlagCount = $("#student-flag-count");
    dom.donorFlagCount = $("#donor-flag-count");
    dom.askidaBanner = $("#askida-banner");
    dom.askidaBannerTitle = $("#askida-banner-title");
    dom.askidaBannerDesc = $("#askida-banner-desc");
    dom.askidaReqBackdrop = $("#askida-req-backdrop");
    dom.askidaReqModal = $("#askida-req-modal");
    dom.askidaReqClose = $("#askida-req-close");
    dom.askidaReqCancel = $("#askida-req-cancel");
    dom.askidaReqRemove = $("#askida-req-remove");
    dom.askidaReqForm = $("#askida-req-form");
    dom.askidaReqLaptop = $("#askida-req-laptop");
    dom.askidaReqEmail = $("#askida-req-email");
    dom.askidaReqNote = $("#askida-req-note");
    dom.askidaReqError = $("#askida-req-error");
    dom.askidaContactBackdrop = $("#askida-contact-backdrop");
    dom.askidaContactModal = $("#askida-contact-modal");
    dom.askidaContactClose = $("#askida-contact-close");
    dom.askidaContactLaptop = $("#askida-contact-laptop");
    dom.askidaContactBox = $("#askida-contact-box");
    dom.askidaContactToggle = $("#askida-contact-toggle");
    dom.askidaCopyEmail = $("#askida-copy-email");
    dom.askidaMailto = $("#askida-mailto");

    const dateText = CFG.dataDate || "—";
    $("#footer-date").textContent = dateText;
    dom.showNear.checked = state.showNear;

    try {
      const res = await fetch(CFG.dataUrl || "oneriler/katalog.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      state.catalog = await res.json();
      if (!Array.isArray(state.catalog) || !state.catalog.length) throw new Error("Boş katalog");
    } catch (err) {
      dom.summary.textContent = t("load_error_prefix") + err.message + t("load_error_suffix");
      dom.empty.hidden = true;
      return;
    }

    // Görseller opsiyonel: dosya yoksa kartlarda marka harfi gösterilir.
    try {
      const imgRes = await fetch(CFG.imagesUrl || "data/images.json", { cache: "no-cache" });
      if (imgRes.ok) state.images = await imgRes.json();
    } catch (e) { state.images = {}; }

    $("#hero-count").textContent = fmtInt(state.catalog.length);
    loadAskidaState();
    buildDemoFlags();
    setupPriceBounds();
    buildDepartments();
    buildBrands();
    buildCpuFamilyChips();
    buildModelLists();
    buildSliders();
    bind();
    updateModeUI();
    document.addEventListener("langchange", function () {
      $("#hero-count").textContent = fmtInt(state.catalog.length);
      buildDepartments(true);
      buildPricePresets();
      refreshSliderLocale();
      if (dom.cpuModelCount) dom.cpuModelCount.textContent = dom.cpuModelList.children.length + " " + t("options_count");
      if (dom.gpuModelCount) dom.gpuModelCount.textContent = dom.gpuModelList.children.length + " " + t("options_count");
      updateModeUI();
      render();
      if (!dom.cmpModal.hidden) buildCompareTable();
    });
    analytics.init();
    analytics.pageView();
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
