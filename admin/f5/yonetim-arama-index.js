/* kaynak: DadaGastro@9911d7ed98:public/f5/a1-ortak.js · uyarlama: yalnız sunucu gezinmesi (`data-a1-adres` → `data-ar-git`; `/dadadiet-view/f5/yonetim-ceviri-eksikleri-index.js` ile aynı kalıp); arama kutusu gerçek GET formu, satır düğmeleri gizli formlara `form=` ile bağlı gerçek gönderim (`data-a1-post` gerekmez); arama kutusunda Enter formun adresine `q` ekleyerek gider (kitin şerit süzgeci Enter'ı yutuyordu); ekran sürücüsü rota adından (`yonetim.arama.index`) */
/**
 * Arama Yönetimi — liste SUNUCUDA süzülür ve sayfalanır. Sekmeler, "Temizle", sayfa düğmeleri ve dışa aktarım
 * gidecekleri adresi `data-ar-git` ile taşır; tıklama PENCEREDE yakalanır (kitin şerit süzgeci satır metnini
 * temizlemesin, panel.js sekmeyi yerinde çevirmesin). Arama kutusu gerçek GET formudur (`data-ar-arama`); Enter
 * yakalama evresinde formun alanlarıyla (`sekme`, `q`) adrese çevrilir — boş kutu `q`yu düşürür.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-ar-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(git.getAttribute('data-ar-git'));
  }, true);

  window.addEventListener('keydown', function (e) {
    var girdi = e.target instanceof HTMLInputElement ? e.target : null;
    var form = girdi && e.key === 'Enter' ? girdi.closest('form[data-ar-arama]') : null;
    if (!form) return;
    e.preventDefault();
    e.stopPropagation();
    var u = new URL(form.getAttribute('action'), window.location.href);
    new FormData(form).forEach(function (deger, ad) {
      deger = String(deger).trim();
      if (deger) u.searchParams.set(ad, deger);
    });
    window.location.assign(u.pathname + u.search);
  }, true);
}());
