/* V2 Genel Bakış (F3a, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-genel.js.
   Prototipte bütün kartları demo durumundan çizer; canlıda kartlar sunucuda basılır (v2/uye/genel-bakis.blade.php). Burada kalan:
   kilo grafiği (DD.grafik.cizgi, veri #gbVeri), Hızlı Kayıt su düğmesi (uye.daily.water, 250 ml), Bugünün Özeti'ndeki sıradaki öğünün
   Atladım / Plana uydum segmenti (uye.daily.meal-status) ve eski `/hesabim#<sekme>` çapalarının Hesap Ayarları'na yönlendirilmesi.
   Taşınmayan: demo yazımı (U.kaydet), Öğün Hatırlatıcı kartı (ogun modülünün kendi betiği), yeme bozukluğu kipi. */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  let veri = {};
  try { veri = JSON.parse((document.getElementById('gbVeri') || {}).textContent || '{}'); } catch (e) { veri = {}; }

  /* Eski bağlar: `/hesabim#bildirim` gibi çapalar Hesap Ayarları'nın aynı sekmesine (Genel Bakış'ta bu sekmeler yok) */
  const parca = location.hash.slice(1);
  if (parca && veri.ayarlar && (veri.ayarSekmeleri || []).includes(parca) && location.pathname.replace(/\/$/, '') === new URL(veri.ayarlar, location.href).pathname.replace(/\/ayarlar\/?$/, '')) {
    location.replace(veri.ayarlar + '#' + parca);
    return;
  }

  const toast = (m, t) => { if (DD.toast) DD.toast(m, t); };
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));
  const sayi = (n) => Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 0 });
  const yaz = (url, govde) => fetch(url, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify(Object.assign({ istemci_anahtari: uuid(), gerceklesti_at: new Date().toISOString() }, govde)),
  }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json().catch(() => ({})); });

  /* Kilo Gidişatın (SH-11-7) */
  function grafik() {
    const g = veri.grafik, el = document.getElementById('gbGrafikCizim');
    if (!g || !el || !DD.grafik) return;
    DD.grafik.cizgi(el, { baslik: UM('genel_son_olcumlerde_kilo', 'Son ölçümlerde kilo'), etiketler: g.etiketler, seriler: [{ ad: 'Kilo', degerler: g.degerler }], hedef: g.hedef || undefined });
  }

  /* Hızlı Kayıt › Su: bir bardak gerçek su kaydı */
  let suIcilen = null;
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-su-ekle][data-su-uc]');
    if (!s || s.disabled) return;
    const ml = Number(s.dataset.suEkle);
    s.disabled = true;
    yaz(s.dataset.suUc, { miktar_snapshot: ml }).then(() => {
      const m = document.querySelector('[data-gb-su-metin]');
      if (suIcilen === null) suIcilen = Number((m && m.dataset.icilen) || 0);
      suIcilen += ml;
      if (m) {
        const h = Number(m.dataset.hedef || 0);
        m.textContent = h ? sayi(suIcilen) + ' / ' + sayi(h) + ' ml · ' + Math.round(h / ml) + ' bardak' : sayi(suIcilen) + ' ml bugün';
      }
      document.querySelectorAll('[data-gb-su]').forEach((b) => { b.textContent = sayi(suIcilen) + ' ml'; });
      toast(UM('genel_su_kaydin_eklendi', 'Su kaydın eklendi.'));
    }).catch(() => toast(UM('genel_su_kaydi_eklenemedi_biraz_sonra_yeniden', 'Su kaydı eklenemedi. Biraz sonra yeniden dene.'), 'hata')).finally(() => { s.disabled = false; });
  });

  /* Bugünün Özeti › sıradaki öğün: Atladım / Plana uydum günlük takibe yazılır */
  document.addEventListener('click', (e) => {
    const d = e.target.closest('[data-gb-ogun]');
    if (!d) return;
    const seg = d.closest('[data-gb-ogun-uc]');
    if (!seg) { location.href = (document.querySelector('#gbKayit a') || {}).href || '/hesabim/gunluk-takibim'; return; }
    seg.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    yaz(seg.dataset.gbOgunUc, { durum: d.dataset.gbOgun }).then(() => {
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === d)));
      const satir = d.closest('.kalem-satiri');
      if (satir) {
        satir.classList.toggle('atlandi', d.dataset.gbOgun === 'atlandi');
        const i = satir.querySelector('.ks-ikon i');
        if (i) i.className = 'fa-solid ' + (d.dataset.gbOgun === 'atlandi' ? 'fa-xmark' : 'fa-check');
      }
      toast(d.dataset.gbOgun === 'atlandi' ? UM('genel_ogun_atlandi_olarak_isaretlendi', 'Öğün atlandı olarak işaretlendi.') : UM('genel_ogun_gunluk_takibine_yazildi', 'Öğün günlük takibine yazıldı.'));
    }).catch(() => toast(UM('genel_ogun_isaretlenemedi_biraz_sonra_yeniden', 'Öğün işaretlenemedi. Biraz sonra yeniden dene.'), 'hata'))
      .finally(() => seg.querySelectorAll('button').forEach((b) => { b.disabled = false; }));
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', grafik); else grafik();
})();
