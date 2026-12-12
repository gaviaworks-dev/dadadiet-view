/* V2 Destek Grupları (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-destek-gruplari.js.
   Prototipte gruplar, üyelik, akış, beğeni, yorum ve şikâyet tarayıcıda (U.yerel) tutulup istemcide çizilir; canlıda hepsini sunucu
   basar ve formlar canlı uçlara gider (`uye.destek-gruplari.*`). Bu betikte kalan yalnız iki istemci davranışı:
     · katılım formunda "Takma adla" seçilince takma ad alanı açılır ve zorunlu olur (prototipteki `change` dinleyicisi);
     · "Şikâyet et" çipi şikâyet modalını açar: formun adresi çipin `data-sikayet`i (gönderi ya da yorum ucu), özet çipin `data-ozet`i.
   K-70: modal başlığı çipin `data-baslik`ı (gönderi / yorum; beş dil, sunucu basar); satır içi yorumlar ve şikâyet açıklaması sunucuda
   (`?yorumlar=<uuid>`, `aciklama`). Taşınmayan (prototipe özgü): demo depo, istemci çizimi, moderatör karşılama gönderisi.
   20-engel (Apple 1.2): "Engelle" çipi aynı modal kalıbıyla onay penceresini (`#dgEngel`) açar: formun adresi çipin `data-engelle`i,
   sorudaki ad çipin `data-ad`ı (metin kalıbı pencerenin `data-metin`i, `:ad` yer tutucusu; sunucu beş dilde basar). */
(function () {
  'use strict';
  const DD = window.DD || {};
  const $ = (s) => document.querySelector(s);

  document.addEventListener('change', (e) => {
    if (e.target.name !== 'gorunen_ad') return;
    const t = $('#dgTakmaAd');
    if (!t) return;
    t.disabled = e.target.value !== 'takma';
    t.required = !t.disabled;
    if (!t.disabled) t.focus();
  });

  /* K-70 uç: çift tıklama çift gönderi/yorum/şikâyet açmasın — gönderilen formun düğmeleri kilitlenir (sunucu PRG ile döner). */
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (!f.matches('#dgYaz, [data-yorum-form], #dgKatilForm, #dgSikayetForm, #dgEngelForm')) return;
    if (f.dataset.gonderildi) { e.preventDefault(); return; }
    f.dataset.gonderildi = '1';
    setTimeout(() => f.querySelectorAll('[type="submit"]').forEach((d) => { d.disabled = true; d.setAttribute('aria-busy', 'true'); }), 0);
  });

  document.addEventListener('click', (e) => {
    const sk = e.target.closest('[data-sikayet]');
    if (!sk) return;
    const f = $('#dgSikayetForm');
    if (!f) return;
    f.reset();
    f.action = sk.dataset.sikayet;
    const ozet = $('#dgSikayetOzet');
    if (ozet) ozet.textContent = sk.dataset.ozet ? '“' + sk.dataset.ozet + '”' : '';
    const baslik = $('#dgSikayet-b');
    if (baslik && sk.dataset.baslik) baslik.textContent = sk.dataset.baslik;
    if (DD.ac) DD.ac('#dgSikayet');
  });

  document.addEventListener('click', (e) => {
    const en = e.target.closest('[data-engelle]');
    if (!en) return;
    const f = $('#dgEngelForm');
    if (!f) return;
    f.action = en.dataset.engelle;
    const metin = $('#dgEngelMetin');
    if (metin) metin.textContent = (metin.dataset.metin || '').replace(':ad', en.dataset.ad || '');
    if (DD.ac) DD.ac('#dgEngel');
  });
})();
