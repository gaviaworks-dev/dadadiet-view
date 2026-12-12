/* Dip engeli ölçüsü — TEK KAYNAK (8-cerez, 13.11). Dipteki sabit yüzeylerin (çerez bandı, alt sekme çubuğu, sihirbaz ayağı, reklam alt
   bandı, işlem çubukları) sağ alt köşedeki kalemlerin altına giren yüksekliği. Çağıranlar:
     · v2 `js/v2/kenar-dugmeler.js` (başa dön + sohbet, `--kenar-engel`)
     · eski nesil düzen `js/paylasilan/eski-kenar-engel.js` (`#toTop`/`.to-top`, `--kenar-engel`)
   CSS formülü iki yerde aynı: kalem tabanı ile (engel + 12)'nin büyüğü.
   olc(sol, cerezSol): `sol` kalem sütununun sol sınırı (bugün innerWidth − 92 payı); `cerezSol` çerez bandı için düğmenin GERÇEK sol kenarı
   — >1024'te bant düğmenin yanında biter (`css/paylasilan/cerez-bandi-konum.css`) ve onu kaldırmaz, dar ekranda altına uzanan bant kaldırır. */
(function () {
  'use strict';
  const ENGEL = '#cookieBanner,.alt-cubuk,.bottom-nav,.sihirbaz-ayak,.alt-yapiskan,.rd-actbar,.actbar,.rk-std-altbar';
  const gorunur = (o) => !o.hidden && o.getClientRects().length > 0 && getComputedStyle(o).visibility !== 'hidden';
  function olc(sol, cerezSol) {
    let engel = 0;
    document.querySelectorAll(ENGEL).forEach((o) => {
      if (!gorunur(o)) return;
      /* Alttan yapışan öğe kendi bottom payıyla (ör. alt sekme çubuğunun üstünde) yapışmış olabilir */
      const st = getComputedStyle(o), r = o.getBoundingClientRect(), konum = st.position, alt = st.bottom === 'auto' ? null : parseFloat(st.bottom) || 0;
      const dipte = konum === 'fixed' || (konum === 'sticky' && alt !== null && r.bottom >= innerHeight - alt - 2);
      const sinir = o.id === 'cookieBanner' && cerezSol != null ? cerezSol : sol;
      if (dipte && r.height > 0 && r.top < innerHeight && r.right > sinir) engel = Math.max(engel, Math.round(innerHeight - r.top));
    });
    return engel;
  }
  window.DDDipEngel = { ENGEL, gorunur, olc };
})();
