/* Public araçlar ortak: bant görseli, kanon --bant-gorsel üzerinden basılır (satır içi stil yazılmaz). */
(function () {
  'use strict';
  document.querySelectorAll('[data-bant-gorsel]').forEach((e) => {
    e.style.setProperty('--bant-gorsel', 'url("' + new URL(e.dataset.bantGorsel, document.baseURI).href + '")');
  });
  /* Açık başlayan akordeon kalemi: kanon gövdeyi max-height ile açar */
  document.querySelectorAll('.akordeon-kalem.acik .akordeon-govde').forEach((g) => { g.style.maxHeight = g.scrollHeight + 'px'; });
  /* [data-toast] dinleyicisi yalnız `ortak.js`te (d7-mesaj: burada ikinci kez bağlanıp çift toast basıyordu) */
  /* Canlı (Faz 2 parite): sunucunun etkin bastığı sekme (hesaplayıcı rayı, `aria-current="page"`) taşan rayda görünür alana ortalanır;
     prototipte yalnız ilk sekme (Günlük Kalori) örneklendiği için karşılığı yok (liste betiği yalnız `?param=` seçimini ortalar). */
  document.querySelectorAll('.sekme-ray .sekme[aria-current="page"]').forEach((sekme) => {
    for (let kap = sekme.parentElement; kap && kap !== document.body; kap = kap.parentElement) {
      if (kap.scrollWidth > kap.clientWidth + 1) {
        kap.scrollLeft += sekme.getBoundingClientRect().left - kap.getBoundingClientRect().left - (kap.clientWidth - sekme.offsetWidth) / 2;
        break;
      }
      if (kap.classList.contains('sekme-ray')) break;
    }
  });
})();
