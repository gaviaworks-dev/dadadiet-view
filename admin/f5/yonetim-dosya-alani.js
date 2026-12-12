/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-dosya-alani.js · uyarlama: yorumlardaki Gastro dosya adları */
/**
 * ORTAK DOSYA ALANI — SÜRÜCÜ (G9 · 13, Beyar). Bileşen: `parcalar/yonetim/dosya-alani.blade.php`.
 *
 * `[data-dosya-alani]` taşıyan her alanı sürer; hangi formda durduğuna bakmaz.
 *
 * · Bırakma alanına tıklamak ya da "Dosya seç" (odakta Enter/Space) dosya seçicisini açar; sürükle-bırak aynı yola
 *   girer. Seçilen dosya alanın KENDİ girdisine yazılır ve formun kendi düğmesiyle gider.
 * · Tür ve boyut sunucunun kuralından basılan `data-uzantilar` · `data-azami-kb` ile önden denetlenir; reddedilen
 *   seçim girdide kalmaz (önceki kabul geri gelir) ve sunucunun kendi cümlesi (`data-hata-*`) alanın hata satırına
 *   yazılır. Sunucu doğrulaması yine aynıdır; bu yalnız kullanıcıyı gönderimden önce uyarır.
 * · Kabul edilen dosya bırakma alanının yerine ad · boyut · tür ikonu · "Kaldır" satırıyla görünür; kayıtlı ek o sürede
 *   gizlenir (yeni dosya kayıtta onun yerine geçer). "Kaldır" seçimi bırakır, kayıtlı ek ve bırakma alanı geri gelir.
 * · Kitin ve ek dosyanın (`diet-ek.js`; G'deki KÖ-D2 `gastro-ek-d.js` D'de yok) dinleyicileri bu alana girmez: yakalama evresinde
 *   durdurulur (görsel alanının kalıbı, `yonetim-gorsel-alani.js`). KÖ-D2 "bu bir makettir" diyor, kit `accept`inde
 *   "image" geçen girdiyi kırpmaya sokuyor — ikisi de bu bileşende yanlış.
 * · Girdinin `change`i burada durduğu için sayfanın kendi sürücüsü (ör. dosyayı hemen yükleyen bir ekran
 *   sürücüsü) onu duymaz. Onun yerine girdiden iki olay yayılır: `dosya-alani:secildi` (denetimden
 *   geçen dosya, `detail.dosya`) ve `dosya-alani:kaldirildi` (kullanıcı "Kaldır"a bastı). Sayfa sürücüsü alanı
 *   `dosya-alani:bosalt` olayıyla (girdiden ya da alanın içinden) odak çalmadan boşaltır; bu yol olay yaymaz.
 */
(function () {
  'use strict';
  if (window.__DM_DOSYA_ALANI) return;
  window.__DM_DOSYA_ALANI = true;

  var kabul = new WeakMap();   /* girdi → son kabul edilen dosya */

  function durdur(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function kutusu(el) { return el && el.closest ? el.closest('[data-dosya-alani]') : null; }
  function girdisi(kutu) { return kutu.querySelector('input[type="file"]'); }
  function parca(kutu, sec) { return kutu.querySelector(sec); }
  function uzanti(ad) { var m = /\.([^.]+)$/.exec(ad || ''); return m ? m[1].toLowerCase() : ''; }

  function ikon(uz) {
    if (uz === 'pdf') return 'fa-file-pdf';
    if (/^(jpe?g|png|webp|gif|svg|avif)$/.test(uz)) return 'fa-file-image';
    if (uz === 'csv') return 'fa-file-csv';
    if (/^xlsx?$/.test(uz)) return 'fa-file-excel';
    if (/^(mp4|mov|webm)$/.test(uz)) return 'fa-file-video';
    return 'fa-file';
  }
  function boyutMetni(bayt) {
    if (bayt >= 1048576) return (bayt / 1048576).toFixed(1).replace('.', ',') + ' MB';
    return Math.max(1, Math.round(bayt / 1024)) + ' KB';
  }

  function dosyayiYaz(girdi, dosya) {
    try {
      var dt = new DataTransfer();
      if (dosya) dt.items.add(dosya);
      girdi.files = dt.files;
      return true;
    } catch (h) {
      if (!dosya) girdi.value = '';
      return false;
    }
  }

  /* Hata satırı alanın kendisinin (`.alan-hata`); sunucunun önceki cümlesi de orada durur. */
  function hataYaz(kutu, metin) {
    var alan = kutu.closest('.alan');
    var p = alan && alan.querySelector('[data-dosya-hata]');
    if (!p) return;
    var yazi = p.querySelector('span') || p;
    yazi.textContent = metin || '';
    p.hidden = !metin;
    p.classList.toggle('goster', !!metin);
    p.setAttribute('role', metin ? 'alert' : 'status');
    alan.classList.toggle('hatali', !!metin);
  }

  function goster(kutu, dosya) {
    var birak = parca(kutu, '.birak-alani');
    var secili = parca(kutu, '[data-dosya-secili]');
    var kayitli = parca(kutu, '[data-dosya-kayitli]');
    if (!dosya) {
      if (secili) secili.hidden = true;
      if (birak) birak.hidden = false;
      if (kayitli) kayitli.hidden = false;
      return;
    }
    var uz = uzanti(dosya.name);
    var i = parca(kutu, '[data-rol="dosya-ikon"]');
    if (i) i.className = 'fa-solid ' + ikon(uz);
    parca(kutu, '[data-rol="dosya-ad"]').textContent = dosya.name;
    var eski = kayitli && kayitli.querySelector('.as-metin b');
    parca(kutu, '[data-rol="dosya-bilgi"]').textContent = boyutMetni(dosya.size) + ' · ' + (uz ? uz.toUpperCase() : 'dosya') +
      (eski ? ' · Kaydedince “' + eski.textContent + '” yerine geçer.' : ' · Kalıcı olması için formu kaydet.');
    secili.hidden = false;
    if (birak) birak.hidden = true;
    if (kayitli) kayitli.hidden = true;
  }

  function isle(kutu, girdi, dosya) {
    var izinli = (kutu.getAttribute('data-uzantilar') || '').split(',').filter(Boolean);
    var azamiKb = parseFloat(kutu.getAttribute('data-azami-kb'));
    var turMetni = kutu.getAttribute('data-tur-metni') || '';
    if (izinli.length && izinli.indexOf(uzanti(dosya.name)) === -1) {
      dosyayiYaz(girdi, kabul.get(girdi) || null);
      hataYaz(kutu, '“' + dosya.name + '” seçilemedi. ' +
        (kutu.getAttribute('data-hata-tur') || ('Yalnız ' + turMetni + ' yüklenebilir.')));
      return;
    }
    if (azamiKb && dosya.size > azamiKb * 1024) {
      dosyayiYaz(girdi, kabul.get(girdi) || null);
      hataYaz(kutu, '“' + dosya.name + '” ' + boyutMetni(dosya.size) + '. ' +
        (kutu.getAttribute('data-hata-boyut') || ('En çok ' + (kutu.getAttribute('data-sinir-metni') || '') + ' olabilir.')));
      return;
    }
    if (!dosyayiYaz(girdi, dosya)) {
      hataYaz(kutu, 'Tarayıcı dosyayı forma ekleyemedi. Güncel bir tarayıcıyla yeniden dene.');
      return;
    }
    kabul.set(girdi, dosya);
    hataYaz(kutu, '');
    goster(kutu, dosya);
    var kaldir = parca(kutu, '[data-dosya-kaldir]');
    if (kaldir) kaldir.focus();
    girdi.dispatchEvent(new CustomEvent('dosya-alani:secildi', { bubbles: true, detail: { dosya: dosya } }));
  }

  function kaldir(kutu, kullanici) {
    var girdi = girdisi(kutu);
    if (girdi) { kabul.delete(girdi); dosyayiYaz(girdi, null); }
    hataYaz(kutu, '');
    goster(kutu, null);
    if (!kullanici) return;
    var sec = parca(kutu, '.dosya-sec');
    if (sec) sec.focus();
    if (girdi) girdi.dispatchEvent(new CustomEvent('dosya-alani:kaldirildi', { bubbles: true }));
  }

  document.addEventListener('dosya-alani:bosalt', function (e) {
    var kutu = kutusu(e.target instanceof Element ? e.target : null);
    if (kutu) kaldir(kutu, false);
  });

  document.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var kutu = kutusu(t);
    if (!kutu) return;
    var girdi = girdisi(kutu);
    /* Girdinin kendi tıklaması (etiket ya da aşağıdaki `click()`): seçici açılsın, KÖ-D2 onu durdurmasın. */
    if (t === girdi) { e.stopImmediatePropagation(); return; }
    if (t.closest('[data-dosya-kaldir]')) { durdur(e); kaldir(kutu, true); return; }
    if (t.closest('.birak-alani')) { durdur(e); if (girdi) girdi.click(); }
  }, true);

  /* "Dosya seç" gerçek düğme; KÖ-D2 bırakma alanındaki Enter/Space'i kendi yoluna çekiyordu. */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target instanceof Element ? e.target : null;
    var kutu = kutusu(t);
    if (!kutu || !t.closest('.birak-alani') || t.matches('input[type="file"]')) return;
    durdur(e);
    var girdi = girdisi(kutu);
    if (girdi) girdi.click();
  }, true);

  document.addEventListener('change', function (e) {
    var girdi = e.target;
    if (!(girdi instanceof HTMLInputElement) || girdi.type !== 'file') return;
    var kutu = kutusu(girdi);
    if (!kutu) return;
    e.stopImmediatePropagation();
    var dosya = girdi.files && girdi.files[0];
    /* Seçiciden vazgeçmek bazı tarayıcılarda seçimi boşaltır: önceki kabul geri gelir. */
    if (!dosya) { dosyayiYaz(girdi, kabul.get(girdi) || null); return; }
    isle(kutu, girdi, dosya);
  }, true);

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(function (tur) {
    document.addEventListener(tur, function (e) {
      var kutu = kutusu(e.target instanceof Element ? e.target : null);
      if (!kutu) return;
      durdur(e);
      var birak = parca(kutu, '.birak-alani');
      if (birak) birak.classList.toggle('uzerinde', tur === 'dragenter' || tur === 'dragover');
      if (tur !== 'drop') return;
      var dosya = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      var girdi = girdisi(kutu);
      if (dosya && girdi) isle(kutu, girdi, dosya);
    }, true);
  });
})();
