/* V2 diyetisyen paneli (F4a panel-kabuk): prototipin `assets/js/sayfa/panel-a-ortak.js` dosyasının canlıya taşınan parçası.
   Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-a-ortak.js (`ustArama`, `PA.kabukTazele`, tost ve onay kullanımı).
   Taşınmayanlar (prototipe özgü, ORTAK-KURALLAR B5): demo durumu (`DD.demo`, `PA.*` veri erişimi, `tohum`, `onayKurali`), menü
   rozetlerinin ve zilin istemcide sayılması (canlıda sunucu basar). Yerlerine:
   · üst arama `data-arama-ucu` (diyetisyen.arama, JSON) — yüzey ve kalem markup'ı prototipin `ustArama()`ının birebir aynısı;
   · sunucunun işlem bildirimi (`<meta name="panel-bildirim">`: basari / hata) ortak.js'in `DD.toast`ıyla;
   · `form[data-onay-baslik]` ya da gönderen düğmede `data-onay-baslik`: admin-kit'in `DM_ONAY` onay penceresinden sonra gönderilir;
   · `[data-bildirim-okundu]` bağı tıklanınca bildirim okundu işaretlenir (POST, keepalive; bağ yine gider). */
(function () {
  'use strict';
  const betik = document.currentScript;
  const csrf = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ── Üst arama: danışan, randevu, konuşma, plan (sunucu ucu) ──────────── */
  function ustArama() {
    const g = document.querySelector('.panel-ust [data-panel-arama]');
    const uc = betik && betik.dataset.aramaUcu;
    if (!g || !uc) return;
    const y = g.parentElement.querySelector('.acilir-yuzey');
    if (!y) return;
    const kalem = (href, ikon, ad, yan) => '<a class="acilir-kalem" role="option" href="' + kac(href) + '"><i class="fa-solid ' + kac(ikon) + '" aria-hidden="true"></i>' + kac(ad) + '<span class="yan">' + kac(yan) + '</span></a>';
    const durum = (metin) => '<div class="acilir-bas">Sonuçlar</div><span class="acilir-kalem">' + kac(metin) + '</span>';
    let sayac = 0, zamanlayici = null;
    const ara = () => {
      const q = g.value.trim();
      if (!q) { y.hidden = true; return; }
      if (q.length < 2) { y.innerHTML = durum(g.dataset.mesajKisa); y.hidden = false; return; }
      const no = ++sayac;
      fetch(uc + '?q=' + encodeURIComponent(q), { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((v) => {
          if (no !== sayac) return;
          const l = (v.sonuclar || []).map((s) => kalem(s.baglanti, s.ikon, s.baslik, s.yan));
          y.innerHTML = '<div class="acilir-bas">Sonuçlar</div>' + (l.join('') || '<span class="acilir-kalem">' + kac(g.dataset.mesajBos) + '</span>');
          y.hidden = false;
        }, () => { if (no === sayac) { y.innerHTML = durum(g.dataset.mesajHata); y.hidden = false; } });
    };
    g.addEventListener('input', () => { clearTimeout(zamanlayici); zamanlayici = setTimeout(ara, 200); });
    g.addEventListener('focus', ara);
    g.addEventListener('keydown', (e) => { if (e.key === 'Escape') { y.hidden = true; g.blur(); } });
    document.addEventListener('click', (e) => { if (!g.parentElement.contains(e.target)) y.hidden = true; });
  }

  /* ── Sunucunun işlem bildirimi → tost ──────────────────────────────── */
  function bildirim() {
    const m = document.querySelector('meta[name="panel-bildirim"]');
    if (!m || !window.DD || !window.DD.toast) return;
    let v = {};
    try { v = JSON.parse(m.content || '{}'); } catch (e) { return; }
    if (v.basari) window.DD.toast(v.basari);
    if (v.uyari) window.DD.toast(v.uyari, 'uyari');
    if (v.hata) window.DD.toast(v.hata, 'hata');
  }

  /* ── Onaylı gönderim: yıkıcı ya da sonuç doğuran düğme önce sorar ───── */
  document.addEventListener('submit', (e) => {
    const f = e.target, d = e.submitter;
    const kaynak = d && d.dataset.onayBaslik ? d : f.dataset && f.dataset.onayBaslik ? f : null;
    if (!kaynak || f.dataset.onaylandi === '1' || typeof window.DM_ONAY !== 'function') return;
    e.preventDefault();
    window.DM_ONAY(kaynak.dataset.onayBaslik, kaynak.dataset.onayMetin || '', kaynak.dataset.onayDugme || 'Onayla', (ok) => {
      if (!ok) return;
      f.dataset.onaylandi = '1';
      if (d && f.requestSubmit) f.requestSubmit(d); else f.submit();
      delete f.dataset.onaylandi;
    });
  });

  /* ── Bildirim bağı: tıklanınca okundu (gezinme durmaz) ───────────────── */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-bildirim-okundu]');
    if (!a) return;
    try {
      fetch(a.dataset.bildirimOkundu, { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' } });
    } catch (hata) { /* bağ yine gider */ }
  });

  const kur = () => { ustArama(); bildirim(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
