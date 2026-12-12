/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-taksonomi.js · uyarlama: SIRA bloğu G'nin bu dosyasından (a1-ortak.js'in sıra kalıbıyla); yalnız SIRA (kitin L10'u her `[data-mn-liste]`e `DM_TEKRAR_KUR` ile); ekran sürücüsü rota adından (`yonetim.menu.index`); Deploy-7: "Öğe ekle" kaydedilmemiş değişikliği sorar (kitin `DM_ONAY`ı) */
/**
 * admin-menu — SIRA: her menü listesi (üst menü, her açılır menü, footer ve çekmecenin her grubu) kendi içinde tutamaktan
 * sürüklenir, kanon kitinin L10 kalıbıyla. Kit L10'u yalnız `satir-ekle` düğmesinin bildirdiği listeye kendiliğinden bağlar; bu
 * ekranda öğe sunucuda eklenir (`mnEkle` formu), liste kitin kurulum yüzeyiyle (`DM_TEKRAR_KUR`) bağlanır. Kit sunucuya yazmaz:
 * kalıcı kayıt "Menüyü kaydet"tedir (kartların gizli `sira[]` girdileri DOM sırasıyla gider). `DOMContentLoaded` kitten sonra gelir.
 *
 * ÖĞE EKLE: düğme ayrı `mnEkle` formunu gönderir (sayfa yenilenir). `mnForm`da kaydedilmemiş değişiklik varsa önce kitin onay
 * penceresi sorar; kit yoksa düğme olduğu gibi gönderir.
 */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof window.DM_TEKRAR_KUR === 'function') {
      document.querySelectorAll('[data-mn-liste]').forEach(function (liste) { window.DM_TEKRAR_KUR(liste); });
    }

    var form = document.getElementById('mnForm');
    var ekle = document.getElementById('mnEkle');
    if (!form || !ekle) return;
    var degisti = false;
    form.addEventListener('input', function () { degisti = true; });
    form.addEventListener('change', function () { degisti = true; });
    /* Sürükleyerek sıralama `input` üretmez; liste düzeni değişince de kirli say. */
    document.querySelectorAll('[data-mn-liste]').forEach(function (liste) {
      new MutationObserver(function () { degisti = true; }).observe(liste, { childList: true });
    });

    document.addEventListener('click', function (e) {
      var d = e.target.closest ? e.target.closest('button[form="mnEkle"]') : null;
      if (!d || !degisti || typeof window.DM_ONAY !== 'function') return;
      e.preventDefault();
      window.DM_ONAY('Kaydedilmemiş değişiklik var',
        'Öğe eklenince sayfa yenilenir ve kaydedilmemiş değişiklikler kaybolur. Önce "Menüyü kaydet"e basabilirsin.',
        'Yine de ekle', function (evet) {
          if (!evet) return;
          degisti = false;
          if (typeof ekle.requestSubmit === 'function') return ekle.requestSubmit(d);
          var i = document.createElement('input');
          i.type = 'hidden';
          i.name = d.name;
          i.value = d.value;
          ekle.appendChild(i);
          ekle.submit();
        });
    });
  });
}());
