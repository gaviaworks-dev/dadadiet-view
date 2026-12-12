/* Hesaplayıcı formu (F2, prototip birleştirmesi). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-kalori.js.
   Canlıya uyarlama: sonuç SUNUCUDA hesaplanır (form POST, `public.hesaplayicilar.calculate`); bu betik yalnız prototipin istemci
   davranışlarını taşır — alan denetimi (min/max, zorunlu seçim; `.alan-hata.goster`, `.hatali`), segment/seçenek düğmelerinin gizli
   girdiye yazılması, "Sıfırla", "Örnekle dene" (formu örnek profille doldurup gönderir) ve Günlük Kalori'de "Hedefin ne?" seçimi
   (sunucunun üç bandından birini gösterir). Taşınmayan (prototipe özgü): istemci hesabı. Tek formla on hesaplayıcı için çalışır.
   19-parite A2 + B1: "Sonucumu Sağlık Dosyama kaydet" (`#kaydet`) ve "Hedefimi belirle" (`#hedefBelirle`) prototipteki gibi — üyede
   DD.demo yerine gerçek uçlar: sonuç `#sonuc[data-kaydet-adres]`e (girdi sunucuda yeniden hesaplanır), hedef bandının kcal'ı
   `data-tercih-adres`e (PATCH `alanlar.hedef_kcal`); durum satırı (`#hedefDurum`) ve toast prototipin metniyle. Misafirde değer
   DD.misafir deposuna (`hesap`, `hedef`) yazılır ve davet açılır; girişten sonra `misafir.js` `aktar()` aynı uçlara gönderir. */
(function () {
  'use strict';
  const form = document.getElementById('hesapForm');
  if (!form) return;
  const $ = (id) => document.getElementById(id);

  const hata = (alan, var_) => {
    const h = alan.querySelector('.alan-hata');
    if (h) h.classList.toggle('goster', var_);
    const g = alan.querySelector('input:not([type="hidden"]),select');
    if (g) { g.classList.toggle('hatali', var_); if (var_) g.setAttribute('aria-invalid', 'true'); else g.removeAttribute('aria-invalid'); }
  };

  /* Segment ve seçenek düğmeleri: kabuk (ortak.js) aria-pressed'i yönetir, değer gizli girdiye yazılır */
  form.addEventListener('dd:secim', (e) => {
    const alan = e.target.closest('[data-secim-alan]');
    if (!alan) return;
    const b = alan.querySelector('button[aria-pressed="true"]');
    alan.querySelector('[data-secim-girdi]').value = b ? b.dataset.deger : '';
    hata(alan, false);
  });

  function gecerli() {
    let ilk = null;
    form.querySelectorAll('.alan').forEach((alan) => {
      let kotu = false;
      const secim = alan.matches('[data-secim-alan]');
      if (secim) {
        kotu = alan.hasAttribute('data-zorunlu') && !alan.querySelector('[data-secim-girdi]').value;
      } else {
        const g = alan.querySelector('input,select');
        if (!g) return;
        const v = g.value.trim();
        if (v === '') kotu = g.required;
        else if (g.type === 'number') { const n = parseFloat(v); kotu = isNaN(n) || (g.min !== '' && n < +g.min) || (g.max !== '' && n > +g.max); }
      }
      hata(alan, kotu);
      if (kotu && !ilk) ilk = alan;
    });
    if (ilk) ilk.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return !ilk;
  }
  form.addEventListener('submit', (e) => { if (!gecerli()) e.preventDefault(); });
  form.addEventListener('input', (e) => { const alan = e.target.closest('.alan'); if (alan) hata(alan, false); });

  const sifirla = $('sifirla');
  if (sifirla) sifirla.addEventListener('click', () => {
    if (!$('sonuc')) {
      form.querySelectorAll('input:not([type="hidden"]),select').forEach((g) => { g.value = g.tagName === 'SELECT' ? (g.querySelector('option') || {}).value || '' : ''; });
      form.querySelectorAll('[data-secim-alan]').forEach((alan) => { alan.querySelector('[data-secim-girdi]').value = ''; alan.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); });
      form.querySelectorAll('.alan').forEach((alan) => hata(alan, false));
      return;
    }
    location.href = form.dataset.sifirla;
  });

  const ornek = $('ornek');
  if (ornek) ornek.addEventListener('click', () => {
    let veri = {};
    try { veri = JSON.parse(form.dataset.ornek || '{}'); } catch (e) { veri = {}; }
    Object.keys(veri).forEach((ad) => {
      const deger = String(veri[ad]);
      const alan = form.querySelector('[data-secim-alan="' + ad + '"]');
      if (alan) {
        alan.querySelector('[data-secim-girdi]').value = deger;
        alan.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.deger === deger)));
        return;
      }
      const g = form.elements[ad];
      if (g) g.value = deger;
    });
    if (gecerli()) form.requestSubmit ? form.requestSubmit() : form.submit();
  });

  /* Sonuç geldiyse dar ekranda sonuca kaydır (prototip: hesapla sonrası) */
  const sonuc = $('sonuc');
  if (sonuc && innerWidth <= 1024) sonuc.scrollIntoView({ block: 'center' });

  /* Günlük Kalori: hedef seçimi sunucunun bandını gösterir */
  const hedefAlan = $('hedefAlan');
  if (hedefAlan) hedefAlan.addEventListener('dd:secim', () => {
    const b = $('hedefSec').querySelector('[aria-pressed="true"]');
    const kcal = +hedefAlan.dataset['kcal' + (b ? b.dataset.deger.charAt(0).toUpperCase() + b.dataset.deger.slice(1) : 'Koru')];
    $('hedefKcal').textContent = DD.bicim && DD.bicim.kcal ? DD.bicim.kcal(kcal) : kcal + ' kcal';
  });

  /* 19-parite A2 + B1: sonuç eylemleri (prototip `public-araclar-kalori.js` `kaydet` / `hedefBelirle`) */
  if (!sonuc || !sonuc.dataset.kaydetAdres) return;
  const V = sonuc.dataset;
  const oku = (j, v) => { try { return JSON.parse(j || ''); } catch (e) { return v; } };
  const M = oku(V.metin, {}), girdi = oku(V.girdi, {}), uye = V.oturum === '1';
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const ikon = (i) => '<i class="fa-solid ' + i + '" aria-hidden="true"></i>';
  const kcalYaz = (n) => (DD.bicim && DD.bicim.kcal ? DD.bicim.kcal(n) : n + ' kcal');
  const toast = (m, t) => { if (DD.toast) DD.toast(m, t); };
  const hedefTuru = () => { const b = $('hedefSec') && $('hedefSec').querySelector('[aria-pressed="true"]'); return b ? b.dataset.deger : 'koru'; };
  const hedefKcal = () => (hedefAlan ? +hedefAlan.dataset['kcal' + hedefTuru().charAt(0).toUpperCase() + hedefTuru().slice(1)] : 0);
  const durum = (metin, adres, bag) => {
    const d = $('hedefDurum');
    d.hidden = false; $('hedefDurumKap').hidden = false;
    d.innerHTML = ikon('fa-circle-check') + '<span>' + kac(metin) + ' · <a href="' + kac(adres) + '">' + kac(bag) + '</a></span>';
  };
  const istek = (adres, method, govde) => fetch(adres, {
    method, credentials: 'same-origin', body: JSON.stringify(govde),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') || {}).content || '', 'X-Requested-With': 'XMLHttpRequest' },
  }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  const kayit = () => ({ slug: V.slug, girdi, hedef: hedefKcal() || null, hedef_turu: hedefAlan ? hedefTuru() : null, tarih: DD.bugun || null });
  const kilitle = (b, p) => { b.disabled = true; return p.finally(() => { b.disabled = false; }); };
  /* Web Kullanıcı Akışı: misafirde sonuç tarayıcıda tutulur, davet açılır; kaydolunca hesaba aktarılır */
  const kaydetDugme = $('kaydet');
  if (kaydetDugme) kaydetDugme.addEventListener('click', () => {
    if (uye) {
      kilitle(kaydetDugme, istek(V.kaydetAdres, 'POST', { girdi })
        .then(() => { durum(M.kaydedildi, V.saglikAdres, M.saglik_ac); toast(M.kaydedildi_toast); })
        .catch(() => toast(M.hata, 'hata')));
      return;
    }
    DD.misafir.ekle('hesap', kayit(), V.slug);
    DD.davet.ac({ baslik: M.kaydet_dugme, metin: hedefAlan ? String(M.davet_kaydet_kcal).replace(':kcal', kcalYaz(+hedefAlan.dataset.kcalKoru)) : M.davet_kaydet });
  });
  const hedefDugme = $('hedefBelirle');
  if (hedefDugme) hedefDugme.addEventListener('click', () => {
    const kcal = hedefKcal();
    if (uye) {
      kilitle(hedefDugme, istek(V.kaydetAdres, 'POST', { girdi })
        .then(() => (V.tercihAdres ? istek(V.tercihAdres, 'PATCH', { alanlar: { hedef_kcal: kcal } }) : null))
        .then(() => { durum(String(M.hedef_oldu).replace(':kcal', kcalYaz(kcal)), V.takipAdres, M.takipte_gor); toast(M.hedef_toast); })
        .catch(() => toast(M.hata, 'hata')));
      return;
    }
    DD.misafir.ekle('hesap', kayit(), V.slug);
    DD.misafir.ekle('hedef', { kcal, tur: hedefTuru() }, 'kcal');
    DD.davet.ac({ baslik: M.hedef_dugme, metin: String(M.davet_hedef).replace(':hedef', (M.hedef_ad || {})[hedefTuru()] || '').replace(':kcal', kcalYaz(kcal)) });
  });
})();
