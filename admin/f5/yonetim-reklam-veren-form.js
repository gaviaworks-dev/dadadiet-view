/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-veren-form.js · uyarlama: birebir */
/**
 * Reklam veren formu · sayfa sürücüsü — kabuk bu dosyayı ROTA ADINDAN bulur (`yonetim.reklam-veren-form`)
 * ve kitten ÖNCE koşar.
 *  · Kayıt bildirimi: sunucunun sonucu formun `data-bildirim`inde ("Marka kaydedildi." ya da "Değişiklik
 *    yoktu; kayıt aynı kaldı."), tür `data-bildirim-tur`da; kitin `DM_TOAST`u `DOMContentLoaded`da hazır.
 *  · "Arşive al" / "Arşivden çıkar" gerçek form gönderimidir ve kitin onay penceresini açar (A4 sürücüsü).
 *  · Birincil temsilci tek seçimdir: biri işaretlenince öbürleri kalkar (sunucu da en çok birini kabul eder).
 *    Temsilci öğeleri tekrarlı grupla sonradan eklenir; dinleyici belgededir.
 *  · Marka rengi ortak renk alanıdır (`x-yonetim.renk-alani`, sürücüsü `f5/yonetim-renk-alani.js`).
 */
(function () {
  'use strict';
  var s = document.createElement('script');
  s.src = '/dadadiet-view/f5/a4-liste.js';
  s.defer = true;
  document.head.appendChild(s);

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.matches || !t.matches('[data-temsilci-birincil]') || !t.checked) return;
    document.querySelectorAll('[data-temsilci-birincil]').forEach(function (k) { if (k !== t) k.checked = false; });
  });

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('rvForm');
    var metin = form ? form.getAttribute('data-bildirim') : '';
    if (metin && typeof window.DM_TOAST === 'function') window.DM_TOAST(metin, form.getAttribute('data-bildirim-tur') || 'basarili');
  });
})();
