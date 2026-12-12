/* V2 Hesap Ayarları (F3a, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-gastro-ayarlar.js.
   Taşınan: "Listele" veri dökümü. Onay kapıları (Hesabı Dondur: kutu; Hesabımı Sil: kutu + birebir ifade) uye-ortak.js'te.
   Kayıt sonucu prototipte toast; canlıda sayfanın üstünde kalıcı `.bilgi-notu` (Blade).
   Canlıya eklenen: eski sekme çapalarının karşılığı (#bagli → Bağlı Uygulamalar, #dondur/#sil → Dondurma/Silme, #indir → Veri),
   doğrulama hatası olan formun sekmesinin açılması (sunucu yönlendirmesi çapasız döner).
   Taşınmayan (prototipe özgü ya da canlıda ucu yok): demo profil formu doldurma, Hakkımda sayacı, 2FA ve kurtarma kodu örtüleri, bağlı
   uygulama örnekleri ve senkronizasyon, demo oturum listesi, telefon kod seçici (canlıda `x-public.telefon-alani` + telefon-alani.js). */
(function () {
  'use strict';
  const DD = window.DD || {};
  const U = window.DDU || {};

  /* Onay kapıları (Hesabı Dondur, Hesabımı Sil) uye-ortak.js'te: `form[data-onay]` tek uygulama (d7-tehlike). */

  /* "Listele": veri gruplarının dökümü */
  const listele = document.getElementById('vzListele'), liste = document.getElementById('vzListe');
  if (listele && liste) {
    listele.addEventListener('click', () => {
      const ac = liste.hidden;
      liste.hidden = !ac;
      listele.setAttribute('aria-expanded', String(ac));
      listele.textContent = ac ? 'Gizle' : 'Listele';
    });
  }

  /* Sekme: eski çapalar ve hatalı form */
  const TAKMA = { bagli: 'baglanti', dondur: 'dondurma', sil: 'dondurma', indir: 'veri' };
  document.addEventListener('DOMContentLoaded', () => {
    const parca = location.hash.slice(1);
    if (TAKMA[parca] && U.sekmeAc) {
      U.sekmeAc(TAKMA[parca]);
      const hedef = document.getElementById(parca);
      if (hedef && parca !== 'bagli') setTimeout(() => hedef.scrollIntoView({ block: 'start' }), 60);
    } else if (!parca) {
      const hata = document.querySelector('.fit-pane .alan-hata.goster, .fit-pane .alan-girdi.hatali');
      const pano = hata && hata.closest('.fit-pane[id^="hs-pane-"]');
      if (pano && pano.hidden && U.sekmeAc) U.sekmeAc(pano.id.replace('hs-pane-', ''));
    }
  });
})();
