/* Ortak davranış: örtü katmanları, toast, sekme, akordeon, segment, grafik, üst menü.
   Tek yazar: lead. Hem public/üye hem panelde yüklenir; panelde sekme ve açılırı panel.js sürer. */
(function () {
  'use strict';
  const DD = (window.DD = window.DD || {});
  /* R15 (7f): kabuk betiklerinin metin sözlüğü (`#ddKabukCeviri`, `v2_kabuk_js`, anahtar = Türkçe metin); Türkçe sayfada basılmaz,
     metin olduğu gibi. `:ad` yer tutucuları uzundan kısaya. */
  let kabukSozluk = null;
  DD.T = (s, d) => {
    if (kabukSozluk === null) { try { kabukSozluk = JSON.parse((document.getElementById('ddKabukCeviri') || {}).textContent || '{}') || {}; } catch (e) { kabukSozluk = {}; } }
    let t = kabukSozluk[s] || s;
    if (d) Object.keys(d).sort((a, b) => b.length - a.length).forEach((k) => { t = t.split(':' + k).join(d[k]); });
    return t;
  };
  const panelKipi = document.body.classList.contains('yetkili');

  /* Sayı ve tarih biçimi: görünen her değer buradan geçer. Binlik nokta, ondalık virgül, 320 kcal, 06.11.2026, 13.00 */
  const sayi = (v, basamak = 0, enAz = 0) => (v == null || v === '' || Number.isNaN(Number(v))) ? '—' : Number(v).toLocaleString('tr-TR', { minimumFractionDigits: enAz, maximumFractionDigits: basamak });
  DD.bicim = {
    sayi,
    kcal: (v) => (v == null ? '—' : sayi(Math.round(v)) + ' kcal'),
    gram: (v, basamak = 1) => (v == null ? '—' : sayi(v, basamak) + ' g'),
    kilo: (v) => (v == null ? '—' : sayi(v, 1) + ' kg'),
    yuzde: (v, basamak = 0) => (v == null ? '—' : '%' + sayi(v, basamak)),
    para: (v, basamak = 0) => (v == null ? '—' : '₺' + sayi(v, basamak, basamak)),
    tarih(d) { const m = String(d ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '.' + m[2] + '.' + m[1] : (d ?? '—'); },
    saat: (s) => String(s ?? '—').replace(':', '.'),
  };

  /* Seçili yazdırma: yalnız verilen öğe kâğıda çıkar. Öğenin kopyası başlıkla birlikte gövdenin sonuna konur,
     html.yazdirma-secili sayfanın geri kalanını yazdırmada gizler (ek-bilesenler.css). Düğmeler kopyada basılmaz. */
  DD.yazdir = function (oge, baslik, alt) {
    const kaynak = typeof oge === 'string' ? document.querySelector(oge) : oge;
    if (!kaynak) { window.print(); return; }
    let kap = document.getElementById('yazdirmaKopya');
    if (!kap) { kap = document.createElement('div'); kap.id = 'yazdirmaKopya'; kap.setAttribute('aria-hidden', 'true'); document.body.appendChild(kap); }
    const bugun = DD.bicim.tarih(DD.bugun || new Date().toISOString().slice(0, 10));
    const bas = document.createElement('header');
    bas.className = 'yazdirma-ust';
    bas.innerHTML = '<b>Dada Diet</b><h1></h1><p></p>';
    bas.querySelector('h1').textContent = baslik || document.title.replace(/\s*[|·–-]\s*Dada Diet.*$/, '');
    bas.querySelector('p').textContent = (alt ? alt + ' · ' : '') + DD.T('Yazdırma tarihi :tarih', { tarih: bugun });
    const kopya = kaynak.cloneNode(true);
    kopya.removeAttribute('id');
    kopya.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    kopya.querySelectorAll('button,.kart-alt,[data-yazdirma-disi]').forEach((x) => x.remove());
    kap.replaceChildren(bas, kopya);
    document.documentElement.classList.add('yazdirma-secili');
    const bitir = () => { document.documentElement.classList.remove('yazdirma-secili'); kap.replaceChildren(); window.removeEventListener('afterprint', bitir); };
    window.addEventListener('afterprint', bitir);
    window.print();
  };

  /* Bildirim düğmesi: sunucuya gitmeyen eylemler (ör. çerez tercihini sıfırla) yalnız toast verir. TEK dinleyici (d7-mesaj):
     `public-araclar-ortak.js` de `[data-toast]`a bağlanıyordu, aynı tıklama iki toast basıyordu (buradaki tonsuz = yeşil "başarılı");
     ton (`data-toast-tip`) ve bağın varsayılanını engelleme oradan buraya alındı. */
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-toast]'); if (t) { e.preventDefault(); DD.toast(t.dataset.toast, t.dataset.toastTip); } });

  /* İpuçlu ikon düğme: aria-label (yoksa title) ipucuna kopyalanır; sonradan basılan düğmeler için de gözlenir. Panel kendi kitini kullanır. */
  const ipucuKur = (kok) => (kok.querySelectorAll ? kok : document).querySelectorAll('.ikon-dugme:not([data-ipucu])').forEach((d) => { const ad = d.getAttribute('aria-label') || d.getAttribute('title'); if (ad) { d.setAttribute('data-ipucu', ad); if (d.title === ad) d.removeAttribute('title'); } });
  if (!panelKipi) { ipucuKur(document); new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.matches && n.matches('.ikon-dugme')) ipucuKur(n.parentElement || document); else ipucuKur(n); } }))).observe(document.body, { childList: true, subtree: true }); }

  /* Video hero: kaynak sayfa açıldıktan sonra bağlanır; azaltılmış hareket ve veri tasarrufunda poster kalır */
  const hareketAzalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const veriTasarrufu = navigator.connection && navigator.connection.saveData;
  if (!hareketAzalt && !veriTasarrufu) document.querySelectorAll('video source[data-src]').forEach((k) => {
    k.src = k.dataset.src;
    const v = k.parentElement;
    if (!k.nextElementSibling) { v.load(); v.play().catch(() => { /* otomatik oynatma engellenirse poster kalır */ }); }
  });

  /* Aramalı süzgeç grubu (`.filtre-grup` · `.filtre-ara` · `.filtre-satir` · `.filtre-bos` · `.filtre-daha`). Canlıya özgü (D7, 11.11):
     Dışarıda Ne Yesem'in il süzgecindeki grup içi arama buraya alındı ki Diyetisyen Bul şehir seçicisi aynı kodu kullansın
     (kopya yok). `katla`: Türkçe büyük/küçük ve aksan duyarsız karşılaştırma (İ/ı/ş/ğ/ü/ö/ç/â → i/i/s/g/u/o/c/a). */
  DD.katla = (d) => String(d || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* Grup içi arama yalnız basılı satırları süzer, eşleşen fazla satır da görünür. */
  DD.grupAra = function (grup) {
    const sorgu = DD.katla(grup.querySelector('.filtre-ara input').value.trim());
    grup.toggleAttribute('data-arama', sorgu !== '');
    let eslesen = 0;
    grup.querySelectorAll('.filtre-satir:not([hidden])').forEach((r) => {
      const tuttu = !sorgu || DD.katla(r.querySelector('.filtre-ad').textContent).includes(sorgu);
      r.toggleAttribute('data-gizli', !tuttu);
      if (tuttu) eslesen++;
    });
    const bos = grup.querySelector('.filtre-bos');
    if (bos) bos.hidden = !sorgu || eslesen > 0;
  };
  /* "N … daha" / "Daha az göster" */
  DD.grupDaha = function (grup, acik) {
    grup.classList.toggle('daha-acik', acik);
    const d = grup.querySelector(':scope > .filtre-grup-govde > .filtre-daha');
    if (d) d.querySelector('span').textContent = acik ? d.dataset.az : d.dataset.daha;
  };

  /* Toast */
  DD.toast = function (mesaj, tip) {
    let kap = document.querySelector('.dd-toast-kap');
    if (!kap) { kap = document.createElement('div'); kap.className = 'dd-toast-kap'; kap.setAttribute('role', 'status'); document.body.appendChild(kap); }
    const t = document.createElement('div');
    t.className = 'dd-toast' + (tip ? ' ' + tip : '');
    const ikon = tip === 'hata' ? 'fa-circle-xmark' : tip === 'uyari' ? 'fa-triangle-exclamation' : 'fa-circle-check';
    t.innerHTML = '<i class="fa-solid ' + ikon + '" aria-hidden="true"></i><span></span>';
    t.querySelector('span').textContent = mesaj;
    kap.appendChild(t);
    setTimeout(() => t.remove(), 3600);
  };

  /* Örtü katmanları: [data-ac="#id"] açar, [data-kapat] / Esc / örtü kapatır */
  let sonOdak = null;
  DD.ac = function (sec) {
    const o = typeof sec === 'string' ? document.querySelector(sec) : sec;
    if (!o) return;
    sonOdak = document.activeElement;
    o.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    const hedef = o.querySelector('input,select,textarea,button');
    if (hedef) hedef.focus();
    o.dispatchEvent(new CustomEvent('dd:acildi', { bubbles: true }));
  };
  DD.kapat = function (o) {
    if (!o) return;
    o.hidden = true;
    if (!document.querySelector('.yan-panel-ortu:not([hidden]),.sheet-ortu:not([hidden]),.modal-ortu:not([hidden])')) document.documentElement.style.overflow = '';
    if (sonOdak && sonOdak.focus) sonOdak.focus();
  };
  const ORTU = '.yan-panel-ortu,.sheet-ortu,.modal-ortu';
  document.addEventListener('click', function (e) {
    const ac = e.target.closest('[data-ac]');
    if (ac) { e.preventDefault(); DD.ac(ac.getAttribute('data-ac')); return; }
    const kapat = e.target.closest('[data-kapat]');
    if (kapat) { DD.kapat(kapat.closest(ORTU)); return; }
    if (e.target.matches(ORTU)) DD.kapat(e.target);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll(ORTU).forEach((o) => { if (!o.hidden) DD.kapat(o); });
  });

  /* Segment ve tekli seçim: [data-tek-secim] içinde aria-pressed tek olur */
  document.addEventListener('click', function (e) {
    const d = e.target.closest('.segment button,[data-tek-secim] > button');
    if (!d) return;
    const kap = d.parentElement;
    kap.querySelectorAll(':scope > button').forEach((b) => b.setAttribute('aria-pressed', String(b === d)));
    kap.dispatchEvent(new CustomEvent('dd:secim', { bubbles: true, detail: { deger: d.dataset.deger } }));
  });
  /* Çoklu seçim: [data-coklu-secim] içinde aria-pressed değişir */
  document.addEventListener('click', function (e) {
    const d = e.target.closest('[data-coklu-secim] > button');
    if (!d) return;
    d.setAttribute('aria-pressed', String(d.getAttribute('aria-pressed') !== 'true'));
    d.parentElement.dispatchEvent(new CustomEvent('dd:secim', { bubbles: true }));
  });
  /* Süzgeç çipleri: .cipler[data-suzgec] içinde .aktif tek olur */
  document.addEventListener('click', function (e) {
    const c = e.target.closest('.cipler[data-suzgec] .cip');
    if (!c) return;
    c.parentElement.querySelectorAll('.cip').forEach((x) => x.classList.toggle('aktif', x === c));
    c.parentElement.dispatchEvent(new CustomEvent('dd:suzgec', { bubbles: true, detail: { deger: c.dataset.deger } }));
  });

  /* Adet ayarlayıcı */
  document.addEventListener('click', function (e) {
    const b = e.target.closest('.adet button');
    if (!b) return;
    const g = b.parentElement.querySelector('input');
    if (!g) return;
    const adim = parseFloat(g.step) || 1, en = g.min === '' ? 0 : parseFloat(g.min);
    g.value = Math.max(en, (parseFloat(g.value) || 0) + (b.dataset.yon === 'azalt' ? -adim : adim));
    g.dispatchEvent(new Event('input', { bubbles: true }));
  });

  /* Grafik: DD.grafik.cizgi(el, {etiketler, seriler:[{ad,degerler,renk}], hedef}) */
  DD.grafik = {
    cizgi(el, o) {
      /* V2 (F1, canlı): etiket, başlık ve renk SVG'ye metin/nitelik olarak basılır; kullanıcı verisiyle bağlanacağı için kaçışlı */
      const kac = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const G = 640, Y = 240, sol = 40, sag = 12, ust = 12, alt = 28;
      /* Deploy-7d: seride boş değer (null) noktasız geçilir — iki kaynaklı seri tek eksende (ölçüm grafiği) */
      const hepsi = o.seriler.flatMap((s) => s.degerler).filter((v) => v != null).concat(o.hedef != null ? [o.hedef] : []);
      /* Eksen okunaklı olsun diye sınırlar yuvarlak adıma oturur (1, 2, 2.5, 5 x 10^n) */
      const hamEn = Math.min(...hepsi), hamBu = Math.max(...hepsi);
      const kaba = (hamBu - hamEn || 1) / 4, kuvvet = Math.pow(10, Math.floor(Math.log10(kaba)));
      const adim = [1, 2, 2.5, 5, 10].map((c) => c * kuvvet).find((c) => c >= kaba);
      const en = Math.floor(hamEn / adim) * adim, bu = Math.max(Math.ceil(hamBu / adim) * adim, en + adim);
      const cizgi = Math.round((bu - en) / adim);
      const x = (i) => sol + (i * (G - sol - sag)) / Math.max(1, o.etiketler.length - 1);
      const y = (v) => ust + ((bu - v) * (Y - ust - alt)) / (bu - en);
      let s = '<svg class="grafik" viewBox="0 0 ' + G + ' ' + Y + '" role="img" aria-label="' + kac(o.baslik || 'Grafik') + '">';
      for (let i = 0; i <= cizgi; i++) { const v = en + adim * i; s += '<line class="kilavuz" x1="' + sol + '" x2="' + (G - sag) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="eksen" x="' + (sol - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v.toLocaleString('tr-TR', { maximumFractionDigits: o.basamak ?? 1 }) + '</text>'; }
      o.etiketler.forEach((t, i) => { s += '<text class="eksen" x="' + x(i) + '" y="' + (Y - 8) + '" text-anchor="middle">' + kac(t) + '</text>'; });
      if (o.hedef != null) s += '<line class="hedef" x1="' + sol + '" x2="' + (G - sag) + '" y1="' + y(o.hedef) + '" y2="' + y(o.hedef) + '"/>';
      o.seriler.forEach((sr, k) => {
        const renk = kac(sr.renk || 'var(--grafik-' + (k + 1) + ')');
        s += '<polyline class="seri" stroke="' + renk + '" points="' + sr.degerler.map((v, i) => (v == null ? null : x(i) + ',' + y(v))).filter(Boolean).join(' ') + '"/>';
        sr.degerler.forEach((v, i) => {
          if (v == null) return;
          const ipucu = '<title>' + kac(sr.ad ? sr.ad + ', ' : '') + kac(o.etiketler[i]) + ': ' + kac(v) + '</title>';
          s += sr.isaret === 'kare' ? '<rect x="' + (x(i) - 4) + '" y="' + (y(v) - 4) + '" width="8" height="8" fill="' + renk + '">' + ipucu + '</rect>'
            : '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" fill="' + renk + '">' + ipucu + '</circle>';
        });
      });
      el.innerHTML = s + '</svg>';
    },
  };

  if (panelKipi) return; /* Aşağısı yalnız public/üye: panelde panel.js sürer */

  /* Sekmeler: .sekmeler[role=tablist] */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('.sekmeler[role=tablist] .sekme');
    if (!t) return;
    sekmeSec(t);
  });
  function sekmeSec(t) {
    const ray = t.closest('.sekmeler');
    ray.querySelectorAll('.sekme').forEach((s) => {
      const secili = s === t;
      s.classList.toggle('aktif', secili);
      s.setAttribute('aria-selected', String(secili));
      s.tabIndex = secili ? 0 : -1;
      const p = s.getAttribute('aria-controls') && document.getElementById(s.getAttribute('aria-controls'));
      if (p) p.hidden = !secili;
    });
    ray.dispatchEvent(new CustomEvent('dd:sekme', { bubbles: true, detail: { id: t.id } }));
  }
  document.addEventListener('keydown', function (e) {
    const t = e.target.closest && e.target.closest('.sekmeler[role=tablist] .sekme');
    if (!t || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const l = [...t.closest('.sekmeler').querySelectorAll('.sekme')];
    const i = l.indexOf(t);
    const n = e.key === 'Home' ? l[0] : e.key === 'End' ? l[l.length - 1] : l[(i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length];
    e.preventDefault(); sekmeSec(n); n.focus();
  });

  /* Akordeon: grupta tek açık */
  document.addEventListener('click', function (e) {
    const b = e.target.closest('.akordeon-bas');
    if (!b) return;
    const k = b.closest('.akordeon-kalem');
    const acilacak = !k.classList.contains('acik');
    k.closest('.akordeon').querySelectorAll('.akordeon-kalem').forEach((x) => {
      x.classList.remove('acik');
      x.querySelector('.akordeon-bas').setAttribute('aria-expanded', 'false');
      x.querySelector('.akordeon-govde').style.maxHeight = '';
    });
    if (acilacak) {
      k.classList.add('acik');
      b.setAttribute('aria-expanded', 'true');
      const g = k.querySelector('.akordeon-govde');
      g.style.maxHeight = g.scrollHeight + 'px';
    }
  });

  /* ==== Üst kabuk (Deploy-7e P1 · mobil-kabuk-üst): başlık kaydırma + mobil çekmece ====
     Kanon: Gourmet prototipi @07437c0 `prototip.js:132-150` (başlığın saydam tepe kipi) ve çekmece davranışı (`prototip.js:262-274`).
     Kilit (`html.dd-kilit`), odak (açılınca kapat düğmesine, Tab içeride, kapanınca burgere) ve burgerin `aria-expanded`'ı TEK yerde:
     `js/v2/mobil/katman.js` (çekmecenin `open` sınıfını izler). Bu blok sınıfı çevirir; `inert` burada da yazılır (katman betiği yoksa). */
  const header = document.querySelector('[data-site-header]');
  if (header) {
    /* Canlı: ara katman (reklam önizleme şeridi) ve bandsız başlık `data-hero="0"` basar; yalnız "1" saydam tepe başlığıdır
       (prototip niteliği hiç basmadığı için `hasAttribute` yetiyordu). Saydam kip yalnız scrollY <= 0'da (Gourmet ve canlı Gastro kuralı;
       eski eşik 8px'ti, içerik ilk piksellerde saydam başlığın altından geçiyordu). Başlık kaydırınca sabit kalır, gizlenmez, küçülmez. */
    const hero = header.dataset.hero === '1';
    const guncelle = () => {
      const tepede = window.scrollY <= 0;
      header.classList.toggle('scrolled', !tepede);
      if (hero) { header.classList.toggle('at-top', tepede); header.classList.toggle('tepede', tepede); }
    };
    addEventListener('scroll', guncelle, { passive: true });
    addEventListener('pageshow', guncelle);
    guncelle();
  }
  const drawer = document.getElementById('drawer'), ort = document.getElementById('drawerOverlay');
  const cekmece = (ac) => {
    if (!drawer) return;
    drawer.classList.toggle('open', ac); if (ort) ort.classList.toggle('open', ac);
    drawer.setAttribute('aria-hidden', String(!ac)); drawer.inert = !ac;
  };
  document.addEventListener('click', function (e) {
    if (e.target.closest('#hamburger')) cekmece(true);
    if (e.target.closest('#drawerClose') || e.target.id === 'drawerOverlay') cekmece(false);
    const tg = e.target.closest('.d-toggle');
    if (tg) { const it = tg.closest('.d-item'); const ac = !it.classList.contains('open'); it.classList.toggle('open', ac); tg.setAttribute('aria-expanded', String(ac)); return; }
    /* Çekmecedeki bir bağ seçilince çekmece kapanır (Gourmet: `.d-sub a`, `.d-link`, `.drawer-foot a`); aynı sayfa çapası dahil */
    if (drawer && drawer.classList.contains('open') && e.target.closest('#drawer a[href]')) cekmece(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) cekmece(false); });
  /* ==== /Üst kabuk ==== */
})();

/* Footer perdesi: yükseklik ölçülür, klavye odağı footera girince sayfa sona iner */
(function () {
  const foot = document.querySelector('.footer.orange');
  if (!foot) return;
  const uydur = () => { document.documentElement.style.setProperty('--perde-boy', foot.offsetHeight + 'px'); document.documentElement.classList.add('perde-hazir'); };
  uydur();
  window.addEventListener('resize', uydur);
  if (window.ResizeObserver) new ResizeObserver(uydur).observe(foot);
  /* Yalnız perde (≥641, `position:fixed`) varken: telefonda altbilgi akışta, odak (ör. akordeon düğmesine dokunma) sayfayı sona atmamalı
     (Gourmet prototip.js perde bloğu aynı koşulu taşır) */
  foot.addEventListener('focusin', () => { if (getComputedStyle(foot).position === 'fixed') window.scrollTo(0, document.documentElement.scrollHeight); });
})();

/* Altbilgi akordeonu (7e-mobil-alt, Beyar 11.11 F3; d7d #25'in tek-açık ≤768 sürümünün yerine). Donör Gourmet prototipi @07437c0
   `assets/js/prototip.js` "Altbilgi akordeonu" (`dipAkordeon`) birebir: yalnız ≤640, üç bağ grubunun (`.foot-col`) başlığı tetik olur
   (h5 içine `button.foot-acc[aria-expanded][aria-controls]` + `fa-chevron-down`), bağlar varsayılan kapalı, ÇOKLU açılır (altbilgi bir
   gezinme haritası; birkaç grup birlikte açık kalabilir). Kapalı hâl yalnız betiğin koyduğu kök `.dip-akordeon` sınıfıyla: betik yoksa
   bağlar açık. ≥641'e geçince düğme sökülür, başlık düz metne döner. Yükseklik değişimini footer perdesinin ResizeObserver'ı ölçer
   (≤640'ta altbilgi zaten akışta). Kurallar `css/v2/canli-ek.css` "Altbilgi akordeonu" bloğu. */
(function () {
  const f = document.querySelector('.footer.orange');
  if (!f || !window.matchMedia) return;
  const dar = window.matchMedia('(max-width:640px)');
  const gruplar = [...f.querySelectorAll('.foot-col')].filter((c) => c.querySelector(':scope > h5') && c.querySelector(':scope > .foot-col-baglar[id]'));
  if (!gruplar.length) return;
  const uygula = () => {
    gruplar.forEach((c) => {
      const h = c.querySelector(':scope > h5'), g = c.querySelector(':scope > .foot-col-baglar');
      let b = h.querySelector('.foot-acc');
      if (dar.matches && !b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'foot-acc';
        b.setAttribute('aria-controls', g.id); b.setAttribute('aria-expanded', c.classList.contains('acik') ? 'true' : 'false');
        const t = document.createElement('span'); t.textContent = h.textContent.trim(); b.appendChild(t);
        b.insertAdjacentHTML('beforeend', '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>');
        h.textContent = ''; h.appendChild(b);
      } else if (!dar.matches && b) { h.textContent = b.textContent.trim(); }
    });
    f.classList.toggle('dip-akordeon', dar.matches);
  };
  f.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.foot-acc'); if (!b || !f.contains(b)) return;
    const acik = b.closest('.foot-col').classList.toggle('acik');
    b.setAttribute('aria-expanded', acik ? 'true' : 'false');
  });
  uygula();
  if (dar.addEventListener) dar.addEventListener('change', uygula); else if (dar.addListener) dar.addListener(uygula);
})();
