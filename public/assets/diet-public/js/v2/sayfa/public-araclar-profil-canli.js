/* Diyetisyen profili (canlı, F2 diyetisyen). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-profil.js — paylaş,
   [data-sekme-git], adresle sekme (#randevu / #p-<sekme>), dar ekranda sekme şeridi kaydırma ve randevu seçicinin bütün çizimi
   (tür kartları, dört haftalık gün şeridi, Sabah/Öğle/Akşam saatleri, alınmış saat, özet, klavye) birebir.
   Canlıya uyarlanan: veri #profilVeri gömülü JSON'undan (`ProfilUygunlugu::veri`; aynı yapı GET /diyetisyen/{slug}/uygunluk) — saatler
   panel ızgarasından istemcide üretilmez, `randevu_musaitlik_slotlari`nın gerçek slotlarıdır (açık = seçilir, rezerve = üstü çizili,
   kanalı boş slot iki türe de açık). Ücret kanalın tek seanslık yayındaki paketinden (yoksa "—"). "Randevuyu tamamla": misafir girişe,
   bu uzmanla çalışan üye Diyetisyenim'e, ilişkisi olmayan üye ilk görüşme talebini gönderir (POST; 409'da slotlar uçtan tazelenir),
   talep kapalıyken Paketler sekmesine. Taşınmayan (prototipe özgü): Ece demo durumu (DD.demo), panel ızgarası/kural hesabı, örnek dolu
   randevular, örnek paket talebi toast'ı, misafir.js'in tarayıcı deposuna yazan Kaydet'i (DD.kaydet).
   Kaydet (d7-kaydet): `#dpKaydet` formu canlı kayıt ucuna (`uye.kaydedilenler.degistir`, tür `diyetisyen`) JSON'la gider; düğme prototipin
   `kaydetCiz` çizimiyle döner (fa-bookmark "Kaydet" ↔ fa-circle-check "Kaydedildi", aria-pressed), mesaj toast'la. Misafirde (401) uç
   niyeti oturumda tutar, betik prototipteki gibi davet penceresini açar (DD.davet; yoksa girişe geçer). Betik yoksa form normal gider. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const ikon = (x) => '<i class="fa-solid ' + x + '" aria-hidden="true"></i>';

  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-paylas]');
    if (p) {
      const yaz = navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject();
      yaz.then(() => DD.toast(p.dataset.kopyalandi || 'Profil bağlantısı kopyalandı.'), () => DD.toast('Bağlantı kopyalanamadı.', 'uyari'));
    }
    const g = e.target.closest('[data-sekme-git]');
    if (g) { e.preventDefault(); const t = $(g.dataset.sekmeGit); if (t) { t.click(); t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  });

  const kf = $('dpKaydet');
  if (kf) {
    kf.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = document.querySelector('button[form="dpKaydet"]');
      if (!d || d.disabled) return;
      d.disabled = true;
      fetch(kf.action, { method: 'POST', body: new FormData(kf), credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
        .then((r) => r.json().then((v) => ({ durum: r.status, v }), () => ({ durum: r.status, v: {} })))
        .then(({ durum, v }) => {
          if (durum === 401) {
            const giris = v.giris || kf.dataset.giris;
            if (DD.davet) DD.davet.ac({ baslik: d.dataset.etiket, metin: 'Kaydolunca ya da giriş yapınca ' + (d.dataset.ad || 'uzman') + ' hesabındaki kaydedilenlere eklenir; her cihazdan ulaşırsın.', giris });
            else location.href = giris;
            return;
          }
          if (!v.ok) throw new Error('kaydet');
          d.setAttribute('aria-pressed', String(!!v.kayitli));
          d.innerHTML = ikon(v.kayitli ? 'fa-circle-check' : 'fa-bookmark') + ' ' + kac(v.kayitli ? d.dataset.etiketTamam : d.dataset.etiket);
          DD.toast(v.mesaj, v.kayitli ? '' : 'uyari');
        })
        .catch(() => DD.toast('İşlem tamamlanamadı, yeniden dene.', 'hata'))
        .finally(() => { d.disabled = false; });
    });
  }

  const hashSekme = () => {
    const h = location.hash.replace('#', '');
    /* 7f-akis (inbox Görev 9/3): paket önerisi kartının bağı `#paket-<uuid>` — Paketler sekmesi açılır, önerilen paket ekrana gelir. */
    const paket = /^paket-[0-9a-f-]{36}$/.test(h) ? $(h) : null;
    const t = $(paket ? 't-paket' : h === 'randevu' ? 't-randevu' : 't-' + h.replace(/^p-/, ''));
    if (t && t.getAttribute('role') === 'tab') t.click();
    if (paket) {
      paket.setAttribute('aria-current', 'true');
      paket.style.outline = '2px solid var(--marka, currentColor)';
      paket.style.outlineOffset = '4px';
      requestAnimationFrame(() => paket.scrollIntoView({ block: 'center' }));
    }
  };
  if (location.hash) hashSekme();
  addEventListener('hashchange', hashSekme);

  document.addEventListener('dd:sekme', (e) => {
    const ray = e.target, t = $(e.detail.id);
    if (!t || ray.scrollWidth <= ray.clientWidth) return;
    const a = ray.getBoundingClientRect(), b = t.getBoundingClientRect();
    ray.scrollBy({ left: b.left - a.left - (a.width - b.width) / 2, behavior: 'smooth' });
  });

  if (!$('slotTur') || !$('profilVeri')) return;
  let V = JSON.parse($('profilVeri').textContent);
  // 23-ongorusme: ön görüşme kipinde (V.on_gorusme) ücret 0 → "Ücretsiz", tür adı "Ücretsiz ön görüşme", yüz yüze kapalı.
  const ON = V.on_gorusme || null;
  const tl = (kurus) => (kurus == null ? '—' : ON && kurus === 0 ? ON.ucretsiz : DD.bicim.para(kurus / 100, kurus % 100 ? 2 : 0));

  const GUN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const GUN_UZUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const AY_UZUN = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const iso = (t) => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  const [by, bm, bd] = String(V.baslangic).split('-').map(Number);
  const bugun = new Date(by, bm - 1, bd, 12);
  const simdi = new Date(), HAFTA = 4, ON_SURE = 60;
  const dk = (x) => { const [a, b] = x.split(':'); return +a * 60 + +b; };
  const enErken = simdi.getHours() * 60 + simdi.getMinutes() + ON_SURE;
  const yer = V.klinik || V.sehir || '';
  const TUR = {
    online: { ad: 'Online', ikon: 'fa-video', bilgi: 'Görüntülü görüşme' },
    yuzyuze: { ad: 'Yüz yüze', ikon: 'fa-location-dot', bilgi: 'Klinik' + (yer ? ' · ' + yer : '') },
  };
  if (ON) TUR.online = { ad: ON.ad, ikon: 'fa-video', bilgi: ON.bilgi };
  const turAcik = (t) => !!(V.turler[t] && V.turler[t].acik);
  const sure = (t) => (V.turler[t] && V.turler[t].sure_dk) || 45;
  const ucret = (t) => (V.turler[t] ? V.turler[t].ucret_kurus : null);

  /* Bir günün saatleri: [{ s: 'HH:MM', dolu, id, sure }]; o gün hiç slot yoksa null (kapalı) */
  function gunSaatleri(t, tur) {
    const ti = iso(t), gun = V.slotlar.filter((x) => x.tarih === ti);
    if (!gun.length) return null;
    return gun.filter((x) => !x.kanal || x.kanal === tur).map((x) => ({ s: x.saat, dolu: !!x.dolu, id: x.id, sure: x.sure }))
      .filter((x) => ti !== iso(simdi) || dk(x.s) >= enErken).sort((x, y) => x.s.localeCompare(y.s));
  }

  const gunler = Array.from({ length: HAFTA * 7 }, (_, i) => { const t = new Date(bugun); t.setDate(t.getDate() + i); return t; });
  /* Bugün/Yarın tarayıcının yerel gününe göre (sunucunun `data-bugun`u UTC; gece yarısından sonra bir gün geride kalabilir) */
  const yarin = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1, 12);
  const gunAd = (t) => (iso(t) === iso(simdi) ? 'Bugün' : iso(t) === iso(yarin) ? 'Yarın' : GUN[t.getDay()]);
  const tarihKisa = (t) => t.getDate() + ' ' + AY[t.getMonth()];
  const tarihUzun = (t) => GUN_UZUN[t.getDay()] + ', ' + t.getDate() + ' ' + AY_UZUN[t.getMonth()];
  const sec = { tur: turAcik('online') || !turAcik('yuzyuze') ? 'online' : 'yuzyuze', gun: -1, saat: null, hafta: 0 };
  const seciliSlot = () => { const l = sec.gun >= 0 ? gunSaatleri(gunler[sec.gun], sec.tur) || [] : []; return l.find((x) => x.s === sec.saat) || null; };

  function gunDurum(i) {
    const t = gunler[i], l = gunSaatleri(t, sec.tur);
    if (l === null) return { tip: 'kapali', metin: 'Kapalı' };
    const bos = l.filter((x) => !x.dolu).length;
    if (bos) return { tip: 'bos', metin: bos + ' boş saat', l };
    if (l.length) return { tip: 'dolu', metin: 'Dolu', l };
    const diger = sec.tur === 'online' ? 'yuzyuze' : 'online', ds = turAcik(diger) && gunSaatleri(t, diger);
    if (ds && ds.some((x) => !x.dolu)) return { tip: 'yok', metin: 'Yalnız ' + TUR[diger].ad.toLocaleLowerCase('tr') };
    return { tip: 'dolu', metin: i === 0 ? 'Saat kalmadı' : 'Dolu', l };
  }

  function turCiz() {
    $('slotTur').innerHTML = Object.keys(TUR).map((k) => {
      const x = TUR[k], acik = turAcik(k);
      return '<button class="secenek" type="button" role="radio" aria-checked="' + (k === sec.tur) + '" data-deger="' + k + '"' + (acik ? '' : ' disabled') + '>' + ikon(x.ikon)
        + '<span>' + x.ad + '<small>' + (acik ? kac(x.bilgi) : ON ? kac(ON.yalniz_online) : 'Bu uzman sunmuyor') + '</small></span>'
        + (acik ? '<span class="secenek-ek"><b>' + tl(ucret(k)) + '</b><small>' + sure(k) + ' dk</small></span>' : '') + '</button>';
    }).join('');
  }

  function gunCiz() {
    const bas = sec.hafta * 7, son = gunler[bas + 6], ilk = gunler[bas];
    $('haftaAralik').textContent = ilk.getMonth() === son.getMonth() ? ilk.getDate() + '–' + son.getDate() + ' ' + AY_UZUN[son.getMonth()] : tarihKisa(ilk) + ' – ' + tarihKisa(son);
    $('haftaGeri').disabled = sec.hafta === 0;
    $('haftaIleri').disabled = sec.hafta === HAFTA - 1;
    let html = '';
    for (let i = bas; i < bas + 7; i++) {
      const t = gunler[i], du = gunDurum(i), secili = i === sec.gun;
      html += '<button class="gun-kutu ' + du.tip + '" type="button" role="radio" aria-checked="' + secili + '" tabindex="' + (secili ? 0 : -1) + '" data-gun="' + i + '"' + (du.tip === 'bos' ? '' : ' disabled')
        + ' aria-label="' + tarihUzun(t) + ', ' + du.metin + '"><small>' + gunAd(t, i) + '</small><b>' + tarihKisa(t) + '</b><small>' + du.metin + '</small></button>';
    }
    $('gunSerit').innerHTML = html;
    seritOrtala();
    if (!$('gunSerit').querySelector('[tabindex="0"]')) { const b = $('gunSerit').querySelector('.gun-kutu:not(:disabled)'); if (b) b.tabIndex = 0; }
  }

  function seritOrtala() {
    const sr = $('gunSerit'), sg = sr.querySelector('[aria-checked="true"]');
    if (sg && sr.scrollWidth > sr.clientWidth) sr.scrollLeft += sg.getBoundingClientRect().left - sr.getBoundingClientRect().left - (sr.clientWidth - sg.offsetWidth) / 2;
  }
  document.addEventListener('dd:sekme', (e) => { if (e.detail.id === 't-randevu') requestAnimationFrame(seritOrtala); });

  const DILIM = [['Sabah', 'fa-mug-saucer', 0, 12 * 60], ['Öğle', 'fa-sun', 12 * 60, 17 * 60], ['Akşam', 'fa-moon', 17 * 60, 24 * 60]];
  function saatCiz() {
    if (sec.gun < 0) { $('slotlar').innerHTML = '<p class="kart-metin">Önümüzdeki dört haftada ' + TUR[sec.tur].ad.toLocaleLowerCase('tr') + ' görüşme için boş saat yok. Diğer görüşme türüne bak ya da uzmana mesaj gönder.</p>'; return; }
    const t = gunler[sec.gun], l = gunDurum(sec.gun).l || [];
    const gunSure = (l.find((x) => !x.dolu) || {}).sure || sure(sec.tur);
    $('slotlar').innerHTML = '<p class="alan-etiket">' + tarihUzun(t) + ' <span class="kart-metin">' + gunSure + ' dakikalık görüşme</span></p>' + DILIM.map(([ad, ik, a, z]) => {
      const g = l.filter((x) => dk(x.s) >= a && dk(x.s) < z);
      if (!g.length) return '';
      return '<p class="gun-baslik">' + ikon(ik) + ' ' + ad + '</p><div class="saat-izgara esit">' + g.map((x) => {
        const s2 = DD.bicim.saat(x.s), on = sec.saat === x.s;
        return '<button class="cip' + (on ? ' aktif' : '') + '" type="button" aria-pressed="' + on + '" data-saat="' + x.s + '"' + (x.dolu ? ' disabled aria-label="' + s2 + ' dolu"' : '') + '>' + s2 + '</button>';
      }).join('') + '</div>';
    }).join('');
  }

  /* CTA ve not: kimin, hangi durumda, nereye (sunucunun `durum`u) */
  // K-38 (7f-kopuk): ilk görüşme talebi takvim kuralından bağımsız onay bekler; "otomatik onaylıyor" yalnız paketli randevuda.
  const onayMetni = () => (V.onay === 'otomatik' && V.durum !== 'misafir' && V.durum !== 'talep' ? 'uzman takvimi otomatik onaylıyor.' : 'uzman talebini onaylayınca kesinleşir.');
  const ilkGorusme = () => V.durum === 'talep' && V.talep_acik && !!V.uclar.talep;
  function ozetCiz() {
    const x = TUR[sec.tur], t = sec.gun >= 0 ? gunler[sec.gun] : null, slot = seciliSlot();
    const sureDk = slot ? slot.sure : sure(sec.tur);
    const satir = (e, v) => '<div class="ozet-satir"><span>' + e + '</span><span>' + v + '</span></div>';
    $('ozetListe').innerHTML = satir('Görüşme türü', x.ad) + satir('Tarih', t ? tarihUzun(t) : 'Seçilmedi') + satir('Saat', sec.saat ? DD.bicim.saat(sec.saat) : 'Seçilmedi')
      + satir('Süre', sureDk + ' dk') + '<div class="ozet-satir toplam"><span>Ücret</span><span>' + tl(ucret(sec.tur)) + '</span></div>';
    $('ozetSatir').innerHTML = '<b>' + (t && sec.saat ? gunAd(t, sec.gun) + ', ' + tarihKisa(t) + ' · ' + DD.bicim.saat(sec.saat) : 'Saat seçilmedi') + '</b><span>' + x.ad + ' · ' + sureDk + ' dk · ' + tl(ucret(sec.tur)) + '</span>';
    const a = $('slotDevam'), hazir = !!(t && sec.saat) && ['misafir', 'talep', 'aktif'].includes(V.durum);
    a.setAttribute('aria-disabled', String(!hazir)); a.classList.toggle('pasif', !hazir);
    let not;
    if (V.durum === 'misafir') { a.href = V.uclar.giris; not = hazir ? 'Devam etmek için giriş yap; ' + onayMetni() : 'Saat seçince randevu talebini gönderirsin.'; }
    else if (V.durum === 'aktif') {
      a.href = V.uclar.diyetisyenim;
      not = hazir ? 'Randevunu hesabından onaylarsın; ' + onayMetni() : 'Saat seçince randevunu hesabından onaylarsın.';
    } else if (V.durum === 'talep' && !ilkGorusme()) { a.href = '#p-paket'; not = V.metin.paket; }
    else if (V.durum === 'talep') { a.href = '#p-randevu'; not = hazir ? 'Talebin uzmana gider; ' + onayMetni() : 'Saat seçince randevu talebini gönderirsin.'; }
    else { a.href = '#p-randevu'; not = V.metin[V.durum] || ''; }
    $('slotNot').textContent = not;
  }

  function ilkUygun(bas) { for (let i = Math.max(0, bas); i < gunler.length; i++) if (gunDurum(i).tip === 'bos') return i; return -1; }
  function hepsi() {
    if (sec.gun < 0 || gunDurum(sec.gun).tip !== 'bos') { sec.gun = ilkUygun(0); sec.saat = null; }
    if (sec.gun >= 0) sec.hafta = Math.floor(sec.gun / 7);
    turCiz(); gunCiz(); saatCiz(); ozetCiz();
  }

  $('slotTur').addEventListener('click', (e) => {
    const b = e.target.closest('.secenek');
    if (!b || b.disabled || b.dataset.deger === sec.tur) return;
    sec.tur = b.dataset.deger; sec.saat = null; hepsi();
    $('slotTur').querySelector('[aria-checked="true"]').focus();
  });
  $('gunSerit').addEventListener('click', (e) => {
    const b = e.target.closest('.gun-kutu');
    if (!b || b.disabled) return;
    sec.gun = +b.dataset.gun; sec.saat = null; gunCiz(); saatCiz(); ozetCiz();
    $('gunSerit').querySelector('[data-gun="' + sec.gun + '"]').focus();
  });
  $('gunSerit').addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const l = [...$('gunSerit').querySelectorAll('.gun-kutu:not(:disabled)')], i = l.indexOf(document.activeElement);
    const h = l[i + (e.key === 'ArrowRight' ? 1 : -1)];
    if (h) { e.preventDefault(); h.click(); }
  });
  const haftaGit = (y) => {
    sec.hafta = Math.min(HAFTA - 1, Math.max(0, sec.hafta + y));
    const bas = sec.hafta * 7;
    if (sec.gun < bas || sec.gun >= bas + 7) { const i = ilkUygun(bas); sec.gun = i >= 0 && i < bas + 7 ? i : sec.gun; sec.saat = null; }
    gunCiz(); saatCiz(); ozetCiz();
  };
  $('haftaGeri').addEventListener('click', () => haftaGit(-1));
  $('haftaIleri').addEventListener('click', () => haftaGit(1));
  $('slotlar').addEventListener('click', (e) => {
    const b = e.target.closest('.cip');
    if (!b || b.disabled) return;
    sec.saat = b.dataset.saat; saatCiz(); ozetCiz();
    $('slotlar').querySelector('[data-saat="' + sec.saat + '"]').focus();
  });

  const anahtar = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
  let istemciUuid = anahtar(), gonderiliyor = false;
  function tazele() {
    return fetch(V.uclar.uygunluk, { headers: { Accept: 'application/json' }, credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j) { V = Object.assign({}, V, { slotlar: j.slotlar, turler: j.turler, onay: j.onay }); sec.saat = null; hepsi(); } });
  }
  $('slotDevam').addEventListener('click', (e) => {
    const a = $('slotDevam');
    if (a.getAttribute('aria-disabled') === 'true') {
      e.preventDefault(); e.stopPropagation();
      if (V.durum === 'talep' && !ilkGorusme()) { const t = $('t-paket'); if (t) { t.click(); t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
      DD.toast(['baska', 'bekliyor', 'rol'].includes(V.durum) ? V.metin[V.durum] : 'Önce bir gün ve saat seç.', 'uyari');
      return;
    }
    if (!ilkGorusme()) return;
    e.preventDefault(); e.stopPropagation();
    const slot = seciliSlot();
    if (!slot || gonderiliyor) return;
    // 15-karar C-YENI-05 (K230): talep tek tıkla gitmez; önce özet penceresi (#igOnay), gönderim "Talebi gönder" ile.
    const pencere = $('igOnay');
    if (V.onay_adimi && pencere) {
      const t = gunler[sec.gun];
      $('igOnayOzet').textContent = TUR[sec.tur].ad + ' · ' + tarihUzun(t) + ' · ' + DD.bicim.saat(sec.saat) + ' · ' + slot.sure + ' dk';
      DD.ac(pencere);
      return;
    }
    gonder(slot);
  }, true);
  if ($('igOnayGonder')) {
    $('igOnayGonder').addEventListener('click', () => {
      DD.kapat($('igOnay'));
      const slot = seciliSlot();
      if (slot && !gonderiliyor && ilkGorusme()) gonder(slot);
    });
  }
  function gonder(slot) {
    const a = $('slotDevam');
    gonderiliyor = true; a.classList.add('pasif');
    fetch(V.uclar.talep, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': DD.csrf(), 'X-Requested-With': 'XMLHttpRequest' }, body: JSON.stringify({ slot: slot.id, istemci_uuid: istemciUuid }) })
      .then((r) => r.json().catch(() => ({})).then((j) => ({ r, j })))
      .then(({ r, j }) => {
        gonderiliyor = false;
        if (r.status === 401) { location.href = V.uclar.giris; return; }
        if (r.status === 409) { DD.toast(j.mesaj || V.metin.saat_doldu, 'uyari'); istemciUuid = anahtar(); tazele(); return; }
        if (!r.ok) { const h = j.errors ? Object.values(j.errors)[0] : null; DD.toast((h && h[0]) || j.message || 'Talep gönderilemedi.', 'uyari'); istemciUuid = anahtar(); ozetCiz(); return; }
        const t = gunler[sec.gun], ne = gunAd(t, sec.gun) + ', ' + tarihKisa(t) + ' · ' + DD.bicim.saat(sec.saat);
        V.slotlar = V.slotlar.map((x) => (x.id === slot.id ? Object.assign({}, x, { dolu: true }) : x));
        V.durum = 'bekliyor'; sec.saat = null; istemciUuid = anahtar(); hepsi();
        $('slotNot').textContent = (j.mesaj || '') + ' ' + ne;
        DD.toast(j.mesaj || 'Talebin iletildi.');
      })
      .catch(() => { gonderiliyor = false; DD.toast('Bağlantı kurulamadı, tekrar dene.', 'hata'); ozetCiz(); });
  }
  hepsi();
})();
