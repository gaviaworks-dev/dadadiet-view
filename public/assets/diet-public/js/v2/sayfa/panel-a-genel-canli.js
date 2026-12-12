/* V2 Genel Bakış (F4a panel-kabuk): prototipin `assets/js/sayfa/panel-a-genel.js` dosyasının canlıya taşınan parçası.
   Donör: dadadiet-prototip @e22f726. Kartlar, sayaçlar ve satırlar sunucuda basılır (GenelBakisPanosu); burada yalnız prototipin
   `#isTum` davranışı kalır: iş listesi ilk 6 satırı gösterir, düğme kalanı açar ve "Daralt" ile geri alır. Pro çekmecesi
   (`panel_pro` GİZLE) ve demo durumu (`PA.*`, `pa:degisti`) taşınmadı. */
(function () {
  'use strict';
  const kur = () => {
    const d = document.getElementById('isTum'), liste = document.getElementById('isListe');
    if (!d || !liste) return;
    const fazla = [].slice.call(liste.querySelectorAll('.ayar-satir[hidden]'));
    let tam = false;
    d.addEventListener('click', () => {
      tam = !tam;
      fazla.forEach((s) => { s.hidden = !tam; });
      d.textContent = tam ? d.dataset.daralt : d.dataset.tumu;
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
