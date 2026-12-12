/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-puf-noktalari.js#L146-157 · uyarlama: §6 seçili satırları dışa aktar (+ public/f5/a1-ortak.js `data-a1-indir`); ekrandan bağımsız tek sürücü — G'de her ekran ailesinin kendi özniteliği vardı (`data-puf-disa-aktar`, `data-a1-indir`, `data-a4-disa`) */
/**
 * DIŞA AKTAR — listenin üst düğmesi ve toplu çubuğun "Dışa aktar"ı (App\Yonetim\Servisler\DisaAktarim).
 *
 * Üst düğme düz bağlantıdır (`<a href="…/disa-aktar?…">`): adres sunucuda listenin açık süzgeciyle kurulur,
 * betik hiç koşmasa da dosya iner. Toplu çubuktaki düğme `data-disa-aktar="<uç adresi>"` taşır; betik
 * düğmenin bulunduğu listenin İŞARETLİ satırlarını (`input[name="idler[]"]:checked`) adrese `idler[]` olarak
 * ekler ve tarayıcının kendi indirme yoluna verir.
 *
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adres markup'tan okunur.
 */
(function () {
  'use strict';

  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-disa-aktar]') : null;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    var u = new URL(d.getAttribute('data-disa-aktar'), window.location.origin);
    var kok = d.closest('[data-sunucu-liste]') || document;
    kok.querySelectorAll('input[name="idler[]"]:checked').forEach(function (k) {
      u.searchParams.append('idler[]', k.value);
    });
    window.location.assign(u.pathname + u.search);
  }, true);
})();
