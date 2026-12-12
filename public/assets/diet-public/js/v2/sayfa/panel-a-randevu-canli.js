/* V2 Randevu Oluştur + Randevu Detayı çekmeceleri (F4a panel-takvim): prototipin `assets/js/sayfa/panel-a-randevu.js` dosyasının
   canlıya taşınan parçası. Donör: dadadiet-prototip @e22f726. Çekmece markup'ı sunucuda (`v2/diyetisyen/_takvim-cekmeceler`);
   veri gömülü `#tkVeri` (TakvimPanosu::cekmece: aktif danışanlar + kalan hak, paketler, ufuktaki açık slotlar, dolu aralıklar, elle
   açılan seanslar, kanal başına seans süresi). Gönderim mevcut uçlara gerçek form olarak:
   · Randevu → `randevular.ekle` (seçilen açık slot; iliski, istemci_uuid, paket, özel not, bildir),
   · Yeniden planla → `randevular.ertele` (yeni slot),
   · Saat kapat → `musaitlik.istisnalar.store` (tarih, başlangıç, bitiş, neden, `donus=takvim`),
   · Açık seans → `randevular.seans-ekle` (tarih, saat, biçim, süre); açılan seansı kaldır → `randevular.seans-kaldir`.
   · Deploy-8 P6a "Haftalık tekrarla" (`takvim_haftalik_tekrar`; kapalıyken alan basılmaz): kutu + hafta seçimi (`tekrar`, `hafta`) aynı
     form alanları olarak `randevular.ekle`ye gider; yalnız yeni randevuda görünür (prototip `data-kip="yeni"`).
   · Deploy-8 P6b (K197) Randevu Detayı "Görüşme notu": "Görüşme notu ekle / Notu düzenle" kutuyu gizleyip formu açar.
   Canlı farkı: randevu yalnız var olan açık slota alınır, süre slottan gelir (süre listesi o biçimin slot süreleri). Detay gövdesi
   sunucunun `<template data-randevu-detay>`ından kopyalanır. Taşınmayanlar: demo durumu (`PA.*`, `PA.mesajYaz`, `pa:degisti`),
   seri tekrarının istemci döngüsü (sunucu `RandevuSerisiServisi` yapar). Talep kuyruğu kabul/red (Deploy-7 `randevu_talep_kuyrugu`) sunucu formudur
   (`#rdIs` + `formaction`); istenen saat dolmuşsa sunucu `?randevu=&planla=<gün>` ile döner, burada "Yeniden planla" o günde açılır
   (prototip `PA.randevuAc({ randevu, danisan, tarih })`). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const veriEl = $('tkVeri'), form = $('rpForm');
  if (!veriEl || !form) return;
  let V;
  try { V = JSON.parse(veriEl.textContent || '{}'); } catch (e) { return; }
  const DD = window.DD || {};
  const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const iki = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => d.getFullYear() + '-' + iki(d.getMonth() + 1) + '-' + iki(d.getDate());
  const tarihOf = (iso) => { const [y, a, g] = iso.split('-').map(Number); return new Date(y, a - 1, g, 12); };
  const ekle = (iso, n) => { const d = tarihOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
  const gunSira = (iso) => (tarihOf(iso).getDay() + 6) % 7;
  const haftaBasi = (iso) => ekle(iso, -gunSira(iso));
  const noktali = (iso) => iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4);
  const uzunTarih = (iso) => GUNLER[gunSira(iso)] + ', ' + noktali(iso);
  const ayGun = (iso) => +iso.slice(8) + ' ' + AYLAR[+iso.slice(5, 7) - 1];
  const dk = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const saat = (n) => iki(Math.floor(n / 60)) + ':' + iki(n % 60);
  const goster = (s) => String(s).replace(':', '.');
  const turAd = (t) => (t === 'yuzyuze' ? 'Yüz yüze' : 'Online');
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
  const hataYaz = (alan, m) => { if (window.DM_HATA_YAZ) window.DM_HATA_YAZ(alan, m); else if (DD.toast) DD.toast(m, 'uyari'); };
  const hataSil = (alan) => { if (window.DM_HATA_SIL && alan) window.DM_HATA_SIL(alan); };
  const danisan = (id) => (V.danisanlar || []).find((x) => x.id === id);
  const paket = (id) => (V.paketler || []).find((x) => x.id === id);
  const gonder = () => HTMLFormElement.prototype.submit.call(form);

  let s = {}; /* açık form durumu: kip, danisan, paket, tur, tarih, saat, slot, sure, ay, duzen */

  const simdiDk = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const kanalUyar = (k) => !k || k === s.tur;
  const varsayilanSure = () => (V.sure && V.sure[s.tur]) || 30;
  function sureListesi() {
    if (s.kip === 'blok') return V.blokSureleri || [30, 60];
    if (s.kip === 'seans') return V.seansSureleri || [30, 45, 60];
    const l = [...new Set((V.slotlar || []).filter((x) => kanalUyar(x.kanal)).map((x) => x.sure))].sort((a, b) => a - b);
    return l.length ? l : [varsayilanSure()];
  }
  /* Seçilebilir saatler: randevu = biçime ve süreye uyan açık slot; saat kapat = açık slotun saati; açık seans = boş ve geçmemiş saat */
  function adaylar(iso) {
    if (s.kip === 'randevu') return (V.slotlar || []).filter((x) => x.tarih === iso && kanalUyar(x.kanal) && x.sure === s.sure).map((x) => ({ saat: x.saat, slot: x.id }));
    if (s.kip === 'blok') return [...new Set((V.slotlar || []).filter((x) => x.tarih === iso).map((x) => x.saat))].sort().map((x) => ({ saat: x }));
    const l = [], dolu = (V.dolu || {})[iso] || [], [bas, bit] = V.seansAraligi || [420, 1320];
    for (let m = bas; m + s.sure <= bit; m += 30) {
      if (iso < V.bugun || (iso === V.bugun && m <= simdiDk())) continue;
      if (dolu.some(([a, b]) => a < m + s.sure && b > m)) continue;
      l.push({ saat: saat(m) });
    }
    return l;
  }

  function sureDoldur() {
    const l = sureListesi();
    if (!l.includes(s.sure)) s.sure = l.includes(varsayilanSure()) ? varsayilanSure() : l[0];
    $('rpSure').innerHTML = l.map((n) => '<option value="' + n + '">' + n + ' dk</option>').join('');
    $('rpSure').value = String(s.sure);
    $('rpSure').disabled = !!s.duzen;
  }
  function kipGoster() {
    const blok = s.kip === 'blok', seans = s.kip === 'seans', duzen = !!s.duzen;
    $('rpBaslik').textContent = duzen ? 'Yeniden planla' : blok ? 'Saat kapat' : seans ? 'Açık Seans Ekle' : 'Randevu Oluştur';
    $('rpGonder').textContent = duzen ? 'Yeni saate al' : blok ? 'Saati kapat' : seans ? 'Seansı aç' : 'Randevuyu oluştur';
    $('rpKipAlan').hidden = duzen;
    form.querySelectorAll('[data-kip]').forEach((e) => { e.hidden = e.dataset.kip === 'yeni' ? blok || seans || duzen : !e.dataset.kip.split(' ').includes(s.kip); });
    if (seans) ekListeCiz();
    $('rpKip').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.deger === s.kip)));
  }
  function turAyarla() {
    const p = s.kip === 'randevu' ? paket(s.paket) : null;
    const sabit = p && p.kanal !== 'ikisi' ? p.kanal : null;
    if (sabit && s.tur !== sabit) s.tur = sabit;
    $('rpTur').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.deger === s.tur));
      b.disabled = (!!sabit && b.dataset.deger !== sabit) || !!s.duzen;
    });
    sureDoldur();
    const dn = danisan(s.danisan);
    $('rpPaketNot').textContent = p ? (dn ? dn.hak + ' seans hakkı kaldı' : p.seans + ' seanslık paket') : dn ? dn.hak + ' seans hakkı kaldı' : '';
  }
  function ekListeCiz() {
    const l = V.ekSeanslar || [];
    $('rpEkListe').innerHTML = l.length ? l.map((e) => '<div class="ayar-satir"><span class="as-ikon"><i class="fa-solid ' + (e.kanal === 'yuzyuze' ? 'fa-location-dot' : 'fa-video') + '" aria-hidden="true"></i></span><span class="as-metin"><b>' + kac(uzunTarih(e.tarih)) + ' · ' + goster(e.saat) + '</b><span>' + e.sure + ' dk · ' + turAd(e.kanal) + '</span></span><span class="as-eylem"><button class="ikon-dugme yikici" type="button" data-ek-sil="' + kac(e.id) + '" data-dolu="' + (e.dolu ? '1' : '') + '" aria-label="' + kac(noktali(e.tarih)) + ' ' + goster(e.saat) + ' açık seansını kaldır"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></span></div>').join('') : '<p class="alan-yardim"><span>Henüz açık seans yok.</span></p>';
  }
  /* Ay görünümü: müsait gün dolgulu, öteki gün soluk; seçilen günün saatleri altında */
  function gunleriCiz() {
    const ay = s.ay, ayNo = ay.slice(0, 7), bas = haftaBasi(ay);
    let hucre = '';
    for (let i = 0; i < 42; i++) {
      const iso = ekle(bas, i);
      if (i % 7 === 0 && i && iso.slice(0, 7) !== ayNo) break;
      if (iso.slice(0, 7) !== ayNo) { hucre += '<span class="ay-gun bosluk" aria-hidden="true"></span>'; continue; }
      const n = iso < V.bugun ? 0 : adaylar(iso).length;
      hucre += '<button class="ay-gun' + (n ? ' uygun' : '') + (iso === V.bugun ? ' bugun' : '') + '" type="button" data-tarih="' + iso + '" aria-pressed="' + (iso === s.tarih) + '" aria-label="' + kac(uzunTarih(iso)) + ', ' + (n ? n + ' boş saat' : 'boş saat yok') + '"' + (n ? '' : ' disabled') + '>' + +iso.slice(8) + '</button>';
    }
    $('rpGunler').innerHTML = '<div class="ay-bas"><button class="ikon-dugme" type="button" data-kay="-1" aria-label="Önceki ay"' + (ayNo <= V.bugun.slice(0, 7) ? ' disabled' : '') + '><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button><b>' + AYLAR[+ay.slice(5, 7) - 1] + ' ' + ay.slice(0, 4) + '</b><button class="ikon-dugme" type="button" data-kay="1" aria-label="Sonraki ay"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></div><div class="ay-izgara">' + ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((g) => '<span class="ay-etiket">' + g + '</span>').join('') + hucre + '</div>';
  }
  function saatleriCiz() {
    const kap = $('rpSaatler');
    if (!s.tarih) { kap.innerHTML = ''; $('rpSaatNot').textContent = 'Önce bir gün seç.'; ozetCiz(); return; }
    const l = adaylar(s.tarih);
    const onceki = s.saat;
    const secili = l.find((x) => x.saat === s.saat && (!s.slot || !x.slot || x.slot === s.slot)) || (s.saat ? l.find((x) => x.saat === s.saat) : null);
    if (secili) { s.slot = secili.slot || null; } else { s.saat = null; s.slot = null; }
    kap.innerHTML = l.map((x) => '<button class="cip' + (x.saat === s.saat ? ' aktif' : '') + '" type="button" data-saat="' + x.saat + '" data-slot="' + (x.slot || '') + '" aria-pressed="' + (x.saat === s.saat) + '">' + goster(x.saat) + '</button>').join('');
    $('rpSaatNot').textContent = onceki && !s.saat ? goster(onceki) + ' saatine ' + s.sure + ' dk sığmıyor, başka saat seç.' : l.length ? uzunTarih(s.tarih) : uzunTarih(s.tarih) + ' için boş saat yok.';
    ozetCiz();
  }
  /* Onay özeti: kaydetmeden önce kim, ne zaman, nasıl tek satırda okunur */
  function ozetCiz() {
    const dn = danisan(s.danisan), p = paket(s.paket);
    const zaman = s.tarih && s.saat ? kac(uzunTarih(s.tarih)) + ' · ' + goster(s.saat) + '–' + goster(saat(dk(s.saat) + s.sure)) : '';
    const o = $('rpOzet');
    if (s.kip === 'blok') { o.innerHTML = zaman ? '<b>Kapanacak saat</b><span>' + zaman + '</span>' : '<span>Gün ve saat seç.</span>'; return; }
    if (s.kip === 'seans') { o.innerHTML = zaman ? '<b>Açılacak seans</b><span>' + zaman + '</span><span>' + turAd(s.tur) + ' · ' + s.sure + ' dk</span>' : '<span>Gün ve saat seç.</span>'; return; }
    if (!dn || !zaman) { o.innerHTML = '<span>' + (!dn && !zaman ? 'Danışan ve saat seç.' : !dn ? zaman + ' · danışan seç.' : kac(dn.ad) + ' için gün ve saat seç.') + '</span>'; return; }
    o.innerHTML = '<b>' + kac(dn.ad) + '</b><span>' + zaman + '</span><span>' + turAd(s.tur) + ' · ' + s.sure + ' dk' + (p ? ' · ' + kac(p.ad) : '') + ', ' + dn.hak + ' seans hakkı</span>';
  }
  /* 7f-akis (önizleme bulgusu 4): görüşme hakkı olmayan danışan seçildiği anda uyarı ve "Randevuyu oluştur" kapalı (önceden form sonuna
     kadar doldurulup sunucunun "Yeterli görüşme hakkı bulunmuyor" hatası en sonda geliyordu). Hak profil başına (`HakDefteriServisi`,
     `TakvimPanosu::cekmece` `hak`); sunucu denetimi aynen kalır. Yeniden planlama yeni hak tüketmez, saat kapat / açık seans danışansız. */
  const hakYok = () => { const dn = s.kip === 'randevu' && !s.duzen ? danisan(s.danisan) : null; return !!dn && !(dn.hak > 0); };
  function hakDenetle() {
    const yok = hakYok();
    $('rpHakUyari').hidden = !yok;
    $('rpGonder').disabled = yok;
    if ($('rpOneriAlan')) { $('rpOneriAlan').hidden = !yok; oneriDurumu(); }
  }
  /* 7f-akis (inbox Görev 9/3) "Paket öner": hakkı olmayan danışana yayındaki paketlerinden birini önerir (`randevular.paket-oner`; sohbete
     paket kartlı ileti + bildirim). Danışan + paket başına tek istemci anahtarı: çift tık ya da yeniden deneme ikinci ileti açmaz;
     gönderilen öneri o çift için "Önerildi" kalır. Hata olursa düğme açılır, neden tostta. */
  const oneriAnahtari = new Map(), onerilen = new Set();
  let oneriliyor = false;
  const csrf = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
  const oneriCifti = () => s.danisan + '|' + (($('rpOneriPaket') || {}).value || '');
  function oneriDurumu() {
    const b = $('rpPaketOner');
    if (!b) return;
    const gitti = onerilen.has(oneriCifti());
    /* 9-sim B-KIS-08: danışan için satış kapalıysa ya da profil yayında değilse öneri gidemez (sunucu 422); düğme baştan kapalı, neden notta. */
    const dn = danisan(s.danisan), kapali = !!(dn && dn.oneri === false), not = $('rpOneriNot');
    if (not) { if (!not.dataset.ilk) not.dataset.ilk = not.textContent; not.textContent = kapali ? 'Bu danışana şu an paket önerilemez: profilin sitede yayında değil ya da danışan için paket satışı kapalı.' : not.dataset.ilk; }
    b.disabled = oneriliyor || gitti || kapali;
    b.setAttribute('aria-busy', String(oneriliyor));
    b.innerHTML = oneriliyor ? '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Gönderiliyor…'
      : gitti ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i> Önerildi' : '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Öner';
  }
  if ($('rpPaketOner')) {
    $('rpOneriPaket').addEventListener('change', oneriDurumu);
    $('rpPaketOner').addEventListener('click', () => {
      const cift = oneriCifti(), paketId = $('rpOneriPaket').value;
      if (oneriliyor || !s.danisan || !paketId || onerilen.has(cift) || !V.adres.paketOner) return;
      if (!oneriAnahtari.has(cift)) oneriAnahtari.set(cift, uuid());
      oneriliyor = true; oneriDurumu();
      fetch(V.adres.paketOner, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': csrf() },
        body: JSON.stringify({ iliski: s.danisan, paket: paketId, istemci_uuid: oneriAnahtari.get(cift) }) })
        .then((r) => r.json().catch(() => ({})).then((v) => (r.ok ? v : Promise.reject({ durum: r.status, veri: v }))))
        .then((v) => { onerilen.add(cift); if (DD.toast) DD.toast(v.mesaj); }, (h) => {
          const v = (h && h.veri) || {};
          const m = h && (h.durum === 419 || h.durum === 401) ? 'Oturumun sona erdi. Sayfayı yenileyip yeniden giriş yap.'
            : h && h.durum === 429 ? 'Çok hızlı denedin, birkaç saniye sonra yeniden dene.'
              : (v.errors && Object.values(v.errors).flat()[0]) || (h && h.durum < 500 && v.message) || 'Paket önerisi gönderilemedi, yeniden dene.';
          if (DD.toast) DD.toast(m, 'hata');
        })
        .then(() => { oneriliyor = false; oneriDurumu(); });
    });
  }
  const tazele = () => { kipGoster(); turAyarla(); gunleriCiz(); saatleriCiz(); hakDenetle(); };

  /* Danışan önerisi: düz düğme listesi (kit `role=listbox` kaplarını kendi seçicisi sanıyor); oklar odağı taşır */
  const girdi = $('rpDanisan'), oneri = $('rpOneri');
  function oneriAc() {
    const q = girdi.value.trim().toLocaleLowerCase('tr');
    const l = (V.danisanlar || []).filter((x) => x.ad.toLocaleLowerCase('tr').includes(q)).slice(0, 8);
    oneri.innerHTML = l.length ? l.map((x) => { const p = paket(x.paket); return '<button class="oneri-kalem" type="button" data-id="' + kac(x.id) + '">' + kac(x.ad) + '<small>' + (p ? kac(p.ad) : x.hak + ' seans hakkı') + '</small></button>'; }).join('') : '<span class="oneri-kalem">Eşleşen danışan yok</span>';
    oneri.hidden = false;
  }
  const oneriKapat = () => { oneri.hidden = true; };
  function danisanSec(id) {
    const dn = danisan(id);
    if (!dn) return;
    s.danisan = id;
    girdi.value = dn.ad;
    oneriKapat();
    hataSil(girdi.closest('.alan'));
    /* K194 (R18): danışanın etkin paketi (bu diyetisyenin yayındaki paketinden son ödenmiş sipariş) önseçilir; yoksa "Paket seçilmedi"ye
       döner — önceki danışanın paketi yeni danışana taşınmaz. Diyetisyen sonra "Paket seçilmedi"yi elle seçebilir (paketsiz ilk görüşme). */
    s.paket = dn.paket && paket(dn.paket) ? dn.paket : '';
    $('rpPaket').value = s.paket;
    tazele();
  }
  girdi.addEventListener('focus', () => { if (!girdi.disabled) oneriAc(); });
  girdi.addEventListener('input', () => { s.danisan = ''; oneriAc(); ozetCiz(); hakDenetle(); });
  girdi.addEventListener('keydown', (e) => {
    if (oneri.hidden) return;
    const l = [...oneri.querySelectorAll('[data-id]')];
    if (e.key === 'ArrowDown' && l[0]) { e.preventDefault(); l[0].focus(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (l[0]) danisanSec(l[0].dataset.id); }
    else if (e.key === 'Escape') { e.stopPropagation(); oneriKapat(); }
  });
  oneri.addEventListener('keydown', (e) => {
    const l = [...oneri.querySelectorAll('[data-id]')], i = l.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const y = i + (e.key === 'ArrowDown' ? 1 : -1);
      (y < 0 ? girdi : l[Math.min(y, l.length - 1)]).focus();
    } else if (e.key === 'Escape') { e.stopPropagation(); oneriKapat(); girdi.focus(); }
  });
  /* Fareyle seçim mousedown'da: odak kayınca liste kımıldıyor, click düğme yerine kaba düşüyordu */
  oneri.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-id]'); if (b) { e.preventDefault(); danisanSec(b.dataset.id); } });
  oneri.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) danisanSec(b.dataset.id); });
  $('randevuPanel').addEventListener('click', (e) => { if (!e.target.closest('.oneri-kap')) oneriKapat(); });

  /* o: {danisan, tarih, saat, slot, duzen: {ertele, kanal, sure, paket, ozelNot}} */
  function ac(o) {
    o = o || {};
    const dn = danisan(o.danisan);
    const d = o.duzen || null;
    const ilkGun = o.tarih || V.bugun;
    const pk = d ? d.paket : dn && dn.paket ? dn.paket : '';
    s = { kip: 'randevu', danisan: dn ? dn.id : '', paket: pk || '', tur: d ? d.kanal : 'online', tarih: o.tarih || null, saat: o.saat || null, slot: o.slot || null, duzen: d, ay: (ilkGun < V.bugun ? V.bugun : ilkGun).slice(0, 7) + '-01' };
    const p = paket(s.paket);
    if (!d && p && p.kanal !== 'ikisi') s.tur = p.kanal;
    if (!d && o.slot) { const sl = (V.slotlar || []).find((x) => x.id === o.slot); if (sl) { if (sl.kanal) s.tur = sl.kanal; s.sure = sl.sure; } }
    if (!s.sure) s.sure = d && d.sure ? +d.sure : varsayilanSure();
    girdi.value = dn ? dn.ad : '';
    girdi.disabled = !!d;
    $('rpPaket').value = s.paket;
    $('rpPaket').disabled = !!d;
    $('rpNot').value = d ? d.ozelNot || '' : '';
    $('rpNot').disabled = !!d;
    $('rpNeden').value = '';
    $('rpBildir').checked = true;
    if ($('rpTekrar')) { $('rpTekrar').checked = false; $('rpHafta').hidden = true; $('rpHafta').value = '4'; }
    oneriKapat();
    form.querySelectorAll('.alan').forEach((a) => hataSil(a));
    tazele();
    if (DD.ac) DD.ac('#randevuPanel');
  }

  $('rpKip').addEventListener('dd:secim', (e) => {
    s.kip = e.detail.deger;
    s.sure = s.kip === 'blok' ? 60 : varsayilanSure();
    s.saat = null; s.slot = null;
    tazele();
  });
  $('rpEkListe').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ek-sil]');
    if (!b || typeof window.DM_ONAY !== 'function') return;
    window.DM_ONAY('Açık seans kaldırılsın mı?', b.dataset.dolu ? 'Bu seansa alınmış randevu yerinde kalır; yalnız boş kalan saat kapanır.' : 'Saat yeniden müsaitlik dışına döner.', 'Kaldır', (ok) => {
      if (!ok) return;
      const f = $('tkSil');
      f.action = V.adres.seansSil.replace('__SLOT__', encodeURIComponent(b.dataset.ekSil));
      f.submit();
    });
  });
  $('rpPaket').addEventListener('change', (e) => { s.paket = e.target.value; tazele(); });
  if ($('rpTekrar')) $('rpTekrar').addEventListener('change', (e) => { $('rpHafta').hidden = !e.target.checked; });
  $('rpTur').addEventListener('dd:secim', (e) => { s.tur = e.detail.deger; s.sure = varsayilanSure(); s.saat = null; s.slot = null; tazele(); });
  $('rpSure').addEventListener('change', (e) => { s.sure = +e.target.value; gunleriCiz(); saatleriCiz(); });
  $('rpGunler').addEventListener('click', (e) => {
    const k = e.target.closest('[data-kay]');
    if (k) { const [y, a] = s.ay.split('-').map(Number), d = new Date(y, a - 1 + +k.dataset.kay, 1, 12); s.ay = isoOf(d); gunleriCiz(); return; }
    const g = e.target.closest('[data-tarih]');
    if (g && !g.disabled) { s.tarih = g.dataset.tarih; s.saat = null; s.slot = null; gunleriCiz(); saatleriCiz(); }
  });
  $('rpSaatler').addEventListener('click', (e) => {
    const c = e.target.closest('[data-saat]');
    if (c) { s.saat = c.dataset.saat; s.slot = c.dataset.slot || null; saatleriCiz(); }
  });

  function gizli(ad, deger) {
    const i = document.createElement('input');
    i.type = 'hidden'; i.name = ad; i.value = deger == null ? '' : String(deger);
    $('rpGizli').appendChild(i);
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dnAlan = girdi.closest('.alan'), saatAlan = $('rpSaatler').closest('.alan');
    if (s.kip === 'randevu' && !s.danisan) { hataYaz(dnAlan, 'Listeden bir danışan seç.'); girdi.focus(); return; }
    hataSil(dnAlan);
    if (hakYok()) { hakDenetle(); $('rpHakUyari').scrollIntoView({ block: 'nearest' }); return; }
    if (!s.tarih || !s.saat || (s.kip === 'randevu' && !s.slot)) { hataYaz(saatAlan, 'Tarih ve saat seç.'); return; }
    hataSil(saatAlan);
    $('rpGizli').innerHTML = '';
    if (s.kip === 'seans') {
      form.action = V.adres.seans;
      gizli('tarih', s.tarih); gizli('saat', s.saat); gizli('kanal', s.tur); gizli('sure', s.sure);
    } else if (s.kip === 'blok') {
      form.action = V.adres.blok;
      gizli('tarih', s.tarih); gizli('baslangic', s.saat); gizli('bitis', saat(Math.min(dk(s.saat) + s.sure, 23 * 60 + 59))); gizli('tum_gun', '0'); gizli('donus', 'takvim');
    } else if (s.duzen) {
      form.action = s.duzen.ertele;
      gizli('slot', s.slot); gizli('istemci_uuid', uuid());
    } else {
      form.action = V.adres.ekle.replace('__SLOT__', encodeURIComponent(s.slot));
      gizli('iliski', s.danisan); gizli('istemci_uuid', uuid());
    }
    $('rpGonder').disabled = true;
    gonder();
  });

  /* ── Detay ──────────────────────────────────────────────────────── */
  function detay(id) {
    const t = document.querySelector('template[data-randevu-detay="' + CSS.escape(id) + '"]');
    if (!t) {
      /* Sunucu `?randevu=` için gövde basmadıysa (başkasının ya da olmayan randevu) yeniden yükleme döngüye girer: yalnız uyar */
      if (V.acikRandevu === id) { if (DD.toast) DD.toast('Randevu bulunamadı.', 'uyari'); return; }
      location.href = location.pathname + '?randevu=' + encodeURIComponent(id);
      return;
    }
    const govde = t.content.querySelector('[data-govde]'), ayak = t.content.querySelector('[data-ayak]');
    $('rdGovde').innerHTML = govde ? govde.innerHTML : '';
    $('rdAyak').innerHTML = ayak ? ayak.innerHTML : '';
    $('rdGovde').dataset.acikRandevu = id; /* `data-randevu` değil: Takvim'in tıklama dağıtıcısı `[data-randevu]`a tıklananı yeniden açar, çekmece içindeki her tık formu sıfırlardı */
    if (DD.ac) DD.ac('#randevuDetay');
  }
  $('rdGovde').addEventListener('dd:secim', (e) => {
    if (!e.target.closest('#rdSonucSec')) return;
    const g = $('rdGovde').querySelector('#rdSonuc input[name="sonuc"]');
    if (g) g.value = e.detail.deger;
  });
  /* Yeniden planla: randevunun biçimi ve süresi sabit, yeni açık slot seçilir; `tarih` verilirse ay görünümü o günde açılır */
  function planla(id, tarih) {
    const t = document.querySelector('template[data-randevu-detay="' + CSS.escape(id || '') + '"]');
    if (!t || !t.dataset.ertele) return;
    if (DD.kapat && !$('randevuDetay').hidden) DD.kapat($('randevuDetay'));
    ac({ danisan: t.dataset.danisan, tarih: tarih || undefined, duzen: { ertele: t.dataset.ertele, kanal: t.dataset.kanal || 'online', sure: t.dataset.sure, paket: t.dataset.paket || '', ozelNot: t.dataset.ozelNot || '' } });
  }
  $('rdGovde').addEventListener('click', (e) => {
    if (e.target.closest('[data-rd="planla"]')) planla($('rdGovde').dataset.acikRandevu);
    const n = e.target.closest('[data-rd="not"]');
    if (n) {
      const f = $('rdGovde').querySelector('[data-not-form]'), k = $('rdGovde').querySelector('[data-not-kutu]');
      if (!f) return;
      f.hidden = false; if (k) k.hidden = true; n.hidden = true;
      const t = f.querySelector('textarea'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
    }
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-randevu-ac]');
    if (!b) return;
    e.preventDefault();
    const o = $('randevuDetay');
    if (!o.hidden && DD.kapat) DD.kapat(o);
    ac({ danisan: b.dataset.danisan });
  });

  window.PT = { ac, detay };
  const ilk = () => {
    if (V.acikRandevu && V.planla) planla(V.acikRandevu, V.planla);
    else if (V.acikRandevu) detay(V.acikRandevu);
    else if (V.yeniDanisan !== null && V.yeniDanisan !== undefined) ac({ danisan: V.yeniDanisan || undefined });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ilk); else ilk();
})();
