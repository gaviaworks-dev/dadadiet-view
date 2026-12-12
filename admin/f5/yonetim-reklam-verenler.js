/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-verenler.js · uyarlama: birebir */
/* Reklam verenler listesi · YÜKLEYİCİ — kabuk bu dosyayı ROTA ADINDAN bulur (`yonetim.reklam-verenler`).
   Liste sözleşmesi A5'inki: arama, çip, sıralama, sayfa ve kolon adresleri sunucudan `data-a5-git` ile
   gelir; sürücü `public/f5/a5-panel.js`. Sektör satırındaki "Sil" gerçek form gönderimidir ve kitin
   onay penceresini açar; sürücü `public/f5/a4-liste.js`. İki sürücü de yakalama evresinde çalışır ve
   ikinci kez yüklenirse kendini atlar. */
(function () {
  'use strict';
  ['/dadadiet-view/f5/a5-panel.js', '/dadadiet-view/f5/a4-liste.js'].forEach(function (adres) {
    var s = document.createElement('script');
    s.src = adres;
    s.defer = true;
    document.head.appendChild(s);
  });
})();
