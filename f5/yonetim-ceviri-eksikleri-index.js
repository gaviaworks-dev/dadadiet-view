/* kaynak: DadaGastro@f38af276fe:public/f5/a1-ortak.js · uyarlama: yalnız sunucu gezinmesi (`data-a1-adres` → `data-ce-git`, arama `data-ce-arama`; `/dadadiet-view/f5/yonetim-uyeler-index.js` ile aynı kalıp); ekran sürücüsü rota adından (`yonetim.ceviri-eksikleri.index`) */
/**
 * Çeviri Eksikleri — liste SUNUCUDA süzülür, sıralanır ve sayfalanır. Sekmeler, Hedef dil ve İçerik türü çipleri, sıralı başlıklar, "Temizle" ve sayfa düğmeleri gidecekleri
 * adresi `data-ce-git` ile taşır; tıklama PENCEREDE yakalanır (kitin şerit süzgeci satır metnini süzmesin, istemcide sıralamasın, panel.js
 * sekmeyi yerinde çevirmesin). Arama kutusunda Enter, kabın `data-ce-arama` adresine `q` ekleyerek gider (donörde arama `<form>` değil).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-ce-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(git.getAttribute('data-ce-git'));
  }, true);

  window.addEventListener('keydown', function (e) {
    var girdi = e.target instanceof HTMLInputElement ? e.target : null;
    var kap = girdi && e.key === 'Enter' ? girdi.closest('[data-ce-arama]') : null;
    if (!kap) return;
    e.preventDefault();
    e.stopPropagation();
    var u = new URL(kap.getAttribute('data-ce-arama'), window.location.href);
    var q = girdi.value.trim();
    if (q) u.searchParams.set('q', q); else u.searchParams.delete('q');
    window.location.assign(u.pathname + u.search);
  }, true);
}());
