/* V2 Raporlar (F4a panel-ticari): prototipin `assets/js/sayfa/panel-b-raporlar.js` dosyasının canlı karşılığı.
   Donör: dadadiet-prototip @e22f726. Panolar, sayaçlar ve tablolar sunucuda basılır (`DiyetisyenRaporlari`); sekme geçişini panel.js
   yapar. Burada yalnız: seçili sekmenin sayaç satırı (`<template id="raporKpi-<sekme>">`), adres çubuğunda `?sekme=` (prototip
   `history.replaceState`), "Bu raporu indir" bağının sekmesi (sunucu CSV'si; kayıt yoksa prototipteki uyarı tostu) ve Gelir sekmesinin
   12 aylık çizgi grafiği (`DD.grafik.cizgi`, veri `#raporGrafikVeri`). Taşınmayan (demo): `PA.d()` hesapları, `PA.csvIndir`. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  function kur() {
    const ray = $('raporSekme'), kpi = $('raporKpi'), indir = document.querySelector('[data-rapor="csv"]');
    if (!ray || !kpi) return;
    let secili = (ray.querySelector('[aria-selected="true"]') || ray.querySelector('.sekme')).id.slice(2);
    function goster(r, adres) {
      secili = r;
      const t = $('raporKpi-' + r);
      if (t) kpi.innerHTML = t.innerHTML;
      if (indir && indir.dataset.adres) indir.href = indir.dataset.adres + '?sekme=' + encodeURIComponent(r);
      if (adres) {
        const u = new URL(location.href);
        if (r === 'randevu') u.searchParams.delete('sekme'); else u.searchParams.set('sekme', r);
        history.replaceState(null, '', u);
      }
    }
    /* Tıklama da ok tuşu da panel.js'te `aria-selected`i değiştirir: tek kaynak o nitelik. */
    new MutationObserver(() => {
      const t = ray.querySelector('[aria-selected="true"]');
      if (t && t.id.slice(2) !== secili) goster(t.id.slice(2), true);
    }).observe(ray, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    if (indir) {
      indir.addEventListener('click', (e) => {
        const t = $('raporKpi-' + secili);
        if (t && t.dataset.csvBos) { e.preventDefault(); if (window.DD && DD.toast) DD.toast(t.dataset.csvBos, 'uyari'); }
      });
    }
    const g = $('raporGrafik'), veri = $('raporGrafikVeri');
    if (g && veri && window.DD && DD.grafik) {
      try { DD.grafik.cizgi(g, JSON.parse(veri.textContent)); } catch (hata) { /* grafik verisi bozuksa kart boş kalır */ }
    }
    goster(secili, false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
