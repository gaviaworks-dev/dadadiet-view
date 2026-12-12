/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-puf-noktalari-form.js#L121-127 · uyarlama: §3 durum → yayın tarihi; Püf formundan bağımsız (`parcalar.yonetim.yayin-karti`), öznitelik `data-yayin-durum` / `data-yayin-durum-alani` (G `data-pf-durum*`) */
/**
 * YAYIN KARTI — Yayın tarihi alanı yalnız Durum = Yayında iken görünür. Alan `data-yayin-durum-alani="<kod>"`
 * taşır; seçicinin değeri o koda eşitken açık, değilken `hidden`. Sunucu ilk hâli aynı kuralla basar
 * (betik koşmasa da doğru alan görünür); betik yalnız seçim değişince günceller.
 */
(function () {
  'use strict';

  function kur() {
    document.querySelectorAll('select[data-yayin-durum]').forEach(function (durum) {
      var kart = durum.closest('.kart') || durum.form || document;
      function tarihAlani() {
        kart.querySelectorAll('[data-yayin-durum-alani]').forEach(function (a) {
          a.hidden = a.getAttribute('data-yayin-durum-alani') !== durum.value;
        });
      }
      durum.addEventListener('change', tarihAlani);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();
