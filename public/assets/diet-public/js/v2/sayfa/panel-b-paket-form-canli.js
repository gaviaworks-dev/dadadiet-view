/* V2 hizmet paketi formu (F4a panel-ticari): prototipin `assets/js/sayfa/panel-b-paket-form.js` dosyasının canlı karşılığı.
   Donör: dadadiet-prototip @e22f726 (`ciz()`: seans başına fiyat notu + "Profilde Görünüm" önizlemesi, aynı markup). Form sunucuya
   gönderilir (prototipte demo durumuna yazılıyordu); durum kartı ve ilk önizleme sunucuda basılır, burada yalnız yazdıkça güncellenir.
   Taşınmayan (demo): `PB.*` durumu, `?id=` okuma, yerel kayıt ve tostlar (canlıda sunucu bildirimi). */
(function () {
  'use strict';
  const TUR = { online: 'Online', yuzyuze: 'Yüz yüze', ikisi: 'Online ve yüz yüze' };
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tl = (n) => (window.DD && DD.bicim && DD.bicim.para ? DD.bicim.para(n || 0, Number.isInteger(Number(n || 0)) ? 0 : 2) : '₺' + n);
  function ciz() {
    const $ = (id) => document.getElementById(id);
    if (!$('paketForm')) return;
    const ad = $('pAd').value.trim(), aciklama = $('pAciklama').value.trim(), seans = +$('pSeans').value, sure = +$('pSure').value, tur = $('pTur').value, fiyat = +$('pFiyat').value;
    $('pFiyatNot').textContent = fiyat && seans ? 'Paketin tamamının fiyatı. Seans başına ' + tl(Math.round((fiyat / seans) * 100) / 100) + '.' : 'Paketin tamamının fiyatı.';
    $('pOnizleme').innerHTML = '<h3>' + kac(ad || 'Paket Adı') + '</h3><p>' + kac(aciklama || 'Paket içeriği burada görünür.') + '</p>' +
      '<p><span class="rozet olumlu">' + kac(TUR[tur] || 'Online') + '</span> <span class="rozet pasif">' + (seans || 0) + ' seans · ' + sure + ' dk</span></p><div class="alt-satir"><b>' + tl(fiyat) + '</b></div>';
  }
  /* 7f-panel-2: prototipin `PB.formGecerli` (`panel-b-ortak.js`) kuralı — kitin alan denetimi, hata alanın altında ("Bu alan zorunlu."),
     odak ilk hatada, tek tost; geçersiz form sunucuya gitmez. Sunucu doğrulaması (`HizmetPaketiKaydetIstegi`) yedek olarak aynen durur. */
  function gecerli(f) {
    let ilk = null;
    f.querySelectorAll('.alan .alan-girdi,.alan .alan-secim,.alan .alan-metin').forEach((g) => { if (g.offsetParent !== null && window.DM_ALAN_DENETLE && !window.DM_ALAN_DENETLE(g) && !ilk) ilk = g; });
    if (ilk) { ilk.focus(); if (window.DD && DD.toast) DD.toast('Kaydedilmedi, zorunlu alanları doldur.', 'hata'); }
    return !ilk;
  }
  const kur = () => {
    const f = document.getElementById('paketForm');
    if (!f) return;
    f.addEventListener('input', ciz); f.addEventListener('change', ciz);
    f.addEventListener('submit', (e) => { if (!gecerli(f)) { e.preventDefault(); e.stopImmediatePropagation(); } });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
