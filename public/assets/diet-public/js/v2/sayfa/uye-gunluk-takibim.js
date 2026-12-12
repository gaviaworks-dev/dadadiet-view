/* V2 Günlük Takibim (F3 uye-takip, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-gunluk-takibim.js (+ his-kaydi.js).
   Satırları sunucu basar (v2/uye/gunluk-takibim.blade.php); bu betik yalnız etkileşimi canlı uçlara bağlar ve başarıda sayfayı yeniler
   (sekme adres çapasıyla yeniden açılır, uye-ortak.js): Atladım/Uydum → uye.daily.meal-status (işaretli öğünde uye.daily.correction),
   Öğüne Ekle → uye.daily.consumption, Kalemi Düzelt → uye.daily.correction, su → uye.daily.water, not → uye.daily.note. His kaydı düz
   form gönderimidir (uye.mood.store), betik istemez. Su grafiği DD.grafik.cizgi.
   Deploy-8 U3: kalem / su / not silme (onay penceresi, DELETE), su kaydını ve notu düzeltme.
   Taşınmayan (prototipe özgü ya da canlıda ucu yok, ORTAK-KURALLAR B5): demo durumu (U.yerel, gunlukEk, suEk, tohumlar), su "Geri al" ve
   dolu bardağın geri alınması (tek kayıt Bugünkü Su Kayıtların'dan silinir), Dünü kopyala, favori öğün, sık eklenenler, besin arama önerisi, protein önerisi, öğün fotoğrafı
   (ogun-foto.js), adım ekleme, su hatırlatmasının tarayıcıda saklanan ayarı (canlıda Hesap Ayarları › Bildirim Tercihleri). */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  const $ = (s) => document.querySelector(s);
  let veri = {};
  try { veri = JSON.parse(($('#gtVeri') || {}).textContent || '{}'); } catch (e) { veri = {}; }

  const anahtar = () => (window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : ((r & 0x3) | 0x8)).toString(16); }));
  const simdi = () => new Date().toISOString();
  const toast = (m, t) => (DD.toast ? DD.toast(m, t) : window.alert(m));

  /* dugme: tek düğme ya da düğme listesi; istek sürerken hepsi kapalı (öğün satırında Atladım + Uydum birlikte: iki düğmeye art arda
     basmak aynı öğüne iki ayrı durum kaydı yazmasın) */
  function gonder(url, govde, dugme, yontem) {
    if (!url) return Promise.resolve();
    const dugmeler = !dugme ? [] : (dugme instanceof Element ? [dugme] : Array.from(dugme));
    dugmeler.forEach((d) => { d.disabled = true; });
    return fetch(url, {
      method: yontem || 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': (DD.csrf ? DD.csrf() : ''), 'Idempotency-Key': anahtar() },
      body: JSON.stringify(govde),
    }).then((r) => {
      if (r.ok) { window.location.reload(); return null; }
      return r.json().catch(() => ({})).then((j) => {
        const hatalar = j && j.errors ? Object.values(j.errors).flat() : [];
        throw new Error(hatalar[0] || (j && j.message) || UM('gunluk_takibim_kaydedilemedi_yeniden_dene', 'Kaydedilemedi, yeniden dene.'));
      });
    }).catch((e) => {
      dugmeler.forEach((d) => { d.disabled = false; });
      toast(e.message || UM('gunluk_takibim_kaydedilemedi_yeniden_dene', 'Kaydedilemedi, yeniden dene.'), 'hata');
    });
  }

  /* Satır içi stil yasağı: bardak sırası ve halka dilimleri nitelikten (oran canli.js'te) */
  document.querySelectorAll('.su-bardak[data-i]').forEach((d) => d.style.setProperty('--i', d.dataset.i));
  document.querySelectorAll('.halka[data-dilim-1]').forEach((h) => { h.style.setProperty('--dilim-1', h.dataset.dilim1); h.style.setProperty('--dilim-2', h.dataset.dilim2); });
  /* Öğün durumu: sayfa açılışındaki seçim saklanır (segment dinleyicisi aria-pressed'i tıklamada önce çevirir) */
  document.querySelectorAll('[data-ogun-durum]').forEach((d) => { d.dataset.ilk = d.getAttribute('aria-pressed'); });

  const grafik = veri.grafik;
  if (grafik && DD.grafik && $('#gtSuGrafik')) {
    DD.grafik.cizgi($('#gtSuGrafik'), { baslik: UM('gunluk_takibim_son_yedi_gunun_su_alimi', 'Son yedi günün su alımı'), etiketler: grafik.etiketler, seriler: [{ ad: 'Su', degerler: grafik.su }], hedef: grafik.hedef == null ? undefined : grafik.hedef });
  }

  /* Öğüne Ekle penceresi: Besin ekle (ad, miktar, birim, isteğe bağlı değerler) ya da Hızlı ekle (yalnız enerji) */
  let kip = 'liste';
  function kipKur(k) {
    kip = k === 'hizli' ? 'hizli' : 'liste';
    const kipKap = $('#gtKip');
    if (kipKap) kipKap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.deger === kip)));
    $('#gtListeAlan').hidden = kip === 'hizli';
    $('#gtHizliAlan').hidden = kip !== 'hizli';
    $('#gtBesin').required = $('#gtGram').required = kip !== 'hizli';
    $('#gtHizliKcal').required = kip === 'hizli';
  }
  function pencereAc(ogun) {
    const s = $('#gtOgunSec');
    if (s) s.value = Array.from(s.options).some((o) => o.value === ogun) ? ogun : '';
    kipKur('liste');
    if (DD.ac) DD.ac('#gtBesinModal');
  }
  const kipKap = $('#gtKip');
  if (kipKap) kipKap.addEventListener('dd:secim', (e) => kipKur(e.detail && e.detail.deger));

  const sayiAl = (form, ad) => { const v = (form.elements[ad] || {}).value; return v === undefined || v === '' ? null : Number(v); };
  const besinForm = $('#gtBesinForm');
  if (besinForm) besinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = besinForm, ogun = f.elements.ogun_id.value;
    const govde = { gerceklesti_at: simdi() };
    if (ogun) govde.ogun_id = ogun;
    if (kip === 'hizli') {
      govde.ad_snapshot = f.elements.hizli_ad.value.trim() || UM('gunluk_takibim_hizli_ekleme', 'Hızlı ekleme');
      govde.birim_snapshot = 'porsiyon';
      govde.miktar_snapshot = 1;
      govde.kalori_snapshot = sayiAl(f, 'hizli_kcal');
    } else {
      govde.ad_snapshot = f.elements.ad_snapshot.value.trim();
      govde.birim_snapshot = f.elements.birim_snapshot.value;
      govde.miktar_snapshot = sayiAl(f, 'miktar_snapshot');
      ['kalori_snapshot', 'protein_snapshot', 'yag_snapshot', 'karbonhidrat_snapshot'].forEach((a) => { const v = sayiAl(f, a); if (v !== null) govde[a] = v; });
    }
    gonder(f.getAttribute('action'), govde, f.querySelector('[type=submit]'));
  });

  /* Kalemi Düzelt: katalog kaleminde yalnız miktar (değerleri sunucu ölçekler); elle girilen kalemde ad ve enerji de düzelir,
     enerji yazılmazsa değerler miktarla oranlanır */
  let duzelt = null;
  function duzeltAc(b) {
    duzelt = { adres: b.dataset.adres, miktar: Number(b.dataset.miktar) || null, katalog: b.dataset.katalog === '1', ad: b.dataset.ad || '',
      kcal: b.dataset.kcal === '' ? null : Number(b.dataset.kcal), protein: b.dataset.protein === '' ? null : Number(b.dataset.protein),
      yag: b.dataset.yag === '' ? null : Number(b.dataset.yag), karb: b.dataset.karb === '' ? null : Number(b.dataset.karb) };
    $('#gtDuzeltAd').textContent = b.dataset.metin || '';
    $('#gtDuzeltMiktar').value = duzelt.miktar || '';
    const etiket = document.querySelector('label[for="gtDuzeltMiktar"]');
    if (etiket && etiket.firstChild) etiket.firstChild.textContent = UM('gunluk_takibim_miktar', 'Miktar (') + (b.dataset.birim || 'g') + ') ';
    $('#gtDuzeltSerbestAlan').hidden = duzelt.katalog;
    $('#gtDuzeltAdGir').value = duzelt.ad;
    $('#gtDuzeltKcal').value = duzelt.kcal == null ? '' : Math.round(duzelt.kcal);
    if (DD.ac) DD.ac('#gtDuzeltModal');
  }
  const duzeltForm = $('#gtDuzeltForm');
  if (duzeltForm) duzeltForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!duzelt) return;
    const yeni = Number($('#gtDuzeltMiktar').value);
    if (!(yeni > 0)) { toast(UM('gunluk_takibim_miktari_yaz', 'Miktarı yaz.'), 'hata'); return; }
    const govde = { miktar_snapshot: yeni };
    if (!duzelt.katalog) {
      const o = duzelt.miktar ? yeni / duzelt.miktar : 1, ad = $('#gtDuzeltAdGir').value.trim(), kcalGirdi = $('#gtDuzeltKcal').value;
      if (!ad) { toast(UM('gunluk_takibim_kalemin_adini_yaz', 'Kalemin adını yaz.'), 'hata'); return; }
      govde.ad_snapshot = ad;
      const yaz = (alan, deger) => { if (deger != null) govde[alan] = Math.round(deger * o * 10) / 10; };
      if (kcalGirdi !== '' && Number(kcalGirdi) !== Math.round(duzelt.kcal == null ? -1 : duzelt.kcal)) govde.kalori_snapshot = Number(kcalGirdi);
      else yaz('kalori_snapshot', duzelt.kcal);
      yaz('protein_snapshot', duzelt.protein); yaz('yag_snapshot', duzelt.yag); yaz('karbonhidrat_snapshot', duzelt.karb);
    }
    gonder(duzelt.adres, govde, duzeltForm.querySelector('[type=submit]'));
  });

  const notForm = $('#gtNotForm');
  if (notForm) notForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const metin = notForm.elements.metin.value.trim();
    if (!metin) { toast(UM('gunluk_takibim_notunu_yaz', 'Notunu yaz.'), 'hata'); return; }
    gonder(notForm.getAttribute('action'), { etiket: notForm.elements.etiket.value, metin, diyetisyenle_paylas: !!(notForm.elements.diyetisyenle_paylas || {}).checked }, notForm.querySelector('[type=submit]'));
  });

  /* Deploy-8 U3: silme onayı (kalem · su · not → DELETE), su kaydını düzelt (uye.daily.correction, yalnız miktar), notu düzelt (PUT).
     Pencereler Kalemi Düzelt'in iskeleti; başarıda sayfa yenilenir (toplamlar, grafik ve listeler sunucudan). */
  let silAdres = null, suAdres = null, notAdres = null;
  const silForm = $('#gtSilForm');
  if (silForm) silForm.addEventListener('submit', (e) => { e.preventDefault(); gonder(silAdres, {}, silForm.querySelector('[type=submit]'), 'DELETE'); });
  const suForm = $('#gtSuDuzeltForm');
  if (suForm) suForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const ml = Number($('#gtSuDuzeltMl').value);
    if (!(ml > 0) || ml > Number($('#gtSuDuzeltMl').max || 5000)) { toast('Su miktarı 1 ile ' + ($('#gtSuDuzeltMl').max || 5000) + ' ml arasında olmalı.', 'hata'); return; }
    gonder(suAdres, { miktar_snapshot: ml }, suForm.querySelector('[type=submit]'));
  });
  const notDzForm = $('#gtNotDuzeltForm');
  if (notDzForm) notDzForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const metin = $('#gtNotDuzeltMetin').value.trim();
    if (!metin) { toast(UM('gunluk_takibim_notunu_yaz', 'Notunu yaz.'), 'hata'); return; }
    gonder(notAdres, { etiket: $('#gtNotDuzeltEtiket').value, metin }, notDzForm.querySelector('[type=submit]'), 'PUT');
  });

  document.addEventListener('click', (e) => {
    const sil = e.target.closest('[data-kayit-sil]');
    if (sil) { silAdres = sil.dataset.kayitSil; $('#gtSilAd').textContent = sil.dataset.kayitAd || ''; if (DD.ac) DD.ac('#gtSilModal'); return; }
    const suDz = e.target.closest('[data-su-duzelt]');
    if (suDz) { suAdres = suDz.dataset.adres; $('#gtSuDuzeltAd').textContent = suDz.dataset.metin || ''; $('#gtSuDuzeltMl').value = suDz.dataset.ml || ''; if (DD.ac) DD.ac('#gtSuDuzeltModal'); return; }
    const notDz = e.target.closest('[data-not-duzelt]');
    if (notDz) {
      notAdres = notDz.dataset.notDuzelt;
      $('#gtNotDuzeltMetin').value = notDz.dataset.metin || '';
      $('#gtNotDuzeltEtiket').value = notDz.dataset.etiket || 'diger';
      $('#gtNotDuzeltPaylasim').hidden = notDz.dataset.paylasildi !== '1';
      if (DD.ac) DD.ac('#gtNotDuzeltModal');
      return;
    }
    const durum = e.target.closest('[data-ogun-durum]');
    if (durum && durum.dataset.adres) {
      const d = durum.dataset.ogunDurum === 'uydu' ? 'tamamlandi' : 'atlandi';
      const grup = durum.closest('.ogun-durum');
      const ikisi = grup ? grup.querySelectorAll('[data-ogun-durum]') : [durum];
      /* m-hesap (prototip `uye-ortak.js`): işaretli düğmeye yeniden basmak işareti kaldırır (öğün planlanan hâline döner) */
      if (durum.dataset.ilk === 'true') { gonder(durum.dataset.adres, {}, ikisi, 'DELETE'); return; }
      if (durum.dataset.duzelt) gonder(durum.dataset.duzelt, { durum: d }, ikisi);
      else gonder(durum.dataset.adres, { durum: d, gerceklesti_at: simdi() }, ikisi);
      return;
    }
    const ekle = e.target.closest('[data-besin-ekle]');
    if (ekle) { pencereAc(ekle.dataset.besinEkle); return; }
    const dz = e.target.closest('[data-ek-duzelt]');
    if (dz) { duzeltAc(dz); return; }
    const su = e.target.closest('[data-su]');
    if (su && veri.su) {
      const ml = su.dataset.su === 'bardak' ? (veri.bardak || 200) : Number(su.dataset.su);
      if (ml > 0) gonder(veri.su, { miktar_snapshot: ml, gerceklesti_at: simdi() }, su);
    }
  });
})();
