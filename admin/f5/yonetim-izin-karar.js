/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-izin-karar.js · uyarlama: yok (moderasyon karar penceresi; ekranı moderasyon kartı bağlar) */
/**
 * MODERASYON KARAR PENCERESİ (3d) — bir bildirime tek karar, karar birden çok işlem (Beyar, 29 Eyl).
 *
 * Pencere satır başına SUNUCUDA basılır (`admin-moderasyon`): kitin onay kapısı (`.onay-ortu > .onay-kapi`,
 * `DM_ONAY`ın render edilmiş DOM'u) ve kanonun kutucuk satırları (`.onay-satirlari > .onay-kutusu`). Kutucuklar
 * izne ve hedefin durumuna göre sunucuda süzülür; gönderim pencerenin GERÇEK formuyla gider (POST, tam sayfa).
 * Bu betik yalnız açar, kapatır, aynı hedefe iki durum yazan kutucukları birbirinden ayırır (sunucu da reddeder) ve
 * işaretli kutucuğun yardım satırını (`[data-karar-yardim]`) gösterir.
 *
 * G9 bulgu 9 (Beyar onayı, 2 Eki): kutucuklar kitin seçim kapısı kalemlerinde (`label.secenek`). Birlikte seçilemeyen
 * çiftte (askıya al ↔ engelle, içeriği gizle ↔ yorumu sil) ikincisi seçilince ilki kendiliğinden BIRAKILIR (takas);
 * kalem kapanmaz, ikisi de her an seçilebilir. Takas özette tek cümleyle yazar ("“Hesabı engelle” seçildi; “Hesabı
 * askıya al” bırakıldı."); cümle bir sonraki seçim değişikliğinde silinir. Özet (`[data-karar-ozet]`) seçilenleri
 * "Kararı uygula"nın üstünde sayar; ağır kalem seçiliyse tehlike tonu. Gönderilen alanlarda bir çiftin ikisi birden
 * olmaz: bırakılan kutucuk işaretsizdir. Sunucu da reddeder (`ModerasyonKarari::DISLAYAN`).
 */
(function () {
  'use strict';
  var acik = null, onceOdak = null;
  var DISLAYAN = [['icerik_gizlendi', 'icerik_kaldirildi'], ['hesap_askiya_alindi', 'hesap_engellendi']];

  // Ayırma kutucuğu programla bıraktığında change olayı gelmez; yardım satırları her seferinde kutucuklardan okunur.
  function yardimlar(pencere) {
    pencere.querySelectorAll('[data-karar-yardim]').forEach(function (y) {
      var k = pencere.querySelector('input[type=checkbox][value="' + y.getAttribute('data-karar-yardim') + '"]');
      y.hidden = !(k && k.checked);
    });
  }

  function kalemAdi(k) {
    var s = k.closest('.secenek');
    var ad = s && s.querySelector(':scope > span');
    return ad ? ad.textContent.trim() : k.value;
  }

  function esi(pencere, k) {
    var es = null;
    DISLAYAN.forEach(function (cift) {
      var i = cift.indexOf(k.value);
      if (i >= 0) es = pencere.querySelector('input[type=checkbox][value="' + cift[1 - i] + '"]');
    });
    return es;
  }

  // Özet her seferinde kutucuklardan okunur (açılış sıfırlaması da buradan geçer).
  function tazele(pencere, takas) {
    var kutular = [].slice.call(pencere.querySelectorAll('input[type=checkbox][name="islemler[]"]'));
    var ozet = pencere.querySelector('[data-karar-ozet]');
    if (!ozet) return;
    var secili = kutular.filter(function (k) { return k.checked; });
    var metin = ozet.querySelector('[data-karar-ozet-metin]');
    metin.textContent = '';
    if (!secili.length) {
      metin.textContent = 'Seçili işlem yok: karar “İşlem yok” olarak kaydedilir.';
    } else {
      metin.appendChild(document.createTextNode('Uygulanacak (' + secili.length + '): '));
      secili.forEach(function (k, i) {
        if (i) metin.appendChild(document.createTextNode(' · '));
        var b = document.createElement('b'); b.textContent = kalemAdi(k); metin.appendChild(b);
      });
    }
    ozet.classList.toggle('agir', secili.some(function (k) { return !!k.closest('.secenekler.agir'); }));
    var dislama = ozet.querySelector('[data-karar-dislama]');
    dislama.textContent = takas || '';
    dislama.hidden = !takas;
  }

  function ac(pencere, acan) {
    if (acik) kapat();
    pencere.querySelectorAll('input[type=checkbox]').forEach(function (k) { k.checked = false; });
    yardimlar(pencere);
    tazele(pencere);
    onceOdak = acan;
    acik = pencere;
    pencere.hidden = false;
    var ilk = pencere.querySelector('input[type=checkbox]') || pencere.querySelector('[data-karar-kapat]');
    if (ilk) ilk.focus();
  }

  function kapat() {
    if (!acik) return;
    acik.hidden = true;
    acik = null;
    if (onceOdak && document.contains(onceOdak)) onceOdak.focus();
    onceOdak = null;
  }

  document.addEventListener('click', function (e) {
    var acan = e.target.closest('[data-karar-ac]');
    if (acan) {
      var pencere = document.getElementById(acan.getAttribute('data-karar-ac'));
      if (pencere) { e.preventDefault(); ac(pencere, acan); }
      return;
    }
    if (acik && (e.target === acik || e.target.closest('[data-karar-kapat]'))) kapat();
  });

  document.addEventListener('change', function (e) {
    var k = e.target;
    var pencere = k.closest && k.closest('[data-karar-penceresi]');
    if (!pencere) return;
    // Takas: çiftin öbürü seçiliyse bırakılır (programla bırakılan kutucuk change yaymaz; yardım ve özet aşağıda).
    var es = k.checked && esi(pencere, k);
    var takas = null;
    if (es && es.checked) {
      es.checked = false;
      takas = '“' + kalemAdi(k) + '” seçildi; “' + kalemAdi(es) + '” bırakıldı.';
    }
    yardimlar(pencere);
    tazele(pencere, takas);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && acik) { e.preventDefault(); kapat(); }
  });
})();
