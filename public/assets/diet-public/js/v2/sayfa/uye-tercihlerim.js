/* V2 Tercihlerim (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/moduller-tercihlerim.js (Düzenle penceresi).
   Taşınan: grubun penceresindeki seçenek seçimi (aria-pressed; tek/çoklu seçim `js/v2/ortak.js`), çoklu seçimde dışlayıcı değerin tek
   başına kalması ("Kısıtlamam yok", "Yok"), boş sayı alanının gönderilmemesi.
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): DD.demo tercih deposu, hedefin istemcide yeniden hesabı, rıza anahtarı, birim ve bildirim
   anahtarlarının yerel kaydı. Kayıt canlı uca gider: pencerenin formu `PATCH uye.tercihlerim.guncelle` (`alanlar[...]`). */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  /* Dışlayıcı değer seçilince öbürleri, öbürü seçilince dışlayıcı kalkar (ortak.js aria-pressed'i çevirdikten sonra) */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-coklu-secim][data-dislayici] > button');
    if (!b) return;
    const k = b.parentElement, d = k.dataset.dislayici;
    setTimeout(() => {
      if (b.getAttribute('aria-pressed') !== 'true') return;
      k.querySelectorAll('button').forEach((x) => {
        if (x !== b && (b.dataset.deger === d || x.dataset.deger === d)) x.setAttribute('aria-pressed', 'false');
      });
    });
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-tercih-form]');
    if (!f) return;
    f.querySelectorAll('input[data-uretilen]').forEach((x) => x.remove());
    const ekle = (ad, deger) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = ad; i.value = deger; i.dataset.uretilen = ''; f.appendChild(i); };
    f.querySelectorAll('[data-tek-secim][data-alan]').forEach((k) => {
      const s = k.querySelector('button[aria-pressed="true"]');
      if (s) ekle('alanlar[' + k.dataset.alan + ']', s.dataset.deger);
    });
    f.querySelectorAll('[data-coklu-secim][data-alan]').forEach((k) => {
      k.querySelectorAll('button[aria-pressed="true"]').forEach((s) => ekle('alanlar[' + k.dataset.alan + '][]', s.dataset.deger));
    });
    f.querySelectorAll('input[type=number][name^="alanlar["], select[name^="alanlar["]').forEach((i) => { i.disabled = i.value === ''; });
    if (!f.querySelector('[name^="alanlar["]:not(:disabled)')) { e.preventDefault(); if (window.DD && DD.toast) DD.toast(UM('tercihlerim_kaydetmek_icin_bir_secim_yap', 'Kaydetmek için bir seçim yap.'), 'hata'); }
  });
})();
