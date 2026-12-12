/* V2 Takvim & Randevular (F4a panel-takvim): prototipin `assets/js/sayfa/panel-a-takvim.js` dosyasının canlıya taşınan parçası.
   Donör: dadadiet-prototip @e22f726. Izgara, tablo, kuyruk ve özet sunucuda basılır (TakvimPanosu + TakvimIzgarasi); burada:
   · hücre yerleşimi `data-yer="sütun satır yükseklik"` → grid-column / grid-row (prototip `yerlestir`; satır içi stil HTML'de yok);
   · gezgin (Hafta/Gün, önceki/sonraki, Bugün) sunucu adresine gider (`data-adres`); dar ekranda (≤760px) ilk açılış gün görünümü;
   · kuyruk "Tümünü göster" / "Daralt";
   · ızgarada randevu → Randevu Detayı, boş saat → Randevu Oluştur (slot seçili), kapatılmış saat → onaydan sonra kapatmayı kaldır.
   Taşınmayanlar (prototipe özgü): demo durumu (`PA.d()`, `PA.bloklar`, `PA.kaydet`, `pa:degisti`), istemcide ızgara kurma. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  function yerlestir() {
    document.querySelectorAll('#takvimIzgara [data-yer]').forEach((el) => {
      const [sutun, satir, yukseklik] = el.dataset.yer.split(' ').map(Number);
      el.style.setProperty('grid-column', String(sutun));
      el.style.setProperty('grid-row', satir + ' / span ' + (yukseklik || 1));
    });
  }

  function kur() {
    const izgara = $('takvimIzgara');
    if (!izgara) return;
    /* Prototip: dar ekranda varsayılan görünüm gün. Adreste seçim yoksa bugüne geçilir. */
    if (window.matchMedia('(max-width:760px)').matches && izgara.dataset.gorunum === 'hafta' && izgara.dataset.secili !== '1' && izgara.dataset.gunAdresi && !/[?&](gun|hafta)=/.test(location.search) /* statik kopya: sunucu gün görünümü basamaz, döngüyü kes */) {
      location.replace(izgara.dataset.gunAdresi);
      return;
    }
    /* Prototip: `?randevu=` dar ekranda randevunun gününü gün görünümünde açar (çekmece açık kalır) */
    if (window.matchMedia('(max-width:760px)').matches && izgara.dataset.gorunum === 'hafta' && izgara.dataset.randevuGunAdresi && !/[?&](gun|hafta)=/.test(location.search) /* statik kopya: sunucu gün görünümü basamaz, döngüyü kes */) {
      location.replace(izgara.dataset.randevuGunAdresi);
      return;
    }
    yerlestir();

    document.querySelectorAll('.takvim-gezgin [data-adres]').forEach((b) => b.addEventListener('click', () => { location.href = b.dataset.adres; }));

    const tum = $('kuyrukTum');
    if (tum) {
      const fazla = [].slice.call(document.querySelectorAll('#kuyrukListe > .ayar-satir[hidden]'));
      let tam = false;
      tum.addEventListener('click', () => {
        tam = !tam;
        fazla.forEach((s) => { s.hidden = !tam; });
        tum.textContent = tam ? tum.dataset.daralt : tum.dataset.tumu;
      });
    }

    document.addEventListener('click', (e) => {
      const PT = window.PT;
      const r = e.target.closest('[data-randevu]');
      if (r && PT) { PT.detay(r.dataset.randevu); return; }
      const b = e.target.closest('#takvimIzgara .takvim-slot.bos');
      if (b && PT) { PT.ac({ tarih: b.dataset.tarih, saat: b.dataset.saat, slot: b.dataset.slot }); return; }
      const k = e.target.closest('#takvimIzgara [data-blok]');
      if (k && typeof window.DM_ONAY === 'function') {
        window.DM_ONAY('Kapatma kaldırılsın mı?', 'Bu saat yeniden randevuya açılır.', 'Kaldır', (ok) => {
          if (!ok) return;
          const f = $('tkSil');
          f.action = k.dataset.blok;
          f.submit();
        });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
