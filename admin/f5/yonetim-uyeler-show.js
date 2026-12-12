/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-uye-detay.js · uyarlama: A4 sürücüsü yok (yazmalar gizli formlara `form=` ile bağlı gerçek gönderim); sunucunun bildirimi D'nin `parcalar.yonetim.bildirim` tostunda; onay `data-uy-onay` + kitin `DM_ONAY`ı (`confirm()` yasak); ekran sürücüsü rota adından (`yonetim.uyeler.show`) */
/**
 * Üye detayı — sekmeler, adres ve onay.
 *
 * 1 · Sekmeyi panel.js sürer (`aria-controls` → pano). Burası adresteki `#yetki-ve-hesap` gibi bir adla o sekmeyi açar,
 *     seçimi adrese yazar ve sekmeye ait öğeleri — yan sütunun kartları (`data-ud-yan`) ve ana kartın işlem çubuğu
 *     (`data-ud-cubuk`) — seçili sekmeyle birlikte açıp kapar. Adres boşsa sunucunun açtığı sekme kalır.
 * 2 · `data-uy-onay` taşıyan gönderme düğmesi (Engelle, Oturumu kapat) kitin onay penceresini açar; onaylanırsa düğme
 *     kendi formuyla gönderilir. Kit yoksa hiçbir şey gönderilmez.
 */
(function () {
  'use strict';

  var sekmeler = [].slice.call(document.querySelectorAll('[data-ud-sekme]'));
  var sekmeyeAit = [].slice.call(document.querySelectorAll('[data-ud-yan], [data-ud-cubuk]'));

  function yanEsitle() {
    var secili = sekmeler.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    var kod = secili ? secili.getAttribute('data-ud-sekme') : '';
    sekmeyeAit.forEach(function (o) {
      o.hidden = (o.getAttribute('data-ud-yan') || o.getAttribute('data-ud-cubuk')) !== kod;
    });
    if (typeof window.DM_EYLEM_CUBUGU === 'function') window.DM_EYLEM_CUBUGU();
  }

  function sec(sekme) {
    sekmeler.forEach(function (t) {
      var bu = t === sekme;
      t.setAttribute('aria-selected', bu ? 'true' : 'false');
      t.classList.toggle('aktif', bu);
      t.tabIndex = bu ? 0 : -1;
      var pano = document.getElementById(t.getAttribute('aria-controls'));
      if (pano) pano.hidden = !bu;
    });
    yanEsitle();
  }

  function adrestenSec(ilkAcilis) {
    var ad = '';
    try { ad = decodeURIComponent((window.location.hash || '').replace(/^#/, '')); } catch (e) { ad = ''; }
    if (ad === '') {
      if (!ilkAcilis && sekmeler[0]) sec(sekmeler[0]);
      return;
    }
    var hedef = sekmeler.filter(function (t) { return t.getAttribute('data-ud-sekme') === ad; })[0];
    if (hedef) sec(hedef);
  }

  function adreseYaz() {
    var secili = sekmeler.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    if (!secili) return;
    var ad = secili === sekmeler[0] ? '' : '#' + secili.getAttribute('data-ud-sekme');
    if ((window.location.hash || '') === ad) return;
    history.replaceState(null, '', window.location.pathname + window.location.search + ad);
  }

  if (sekmeler.length) {
    var ray = sekmeler[0].closest('[role="tablist"]');
    if (ray) {
      ['click', 'keyup'].forEach(function (olay) {
        ray.addEventListener(olay, function () { setTimeout(function () { yanEsitle(); adreseYaz(); }, 0); });
      });
    }
    window.addEventListener('hashchange', function () { adrestenSec(false); });
    document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { adrestenSec(true); }, 0); });
  }

  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('button[data-uy-onay]') : null;
    if (!d) return;
    if (d.getAttribute('data-uy-onaylandi') === '1') { d.removeAttribute('data-uy-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function') return;
    window.DM_ONAY(d.getAttribute('data-uy-onay-baslik') || 'Emin misin?', d.getAttribute('data-uy-onay'),
      d.getAttribute('data-uy-onay-dugme') || 'Onayla', function (evet) {
        if (!evet || !d.form) return;
        if (typeof d.form.requestSubmit === 'function') { d.form.requestSubmit(d); return; }
        d.setAttribute('data-uy-onaylandi', '1');
        d.click();
      });
  }, true);
}());
