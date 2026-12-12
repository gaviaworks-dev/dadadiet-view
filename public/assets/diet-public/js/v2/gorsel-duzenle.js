/* Görsel düzenleme bileşeni (`components/v2/gorsel-duzenle.blade.php`; inbox Görev 26): profil fotoğrafı ve kapak görselinin kamera ve
   çarpı düğmeleri. Panel Profilim ve üye kabuğu bandı ortak kullanır.
   - [data-gorsel-sec="#girdi"]: dosya girdisini açar (girdi formun içinde, seçim sayfa betiğinin `change` dinleyicisine düşer).
     [data-ac] taşıyan kamera düğmesi örtüsünü `js/v2/ortak.js` ile açar; burada iş yok.
   - [data-gorsel-kaldir]: `#gorselKaldirOnay` onay penceresi (başlık/metin düğmenin data-onay-*'ından); onaylanınca düğmede
     `gorsel:kaldir` olayı (bubbles, detail.tur) — kaldırmanın kendisi sayfa betiğinde. Odak, gizlenen çarpıdan aynı görselin kamerasına geçer. */
(function () {
  'use strict';
  let bekleyen = null;
  const pencere = () => document.getElementById('gorselKaldirOnay');
  function bildir(x) {
    const tur = x.dataset.gorselKaldir;
    x.dispatchEvent(new CustomEvent('gorsel:kaldir', { bubbles: true, detail: { tur } }));
    const kap = x.parentElement, kamera = kap && kap.querySelector('[data-gorsel-duzenle="' + tur + '"]');
    if (kamera) kamera.focus();
  }
  document.addEventListener('click', (e) => {
    const sec = e.target.closest('[data-gorsel-sec]');
    if (sec) {
      const g = sec.dataset.gorselSec && document.querySelector(sec.dataset.gorselSec);
      if (g) g.click();
      return;
    }
    const x = e.target.closest('[data-gorsel-kaldir]');
    if (x) {
      const o = pencere(), DD = window.DD || {};
      if (!o || !DD.ac) { if (window.confirm(x.dataset.onayBaslik || '')) bildir(x); return; }
      bekleyen = x;
      o.querySelector('#gorselKaldirOnay-b').textContent = x.dataset.onayBaslik || '';
      o.querySelector('#gorselKaldirOnay-m').textContent = x.dataset.onayMetin || '';
      DD.ac(o);
      /* `DD.ac` ilk düğmeye (pencerenin kapat çarpısı) odaklanır; yıkıcı olmayan seçenek "Vazgeç" öne alınır */
      const vazgec = o.querySelector('.modal-ayak-cubuk [data-kapat]');
      if (vazgec) vazgec.focus();
      return;
    }
    if (e.target.closest('[data-gorsel-kaldir-onayla]')) {
      const o = pencere(), DD = window.DD || {};
      if (DD.kapat) DD.kapat(o); else if (o) o.hidden = true;
      if (bekleyen) bildir(bekleyen);
      bekleyen = null;
    }
  });
})();
