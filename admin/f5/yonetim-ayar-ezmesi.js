/* eklendi: Y30 + Y35 — Özellik Anahtarları ve Ayarlar'ın ezme formlarının onay penceresi (kitin `DM_ONAY`'ı; Dil ayarları
   anahtarının sürücüsü `yonetim-diller-index.js` kalıbı: olay PENCEREDE yakalanır, kitin anahtar maketi koşmaz). */
/**
 * Sözleşme markup'ta, form başına (`form[data-ezme]`):
 *   data-ezme-ad · data-ezme-anahtar · data-ezme-once (okunur eski değer) · data-ezme-aciklama · data-ezme-yasal (isteğe bağlı)
 * - Anahtar (checkbox `[data-ezme-anahtar-girdi]`) değişince: işaret eski hâline döner, pencere "Eski → Yeni" + açıklama (+ yasal
 *   uyarı) yazar; onaylanırsa formun `deger`i yazılır ve form gider.
 * - Metin/sayı alanlı form gönderilince: aynı pencere, yeni değer alanın değeri.
 * - "Sunucu değerine dön" (`button[name=eylem][value=sunucuya-don]`): pencere sunucu değerini yazar.
 * Pencere yoksa (kit yüklenmedi) form onaysız gider; sunucu her durumda doğrular.
 */
(function () {
  'use strict';

  function onayla(form, sonra, eylem, gonder) {
    var ad = form.getAttribute('data-ezme-ad') || '';
    var once = form.getAttribute('data-ezme-once') || '';
    var aciklama = form.getAttribute('data-ezme-aciklama') || '';
    var yasal = form.getAttribute('data-ezme-yasal') || '';
    var anahtar = form.getAttribute('data-ezme-anahtar') || '';
    var metin = (yasal ? 'UYARI — ' + yasal + ' ' : '') + ad + ' (' + anahtar + '): ' + once + ' → ' + sonra + '.' + (aciklama ? ' ' + aciklama : '') +
      (eylem === 'sunucuya-don' ? ' Paneldeki değer silinir; sunucu (.env) değeri geçerli olur.' : ' Değer veritabanında tutulur ve .env değerini ezer.');
    if (typeof window.DM_ONAY !== 'function') { gonder(); return; }
    window.DM_ONAY(eylem === 'sunucuya-don' ? 'Sunucu değerine dönülsün mü?' : 'Değiştirilsin mi?', metin, eylem === 'sunucuya-don' ? 'Sunucu değerine dön' : 'Değiştir', function (evet) {
      if (evet) gonder();
    });
  }

  function gonderFormu(form, eylem) {
    var e = form.querySelector('input[type=hidden][name=eylem]');
    if (e) e.value = eylem;
    form.setAttribute('data-ezme-onaylandi', '');
    HTMLFormElement.prototype.submit.call(form);
  }

  window.addEventListener('change', function (e) {
    var girdi = e.target instanceof HTMLInputElement && e.target.hasAttribute('data-ezme-anahtar-girdi') ? e.target : null;
    /* Girdi formun içinde (Özellik Anahtarları) ya da `form=` ile bağlı (Ayarlar: form düzeninin dışındaki gizli form). */
    var form = girdi && girdi.form && girdi.form.hasAttribute('data-ezme') ? girdi.form : null;
    if (!form) return;
    e.stopPropagation();
    var yeni = girdi.checked;
    girdi.checked = !yeni;
    onayla(form, yeni ? 'Açık' : 'Kapalı', 'yaz', function () {
      form.elements.namedItem('deger').value = yeni ? '1' : '0';
      girdi.checked = yeni;
      gonderFormu(form, 'yaz');
    });
  }, true);

  window.addEventListener('submit', function (e) {
    var form = e.target instanceof HTMLFormElement && e.target.hasAttribute('data-ezme') ? e.target : null;
    if (!form || form.hasAttribute('data-ezme-onaylandi')) return;
    e.preventDefault();
    e.stopPropagation();
    var dugme = e.submitter;
    var eylem = dugme && dugme.name === 'eylem' ? dugme.value : 'yaz';
    if (eylem === 'sunucuya-don') {
      onayla(form, form.getAttribute('data-ezme-sunucu') || '', eylem, function () { gonderFormu(form, eylem); });
      return;
    }
    var alan = form.elements.namedItem('deger');
    if (!alan) return;
    if (typeof alan.reportValidity === 'function' && !alan.reportValidity()) return;
    var birim = form.getAttribute('data-ezme-birim');
    onayla(form, alan.value + (birim ? ' ' + birim : ''), eylem, function () { gonderFormu(form, eylem); });
  }, true);
}());
