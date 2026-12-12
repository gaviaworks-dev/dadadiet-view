/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-performans.js · uyarlama: birebir */
/* F5 · A5 · YÜKLEYİCİ — asıl sürücü `public/f5/a5-panel.js`.
   `App\Http\Middleware\KabukKimligi::ekranBetigi()` yalnız `public/f4/`e ve
   yalnız ROTA ADINDAN türeyen ada bakıyor (`yonetim.yasal` → yonetim-yasal.js).
   Brifim betiklerimi `public/f5/a5-*.js` diye tanımlıyor; ikisi ancak böyle
   buluşuyor. `lead'e istek:` `ekranBetigi()` `f5/`e de baksın — o gün bu 19
   yükleyici silinir. Sürücü tek dosya; 19 kopya, 19 ayrı bozulma demekti. */
(function () {
  if (window.__a5PanelYuklendi) return;
  window.__a5PanelYuklendi = true;
  var s = document.createElement('script');
  s.src = '/dadadiet-view/f5/a5-panel.js';
  s.defer = true;
  document.head.appendChild(s);
})();
