/* V2 Müsaitlik (F4a panel-takvim): prototipin `assets/js/sayfa/panel-b-musaitlik.js` dosyasının canlıya taşınan hâli.
   Donör: dadadiet-prototip @e22f726. Hızlı kural + 30 dakikalık ızgara: hücre tıklamayla sırayla kapalı, online, yüz yüze olur;
   fareyle sürükleme, klavye (oklar, Home/End, Boşluk/Enter), gün menüsü (kopyala, yapıştır, temizle), geri al (Ctrl/Cmd+Z),
   kaydedilmiş düzene dön, değişiklik sayacı ve haftalık saat özeti prototiple aynı.
   Canlı farkı: veri gömülü `#msVeri` (sunucunun `MusaitlikServisi::yarimSaatIzgara`sı; satırlar 08.00–21.00, kural taşarsa geniş);
   Kaydet `#musaitForm`u gerçek form olarak gönderir (`hucre[gün][dakika]=kanal`, gün 1–7; seans kuralları ve görüşme biçimleri
   formun kendi alanları). Kapalı tarih ekle/kaldır `musaitlik.istisnalar.*` uçlarına form gönderir. Seans ücreti salt okunur
   (1 seanslık paketten, PLAN §0a P0-2), sayaca girmez. "Açık Saatler" sayısı sunucunun (üretilmiş slotlar). Taşınmayanlar:
   demo durumu (`PB.nesne`, `PB.kaydet`, `fiyat_araligi` türetme), ızgara yoksa randevulardan gün biçimi tahmini. */
(function () {
  'use strict';
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => [].slice.call((k || document).querySelectorAll(s));
  const veriEl = document.getElementById('msVeri');
  if (!veriEl || !$('#musaitIzgara')) return;
  let V;
  try { V = JSON.parse(veriEl.textContent || '{}'); } catch (e) { return; }
  const DD = window.DD || {};
  const toast = (m, t) => { if (DD.toast) DD.toast(m, t); };
  const GUNLER = V.gunler && V.gunler.length === 7 ? V.gunler : ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const DK = V.dakikalar || [], SATIR = DK.length, ADIM = 30;
  const BAS = DK[0] || 480, BIT = (DK[SATIR - 1] || 1230) + ADIM;
  const AD = { '': 'Kapalı', online: 'Online', yuzyuze: 'Yüz yüze' };
  const IKON = { '': 'fa-minus', online: 'fa-video', yuzyuze: 'fa-location-dot' };
  const dk = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const saat = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  const goster = (s) => String(s).replace(':', '.');
  const sayi = (n, b) => (DD.bicim && DD.bicim.sayi ? DD.bicim.sayi(n, b) : String(Math.round(n * 10) / 10).replace('.', ','));
  const kopya = (x) => JSON.parse(JSON.stringify(x));
  let I = [1, 2, 3, 4, 5, 6, 7].map((g) => Array.from({ length: SATIR }, (_, i) => ((V.hucreler || {})[g] || [])[i] || ''));
  let kayitli = kopya(I), kuralKayitli, sonKural;
  const gecmis = [];

  /* ---------- Izgara ---------- */
  let odak = { g: 0, i: 0 };
  const hucreSec = (g, i) => '[data-g="' + g + '"][data-i="' + i + '"]';
  function hucre(gi, i) {
    const d = I[gi][i], degisti = d !== kayitli[gi][i];
    return '<button class="takvim-slot ' + (d || 'bos') + (degisti ? ' degisti' : '') + '" type="button" role="gridcell" tabindex="' + (odak.g === gi && odak.i === i ? 0 : -1) + '" data-g="' + gi + '" data-i="' + i + '" aria-label="' + GUNLER[gi] + ' ' + goster(saat(BAS + i * ADIM)) + ', ' + AD[d] + (degisti ? ', kaydedilmedi' : '') + '"><i class="fa-solid ' + IKON[d] + '" aria-hidden="true"></i></button>';
  }
  const gunSaat = (gi) => I[gi].filter(Boolean).length / 2;
  function gunBas(gi) {
    const s = gunSaat(gi);
    return '<button type="button" class="gun-menu-dugme" data-gun-menu="' + gi + '" aria-haspopup="menu" aria-expanded="false" aria-controls="gunMenu" aria-label="' + GUNLER[gi] + ', ' + (s ? sayi(s, 1) + ' saat açık' : 'kapalı') + ', gün menüsü"><span>' + GUN_KISA[gi] + '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i></span><small>' + (s ? sayi(s, 1) + ' sa' : 'Kapalı') + '</small></button>';
  }
  function ciz() {
    let h = '<div class="takvim-kose" role="columnheader">Saat</div>';
    for (let gi = 0; gi < 7; gi++) h += '<div class="takvim-gun-bas' + (gunSaat(gi) ? '' : ' kapali') + '" role="columnheader" data-gun-bas="' + gi + '">' + gunBas(gi) + '</div>';
    for (let i = 0; i < SATIR; i++) {
      h += '<div class="takvim-saat" role="rowheader">' + ((BAS + i * ADIM) % 60 ? '' : goster(saat(BAS + i * ADIM))) + '</div>';
      for (let gi = 0; gi < 7; gi++) h += '<div class="takvim-hucre">' + hucre(gi, i) + '</div>';
    }
    $('#musaitIzgara').innerHTML = h;
    ozet();
  }
  function hucreTazele(gi, i) { const e = $(hucreSec(gi, i)); if (e) e.outerHTML = hucre(gi, i); }
  function gunBasTazele(gi) { const k = $('[data-gun-bas="' + gi + '"]'); k.classList.toggle('kapali', !gunSaat(gi)); k.innerHTML = gunBas(gi); }
  function hucreYaz(gi, i, d) {
    if (I[gi][i] === d) return false;
    I[gi][i] = d; hucreTazele(gi, i); gunBasTazele(gi);
    return true;
  }

  /* ---------- Geçmiş ve sayaç (seans kuralları ve görüşme biçimi dahil; ücret salt okunur) ---------- */
  const KURAL_ID = { on: 'slotOnline', yz: 'slotYuz', tp: 'tampon', onay: 'onayKural', ko: 'kabulOnline', ky: 'kabulYuz' };
  const kurallar = () => { const k = {}; Object.keys(KURAL_ID).forEach((a) => { const e = document.getElementById(KURAL_ID[a]); k[a] = e.type === 'checkbox' ? e.checked : e.value; }); return k; };
  function kuralYaz(k) { Object.keys(KURAL_ID).forEach((a) => { const e = document.getElementById(KURAL_ID[a]); if (e.type === 'checkbox') e.checked = k[a]; else e.value = k[a]; }); }
  const anlik = () => ({ I: kopya(I), k: kurallar() });
  function adimAc() { gecmis.push(anlik()); if (gecmis.length > 60) gecmis.shift(); }
  function adimKapat() { const son = gecmis[gecmis.length - 1]; if (son && JSON.stringify(son) === JSON.stringify(anlik())) gecmis.pop(); sayac(); }
  function degisimSay() {
    let n = 0;
    for (let g = 0; g < 7; g++) for (let i = 0; i < SATIR; i++) if (I[g][i] !== kayitli[g][i]) n++;
    const k = kurallar();
    Object.keys(k).forEach((a) => { if (k[a] !== kuralKayitli[a]) n++; });
    return n;
  }
  function sayac() {
    const n = degisimSay();
    $('#degisimSayac').textContent = n ? sayi(n) + ' değişiklik' : 'Değişiklik yok';
    $('#musaitNot').textContent = n ? 'Kaydedilmedi' : 'Kaydedilmiş düzen';
    $('[data-musait="geri"]').disabled = !gecmis.length;
    $('[data-musait="hepsini-geri"]').disabled = !n;
    ozet();
  }
  function geriAl() { const s = gecmis.pop(); if (!s) return; I = s.I; kuralYaz(s.k); sonKural = kurallar(); ciz(); sayac(); }
  function ozet() {
    const duz = [].concat.apply([], I);
    $('#haftaSaat').textContent = sayi(duz.filter(Boolean).length / 2, 1);
    $('#haftaOnline').textContent = sayi(duz.filter((x) => x === 'online').length / 2, 1);
    $('#haftaYuz').textContent = sayi(duz.filter((x) => x === 'yuzyuze').length / 2, 1);
  }

  /* ---------- Kayıt: gerçek form ---------- */
  function kaydet() {
    const kap = $('#msGizli');
    kap.innerHTML = '';
    I.forEach((g, gi) => g.forEach((d, i) => {
      if (!d) return;
      const e = document.createElement('input');
      e.type = 'hidden'; e.name = 'hucre[' + (gi + 1) + '][' + (BAS + i * ADIM) + ']'; e.value = d;
      kap.appendChild(e);
    }));
    kayitli = kopya(I); kuralKayitli = kurallar(); /* beforeunload uyarısı gönderimde çıkmasın */
    $('[data-musait="kaydet"]').disabled = true;
    HTMLFormElement.prototype.submit.call($('#musaitForm'));
  }

  /* ---------- Hızlı kural ---------- */
  const gunSecimi = (kap) => $$('button', kap).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => +b.dataset.gun);
  const gunCipleri = (haric) => GUN_KISA.map((g, gi) => '<button class="cip" type="button" aria-pressed="false" data-gun="' + gi + '"' + (gi === haric ? ' disabled' : '') + ' aria-label="' + GUNLER[gi] + '">' + g + '</button>').join('');
  function kuralSecenek() {
    const s = (a, b, sec) => { let h = ''; for (let t = a; t <= b; t += ADIM) h += '<option value="' + saat(t) + '"' + (t === sec ? ' selected' : '') + '>' + goster(saat(t)) + '</option>'; return h; };
    $('#hkBas').innerHTML = s(BAS, BIT - ADIM, Math.max(BAS, 9 * 60));
    $('#hkBit').innerHTML = s(BAS + ADIM, BIT, Math.min(BIT, 17 * 60));
    $('#hkGunler').innerHTML = gunCipleri(-1);
    gunlerYaz([0, 1, 2, 3, 4]);
  }
  function gunlerYaz(l) { $$('#hkGunler button').forEach((b) => b.setAttribute('aria-pressed', String(l.includes(+b.dataset.gun)))); kuralOzet(); }
  const kuralBicim = () => ($('#hkBicim [aria-pressed="true"]') || { dataset: {} }).dataset.deger || 'online';
  function kuralOzet() {
    const l = gunSecimi($('#hkGunler')), a = dk($('#hkBas').value), b = dk($('#hkBit').value), ara = $('#hkAra').value;
    $$('[data-kisayol]').forEach((k) => { const h = k.dataset.kisayol.split(',').map(Number); k.setAttribute('aria-pressed', String(h.length === l.length && h.every((x) => l.includes(x)))); });
    if (!l.length) { $('#hkOzet').textContent = 'Önce en az bir gün seç.'; return; }
    if (b <= a) { $('#hkOzet').textContent = 'Bitiş saati başlangıçtan sonra olmalı.'; return; }
    let sure = b - a;
    if (ara) { const [x, y] = ara.split('-').map(dk); sure -= Math.max(0, Math.min(b, y) - Math.max(a, x)); }
    $('#hkOzet').textContent = sayi(l.length) + ' gün × ' + sayi(sure / 60, 1) + ' saat ' + AD[kuralBicim()].toLocaleLowerCase('tr') + ' yazılacak.';
  }
  function kuralUygula() {
    const l = gunSecimi($('#hkGunler')), a = dk($('#hkBas').value), b = dk($('#hkBit').value), ara = $('#hkAra').value, bicim = kuralBicim(), kalan = $('#hkKalan').checked;
    if (!l.length) { toast('Önce en az bir gün seç.', 'uyari'); return; }
    if (b <= a) { toast('Bitiş saati başlangıçtan sonra olmalı.', 'uyari'); $('#hkBit').focus(); return; }
    const [x, y] = ara ? ara.split('-').map(dk) : [-1, -1];
    adimAc();
    l.forEach((gi) => { I[gi] = I[gi].map((d, i) => { const t = BAS + i * ADIM; if (t >= a && t < b) return t >= x && t < y ? '' : bicim; return kalan ? '' : d; }); });
    ciz(); adimKapat();
    toast(l.map((g) => GUN_KISA[g]).join(', ') + ': ' + goster(saat(a)) + '–' + goster(saat(b)) + ' ' + AD[bicim].toLocaleLowerCase('tr') + ' yazıldı. Kaydetmeyi unutma.');
  }

  /* ---------- Gün menüsü, kopyala ve yapıştır ---------- */
  const menu = $('#gunMenu');
  let menuGun = 0, pano = null;
  function menuKapat() { const t = $('[aria-controls="gunMenu"][aria-expanded="true"]'); if (t) t.setAttribute('aria-expanded', 'false'); menu.hidden = true; }
  function menuKonum(t) {
    menuGun = +t.dataset.gunMenu;
    $('#gunMenuBas').textContent = GUNLER[menuGun];
    const y = menu.querySelector('[data-musait="gun-yapistir"]');
    y.hidden = !pano || pano.gi === menuGun;
    if (pano) y.querySelector('span').textContent = GUNLER[pano.gi] + ' düzenini buraya yapıştır';
    menuYerlestir(t);
    requestAnimationFrame(() => { if (!menu.hidden) { const k = menu.querySelector('.acilir-kalem:not([hidden])'); if (k) k.focus({ preventScroll: true }); } });
  }
  /* Menü kaydırma kabının dışında, sabit konumda: düğmeyi izler, düğme görünümden çıkarsa kapanır */
  function menuYerlestir(t) {
    const r = t.getBoundingClientRect(), en = 240;
    if (r.bottom < 0 || r.top > innerHeight) { menuKapat(); return; }
    menu.style.setProperty('top', Math.round(r.bottom + 4) + 'px');
    menu.style.setProperty('left', Math.round(Math.max(8, Math.min(r.left, innerWidth - en - 8))) + 'px');
  }
  function kopyaSeritAc(gi) {
    pano = { gi, g: I[gi].slice() };
    $('#kopyaKaynak').textContent = GUNLER[gi];
    $('#kopyaGunler').innerHTML = gunCipleri(gi) + '<button class="cip" type="button" data-kopya-kisayol aria-pressed="false">Hafta içi</button>';
    $('#kopyaSerit').hidden = false;
    $('#kopyaGunler button').focus();
  }
  function yapistir(l) {
    if (!pano || !l.length) { toast('Yapıştırılacak günü seç.', 'uyari'); return; }
    adimAc(); l.forEach((gi) => { I[gi] = pano.g.slice(); }); ciz(); adimKapat();
    toast(GUNLER[pano.gi] + ' düzeni ' + l.map((g) => GUN_KISA[g]).join(', ') + ' günlerine yapıştırıldı.');
  }

  /* ---------- Hücre işaretleme: tıklama döndürür, fareyle sürükleme ilk hücrenin yeni değerini yazar ---------- */
  const DURUM = ['', 'online', 'yuzyuze'];
  const sonraki = (d) => DURUM[(DURUM.indexOf(d) + 1) % 3];
  let boya = null, tikYut = false;
  const izgara = $('#musaitIzgara');
  const slot = (el) => el && el.closest && el.closest('#musaitIzgara .takvim-slot');
  izgara.addEventListener('pointerdown', (e) => {
    const b = slot(e.target);
    if (!b || e.pointerType !== 'mouse' || e.button !== 0) return;
    e.preventDefault();
    const g = +b.dataset.g, i = +b.dataset.i;
    odakKoy(g, i, false); adimAc();
    boya = sonraki(I[g][i]); tikYut = true;
    hucreYaz(g, i, boya);
  });
  izgara.addEventListener('pointerover', (e) => { const b = slot(e.target); if (b && boya !== null) hucreYaz(+b.dataset.g, +b.dataset.i, boya); });
  document.addEventListener('pointerup', () => { if (boya === null) return; boya = null; adimKapat(); setTimeout(() => { tikYut = false; }); });
  function odakKoy(g, i, odakla) {
    const once = $(hucreSec(odak.g, odak.i));
    if (once) once.tabIndex = -1;
    odak = { g, i };
    const e = $(hucreSec(g, i));
    if (e) { e.tabIndex = 0; if (odakla !== false) e.focus(); }
  }
  izgara.addEventListener('keydown', (e) => {
    const b = slot(e.target);
    if (!b) return;
    const g = +b.dataset.g, i = +b.dataset.i;
    const yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (yon) { e.preventDefault(); odakKoy(Math.max(0, Math.min(6, g + yon[0])), Math.max(0, Math.min(SATIR - 1, i + yon[1]))); return; }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); odakKoy(g, e.key === 'Home' ? 0 : SATIR - 1); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.closest('input,select,textarea')) { e.preventDefault(); geriAl(); }
    if (e.key === 'Escape' && !$('#kopyaSerit').hidden && $('#kopyaSerit').contains(e.target)) $('#kopyaSerit').hidden = true;
  });

  document.addEventListener('click', (e) => {
    const s = slot(e.target);
    if (s) {
      if (tikYut) { tikYut = false; return; }
      const g = +s.dataset.g, i = +s.dataset.i;
      adimAc(); hucreYaz(g, i, sonraki(I[g][i])); adimKapat(); odakKoy(g, i);
      return;
    }
    tikYut = false;
    const t = e.target.closest('[data-gun-menu]');
    if (t) { menuKonum(t); return; }
    const k = e.target.closest('[data-kisayol]');
    if (k) { gunlerYaz(k.dataset.kisayol.split(',').map(Number)); return; }
    const kk = e.target.closest('[data-kopya-kisayol]');
    if (kk) { $$('#kopyaGunler [data-gun]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.gun < 5 && !b.disabled))); kk.setAttribute('aria-pressed', 'false'); return; }
    const d = e.target.closest('[data-musait]');
    if (!d) return;
    switch (d.dataset.musait) {
      case 'kural': kuralUygula(); break;
      case 'gun-kopyala': menuKapat(); kopyaSeritAc(menuGun); break;
      case 'gun-yapistir': menuKapat(); yapistir([menuGun]); break;
      case 'gun-temizle':
        menuKapat();
        if (!I[menuGun].some(Boolean)) { toast(GUNLER[menuGun] + ' zaten kapalı.', 'uyari'); break; }
        adimAc(); I[menuGun] = I[menuGun].map(() => ''); ciz(); adimKapat();
        toast(GUNLER[menuGun] + ' temizlendi. Geri almak için Geri al.');
        $('[data-gun-menu="' + menuGun + '"]').focus();
        break;
      case 'yapistir': yapistir(gunSecimi($('#kopyaGunler')).filter((x) => !isNaN(x))); $('#kopyaSerit').hidden = true; break;
      case 'kopya-vazgec': $('#kopyaSerit').hidden = true; break;
      case 'geri': geriAl(); break;
      case 'hepsini-geri': adimAc(); I = kopya(kayitli); kuralYaz(kuralKayitli); sonKural = kurallar(); ciz(); adimKapat(); toast('Kaydedilmiş düzene dönüldü.'); break;
      case 'kaydet': kaydet(); break;
      case 'izin-ekle': {
        const t2 = $('#izinTarih').value;
        if (!t2) { toast('Önce tarih seç.', 'uyari'); return; }
        if (DD.bugun && t2 < DD.bugun) { toast('Geçmiş tarih kapatılamaz.', 'uyari'); return; }
        const f = $('#msIzinForm');
        f.querySelector('[name="tarih"]').value = t2;
        f.querySelector('[name="neden"]').value = $('#izinNeden').value.trim();
        f.submit();
        break;
      }
      default: break; /* izin-sil: düğme `#msIzinSil` formunu kendisi gönderir */
    }
  });
  const menuIzle = () => { const t = $('[aria-controls="gunMenu"][aria-expanded="true"]'); if (t && !menu.hidden) menuYerlestir(t); };
  window.addEventListener('scroll', menuIzle, { passive: true });
  window.addEventListener('resize', menuIzle);
  $('.musait-kap').addEventListener('scroll', menuIzle, { passive: true });
  menu.addEventListener('keydown', (e) => {
    const l = $$('.acilir-kalem:not([hidden])', menu), i = l.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus(); }
    if (e.key === 'Tab') menuKapat();
  });

  $('#hkGunler').addEventListener('dd:secim', kuralOzet);
  $('#hkBicim').addEventListener('dd:secim', kuralOzet);
  ['#hkBas', '#hkBit', '#hkAra'].forEach((s) => $(s).addEventListener('change', kuralOzet));
  /* Yan sütun ayarları da sayaca girer ve geri alınabilir: önceki değer adım olarak saklanır */
  $('#musaitForm').addEventListener('change', (e) => {
    if (!e.target.closest('.form-yan')) return;
    gecmis.push({ I: kopya(I), k: sonKural });
    sonKural = kurallar();
    sayac();
  });
  $('#musaitForm').addEventListener('submit', (e) => e.preventDefault());
  window.addEventListener('beforeunload', (e) => { if (degisimSay()) e.preventDefault(); });

  kuralKayitli = kurallar();
  sonKural = kuralKayitli;
  kuralSecenek();
  ciz();
  sayac();
})();
