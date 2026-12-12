/* kaynak: DadaGastro@956acb363b:public/f5/a5-panel.js · uyarlama: yok */
/* ═══════════════════════════════════════════════════════════════════════
   F5 · A5 · PANEL SÜRÜCÜSÜ — donörün maket kilidini gerçek uca bağlar.
   ───────────────────────────────────────────────────────────────────────
   Kapsam: A5'in 19 ekranı. Kanon (`public/kanon/*`) ve `public/panel/*`
   DEĞİŞTİRİLMEZ; bu dosya onların ÜSTÜNE, YAKALAMA EVRESİNDE koşar.

   🔴 NEDEN YAKALAMA EVRESİ: `admin-kit.js` kendi başlığında yazıyor —
      "⚠ Betik FORM GÖNDERMEZ. Maket kilidi: hiçbir eylem sunucuya gitmez,
       'kaydedildi' bir görsel geri bildirimdir".
   Yani panelin kaydet · sil · yayınla · satır · toplu işlem davranışlarının
   TAMAMI bugün yalan yüzey. Kanonun dinleyicisi kabarma evresinde duruyor;
   biz yakalama evresinde durur, `stopImmediatePropagation` ile onun sırasını
   almadan ÖNCE gerçek ucu çağırırız. Ters sırada bağlansaydık toast "maket"
   der, sunucuya hiçbir şey gitmezdi.

   🔴 ADRESİ BU BETİK HESAPLAMAZ. Her denetim, gideceği adresi sunucudan
   `data-a5-git` ile alır (`App\Servisler\Yonetim\A5\ListeAdresleri`). İki
   ayrı adres hesabı (biri PHP'de biri burada) ayrıştığı gün ekranın
   gösterdiği küme ile düğmenin gittiği küme farklı olurdu ve hiçbir kapı
   bunu göremezdi.

   🔴 `stopPropagation` DELEGASYONU ÖLDÜRÜR (ölçülmüş kayıt). Donörün kendi
   formu tıklamayı yutabildiği için dinleyici `document`e DEĞİL, yakalama
   evresinde `document`e bağlanır ve hedefi `closest()` ile arar — böylece
   araya giren hiçbir dinleyici bizi atlatamaz.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* Aynı sayfaya iki kez enjekte edilirse ikinci kurulum atlanır.
     🔴 Bayrak `window`da, DOM'da DEĞİL: kaydedilmiş bir render DOM'u
     "zaten kuruldum" sandırıp dinleyiciyi hiç bağlamıyordu (ölçülmüş kayıt). */
  if (window.__a5PanelKuruldu) return;
  window.__a5PanelKuruldu = true;

  var KOK = document.body;
  if (!KOK || !KOK.classList.contains('yetkili')) return;

  function jeton() {
    var m = document.querySelector('meta[name="dada-kimlik"]');
    if (!m) return '';
    try { return (JSON.parse(m.getAttribute('content')) || {}).csrf || ''; } catch (e) { return ''; }
  }

  function git(adres) { window.location.assign(adres); }

  /* ── SUNUCU SONUCU — toplu · sil · eylem ortak gönderimi ──────────────
     🔴 ÖLÇÜLDÜ (karar 52.2): `fetch` yönlendirmeyi kendisi izleyince sunucunun
     iletisi (flash) o arka plan isteğinde tüketiliyor, yenilenen sayfa iletisiz
     açılıyordu — işlem yapılıyor, kullanıcı sonucu görmüyordu. `redirect:
     'manual'` yönlendirmeyi izlemez; ileti yenilenen sayfada basılır.
     Yönlendirme yoksa sunucu işlemi reddetmiştir (ör. `abort_if(…, 422, …)`):
     hiçbir şey yenilenmez, ileti tost olarak gösterilir, düğme yeniden açılır.
     Yalnız 422'nin iletisi sunucunun kendi cümlesidir; öbür durumların
     çerçeve iletisi İngilizce olduğu için genel cümle basılır.
     🔴 ÖLÇÜLDÜ (karar 63.2): opak yönlendirmenin hedefi okunamıyor; formdan
     silme aynı adresi yenileyip boş "Yeni …" formu açıyordu. Düğme gideceği
     adresi `data-a5-sonra` ile taşıyorsa oraya gidilir, ileti orada basılır. */
  function gonder(adres, g, d) {
    fetch(adres, {
      method: 'POST', body: g, credentials: 'same-origin', redirect: 'manual',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).then(function (r) {
      if (r.type === 'opaqueredirect' || r.ok) {
        var sonra = d.getAttribute('data-a5-sonra');
        if (sonra) git(sonra); else window.location.reload();
        return;
      }
      return r.json().catch(function () { return null; })
        .then(function (o) { reddedildi(d, r.status === 422 ? o : null); });
    }).catch(function () { reddedildi(d, null); });
  }

  /* ── KRİTİK EYLEM KİTİN ONAYINI BEKLER (karar 66.1) ────────────────────
     🔴 ÖLÇÜLDÜ: Paket formunda "Paketi arşivle" (`data-kritik` +
     `data-a5-eylem`) kitin onay penceresini açıyor, ama sürücü isteği aynı
     tıkta gönderiyordu (pencere 24 ms, POST 24 ms); kayıt arşivleniyor,
     "Vazgeç"in etkisi olmuyordu. Kitin L8b kapısı `data-kritik`i yakalama
     evresinde sorar ve onaydan sonra düğmeyi `data-kritik-onaylandi="1"` ile
     YENİDEN tıklar. Sürücü o ikinci tıkı bekler: onaylanmamış kritik tıkta
     hiçbir şey yapmaz ve yayılımı kesmez, pencereyi kit açar. Kitin kendi
     kapısı olan eylemlerde (`sil`, `yikici`) L8b susar; orada beklenmez. */
  function kitinOnayiBekleniyor(d) {
    var k = d.closest('[data-kritik]');
    return !!k && k.getAttribute('data-kritik-onaylandi') !== '1'
      && !k.matches('[data-eylem="yikici"], [data-eylem="sil"], [data-islem="sil"]');
  }

  function kitOnayladi(d) { return !!d.closest('[data-kritik-onaylandi="1"]'); }

  /* ── GERİ ALINAMAYAN TOPLU İŞLEM KİTİN PENCERESİNİ BEKLER (karar 72.1) ──
     🔴 ÖLÇÜLDÜ: Kuponlar'da toplu "Sil" hiçbir pencere açmadan siliyordu:
     sürücü tıkı yakalama evresinde alıp 28–36 ms'de gönderiyordu, "Vazgeç"
     diyecek yer yoktu (`kuponlar` 12 → 11). Kitin toplu kalıbı işlemi
     `onaySor(ad + '?', n + ' satıra uygulanacak.', 'Uygula')` ile sorar ve
     pencereyi `window.DM_ONAY` olarak verir; geri çağrı Vazgeç'te `false`
     ile gelir. Onay isteyen işlem sunucuya gidecek adıyla (`data-a5-toplu`)
     bildirilir; öbür toplu işlemler tıkta gider. Kit yoksa yerli `confirm`
     sorar: onaysız silme hiçbir yolda yok. */
  var TOPLU_ONAYLI = ['sil'];

  function topluOnayla(d, n, surdur) {
    if (kitOnayladi(d) || TOPLU_ONAYLI.indexOf(d.getAttribute('data-a5-toplu')) === -1) { surdur(); return; }
    var ad = (d.getAttribute('data-ad') || d.textContent || 'İşlem').trim();
    if (typeof window.DM_ONAY === 'function') {
      window.DM_ONAY(ad + '?', n + ' satıra uygulanacak.', 'Uygula', function (evet) { if (evet) surdur(); });
    } else if (window.confirm(ad + '? ' + n + ' satıra uygulanacak.')) surdur();
  }

  function reddedildi(d, o) {
    d.disabled = false;
    var metin = 'İşlem tamamlanamadı. Sayfayı yenileyip yeniden dene.';
    var hatalar = o && o.errors ? Object.keys(o.errors) : [];
    var sunucu = hatalar.length ? o.errors[hatalar[0]][0] : (o && o.message);
    if (typeof sunucu === 'string' && sunucu) metin = sunucu;
    if (typeof window.DM_TOAST === 'function') window.DM_TOAST(metin, 'hata');
  }

  /* ── 1 · ARAMA — sunucuya gider ────────────────────────────────────────
     Donörün girdisi bir formun içinde DEĞİL; Enter hiçbir yere gitmiyordu.
     Adres kalıbı sunucudan geliyor (`__Q__` yer tutucusu). */
  document.addEventListener('keydown', function (e) {
    var g = e.target && e.target.closest && e.target.closest('[data-a5-ara]');
    if (!g || e.key !== 'Enter') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    git(g.getAttribute('data-a5-ara').replace('__Q__', encodeURIComponent(g.value || '')));
  }, true);

  /* Arama kutusu boşaltılıp odak bırakılırsa süzgeç de kalkar — yoksa
     kullanıcı metni siler ve liste eski aramada donmuş kalırdı. */
  document.addEventListener('change', function (e) {
    var g = e.target && e.target.closest && e.target.closest('[data-a5-ara]');
    if (!g) return;
    var suan = new URL(window.location.href).searchParams.get('q') || '';
    if ((g.value || '') === suan) return;
    git(g.getAttribute('data-a5-ara').replace('__Q__', encodeURIComponent(g.value || '')));
  }, true);

  /* ── 2·3·4·5 · SÜZGEÇ · SIRALAMA · SAYFALAMA · KOLON ───────────────────
     Hepsi tek sözleşme: `data-a5-git`. Kolon onay kutusu da buradan geçer
     (donörde `<input type="checkbox">`, `click` ile yakalanır). */
  document.addEventListener('click', function (e) {
    var d = e.target && e.target.closest && e.target.closest('[data-a5-git]');
    if (!d || d.disabled) return;
    /* Bağ (`<a href>`) zaten gidiyor; ona dokunma. */
    if (d.tagName === 'A') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    git(d.getAttribute('data-a5-git'));
  }, true);

  /* ── seçim kutuları · toplu işlem şeridi ──────────────────────────────
     Donörün `panel.js`i şeridi kendi açıyor ama sayacı bizim seçimimizden
     haberdar değil; sayıyı da biz yazarız ki "0 kayıt seçildi" deyip 3 kayıt
     değiştiren bir şerit doğmasın. */
  function seciliIdler() {
    return Array.prototype.slice.call(document.querySelectorAll('[data-a5-secim]:checked'))
      .map(function (x) { return x.value; });
  }

  function seridiTazele() {
    var serit = document.querySelector('[data-a5-toplu-uc]');
    if (!serit) return;
    var n = seciliIdler().length;
    var sayac = serit.querySelector('[data-rol="secim-sayisi"]');
    if (sayac) sayac.textContent = String(n);
    if (n > 0) serit.removeAttribute('hidden'); else serit.setAttribute('hidden', '');
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-a5-tumunu-sec]')) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-a5-secim]'), function (x) { x.checked = t.checked; });
      seridiTazele();

      return;
    }
    if (t.closest('[data-a5-secim]')) seridiTazele();
  }, true);

  /* ── 6 · TOPLU İŞLEM — seçili satırların HEPSİ, DB'de ─────────────────
     `fetch` ile POST: ölçüt "ağ isteği + satırların değişmesi". Yanıt
     yönlendirme döndüğü için sayfa yeniden yüklenir ve değişiklik EKRANDA
     görünür — "kaydettim" deyip listeyi tazelememek, yalanın yumuşak hâli. */
  document.addEventListener('click', function (e) {
    var d = e.target && e.target.closest && e.target.closest('[data-a5-toplu]');
    if (!d) return;
    var serit = d.closest('[data-a5-toplu-uc]');
    if (!serit || kitinOnayiBekleniyor(d)) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    var idler = seciliIdler();
    if (!idler.length) return;

    var g = new FormData();
    g.append('_token', jeton());
    g.append('islem', d.getAttribute('data-a5-toplu'));
    idler.forEach(function (id) { g.append('secim[]', id); });

    /* Bazı toplu işlemler SEÇİLİ SATIRDAN BAŞKA bir şey de ister: "Ata"
       kime atanacağını bilmeden çağrılamaz. Şeridin içindeki
       `data-a5-toplu-alan` taşıyan her denetim, adını o öznitelikten alıp
       gövdeye eklenir — betiğe alan adı GÖMÜLMEZ, sunucu söyler. */
    Array.prototype.forEach.call(serit.querySelectorAll('[data-a5-toplu-alan]'), function (alan) {
      g.append(alan.getAttribute('data-a5-toplu-alan'), alan.value || '');
    });

    topluOnayla(d, idler.length, function () {
      d.disabled = true;
      gonder(serit.getAttribute('data-a5-toplu-uc'), g, d);
    });
  }, true);

  /* ── SATIR SİLME — donörün onay kapısı KANONDA, biz yalnız ucu bağlarız.
     `admin-kit.js`in `data-islem="sil"` onayı kabarma evresinde koşuyor;
     onaylanmış silme bize `data-a5-sil` ile geliyor. Onayı burada ikinci kez
     sormak, kanonun kendi kapısını yok saymak olurdu — ama onaysız da
     silinmemeli: kanonun onayı gelmediyse kendi `confirm`umuz devreye girer. */
  document.addEventListener('click', function (e) {
    var d = e.target && e.target.closest && e.target.closest('[data-a5-sil]');
    if (!d || kitinOnayiBekleniyor(d)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var sil = function () {
      var g = new FormData();
      g.append('_token', jeton());
      g.append('_method', 'DELETE');
      d.disabled = true;
      gonder(d.getAttribute('data-a5-sil'), g, d);
    };
    /* Kit zaten sorduysa ikinci kez sorulmaz (çift kapı). Y32: sunucunun sayılı metni varsa (`data-a5-sil-metin`) kitin
       penceresi (`DM_ONAY`) onu yazar; yoksa genel onay. */
    if (kitOnayladi(d)) { sil(); return; }
    var metin = d.getAttribute('data-a5-sil-metin');
    if (metin && typeof window.DM_ONAY === 'function') {
      window.DM_ONAY('Emin misin?', metin, 'Sil', function (evet) { if (evet) sil(); });
      return;
    }
    if (!window.confirm(metin || 'Bu kayıt silinecek. Onaylıyor musun?')) return;
    sil();
  }, true);

  /* ── SATIR İÇİ DURUM EYLEMLERİ (onayla · reddet · durdur · çalıştır …) ──
     Tek uç, tek sözleşme: `data-a5-eylem="<uç adresi>"` + isteğe bağlı
     `data-a5-veri` (JSON). Gövde sunucuya gider; sunucu neyin serbest
     olduğuna kendi karar verir (yetki gizli girdide değil, ucun İÇİNDE). */
  document.addEventListener('click', function (e) {
    var d = e.target && e.target.closest && e.target.closest('[data-a5-eylem]');
    if (!d || d.disabled || kitinOnayiBekleniyor(d)) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    var g = new FormData();
    g.append('_token', jeton());
    var ham = d.getAttribute('data-a5-veri');
    if (ham) {
      try {
        var o = JSON.parse(ham);
        Object.keys(o).forEach(function (k) { g.append(k, o[k]); });
      } catch (err) { /* bozuk veri ucu çağırmayı engellemez, alan boş gider */ }
    }
    d.disabled = true;
    gonder(d.getAttribute('data-a5-eylem'), g, d);
  }, true);

  /* ── KAYDET · TASLAK · YAYINLA — KİTİN MAKET KİLİDİNİN TAM MERKEZİ ────
     🔴 ÖLÇÜLDÜ. `public/kanon/admin-kit.js` (satır ~824):

         var eylem = d.getAttribute('data-eylem');
         if (['kaydet','yayinla','taslak'].indexOf(eylem) === -1) return;
         e.preventDefault();
         …
         toast('Kaydedildi.');

     Yani bu üç `data-eylem` değerinden birini taşıyan HER düğme, gerçek bir
     `<form method="POST">` içinde otururken bile GÖNDERİLMİYOR ve ekrana
     "Kaydedildi." yazıyor. Yalan yüzeyin en pahalı biçimi: yönetici kaydettiğini
     sanıp sayfadan çıkıyor. Yazma kapısı bunu `a5-entegrasyon-kaydet`te
     yakaladı — satır 0→0, hiçbir hata mesajı yok.

     Kanon değiştirilemez ve donörün özniteliği de silinmez; sürücü YAKALAMA
     evresinde araya girer, kitin dinleyicisine sıra gelmeden yayılımı keser ve
     formu GERÇEKTEN gönderir. `requestSubmit(d)` düğmenin kendi `name`/`value`
     çiftini de taşır — "Taslak kaydet" düğmeleri durumu böyle bildiriyor.

     🔴 GERÇEK UCU OLMAYAN DÜĞMEYE DOKUNULMAZ: form yoksa ya da form POST
     değilse kitin kendi davranışı kalır. Bağlanmamış bir ekranda kiti susturmak,
     "kaydedildi" demeyen ama kaydetmeyen bir düğme üretirdi — aynı yalanın
     sessiz hâli. */
  document.addEventListener('click', function (e) {
    var d = e.target && e.target.closest
      && e.target.closest('[data-eylem="kaydet"],[data-eylem="taslak"],[data-eylem="yayinla"]');
    if (!d) return;
    var form = d.form || (d.closest && d.closest('form'));
    if (!form || String(form.getAttribute('method') || '').toUpperCase() !== 'POST') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (form.requestSubmit) form.requestSubmit(d.type === 'submit' ? d : undefined);
    else form.submit();
  }, true);

  /* ── FORM EKRANLARI — zengin metin alanı ──────────────────────────────
     Donörün gövde alanı `contenteditable` bir `<div>`; adı yok, form onu
     GÖNDEREMEZ. Markupa gizli girdi EKLEMEK yasak (türetilmiş DOM bayt
     kopyadır), bu yüzden içerik gönderim anında forma DOM'a dokunmadan
     eklenir: `FormData` elle kurulur ve `fetch` ile yollanır.

     🔴 Gerçek `<form method="POST">` yolu ÖNCE denendi ve yalnız burada
     yetmiyor: `contenteditable` bir form denetimi değildir. Diğer bütün
     alanlar `name` taşıdığı için normal gönderimle gidiyor; JS yalnız
     `contenteditable` olan formlarda devreye giriyor. */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.hasAttribute || !f.hasAttribute('data-a5-zengin')) return;
    var alan = f.querySelector('[data-a5-govde]');
    if (!alan) return;
    var gizli = f.querySelector('input[name="' + alan.getAttribute('data-a5-govde') + '"]');
    if (gizli) { gizli.value = alan.innerHTML; return; }  // gizli girdi varsa normal gönderim

    e.preventDefault();
    e.stopImmediatePropagation();
    var g = new FormData(f);
    g.append(alan.getAttribute('data-a5-govde'), alan.innerHTML);
    fetch(f.getAttribute('action'), {
      method: 'POST', body: g, credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).then(function (r) {
      if (r.redirected) { window.location.assign(r.url); return; }
      window.location.reload();
    });
  }, true);

  /* ── AÇILIŞTA: şeridi ve kolon kutularını gerçek duruma getir ─────────── */
  seridiTazele();
})();
