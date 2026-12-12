/* Beslenme Planım (F3 uye-takip, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-beslenme-planim.js.
   Prototip bütün yuvaları demo durumundan çizer; canlıda sunucu basar (`v2/uye/beslenme-planim.blade.php`), bu betik yalnız etkileşimi
   canlının uçlarına bağlar ve kayıttan sonra sayfayı yeniler:
     öğün Atladım/Uydum → `uye.daily.meal-status` (segmentin `data-durum-adresi`; durum `tamamlandi|atlandi`) · Kalan öğünleri işaretle ·
     alternatif seç → `uye.daily.alternative` (`<template data-alt-sablon>`'dan pencereye) · diyetisyene not → `uye.daily.note`
     (`diyetisyenle_paylas`, "Konu: metin") · duraklat/devam → `uye.plan.pause|resume` (onay kutusu) · uyum dökümü, gün akordeonu,
     tamamlanan dökümü, menüyü yazdır (`DD.yazdir`).
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): demo durumu (U.d, U.kaydet, U.yerel, tohumlar), kaynak çipleri, tercih uyum uyarıları,
   Dada Market sepeti, "Arşive al", istemci jsPDF (canlı PDF sunucuda).
   Görev 10 (7f-ogun): öğün alternatifi ve plandaki öğüne dönüş → `uye.daily.meal-alternative` (`data-secim`; boş = plana dönüş);
   istek sürerken penceredeki seçenekler kilitli (çift tıklama tek kayıt), gün değiştiyse (422 `gun`) sayfa yenilenir.
   Alışveriş listesinin "alındı" işareti sunucuda tutulmaz (KIYAS §3): bu tarayıcıda, sürüm + hafta anahtarıyla saklanır. */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  const $ = (s) => document.querySelector(s);
  const toast = (m, t) => { if (DD.toast) DD.toast(m, t); };
  const anahtar = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));

  function gonder(url, govde) {
    return fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', 'X-Requested-With': 'XMLHttpRequest', 'Idempotency-Key': anahtar() },
      body: JSON.stringify(govde || {}),
    }).then((r) => r.json().catch(() => ({})).then((j) => {
      if (!r.ok) { const h = new Error((j && (j.errors ? Object.values(j.errors).flat()[0] : j.message)) || UM('beslenme_planim_kaydedilemedi_biraz_sonra_yeniden_dene', 'Kaydedilemedi. Biraz sonra yeniden dene.')); h.hatalar = (j && j.errors) || {}; throw h; }
      return j;
    }));
  }
  const yenile = () => window.location.reload();
  const simdi = () => new Date().toISOString();

  /* Öğün durumu: tek dokunuş; canlıda işaret kaldırılamaz, aynı seçime yeniden basmak bir şey yapmaz */
  const DURUM = { uydu: 'tamamlandi', atladi: 'atlandi' };
  const seciliDurum = (seg) => { const b = seg.querySelector('[data-ogun-durum][data-ilk="true"]'); return b ? b.dataset.ogunDurum : ''; };
  document.querySelectorAll('#bpOgunler .ogun-durum').forEach((seg) => {
    seg.querySelectorAll('[data-ogun-durum]').forEach((b) => { b.dataset.ilk = b.getAttribute('aria-pressed'); });
  });
  document.addEventListener('click', (e) => {
    const d = e.target.closest('#bpOgunler [data-ogun-durum]');
    if (!d) return;
    const seg = d.closest('.ogun-durum'), url = seg && seg.dataset.durumAdresi;
    const geriAl = () => seg.querySelectorAll('[data-ogun-durum]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ilk));
    if (!url || seciliDurum(seg) === d.dataset.ogunDurum) { setTimeout(geriAl, 0); return; }
    seg.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    gonder(url, { durum: DURUM[d.dataset.ogunDurum], gerceklesti_at: simdi() }).then(yenile, (h) => {
      geriAl(); seg.querySelectorAll('button').forEach((b) => { b.disabled = false; }); toast(h.message, 'hata');
    });
  });
  const hepsi = $('#bpHepsi');
  if (hepsi) hepsi.addEventListener('click', () => {
    const bekleyen = [...document.querySelectorAll('#bpOgunler .ogun-durum[data-durum-adresi]')].filter((s) => !seciliDurum(s));
    if (!bekleyen.length) return;
    hepsi.disabled = true;
    Promise.all(bekleyen.map((s) => gonder(s.dataset.durumAdresi, { durum: 'tamamlandi', gerceklesti_at: simdi() })))
      .then(yenile, (h) => { hepsi.disabled = false; toast(h.message || UM('beslenme_planim_ogunler_isaretlenemedi', 'Öğünler işaretlenemedi.'), 'hata'); });
  });

  /* Alternatif seçimi: öğün satırındaki ikon düğme pencereyi açar; seçim bugünün planına yazılır */
  document.addEventListener('click', (e) => {
    const ac = e.target.closest('[data-alt-ac]');
    if (ac) {
      const s = document.querySelector('template[data-alt-sablon="' + ac.dataset.altAc + '"]');
      if (!s) return;
      $('#bpAltBaslik').textContent = s.dataset.altBaslik;
      $('#bpAlternatif').replaceChildren(s.content.cloneNode(true));
      if (DD.ac) DD.ac('#bpAltModal');
      return;
    }
    const a = e.target.closest('#bpAlternatif [data-alt]');
    if (!a) return;
    if (!a.dataset.altAdresi) { if (DD.kapat) DD.kapat($('#bpAltModal')); return; }
    const secenekler = [...document.querySelectorAll('#bpAlternatif [data-alt]')];
    if (secenekler.some((b) => b.disabled)) return; /* istek sürüyor */
    secenekler.forEach((b) => { b.disabled = true; });
    const ogunAlt = 'secim' in a.dataset, plana = ogunAlt && a.dataset.secim === '';
    const govde = ogunAlt ? { secim: plana ? null : Number(a.dataset.secim), gerceklesti_at: simdi() } : { gerceklesti_at: simdi() };
    gonder(a.dataset.altAdresi, govde).then(() => {
      toast(plana ? UM('beslenme_planim_ogun_plana_geri_dondu', 'Öğün plana geri döndü.') : UM('beslenme_planim_alternatif_bugunun_planina_yazildi', 'Alternatif bugünün planına yazıldı.'));
      yenile();
    }, (h) => {
      if (h.hatalar && h.hatalar.gun) { toast(UM('beslenme_planim_gun_degisti_yenileniyor', 'Gün değişti; sayfa yenileniyor.'), 'uyari'); setTimeout(yenile, 1200); return; }
      secenekler.forEach((b) => { b.disabled = false; }); toast(h.message, 'hata');
    });
  });

  /* Diyetisyene not: etkin ilişki ve bugünün takibi yoksa düğmeler sunucuda kapalı gelir */
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-not-ac]');
    if (n && !n.disabled && DD.ac) DD.ac('#bpNotModal');
  });
  const notForm = $('#bpNotForm');
  if (notForm) notForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const m = $('#bpNotMetin'), metin = m.value.trim(), konu = $('#bpNotKonu').value;
    if (!metin) { toast(UM('beslenme_planim_notun_bos_olamaz_diyetisyenine_ne', 'Notun boş olamaz; diyetisyenine ne iletmek istediğini yaz.'), 'hata'); return; }
    if (!notForm.dataset.notAdresi) return;
    const d = notForm.querySelector('[type=submit]');
    d.disabled = true;
    gonder(notForm.dataset.notAdresi, { etiket: 'diger', metin: konu + ': ' + metin, diyetisyenle_paylas: true })
      .then(() => { toast(UM('beslenme_planim_notun_diyetisyenine_iletildi', 'Notun diyetisyenine iletildi.')); yenile(); }, (h) => { d.disabled = false; toast(h.message, 'hata'); });
  });

  /* Duraklatma ve devam onaylı: kutu işaretlenmeden düğme açılmaz */
  const durak = $('#bpDurakForm'), onay = $('#bpDurakOnay'), uygula = $('#bpDurakUygula'), kilit = $('#bpDurakKilit');
  if (durak) {
    document.addEventListener('dd:acildi', (e) => { if (e.target.id === 'bpDurakModal') { onay.checked = false; uygula.disabled = true; kilit.hidden = false; } });
    onay.addEventListener('change', () => { uygula.disabled = !onay.checked; kilit.hidden = onay.checked; });
    durak.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!onay.checked) return;
      uygula.disabled = true;
      gonder(durak.dataset.durakAdresi, {}).then(yenile, (h) => { uygula.disabled = false; toast(h.message, 'hata'); });
    });
  }
  /* "Programı bırak" (`[data-birak-adresi]`) ortak betikte (`uye-ortak.js`; Programlarım'ın başlamamış program kartı da aynı düğme). */

  /* Uyum dökümü, gün akordeonu (telefonda yalnız bugün açık), tamamlanan dökümü */
  const dokum = $('#bpDokumDugme');
  if (dokum) dokum.addEventListener('click', () => { const d = $('#bpDokum'), ac = d.hidden; d.hidden = !ac; dokum.setAttribute('aria-expanded', String(ac)); });
  const hafta = $('#bpHafta');
  if (hafta) hafta.addEventListener('click', (e) => {
    const d = e.target.closest('.hafta-gun-ac');
    if (!d) return;
    d.setAttribute('aria-expanded', String(d.closest('.hafta-gun').classList.toggle('acik')));
  });
  const tamam = $('#bpTamam');
  if (tamam) tamam.addEventListener('click', (e) => {
    const d = e.target.closest('[data-dokum-ac]');
    if (!d) return;
    const r = document.getElementById('bpDok-' + d.dataset.dokumAc), ac = r.hidden;
    r.hidden = !ac; d.setAttribute('aria-expanded', String(ac)); d.textContent = ac ? UM('beslenme_planim_dokumu_kapat', 'Dökümü kapat') : UM('beslenme_planim_dokumu_ac', 'Dökümü aç');
  });
  const yazdir = $('#bpYazdir');
  if (yazdir && !yazdir.dataset.mesaj && DD.yazdir) yazdir.addEventListener('click', () => DD.yazdir(yazdir.closest('.kart'), UM('beslenme_planim_haftalik_menu', 'Haftalık Menü')));

  /* Alışveriş listesi: "alındı" işareti bu tarayıcıda, sürüm + hafta başına */
  const liste = $('#bpAlisverisListe');
  if (liste) {
    const DEPO = 'dd-alisveris:' + liste.dataset.alisverisAnahtari;
    const oku = () => { try { return JSON.parse(localStorage.getItem(DEPO) || '{}') || {}; } catch (e) { return {}; } };
    const yaz = (v) => { try { localStorage.setItem(DEPO, JSON.stringify(v)); } catch (e) { /* depolama kapalı: işaret yalnız bu oturumda */ } };
    let alinan = oku();
    const ciz = () => {
      const kutular = [...liste.querySelectorAll('[data-alindi]')];
      kutular.forEach((k) => {
        k.checked = !!alinan[k.dataset.alindiAd];
        const hap = k.closest('.as-eylem').querySelector('.durum-hapi');
        hap.className = 'durum-hapi ' + (k.checked ? 'cozulen' : 'bekleyen');
        hap.textContent = k.checked ? UM('beslenme_planim_alindi', 'Alındı') : 'Bekliyor';
      });
      const n = kutular.filter((k) => k.checked).length, s = $('#bpAlisverisSayac');
      s.textContent = n + ' / ' + kutular.length + ' tamamlandı';
      s.className = 'durum-hapi ' + (n === kutular.length && n ? 'cozulen' : 'bekleyen');
      $('#bpAlisverisHepsi').disabled = n === kutular.length;
    };
    liste.addEventListener('change', (e) => {
      const k = e.target.closest('[data-alindi]');
      if (!k) return;
      if (k.checked) alinan[k.dataset.alindiAd] = true; else delete alinan[k.dataset.alindiAd];
      yaz(alinan); ciz();
    });
    $('#bpAlisverisHepsi').addEventListener('click', () => {
      liste.querySelectorAll('[data-alindi]').forEach((k) => { alinan[k.dataset.alindiAd] = true; });
      yaz(alinan); ciz(); toast(UM('beslenme_planim_listenin_hepsi_alindi_olarak_isaretlendi', 'Listenin hepsi alındı olarak işaretlendi.'));
    });
    ciz();
  }
})();
