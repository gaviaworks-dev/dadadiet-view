/* kaynak: DadaGastro@f38af276fe:public/f5/a1-ortak.js · uyarlama: yalnız sekme gezinmesi (`data-a1-adres` → `data-yasal-sekme`; `/dadadiet-view/f5/yonetim-sayfalar.js` ile aynı kalıp); ekran sürücüsü rota adından (`yonetim.yasal.index`) */
/**
 * admin-yasal — KUYRUK SEKMELERİ. Sekme bir sunucu kümesidir: düğme sunucunun hesapladığı adrese gider
 * (`?sekme=`; şeritte gizli işareti var). Yakalama evresinde koşar: panel.js'in aynı düğmedeki sekme davranışı koşmaz.
 */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-yasal-sekme]') : null;
    if (!el || el.tagName !== 'BUTTON') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.location.href = el.getAttribute('data-yasal-sekme');
  }, true);
}());
