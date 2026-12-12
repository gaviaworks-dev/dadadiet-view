/* Deploy-7d (BULGU-05): kanon kitinin (`kanon/admin-kit.js`, BAYT kopya — elle değişmez, KanonHashKapisiTest) görsel kırpma sürücüsü
   `document`teki `change` dinleyicisinde `input[type="file"][accept*="image"]` seçicisiyle her dosya girdisine bağlanır; PDF de kabul eden
   belge/ek girdilerinde (sohbet ataçı, Dosyalar kutusu, danışan tahlili) PDF seçimini "Yalnız görsel dosyası seçilebilir" diye siler.
   Bu girdiler `data-gorsel-kit="kapali"` taşır: değişiklik olayı süresince (yakalama evresinde, kitten önce) `accept`teki "image" türleri
   geçici olarak uzantıya çevrilir — kitin seçicisi eşleşmez; olay bitince (`window` köpürme evresi + güvenlik için sonraki tik) özgün değer
   geri konur. Seçici kapalıyken çalıştığı için kullanıcıya görünür etkisi yoktur; öbür dinleyiciler (önizleme, boyut denetimi) aynen çalışır. */
(function () {
  'use strict';
  const SECICI = 'input[type="file"][data-gorsel-kit="kapali"]';
  const geriKoy = (g) => {
    if (g && g.dataset.gorselKitAccept !== undefined) {
      g.setAttribute('accept', g.dataset.gorselKitAccept);
      delete g.dataset.gorselKitAccept;
    }
  };
  document.addEventListener('change', (e) => {
    const g = e.target && e.target.matches && e.target.matches(SECICI) ? e.target : null;
    if (!g || g.dataset.gorselKitAccept !== undefined) return;
    const accept = g.getAttribute('accept') || '';
    if (!/image/i.test(accept)) return;
    g.dataset.gorselKitAccept = accept;
    g.setAttribute('accept', accept.replace(/image\/(jpeg|jpg)/gi, '.jpg').replace(/image\/png/gi, '.png').replace(/image\/webp/gi, '.webp').replace(/image\/[\w.+-]+/gi, ''));
    window.addEventListener('change', () => geriKoy(g), { once: true });
    setTimeout(() => geriKoy(g), 0);
  }, true);
})();
