/* V2 Program Başlat (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-program-baslat.js.
   Taşınan: başlangıç günü seçimi (`#pbTarih`, tek seçim `js/v2/ortak.js`) ve altındaki tarih özeti (`#pbTarihOzet`).
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): programın demo listesine yazılması, öncekini duraklat / birlikte sürdür, aktarımdan sonra
   aynı sayfada bugünün öğünlerinin çizimi. Onay canlı form: `uye.plan.start` (başlatma anahtarı + `baslangic`), Beslenme Planım'a döner. */
(function () {
  'use strict';
  document.addEventListener('dd:secim', (e) => {
    if (e.target.id !== 'pbTarih') return;
    const b = e.target.querySelector('button[aria-pressed="true"]'), g = document.getElementById('pbBaslangic'), o = document.getElementById('pbTarihOzet');
    if (!b) return;
    if (g) g.value = b.dataset.deger;
    if (o && b.dataset.ozet) o.textContent = b.dataset.ozet;
  });
})();
