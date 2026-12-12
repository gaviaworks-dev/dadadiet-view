/* V2 Bildirimler (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-bildirimler.js (+ bildirim-zili.js satırı).
   Prototipte liste, süzgeç ve sayaç demo durumundan (DD.bildirim) istemcide çizilir; canlıda satırları ve sayaçları sunucu basar
   (`UyeBildirimAkisi`), süzgeç sunucuda (`?tur=`, çipler bağ), liste 20'li sayfalı. Bu betik yalnız işlemleri canlı uçlara yazar
   (eski nesil `assets/diet-public/js/uye-bildirimler.js` ile aynı sözleşme):
     · satıra dokunmak ya da tik (data-op=oku) → POST okundu (`#bnKolon[data-okundu-url]`);
     · sil (data-op=sil) → 6 sn geri alma penceresi, süre dolunca DELETE; sayfadan çıkılırsa bekleyen silme sendBeacon ile gider;
     · Tümünü Okundu İşaretle → POST tumunu-okundu;
     · başlıktaki "N okunmamış", zil rozeti ve Tümü sayacı yalnız bu sayfada okunan/silinen satırlar kadar düşer (toplam sunucudan).
   Taşınmayan (prototipe özgü): DD.bildirim demo deposu, istemci süzgeci, `dd:bildirim` yeniden çizimi. */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  const kolon = document.getElementById('bnKolon');
  if (!kolon) return;
  const $ = (s) => document.querySelector(s);
  const d = kolon.dataset;
  const PENCERE_MS = 6000;
  const rozet = $('#bnRozet'), hepsi = $('#bnHepsi'), bos = $('#bnBos'), geri = $('#bnGeri'), hata = $('#bnHata');
  const tumuCip = document.querySelector('#bnSuzgec .cip[data-deger="tumu"]');
  const toplamOkunmamis = parseInt(d.okunmamis, 10) || 0;
  let tumuOkundu = false;
  const bekleyen = {};

  const adres = (s, id) => s.replace('__ID__', encodeURIComponent(id));
  const csrf = () => (DD.csrf ? DD.csrf() : ((document.querySelector('meta[name="csrf-token"]') || {}).content || ''));
  const gonder = (url, yontem) => fetch(url, { method: yontem || 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' } })
    .then((r) => { if (!r.ok) throw new Error('istek'); return r.json(); })
    .then((j) => { if (!j || j.ok !== true) throw new Error('dogrulama'); return j; });
  const satirlar = (s) => [...kolon.querySelectorAll('.bildirim-satir' + (s || ''))];
  const hataGoster = (m) => { if (hata) { hata.textContent = m; hata.hidden = false; } };
  const hataGizle = () => { if (hata) hata.hidden = true; };
  const zil = (fark) => {
    const z = document.querySelector('.head-bell .hb-badge');
    if (!z) return;
    const n = Math.max(0, (parseInt(z.textContent, 10) || 0) + fark);
    if (n === 0) z.remove(); else z.textContent = String(n);
  };

  satirlar('.okunmadi').forEach((r) => { r.dataset.ilkOkunmadi = '1'; });
  const okunmamis = () => (tumuOkundu ? 0 : Math.max(0, toplamOkunmamis - satirlar('[data-ilk-okunmadi]').filter((r) => !r.classList.contains('okunmadi') || r.hidden).length));

  function tazele() {
    const n = okunmamis();
    if (rozet) { rozet.textContent = n + ' okunmamış'; rozet.hidden = !n; }
    if (hepsi) hepsi.disabled = !n;
    if (tumuCip) {
      const s = tumuCip.querySelector('.cip-sayi');
      if (s) s.textContent = Math.max(0, (parseInt(tumuCip.dataset.toplam, 10) || 0) - satirlar().filter((r) => r.hidden).length);
    }
    let gorunen = 0;
    kolon.querySelectorAll('.bildirim-liste').forEach((l) => {
      const g = [...l.querySelectorAll('.bildirim-satir')].filter((r) => !r.hidden).length;
      l.hidden = !g;
      if (l.previousElementSibling) l.previousElementSibling.hidden = !g;
      gorunen += g;
    });
    if (bos && satirlar().length) {
      bos.hidden = gorunen > 0;
      if (!gorunen) {
        bos.querySelector('h3').textContent = bos.dataset.kalmadiBaslik;
        bos.querySelector('p').textContent = bos.dataset.kalmadiMetin;
      }
    }
  }

  function okunduGoster(s, okundu) {
    s.classList.toggle('okunmadi', !okundu);
    const b = s.querySelector('.bs-benek');
    if (okundu && b) b.remove();
    if (!okundu && !b) s.insertAdjacentHTML('beforeend', '<span class="bs-benek" role="img" aria-label="Okunmadı"></span>');
  }

  function oku(s) {
    if (!s.classList.contains('okunmadi') || s.dataset.isleniyor) return;
    s.dataset.isleniyor = '1';
    okunduGoster(s, true);
    zil(-1);
    tazele();
    gonder(adres(d.okunduUrl, s.dataset.id)).then(hataGizle).catch(() => {
      okunduGoster(s, false);
      zil(1);
      tazele();
      hataGoster(UM('bildirimler_islem_kaydedilemedi_tekrar_dene', 'İşlem kaydedilemedi. Tekrar dene.'));
    }).finally(() => { delete s.dataset.isleniyor; });
  }

  function silmeyiUygula(id) {
    const b = bekleyen[id];
    if (!b) return;
    clearTimeout(b.z);
    delete bekleyen[id];
    if (!Object.keys(bekleyen).length) geri.hidden = true;
    gonder(adres(d.silUrl, id), 'DELETE').then(hataGizle).catch(() => {
      b.s.hidden = false;
      if (b.okunmamisti) zil(1);
      tazele();
      hataGoster(UM('bildirimler_bildirim_silinemedi_listeye_geri_alindi', 'Bildirim silinemedi; listeye geri alındı. Tekrar dene.'));
    });
  }

  kolon.addEventListener('click', (e) => {
    const s = e.target.closest('.bildirim-satir');
    if (!s) return;
    const op = e.target.closest('[data-op]');
    if (!op) { if (!e.target.closest('a')) oku(s); return; }
    e.preventDefault();
    if (op.dataset.op === 'oku') { oku(s); return; }
    const id = s.dataset.id;
    if (bekleyen[id]) return;
    hataGizle();
    const okunmamisti = s.classList.contains('okunmadi');
    s.hidden = true;
    if (okunmamisti) zil(-1);
    bekleyen[id] = { s, okunmamisti, z: setTimeout(() => silmeyiUygula(id), PENCERE_MS) };
    $('#bnGeriMetin').textContent = UM('bildirimler_bildirim_silindi', 'Bildirim silindi.');
    geri.hidden = false;
    geri.dataset.sonId = id;
    tazele();
  });

  $('#bnGeriDugme').addEventListener('click', () => {
    const id = geri.dataset.sonId, b = id && bekleyen[id];
    if (!b) return;
    clearTimeout(b.z);
    delete bekleyen[id];
    b.s.hidden = false;
    if (b.okunmamisti) zil(1);
    if (!Object.keys(bekleyen).length) geri.hidden = true;
    tazele();
  });

  window.addEventListener('pagehide', () => {
    Object.keys(bekleyen).forEach((id) => {
      const v = new FormData();
      v.append('_token', csrf());
      v.append('_method', 'DELETE');
      if (navigator.sendBeacon) navigator.sendBeacon(adres(d.silUrl, id), v);
      clearTimeout(bekleyen[id].z);
      delete bekleyen[id];
    });
  });

  if (hepsi) hepsi.addEventListener('click', () => {
    const once = okunmamis();
    if (!once) return;
    const liste = satirlar('.okunmadi');
    liste.forEach((r) => okunduGoster(r, true));
    tumuOkundu = true;
    zil(-once);
    tazele();
    gonder(d.tumuUrl).then(() => { hataGizle(); if (DD.toast) DD.toast(UM('bildirimler_butun_bildirimler_okundu', 'Bütün bildirimler okundu.')); }).catch(() => {
      liste.forEach((r) => okunduGoster(r, false));
      tumuOkundu = false;
      zil(once);
      tazele();
      hataGoster(UM('bildirimler_islem_kaydedilemedi_tekrar_dene', 'İşlem kaydedilemedi. Tekrar dene.'));
    });
  });
})();
