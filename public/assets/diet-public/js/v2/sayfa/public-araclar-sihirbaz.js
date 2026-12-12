/* Sihirbaz motoru: adım geçişi, doğrulama, ilerleme (data-sihirbaz).
   Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-sihirbaz.js — adım/doğrulama/ilerleme/koşullu alan akışı birebir.
   Canlıya uyarlananlar (F2 arac-sihirbaz):
   · Sonuç SUNUCUDAN: sayfada gönderim formu (#sihirbazGonder) varsa son adımda cevaplar ona yazılıp POST edilir (Program Bul,
     Süreye Göre; eşleştirme `ProgramEslemeServisi` / `SureEslemeServisi`). Sunucu sonucu aynı sayfada açık basar (#sihirbaz
     data-sonuc-acik): betik akışı gizli, seçimleri basılı başlar; "Baştan başla" istemcide sıfırlar.
   · Bana Uygun: canlıdaki gibi istemcide yönlendirme (eski `bana-uygun-sihirbazi.js` kuralı birebir, `planla`); kartlar, etiketler,
     metinler ve panelde değişmiş kurallar #sihirbazVeri JSON'undan (BanaUygunController). Hedefi o dilde olmayan kart JSON'da yoktur.
   · Süre seçenekleri hedefe göre (Program Bul, `V.sureler`): seçilen hedefin sunmadığı süre gizlenir, sıra hedefinki; gerekçe kutusu
     [data-hedef-gerekce]. Koşullu alana bağlı ek öğeler [data-kosul-bagli="alan"] alanla birlikte açılır/kapanır.
   · Kaydet [data-kaydet-form]: canlı `uye.kaydedilenler.degistir` ucuna POST (JSON); misafirde uç bekleyen kaydı tutar ve girişe yollar.
   Taşınmayanlar (prototipe özgü): `bayrak.js` kapalı adım süzgeci (canlıda kapalı adım sunucuda hiç basılmaz), DD.tercihUyum ile ön
   doldurma ve süzme (demo tercihi; canlıda F3), DD.kaydet / misafir deposu, istemci puanlayıcıları (program, sure) ve demo
   diyetisyen listesiyle eşleştiren `URETICI.diyetisyen` (Diyetisyen Bul F2b; aynı gönderim formu kalıbını kullanır).
   D7 (Beyar 11.11, m.11b): tek seçimli adımda (görünür tek alan, [data-tek-secim], isteğe bağlı değil, başka girdi yok) seçim yapılınca
   ~250 ms sonra sonraki adıma geçilir — klavyeyle seçimde de (düğme Enter/Boşluk = tıklama); son adımda ve düzenleme kipinde geçiş
   yok, çok alanlı/çok seçimli adımda "İleri" kalır. Geri dönünce seçim işaretli durur (DOM korunur). Adım geçişi kısa bir solma;
   `prefers-reduced-motion`da animasyonsuz ve kaydırma anlık. Aramalı radyo grubu (Diyetisyen Bul şehir seçicisi, `.filtre-grup`):
   seçim `input:checked`ten okunur, arama/"Tüm iller" `DD.grupAra` / `DD.grupDaha` (ortak.js). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const kok = $('sihirbaz');
  if (!kok) return;
  const tur = kok.dataset.sihirbaz;
  const adimlar = [...kok.querySelectorAll('.sihirbaz-adim[data-adim]')];
  const sonucEl = kok.querySelector('[data-sonuc]');
  const akis = $('sihirbazAkis'), yol = [...$('adimYol').children];
  const V = $('sihirbazVeri') ? JSON.parse($('sihirbazVeri').textContent) : {};
  const M = V.metinler || {};
  const gonder = $('sihirbazGonder');
  const hata = $('adimHata'), n = adimlar.length;
  const c = {};
  let i = 0, duzenleme = false, otoZaman = null;
  const azalt = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const ikon = (x) => '<i class="' + (x.indexOf('fa-solid') === 0 ? x : 'fa-solid ' + x) + '" aria-hidden="true"></i>';
  const basaGit = (el) => el.scrollIntoView({ block: 'start', behavior: azalt ? 'auto' : 'smooth' });
  const sayacMetni = (k) => (M.adim || 'Adım :n / :max').replace(':n', k + 1).replace(':max', n);

  function goster(k, odak) {
    i = k;
    adimlar.forEach((a, x) => { a.hidden = x !== i; });
    if (sonucEl) sonucEl.hidden = true;
    akis.hidden = false;
    hata.classList.remove('goster');
    /* Patron raporu D-44 (21.11): etkin adım ekran okuyucuya da söylenir (`aria-current="step"`); görünüş sınıflardan, değişmez. */
    yol.forEach((l, x) => { l.classList.toggle('acik', x === i); l.classList.toggle('bitti', x < i); if (x === i) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
    $('sayac').textContent = sayacMetni(i);
    $('geri').hidden = i === 0;
    $('ileri').innerHTML = kac(i === n - 1 || duzenleme ? (M.sonuc || 'Sonucu gör') : (M.ileri || 'İleri')) + ' ' + ikon('fa-arrow-right');
    kosullar();
    sureleriSuz();
    if (odak) {
      if (!azalt && adimlar[i].animate) adimlar[i].animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'ease-out' });
      adimlar[i].querySelector('h2').focus({ preventScroll: true }); basaGit(akis);
    }
  }
  const secim = (alan) => [...alan.querySelectorAll('[aria-pressed="true"]')].map((b) => b.dataset.deger)
    .concat([...alan.querySelectorAll('input[type="radio"]:checked')].map((r) => r.value));
  /* Tek seçimli adım: görünür tek alan, tekli seçim, zorunlu, adımda başka girdi yok (çok alanlı adımda "İleri" kalır) */
  function tekSecimli(adim) {
    const alanlar = [...adim.querySelectorAll('[data-alan]')].filter((a) => !a.hidden);
    return alanlar.length === 1 && alanlar[0].hasAttribute('data-tek-secim') && !alanlar[0].dataset.istege
      && ![...adim.querySelectorAll('input:not([type="hidden"]),select,textarea')].some((g) => !g.closest('[hidden]'));
  }
  function otoIlerle(kap) {
    if (!kap || !kap.matches('[data-tek-secim]') || duzenleme || i >= n - 1) return;
    const adim = adimlar[i];
    if (!adim.contains(kap) || !tekSecimli(adim)) return;
    clearTimeout(otoZaman);
    otoZaman = setTimeout(() => { otoZaman = null; if (adimlar[i] === adim && !akis.hidden && adimOku()) goster(i + 1, true); }, 250);
  }
  /* Diyetisyen Bul: diyetisyeni olmayan il seçilince "online'a bak" notu */
  function sehirNotu() {
    const not = $('sehirNot'), g = kok.querySelector('[data-alan="sehir"]');
    if (!not || !g) return;
    const r = g.hidden ? null : g.querySelector('input[type="radio"]:checked');
    not.hidden = !(r && r.dataset.sayi === '0');
    if (!not.hidden) $('sehirNotIl').textContent = r.value;
  }
  function kosullar() {
    kok.querySelectorAll('[data-kosul]').forEach((a) => {
      const [k, v] = a.dataset.kosul.split('=');
      const oku = kok.querySelector('[data-alan="' + k + '"]');
      a.hidden = !(oku && secim(oku).includes(v));
      const bas = a.previousElementSibling;
      if (bas && bas.matches('.sihirbaz-alt-baslik')) bas.hidden = a.hidden;
      kok.querySelectorAll('[data-kosul-bagli="' + a.dataset.alan + '"]').forEach((e) => { e.hidden = a.hidden; });
    });
    sehirNotu();
  }
  /* Program Bul: hedefin sunduğu süreler (canlı revize m.11). Gizlenen seçili süre bırakılır. */
  function sureleriSuz() {
    if (!V.sureler) return;
    const hedefAlan = kok.querySelector('[data-alan="hedef"]'), sureAlan = kok.querySelector('[data-alan="sure"]');
    if (!hedefAlan || !sureAlan) return;
    const hedef = secim(hedefAlan)[0], sunulan = hedef ? V.sureler[hedef] : null;
    sureAlan.querySelectorAll('[data-deger]').forEach((b) => {
      const sira = sunulan ? sunulan.indexOf(b.dataset.deger) : 0;
      b.hidden = sira < 0;
      b.style.order = sira < 0 ? 99 : sira;
      if (b.hidden && b.getAttribute('aria-pressed') === 'true') { b.setAttribute('aria-pressed', 'false'); delete c.sure; }
    });
    kok.querySelectorAll('[data-hedef-gerekce]').forEach((g) => { g.hidden = g.dataset.hedefGerekce !== hedef; });
  }
  function adimOku(adim) {
    let tamam = true;
    (adim || adimlar[i]).querySelectorAll('[data-alan]').forEach((a) => {
      if (a.hidden) { delete c[a.dataset.alan]; return; }
      const s = secim(a);
      if (!s.length && !a.dataset.istege) tamam = false;
      c[a.dataset.alan] = a.hasAttribute('data-coklu-secim') ? s : s[0];
    });
    return tamam;
  }
  function bitir() {
    if (gonder) {
      /* Sunucu eşleştirmesi: cevaplar gönderim formuna, çoklu alan `ad[]` olarak */
      adimlar.forEach((a) => adimOku(a));
      gonder.querySelectorAll('[data-coklu]').forEach((e) => e.remove());
      Object.keys(c).forEach((k) => {
        if (Array.isArray(c[k])) {
          c[k].forEach((v) => { const g = document.createElement('input'); g.type = 'hidden'; g.name = k + '[]'; g.value = v; g.dataset.coklu = '1'; gonder.append(g); });
          return;
        }
        const g = gonder.querySelector('input[name="' + k + '"]');
        if (g) g.value = c[k] == null ? '' : c[k];
      });
      $('ileri').disabled = true;
      gonder.submit();
      return;
    }
    akis.hidden = true;
    sonucEl.hidden = false;
    URETICI[tur]();
    sonucEl.querySelector('h2').focus({ preventScroll: true });
    basaGit(sonucEl);
  }

  kok.addEventListener('dd:secim', (e) => { hata.classList.remove('goster'); kosullar(); sureleriSuz(); otoIlerle(e.target); });
  /* Aramalı radyo grubu (şehir): seçim, grup içi arama, "Tüm iller" */
  kok.addEventListener('change', (e) => { if (e.target.matches('[data-alan] input[type="radio"]')) { hata.classList.remove('goster'); kosullar(); } });
  kok.addEventListener('input', (e) => { if (e.target.matches('.filtre-ara input')) DD.grupAra(e.target.closest('.filtre-grup')); });
  kok.addEventListener('keydown', (e) => {
    if (!e.target.matches('.filtre-ara input')) return;
    if (e.key === 'Enter') e.preventDefault();
    if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ''; DD.grupAra(e.target.closest('.filtre-grup')); }
  });
  $('ileri').addEventListener('click', () => {
    if (!adimOku()) { hata.innerHTML = ikon('fa-circle-exclamation') + ' Devam etmek için bir seçim yap.'; hata.classList.add('goster'); return; }
    if (i < n - 1 && !duzenleme) goster(i + 1, true); else { duzenleme = false; bitir(); }
  });
  $('geri').addEventListener('click', () => { if (i > 0) goster(i - 1, true); });
  kok.addEventListener('click', (e) => {
    const git = e.target.closest('[data-adim-git]');
    if (git) { duzenleme = true; goster(adimlar.findIndex((a) => a.dataset.adim === git.dataset.adimGit), true); return; }
    const daha = e.target.closest('.filtre-daha');
    if (daha) { const g = daha.closest('.filtre-grup'); DD.grupDaha(g, !g.classList.contains('daha-acik')); return; }
    if (!e.target.closest('[data-bastan]')) return;
    kok.querySelectorAll('[data-alan] [aria-pressed="true"]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    kok.querySelectorAll('[data-alan] input[type="radio"]:checked').forEach((r) => { r.checked = false; });
    Object.keys(c).forEach((k) => delete c[k]);
    goster(0, true);
  });

  /* Kaydet: canlı kayıt ucu (JSON). Misafirde uç 401 + giriş adresi döner; bekleyen kayıt girişten sonra yazılır. */
  kok.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-kaydet-form]');
    if (!f) return;
    e.preventDefault();
    const d = kok.querySelector('[form="' + f.id + '"]');
    fetch(f.action, { method: 'POST', body: new FormData(f), credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then((r) => r.json().then((j) => ({ r, j })))
      .then(({ r, j }) => {
        if (r.status === 401 && j.giris) {
          /* 19-parite A4: "Önerimi kaydet" misafirde prototipteki gibi davet penceresini açar (niyet oturumda, girişte eklenir) */
          if (f.dataset.davet && d && DD.davet) { DD.davet.ac({ baslik: d.dataset.etiket, metin: f.dataset.davet.replace(':ad', f.dataset.davetAd || ''), giris: j.giris }); return; }
          location.href = j.giris; return;
        }
        if (!j.ok || !d) { if (DD.toast) DD.toast(d ? d.dataset.etiketHata : '', 'uyari'); return; }
        d.setAttribute('aria-pressed', String(!!j.kayitli));
        if (f.id === 'oneriKaydetForm') { const id = +f.elements.hedef_id.value; V.kayitli = (V.kayitli || []).filter((x) => x !== id).concat(j.kayitli ? [id] : []); }
        d.innerHTML = ikon(j.kayitli ? 'fa-circle-check' : 'fa-bookmark') + ' ' + kac(j.kayitli ? d.dataset.etiketTamam : d.dataset.etiket);
        if (DD.toast && j.mesaj) DD.toast(j.mesaj);
      })
      .catch(() => f.submit());
  }, true);
  /* Kaydet düğmesi formun dışında (`form=` niteliği): tıklama formu gönderir, yakalayıcı yukarıda */
  kok.addEventListener('click', (e) => {
    const d = e.target.closest('button[data-kaydet]');
    if (!d) return;
    e.preventDefault();
    const f = $(d.getAttribute('form'));
    if (f) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  function uyariYaz(metin, html) {
    const u = $('sonucUyari');
    if (!u) return;
    u.hidden = !metin;
    if (metin) u.querySelector('span')[html ? 'innerHTML' : 'textContent'] = metin;
  }
  const ikonKart = (r) => '<a class="kart ikon-kart" href="' + kac(r.h) + '"><span class="ikon-kutu">' + ikon(r.ico) + '</span><span class="ikon-kart-metin"><span class="kart-baslik">' + kac(r.t) + '</span><span class="kart-metin">' + kac(r.d) + '</span></span>' + ikon('fa-arrow-right ikon-kart-ok') + '</a>';

  /* Bana Uygun yönlendirme kuralı — canlı `bana-uygun-sihirbazi.js` `planla()` birebir: panelde değişmiş kural varsa
     (`V.kurallar`) koşulu tutan ilk kural; yoksa tohumun dalları. Hedefi o dilde yayında olmayan kart atlanır. */
  const NEDEN = { ozel: 'nedenOzel', bilgi: 'nedenBilgi', hesap: 'nedenHesap', program: 'nedenProgram', uzman: 'nedenUzman' };
  const kuralTutar = (k, s, ozel) => (k.amac == null || k.amac === s.amac) && (k.hedef == null || k.hedef === s.hedef) && (k.duzen == null || k.duzen === s.duzen) && (k.ozel == null || k.ozel === ozel);
  function planla(s) {
    const REC = V.oneriler || {};
    const ozel = !!(s.ozel && s.ozel !== 'yok');
    let primary, why, others = [], kural = null;
    (V.kurallar || []).some((k) => (kuralTutar(k, s, ozel) ? (kural = k) : false));
    if (kural) {
      primary = kural.b; why = M[NEDEN[kural.g]] || ''; others = kural.i.slice();
      if (kural.ek === 'kisa') why += ' ' + M.nedenKisa;
    } else if (ozel) {
      primary = 'dytBul'; why = M.nedenOzel; others = ['dytDizin', 'rehber', 'araclar'];
    } else if (s.amac === 'bilgi') {
      primary = s.hedef === 'bitkisel' ? 'protein' : 'rehber'; why = M.nedenBilgi; others = ['beslenme', 'kutuphane', 'test'];
    } else if (s.amac === 'hesap') {
      primary = s.hedef === 'kilo' ? 'kalori' : s.hedef === 'sporcu' ? 'makro' : s.hedef === 'bitkisel' ? 'protein' : s.hedef === 'dengeli' ? 'bki' : 'araclar';
      why = M.nedenHesap; others = ['araclar', 'su', 'test'];
    } else if (s.amac === 'program') {
      primary = 'programBul'; why = M.nedenProgram; others = [s.hedef === 'bitkisel' ? 'vegan' : (s.duzen === 'kisa' ? 'ogrenci' : 'programlar'), 'programlar', 'kalori'];
    } else {
      primary = 'dytBul'; why = M.nedenUzman; others = ['dytDizin', 'programBul', 'araclar'];
    }
    if (!kural && !ozel && s.duzen === 'kisa' && s.amac === 'program') why += ' ' + M.nedenKisa;
    if (!REC[primary]) primary = s.amac === 'hesap' ? 'araclar' : 'rehber';
    const havuz = ['araclar', 'rehber', 'beslenme', 'kutuphane', 'programlar', 'programBul', 'dytDizin', 'test', 'kalori'];
    others = others.filter((k, x, a) => REC[k] && k !== primary && a.indexOf(k) === x);
    havuz.forEach((k) => { if (REC[k] && others.length < 3 && k !== primary && others.indexOf(k) < 0) others.push(k); });
    return { primary: REC[primary] ? primary : null, why, others: others.slice(0, 3) };
  }

  const URETICI = {
    uygun() {
      const REC = V.oneriler || {}, E = V.etiketler || {};
      const p = planla(c);
      $('sonucMetin').textContent = p.why;
      $('sonucCipler').innerHTML = ['amac', 'hedef', 'duzen', 'tercih', 'ozel'].map((k) => ((E[k] || {})[c[k]] ? '<span class="cip">' + kac(E[k][c[k]]) + '</span>' : '')).join('');
      $('sonucBirincil').innerHTML = p.primary ? ikonKart(REC[p.primary]) : '';
      /* 19-parite A4 (prototip SH-12-7): önerilen başlangıç adımını kaydet — birincil kartın kimliği forma, düğme kayıt durumuyla */
      const kf = $('oneriKaydetForm'), kd = kf && kok.querySelector('[form="oneriKaydetForm"]'), b = p.primary ? REC[p.primary] : null;
      if (kf && kd) {
        const id = b && b.i ? +b.i : 0, v = (V.kayitli || []).indexOf(id) >= 0;
        kf.elements.hedef_id.value = id || '';
        kf.dataset.davetAd = b ? (kf.dataset.adKalip || ':ad').replace(':ad', b.t) : '';
        $('sonucKaydet').hidden = !id;
        kd.setAttribute('aria-pressed', String(v));
        kd.innerHTML = ikon(v ? 'fa-circle-check' : 'fa-bookmark') + ' ' + kac(v ? kd.dataset.etiketTamam : kd.dataset.etiket);
      }
      $('sonucIkinci').innerHTML = p.others.map((k) => ikonKart(REC[k])).join('');
      uyariYaz(c.ozel && c.ozel !== 'yok' ? M.ozelUyari : '', true);
    },
  };

  /* Başlangıç: sunucunun bastığı seçimler okunur; sonuç açıksa akış gizli kalır */
  adimlar.forEach((a) => adimOku(a));
  const sonucAcik = kok.hasAttribute('data-sonuc-acik') && sonucEl;
  goster(sonucAcik ? n - 1 : Math.min(n - 1, Math.max(0, (+kok.dataset.baslangic || 1) - 1)), false);
  if (sonucAcik) { akis.hidden = true; sonucEl.hidden = false; }
})();
