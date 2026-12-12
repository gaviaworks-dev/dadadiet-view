/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-uyeler.js · uyarlama: liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`; G `a4-liste.js` + "sunucunun sonucu" bölümü orada); burada yalnız durum çiplerinin adres gezinmesi (`data-uye-git`) ve ana sekmelerin adresle açılması (`#panel-kullanicilari`); ekran sürücüsü rota adından (`yonetim.uyeler.index`) */
/**
 * Üyeler — durum çip satırı ve ana sekmeler (Üyeler · Panel kullanıcıları).
 *
 * 1 · Durum çipi sekmeyi ADRESLE açar (`?sekme=…`; liste sunucuda süzülür). Tıklama PENCEREDE yakalanır: panel.js
 *     çipi yerinde çevirmesin, kitin şerit süzgeci satır metnini süzmesin.
 * 2 · Ana sekmeyi panel.js sürer (`aria-controls` → pano). Burası yalnız adresteki `#panel-kullanicilari` ile o sekmeyi
 *     açar ve seçimi adrese yazar; sekme bağla paylaşılabilir, geri dönüşte kaybolmaz (G).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-uye-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(git.getAttribute('data-uye-git'));
  }, true);

  var sekmeler = [].slice.call(document.querySelectorAll('[data-uy-ana]'));
  if (!sekmeler.length) return;

  function sec(sekme) {
    sekmeler.forEach(function (t) {
      var bu = t === sekme;
      t.setAttribute('aria-selected', bu ? 'true' : 'false');
      t.classList.toggle('aktif', bu);
      t.tabIndex = bu ? 0 : -1;
      var pano = document.getElementById(t.getAttribute('aria-controls'));
      if (pano) pano.hidden = !bu;
    });
  }

  function adrestenSec() {
    var ad = (window.location.hash || '').replace(/^#/, '');
    var hedef = sekmeler.filter(function (t) { return t.getAttribute('data-uy-ana') === ad; })[0];
    if (hedef) sec(hedef);
  }

  function adreseYaz() {
    var secili = sekmeler.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0];
    if (!secili) return;
    var ad = secili === sekmeler[0] ? '' : '#' + secili.getAttribute('data-uy-ana');
    if ((window.location.hash || '') === ad) return;
    history.replaceState(null, '', window.location.pathname + window.location.search + ad);
  }

  var ray = sekmeler[0].closest('[role="tablist"]');
  if (ray) {
    ['click', 'keyup'].forEach(function (olay) {
      ray.addEventListener(olay, function () { setTimeout(adreseYaz, 0); });
    });
  }
  window.addEventListener('hashchange', adrestenSec);
  document.addEventListener('DOMContentLoaded', function () { setTimeout(adrestenSec, 0); });
}());
