/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-kalici-silme.js · uyarlama: rota listesi Blade'de (<liste>.silme-ozeti), confirm() yedeği kaldırıldı (DM_ONAY tek pencere) */
/**
 * Kalıcı silme onayı — ORTAK sürücü (G KN5b). Kalıcı silinen kayıtların listelerinin satırındaki ve
 * toplu çubuğundaki Sil ile bu kayıtların formundaki silme düğmesi bunu kullanır.
 * Sayfa `<head>`inde `@include('parcalar.yonetim.kalici-silme-varliklar')`, düğmede
 * `@include('parcalar.yonetim.kalici-silme', …)` (öznitelikler).
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adresler düğmenin özniteliklerinden okunur.
 *
 * Uçların adresi JS'te değil Blade'dedir: rota adları `<liste>.silme-ozeti` · `<liste>.sil` · `<liste>.index`
 * (`parcalar.yonetim.kalici-silme`). Onay penceresi yalnız kitin `DM_ONAY`ıdır (panel standardı:
 * `confirm()` yasak); kit yoksa hiçbir şey gönderilmez.
 * Düğmenin sözleşmesi:
 *   data-kalici-sil        pencerenin içeriğini veren uç (`…/silme-ozeti`)
 *   data-kalici-sil-id     tek kayıt; yoksa düğmenin formundaki işaretli `idler[]` (toplu çubuk)
 *   data-kalici-sil-adres  forma bağlı olmayan düğmede silme ucu (`…/<id>/sil`, POST)
 *   data-kalici-sil-geri   onunla gönderilen dönüş adresi (listenin kendisi)
 * Pencerenin başlığını, metnini ve düğmesini sunucu yazar ("Emin misin?", "Bu işlem geri alınamaz.
 * … da silinecek.", "Sil"); silme ucu aynı planı koşar. Sayım alınamazsa hiçbir şey gönderilmez.
 * Onay gelince forma bağlı gönderme düğmesi kendi formuyla (`formaction` satırın ucunu taşır),
 * forma bağlı olmayan düğme jetonu kitin `dada-kimlik` meta'sından alan gizli bir formla gönderilir.
 */
(function () {
  'use strict';

  if (window.DM_KALICI_SIL) return;

  function idler(d) {
    var id = d.getAttribute('data-kalici-sil-id');
    if (id) return [id];
    var kutular = d.form ? d.form.elements.namedItem('idler[]') : null;
    if (!kutular) return [];
    if (kutular.length === undefined) kutular = [kutular];

    return [].filter.call(kutular, function (k) { return k.checked; }).map(function (k) { return k.value; });
  }

  function jeton() {
    var m = document.querySelector('meta[name="dada-kimlik"]');
    try {
      var j = m ? JSON.parse(m.getAttribute('content') || '{}').csrf : '';
      if (j) return j;
    } catch (h) { /* meta okunamadı; sayfadaki jetona düşülür */ }
    var i = document.querySelector('input[name="_token"]');

    return i ? i.value : '';
  }

  function gonder(d) {
    if (d.form && d.type === 'submit') {
      if (typeof d.form.requestSubmit === 'function') return d.form.requestSubmit(d);
      d.removeAttribute('data-kalici-sil');
      return d.click();
    }
    var adres = d.getAttribute('data-kalici-sil-adres');
    if (!adres) return;
    var f = document.createElement('form');
    f.method = 'post';
    f.action = adres;
    f.hidden = true;
    [['_token', jeton()], ['geri', d.getAttribute('data-kalici-sil-geri') || '']].forEach(function (a) {
      var i = document.createElement('input');
      i.type = 'hidden';
      i.name = a[0];
      i.value = a[1];
      f.appendChild(i);
    });
    document.body.appendChild(f);
    f.submit();
  }

  function sor(d) {
    var ozet = d.getAttribute('data-kalici-sil');
    var secili = idler(d);
    if (!ozet || !secili.length) return;
    var u = new URL(ozet, window.location.origin);
    secili.forEach(function (id) { u.searchParams.append('idler[]', id); });
    /* Sayım sürerken ikinci basış ikinci pencere açmasın; gönderimden önce düğme yeniden açılır
       (devre dışı düğme formun `eylem` alanını göndermez). */
    d.disabled = true;
    fetch(u.pathname + u.search, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (y) { if (!y.ok) throw new Error(String(y.status)); return y.json(); })
      .then(function (o) {
        d.disabled = false;
        if (!o || !o.adet) throw new Error('bos');
        if (typeof window.DM_ONAY !== 'function') throw new Error('onay');
        /* `engelli`: seçilenlerin hiçbiri silinemez (ör. üyesi olan program, Y20); pencere yalnız nedeni gösterir. */
        window.DM_ONAY(o.baslik, o.metin, o.dugme, function (evet) { if (evet && !o.engelli) gonder(d); });
      })
      .catch(function () {
        d.disabled = false;
        if (typeof window.DM_TOAST === 'function') {
          window.DM_TOAST('Silinecek veri sayılamadı; hiçbir şey silinmedi. Sayfayı yenileyip yeniden dene.', 'hata');
        }
      });
  }

  /* Yakalama evresinde: kitin ve liste sürücülerinin aynı düğmedeki davranışları (satır silme
     kalıbı, `data-islem`) koşmaz. */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-kalici-sil]') : null;
    if (!d || d.disabled) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    sor(d);
  }, true);

  window.DM_KALICI_SIL = sor;
})();
