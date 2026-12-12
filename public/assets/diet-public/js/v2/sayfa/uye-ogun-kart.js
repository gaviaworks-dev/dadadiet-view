/* Genel Bakış › Bugünün Öğünleri (PLAN §3.2). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-genel.js (tıklama bölümü).
   Kart sunucuda çizilir (`v2/uye/_ogun/kart.blade.php`); bu dosya yalnız eylemleri uçlara yazar ve kartı yeniler:
     [data-oh-ac]                       → PUT /hesabim/ayarlar/ogun-saatleri { acik: true }
     [data-ogun-durum][data-ogun-kalem] → POST /hesabim/ogunler/{tur}/isaret { durum: yedi | atladi }
   Yalnız kartın içindeki düğmeler dinlenir (başka ekranların `data-ogun-durum`u kendi betiğinde). */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  const toast = (m, t) => (DD.toast ? DD.toast(m, t) : null);
  const csrf = () => (DD.csrf ? DD.csrf() : (document.querySelector('meta[name="csrf-token"]') || {}).content || '');
  const istek = (adres, yontem, govde) => fetch(adres, {
    method: yontem, credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify(govde),
  }).then((y) => { if (!y.ok) throw new Error(String(y.status)); return y.json(); });
  const yenile = () => setTimeout(() => location.reload(), 900);
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : null);

  document.addEventListener('click', (e) => {
    const kart = e.target.closest('[data-ogun-kart]');
    if (!kart) return;
    if (e.target.closest('[data-oh-ac]')) {
      istek(kart.dataset.ohAyarUc, 'PUT', { acik: true })
        .then(() => { toast(UM('ogun_kart_ogun_hatirlaticin_acildi_saatlerini', 'Öğün hatırlatıcın açıldı. Saatlerini Ayarlar › Öğün Saatlerim’den düzenleyebilirsin.')); yenile(); })
        .catch(() => toast(UM('ogun_kart_ogun_hatirlaticisi_acilamadi_biraz_sonra', 'Öğün hatırlatıcısı açılamadı. Biraz sonra yeniden dene.'), 'hata'));
      return;
    }
    const d = e.target.closest('[data-ogun-durum][data-ogun-kalem]');
    if (!d || d.disabled) return;
    const tur = d.dataset.ogunKalem, durum = d.dataset.ogunDurum === 'atladi' ? 'atladi' : 'yedi';
    const ad = d.dataset.ohAd || '';
    d.disabled = true;
    istek(kart.dataset.ohIsaretUc.replace('__TUR__', encodeURIComponent(tur)), 'POST', { durum, istemci_anahtari: uuid() })
      .then(() => {
        toast(durum === 'atladi' ? (ad || UM('ogun_kart_ogun', 'Öğün')) + ' atlandı olarak işaretlendi.'
          : (ad || UM('ogun_kart_ogun', 'Öğün')) + ' yendi olarak işaretlendi' + (kart.dataset.ohPlanli === '1' ? '; günlük takibine yazıldı.' : '. Ne yediğini Günlük Takibim’e ekleyebilirsin.'));
        yenile();
      })
      .catch(() => { d.disabled = false; toast(UM('ogun_kart_isaret_kaydedilemedi_biraz_sonra_yeniden', 'İşaret kaydedilemedi. Biraz sonra yeniden dene.'), 'hata'); });
  });
})();
