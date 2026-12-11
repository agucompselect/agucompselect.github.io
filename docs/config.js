/*
 * SİTE AYARLARI
 * ------------------------------------------------------------------
 * 1) dataDate: Veriyi her yenilediğinde burayı o günün tarihiyle değiştir.
 *    Arayüz "Fiyatlar ~tarih itibarıyla" uyarısını buradan okur.
 *
 * 2) analytics: Ziyaretçi sayacı. ŞU AN KAPALI ("off").
 *    Yani hiçbir ziyaretçi verisi toplanmaz, çerez kullanılmaz,
 *    harici bir analitik servisine istek atılmaz.
 *
 *    Açmak için modu değiştir ve ilgili alanı doldur:
 *
 *      mode: "goatcounter"  -> goatcounter.domain = "SITE_ADIN.goatcounter.com"
 *      mode: "plausible"    -> plausible.domain   = "siteadresin.com"
 *      mode: "custom"       -> custom.endpoint    = kendi IP'siz sayacının URL'si
 *
 *    İkisi de çerez kullanmaz, IP adresini saklamaz. Yine de gizlilik.html
 *    sayfasında "Aydınlatma Metni"ni kendi bilgilerinle doldurmalısın.
 * ------------------------------------------------------------------
 */

window.SITE_CONFIG = {
  dataUrl: "data/catalog.json",
  imagesUrl: "data/images.json",   // ürün görselleri (yoksa kartlarda harf gösterilir)
  dataDate: "13 Kasım 2026 (oyun kategorisi: 11 Aralık 2026)",

  analytics: {
    mode: "off",

    goatcounter: {
      domain: ""
      // Örnek: "laptop-rehberi.goatcounter.com"
    },

    plausible: {
      domain: "",
      apiHost: "https://plausible.io"
      // Örnek domain: "laptoprehberi.github.io"
    },

    custom: {
      endpoint: ""
      // POST { event, department, ts } gönderilir. Endpoint IP saklamamalı.
    }
  }
};
