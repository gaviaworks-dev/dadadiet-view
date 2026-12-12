/* Alttan açılan süzgeç sayfası — TEK denetleyici (Deploy-7e P3, F5/F7). Kanon: Gourmet prototipi @07437c0 `#lstSide` (gourmet-sapma.css:594-602,
   prototip.js "kabuk katmanları"): dar ekranda (≤1024) süzgeç sütunu alttan açılan sayfaya döner; açılınca odak kapat düğmesine gider, Tab sayfanın
   içinde döner, Esc / perde / kapat düğmesi kapatır, kapanınca odak açan düğmeye döner. Kök kilidi (`html.dd-kilit`) ve açıkken alt nav ile
   yüzen düğmelerin gizlenmesi (`html.dd-suzgec-acik`) P1 katman denetleyicisinin işi (`js/v2/mobil/katman.js` sayfanın `acik` sınıfını izler,
   kural `css/v2/mobil/kabuk.css`); bu dosya köke sınıf ya da satır içi overflow yazmaz.
   Diet'te iki prototip kalıbı var, markup prototipteki gibi kalır (donör kuralı), davranış burada birleşir:
     · `.suzme-sutun`  (Diyetisyenler)      tetik `.suzme-ac`   kapat `.suzme-kapat`              perde `.suzme-ortu` (sınıf `acik`)
     · `.filtre-panel` (Dışarıda Ne Yesem)  tetik `.filtre-ac`  kapat `.filtre-kapat,[data-filtre-kapat]` perde `.filtre-perde` (`hidden`)
   Sayfa betikleri yalnız seçim/gönderim işini yapar; aç/kapa için `DD.suzgec.ac(sayfa)` / `.kapat(sayfa)` çağırır ve gerekirse sayfa üstünde
   `suzgec:ac` / `suzgec:kapat` olaylarını dinler. Geniş ekranda (sütun kipi) hiçbir şey yapılmaz. */
(function () {
  'use strict';
  const DD = (window.DD = window.DD || {});
  const KALIP = [
    { sayfa: '.suzme-sutun', tetik: '.suzme-ac', kapat: '.suzme-kapat', perde: '.suzme-ortu' },
    { sayfa: '.filtre-panel', tetik: '.filtre-ac', kapat: '.filtre-kapat,[data-filtre-kapat]', perde: '.filtre-perde' },
  ];
  const DAR = window.matchMedia('(max-width:1024px)');
  const ODAKLANIR = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let acik = null, tetikci = null, yiginlar = [];

  /* Sayfa ve perdesi, z-index taşıyan bölüm/ana alan yığınında (`.bant-ustunde`, `.bolum-dizi` z 2) kalınca üst çubuğun ve Mentör'ün altına
     düşüyordu (Dışarıda'da sayfa betiği yamıyordu). Açıkken yığın kuran atalar çekmece katına çıkar, kapanınca eski değerine döner. */
  function yiginKaldir(sayfa) {
    yiginlar = [];
    for (let x = sayfa.parentElement; x && x !== document.body; x = x.parentElement) {
      const st = getComputedStyle(x);
      if (st.zIndex !== 'auto' && st.position !== 'static') { yiginlar.push([x, x.style.getPropertyValue('z-index')]); x.style.setProperty('z-index', 'var(--kat-cekmece)'); }
    }
  }
  const yiginBirak = () => { yiginlar.forEach(([x, eski]) => (eski ? x.style.setProperty('z-index', eski) : x.style.removeProperty('z-index'))); yiginlar = []; };
  /* Açılış anında sayfa hâlâ `visibility:hidden` (geçişin ilk karesi); odak, görünür olduğu ilk karede verilir */
  function odakla(el, n = 12) {
    el.focus({ preventScroll: true });
    if (document.activeElement !== el && n > 0) requestAnimationFrame(() => odakla(el, n - 1));
  }

  const kalipBul = (el) => KALIP.find((k) => el.matches(k.sayfa));
  const perdesi = (sayfa, k) => {
    const id = sayfa.getAttribute('data-perde');
    if (id) return document.getElementById(id);
    let x = sayfa.nextElementSibling;
    while (x && !x.matches(k.perde)) x = x.nextElementSibling;
    return x || document.querySelector(k.perde);
  };
  const tetikleri = (sayfa, k) => [...document.querySelectorAll(k.tetik)].filter((t) => !t.getAttribute('aria-controls') || t.getAttribute('aria-controls') === sayfa.id);
  const gorunur = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';

  function ac(sayfa, tetik) {
    const k = sayfa && kalipBul(sayfa);
    if (!k || acik === sayfa) return;
    if (acik) kapat(acik, true);
    acik = sayfa; tetikci = tetik || tetikleri(sayfa, k)[0] || null;
    const perde = perdesi(sayfa, k);
    sayfa.classList.add('acik');
    if (perde) { perde.hidden = false; perde.classList.add('acik'); }
    tetikleri(sayfa, k).forEach((t) => t.setAttribute('aria-expanded', 'true'));
    if (DAR.matches) {
      yiginKaldir(sayfa);
      sayfa.setAttribute('role', 'dialog'); sayfa.setAttribute('aria-modal', 'true');
      const kp = [...sayfa.querySelectorAll(k.kapat)].find((x) => x.getClientRects().length);
      if (kp) odakla(kp);
    }
    sayfa.dispatchEvent(new CustomEvent('suzgec:ac', { bubbles: true }));
  }

  function kapat(sayfa, sessiz) {
    sayfa = sayfa || acik;
    const k = sayfa && kalipBul(sayfa);
    if (!k || !sayfa.classList.contains('acik')) return;
    const perde = perdesi(sayfa, k);
    sayfa.classList.remove('acik');
    sayfa.removeAttribute('role'); sayfa.removeAttribute('aria-modal');
    yiginBirak();
    if (perde) { perde.classList.remove('acik'); if (perde.hasAttribute('data-filtre-kapat') || perde.matches('.filtre-perde')) perde.hidden = true; }
    tetikleri(sayfa, k).forEach((t) => t.setAttribute('aria-expanded', 'false'));
    const don = tetikci; acik = null; tetikci = null;
    if (!sessiz && don && gorunur(don)) don.focus({ preventScroll: true });
    sayfa.dispatchEvent(new CustomEvent('suzgec:kapat', { bubbles: true }));
  }

  DD.suzgec = { ac, kapat, acik: () => acik };

  document.addEventListener('click', (e) => {
    if (!e.target.closest) return;
    for (const k of KALIP) {
      const t = e.target.closest(k.tetik);
      if (t) {
        const id = t.getAttribute('aria-controls');
        const sayfa = id ? document.getElementById(id) : document.querySelector(k.sayfa);
        if (sayfa) { ac(sayfa, t); return; }
      }
      if (acik && acik.matches(k.sayfa) && (e.target.closest(k.kapat) || e.target.closest(k.perde))) { kapat(acik); return; }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!acik) return;
    if (e.key === 'Escape') { kapat(acik); return; }
    if (e.key !== 'Tab' || !DAR.matches) return;
    const odak = [...acik.querySelectorAll(ODAKLANIR)].filter(gorunur);
    if (!odak.length) return;
    const ilk = odak[0], son = odak[odak.length - 1];
    if (!acik.contains(document.activeElement)) { e.preventDefault(); ilk.focus(); }
    else if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
    else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
  });
  /* Sayfa açıkken pencere geniş kipe geçerse (döndürme, tablet) sayfa kapanır; sütun yerinde görünür */
  DAR.addEventListener('change', (e) => { if (!e.matches && acik) kapat(acik, true); });
})();
