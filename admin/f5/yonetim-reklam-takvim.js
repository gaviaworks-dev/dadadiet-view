/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-takvim.js · uyarlama: birebir */
/* F5 · A5 · YÜKLEYİCİ — asıl sürücü `public/f5/a5-panel.js` (süzgeç çipleri ve sekme rayı `data-a5-git` ile gezinir).
   `App\Http\Middleware\KabukKimligi::ekranBetigi()` betiği ROTA ADINDAN bulur (`yonetim.reklam-takvim` →
   yonetim-reklam-takvim.js); yayın takviminin kendi davranışı yok, sayfa yalnız okur. Kalıp `yonetim-reklam.js`. */
(function () {
  if (window.__a5PanelYuklendi) return;
  window.__a5PanelYuklendi = true;
  var s = document.createElement('script');
  s.src = '/dadadiet-view/f5/a5-panel.js';
  s.defer = true;
  document.head.appendChild(s);
})();
