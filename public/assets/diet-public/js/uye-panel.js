/* =====================================================================
   ÜYE PANEL KANCALARI — donörün genel açılır-panel sözleşmesi
   ---------------------------------------------------------------------
   Donör (d-saglik-dosyam · d-veri-izinlerim · d-cozum-merkezi) üç genel
   kanca kullanıyor; `kanon/diet-profil.js` yalnız sekme geçişini ve
   sayfaya özel `data-*-ac`/`-kapat` çiftlerini tanıyor. Bu dosya eksik
   üçünü ekler, diet-profil.js'e HİÇ dokunmadan:

     [data-ac="<id>"]        → o kartı aç   (+ aria-expanded)
     [data-kapat="<id>"]     → o kartı kapat
     [data-ayrinti="<id>"]   → tablo ayrıntı satırını aç/kapat;
       [data-ayrinti-grup]   → aynı gruptaki diğer satırlar kapanır
     [data-onay-ac="<id>"]   → onay kartını aç ve varsa
       [data-onay-ozet]      → kart içindeki <b data-onay-ozet> metnine yaz
       [data-onay-eylem]     → o karta bağlı gizli formun (`[data-onay-form]`)
                               action'ını bu adrese çevir — satır bazlı
                               işlemlerde (ör. tek bir izni geri çekme) onay
                               kartı tek, hedef satıra göre değişiyor
     [data-onay-kutusu="<dugme-id>"] → kutu işaretlenmeden düğme disabled
                               (+ aria-disabled; kapıdaki `.durum-satir`
                               `data-acik` taşıyorsa metni de değişir,
                               d7-tehlike). Düğme `data-onay-ilk` taşıyorsa
                               yüklenişte kapanır (markup'ta açık: JS yoksa
                               sunucu onayı ister)

   Donörün `data-gonder`/`data-alan-kaydet`/`data-onay-uygula` maket
   kancaları TAŞINMADI: onların karşılığı bizde gerçek form gönderimi.
   ===================================================================== */
(function () {
    'use strict';

    /** @param {string} id @param {boolean} acik */
    function panelKip(id, acik) {
        var panel = document.getElementById(id);
        if (!panel) { return; }
        panel.hidden = !acik;
        document.querySelectorAll('[data-ac="' + id + '"], [data-onay-ac="' + id + '"]').forEach(function (d) {
            if (d.hasAttribute('aria-expanded')) { d.setAttribute('aria-expanded', acik ? 'true' : 'false'); }
        });
        if (acik) {
            var ilk = panel.querySelector('input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
            if (ilk) { ilk.focus(); }
            panel.scrollIntoView({ block: 'nearest' });
        }
    }

    document.addEventListener('click', function (olay) {
        var ac = olay.target.closest('[data-ac]');
        if (ac) { panelKip(ac.getAttribute('data-ac'), true); }

        var kapat = olay.target.closest('[data-kapat]');
        if (kapat) { panelKip(kapat.getAttribute('data-kapat'), false); }

        var onay = olay.target.closest('[data-onay-ac]');
        if (onay) {
            var hedefId = onay.getAttribute('data-onay-ac');
            var ozet = onay.getAttribute('data-onay-ozet');
            var kart = document.getElementById(hedefId);
            if (kart && ozet) {
                kart.querySelectorAll('[data-onay-ozet]').forEach(function (yuva) { yuva.textContent = ozet; });
            }
            var eylem = onay.getAttribute('data-onay-eylem');
            if (kart && eylem) {
                kart.querySelectorAll('.onay-eylemler [form]').forEach(function (dugme) {
                    var form = document.getElementById(dugme.getAttribute('form'));
                    if (form && form.hasAttribute('data-onay-form')) { form.setAttribute('action', eylem); }
                });
            }
            panelKip(hedefId, true);
        }

        var ayrinti = olay.target.closest('[data-ayrinti]');
        if (ayrinti) {
            var satirId = ayrinti.getAttribute('data-ayrinti');
            var satir = document.getElementById(satirId);
            if (!satir) { return; }
            var grup = ayrinti.getAttribute('data-ayrinti-grup');
            var acilacak = satir.hidden;
            if (grup) {
                document.querySelectorAll('[data-ayrinti-grup="' + grup + '"]').forEach(function (d) {
                    var k = document.getElementById(d.getAttribute('data-ayrinti'));
                    if (k) { k.hidden = true; }
                    d.setAttribute('aria-expanded', 'false');
                });
            }
            satir.hidden = !acilacak;
            ayrinti.setAttribute('aria-expanded', acilacak ? 'true' : 'false');
        }
    });

    document.querySelectorAll('[data-onay-kutusu]').forEach(function (kutu) {
        var dugme = document.getElementById(kutu.getAttribute('data-onay-kutusu'));
        if (!dugme) { return; }
        var satir = kutu.closest('.onay-kapisi')?.querySelector('.durum-satir');
        var metin = satir && satir.hasAttribute('data-acik') ? satir.querySelector('span') : null;
        var kapaliMetin = metin ? metin.textContent : '';
        // `data-onay-ilk`: düğme markup'ta açık basılır (JS yoksa sunucu `onay` ister), JS yüklenince kutuya göre kapanır.
        if (dugme.hasAttribute('data-onay-ilk')) { dugme.setAttribute('aria-disabled', 'true'); }
        function tazele() {
            dugme.disabled = !kutu.checked;
            if (dugme.hasAttribute('aria-disabled')) { dugme.setAttribute('aria-disabled', String(!kutu.checked)); }
            if (satir) { satir.classList.toggle('kapali', !kutu.checked); }
            if (metin) {
                metin.textContent = kutu.checked ? satir.getAttribute('data-acik') : kapaliMetin;
                var ikon = satir.querySelector('i');
                if (ikon) { ikon.className = 'fa-solid ' + (kutu.checked ? 'fa-lock-open' : 'fa-lock'); }
            }
        }
        kutu.addEventListener('change', tazele);
        if (dugme.hasAttribute('data-onay-ilk')) { tazele(); }
    });
})();
