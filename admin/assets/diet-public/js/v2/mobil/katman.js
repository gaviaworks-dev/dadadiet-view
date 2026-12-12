/* donör: https://gaviaworks-dev.github.io/dadagourmet-prototip/ @07437c0 — `assets/js/prototip.js` "Programatik odak halkası" (123-131) ve
   "Dalga 2 mobil · kabuk katmanları" (275-305). Deploy-7e F1 · F2 · F7 (P1): Diet v2 kabuğunun TEK katman denetleyicisi.

   Katmanlar: mobil çekmece (#drawer), alttan süzgeç sayfası (.suzme-sutun; Dışarıda Ne Yesem #dzPanel), Görüş Bildir penceresi (#fbModal)
   ve giriş kapısı (#hizliKayit, misafir.js sonradan ekler). Hangi betik açarsa açsın açık sınıfı (open / acik / show) izlenir; katmanı açan
   betik yalnız sınıfı çevirir, buradaki tek yer şunları yapar:
   - kilit: herhangi bir katman açıkken köke `dd-kilit` (kural `css/v2/mobil/kabuk.css`); süzgeç açıkken ayrıca `dd-suzgec-acik`
     (yüzen kabuk öğeleri çekilir);
   - odak (çekmece ve iki pencere): açılınca içeri — kapat düğmesine, yoksa ilk odaklanabilir öğeye; Tab ve Shift+Tab içeride döner;
     kapanınca açan öğeye (çekmecede burgere) döner. Süzgeç sayfasının odağı kendi denetleyicisinde;
   - kapalı çekmece `inert` + `aria-hidden` (ekran dışındaki bağlar Tab sırasından çıkar), burgerin `aria-expanded`'ı.
   Esc ve dış tıklama her katmanın kendi betiğinde (çekmece: `ortak.js` "Üst kabuk").
   Diyetisyen paneli çekmecesi (7e-mobil-alt, 7e-dogrula BULGU-10; v2 panel düzeni bu dosyayı yükler): durum gövdenin `panel-acik` sınıfı
   (kanon `panel.js` çevirir; Esc ve dış tıklama orada), kap iki kardeş öğe (`.panel-ray` + `#panelMenu`). Aynı sözleşme: açılınca odak
   kabın ilk odaklanabilir öğesine, Tab/Shift+Tab kabın içinde döner, kapanınca açan düğmeye (`.panel-ac`) döner, kilit `dd-kilit`; ek
   olarak açıkken gövdenin öteki çocukları `inert` + `aria-hidden` (çekmece tam ekran örtülü; Gourmet işletme paneli kalıbı).

   İşaretçi kipi: son etkileşim dokunma/fare ise köke `dd-isaretci` (betikle verilen odakta halka çizilmez; WebKit betik odağını
   `:focus-visible` sayıyor), gezinme tuşu sınıfı kaldırır. Betik yoksa sınıf yok, halka klavye kuralıyla kalır. */
(function () {
  'use strict';
  const kok = document.documentElement;

  /* ---- İşaretçi kipi ---- */
  const GEZINME_TUSU = /^(Tab|Arrow(Up|Down|Left|Right)|Enter| |Spacebar|Escape|Esc|Home|End|PageUp|PageDown)$/;
  document.addEventListener('pointerdown', () => kok.classList.add('dd-isaretci'), true);
  document.addEventListener('keydown', (e) => { if (GEZINME_TUSU.test(e.key)) kok.classList.remove('dd-isaretci'); }, true);

  /* ---- Katmanlar ---- */
  const KATMAN = [
    { s: '#drawer', c: 'open', odak: true, ac: '#hamburger', cekmece: true },
    { s: '.suzme-sutun', c: 'acik', odak: false, suzgec: true },
    { s: '#dzPanel', c: 'acik', odak: false, suzgec: true },
    { s: '#fbModal', c: 'show', odak: true },
    { s: '#hizliKayit', c: 'show', odak: true },
    { s: 'body.yetkili', c: 'panel-acik', odak: true, ac: '.panel-ac', kap: ['.panel-ray', '#panelMenu'], arka: true },
  ];
  const KAPAT = '#drawerClose, #fbClose, [data-lg-close], .filtre-kapat';
  const ODAKLANIR = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const odaklanir = (p) => [...p.querySelectorAll(ODAKLANIR)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]'));
  const acikMi = (e, k) => e.classList.contains(k.c) && !e.hidden;
  /* Katmanın kabı: çoğunda öğenin kendisi; panel çekmecesinde iki kardeş öğe */
  const parcalar = (e, k) => (k.kap ? k.kap.map((s) => document.querySelector(s)).filter(Boolean) : [e]);
  const icinde = (e, k, x) => !!x && parcalar(e, k).some((p) => p.contains(x));
  const odaklar = (e, k) => parcalar(e, k).flatMap(odaklanir);

  const durum = new Map(); // öğe → { acik, don }
  const yigin = []; // açılış sırası (odaklı katmanlar); Tab tuzağı en son açılanda
  const herOge = (f) => KATMAN.forEach((k) => document.querySelectorAll(k.s).forEach((e) => f(e, k)));

  function guncelle() {
    let kilit = false, suzgec = false;
    herOge((e, k) => {
      const acik = acikMi(e, k);
      kilit = kilit || acik; suzgec = suzgec || (acik && !!k.suzgec);
      if (k.cekmece) {
        e.inert = !acik; e.setAttribute('aria-hidden', String(!acik));
        const b = document.querySelector(k.ac); if (b) b.setAttribute('aria-expanded', String(acik));
      }
      const d = durum.get(e) || { acik: false, don: null, k };
      if (d.acik === acik) return;
      d.acik = acik; durum.set(e, d);
      if (!k.odak) return;
      if (acik) {
        const a = document.activeElement;
        d.don = a && a !== document.body && !icinde(e, k, a) ? a : (k.ac && document.querySelector(k.ac)) || null;
        if (k.arka) {
          const kap = parcalar(e, k);
          d.arka = [...document.body.children].filter((x) => !x.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(x.tagName) && !kap.some((p) => p === x || x.contains(p)));
          d.arka.forEach((x) => { x.inert = true; x.setAttribute('aria-hidden', 'true'); });
        }
        yigin.push(e);
        setTimeout(() => {
          if (!acikMi(e, k) || icinde(e, k, document.activeElement)) return;
          const l = odaklar(e, k), x = parcalar(e, k).map((p) => p.querySelector(KAPAT)).find(Boolean), h = x && l.includes(x) ? x : l[0];
          if (h) h.focus({ preventScroll: true });
        }, 60);
      } else {
        const i = yigin.indexOf(e); if (i >= 0) yigin.splice(i, 1);
        (d.arka || []).forEach((x) => { x.inert = false; x.removeAttribute('aria-hidden'); }); d.arka = null;
        const don = d.don; d.don = null;
        const a = document.activeElement;
        if (don && don.focus && document.contains(don) && (icinde(e, k, a) || a === document.body || !a)) don.focus({ preventScroll: true });
      }
    });
    kok.classList.toggle('dd-kilit', kilit);
    kok.classList.toggle('dd-suzgec-acik', suzgec);
  }

  /* Tab tuzağı: en son açılan odaklı katman */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const p = [...yigin].reverse().find((x) => durum.get(x)?.acik && document.contains(x));
    if (!p) return;
    const k = durum.get(p).k, l = odaklar(p, k), a = document.activeElement;
    if (!l.length) { e.preventDefault(); return; }
    if (!icinde(p, k, a)) { e.preventDefault(); l[0].focus(); }
    else if (e.shiftKey && a === l[0]) { e.preventDefault(); l[l.length - 1].focus(); }
    else if (!e.shiftKey && a === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
  });

  function kur() {
    if (!window.MutationObserver) { guncelle(); return; }
    const gozcu = new MutationObserver(guncelle);
    const bagli = new WeakSet();
    const bagla = () => herOge((e) => { if (!bagli.has(e)) { bagli.add(e); gozcu.observe(e, { attributes: true, attributeFilter: ['class', 'hidden'] }); } });
    bagla();
    /* Sonradan eklenen katman (giriş kapısı gövdeye ilk açılışta eklenir) */
    new MutationObserver(() => { bagla(); guncelle(); }).observe(document.body, { childList: true });
    guncelle();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
