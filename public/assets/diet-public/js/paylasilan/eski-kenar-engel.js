/* Eski nesil düzen (`layouts.public`, `layouts.uye`) sağ alt kalemleri için dip engeli (8-cerez, 13.11). v2'deki `kenar-dugmeler.js`
   ölçüsünün aynısı, aynı yardımcıdan (`dip-engel.js`): görünür dip yüzeyinin gerçek üst kenarı `--kenar-engel`e yazılır; CSS
   (`css/paylasilan/cerez-bandi-konum.css`, ≤1024) bant açıkken `.to-top`u bunun 12 px üstüne kaldırır, bant kapanınca kural düşer. */
(function () {
  'use strict';
  const DIP = window.DDDipEngel;
  if (!DIP) return;
  const kok = document.documentElement;
  const dugme = () => document.querySelector('#toTop, .to-top');
  let bekliyor = false;
  function olc() {
    bekliyor = false;
    const d = dugme();
    const dSol = d && d.getClientRects().length ? d.getBoundingClientRect().left : innerWidth - 22 - 54;
    kok.style.setProperty('--kenar-engel', DIP.olc(innerWidth - 92, Math.min(innerWidth - 22 - 54, dSol)) + 'px');
  }
  const iste = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(olc); } };
  addEventListener('scroll', iste, { passive: true });
  addEventListener('resize', iste);
  document.addEventListener('transitionend', (e) => { if (e.target.matches && e.target.matches(DIP.ENGEL)) iste(); }, true);
  if (window.MutationObserver) {
    new MutationObserver((k) => { if (k.some((m) => m.target.matches && m.target.matches(DIP.ENGEL))) { iste(); setTimeout(iste, 260); } })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  }
  if (document.readyState === 'complete') iste(); else addEventListener('load', iste);
  iste();
})();
