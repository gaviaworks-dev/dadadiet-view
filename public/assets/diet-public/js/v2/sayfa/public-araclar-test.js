/* Test akışı (V2, F2 arac-test): kapak → soru → canlı değerlendirme. Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-test.js.
   Prototipten farkı (canlıya uyarlama): sonuç istemcide HESAPLANMAZ. Son cevapta `#testVeri.evaluateUrl`e (public.testler.evaluate) form POST'u
   gider (soru başına `cevaplar[soru_id]=secenek_id` + `istek_anahtari`); sunucu puanlar, kaydeder (misafirde oturum özetiyle) ve aynı sayfaya
   döner; sonuç levhası (`#testSonuc`) sunucuda basılır. 19-parite A3: "Uzmana ilet" (`#uzmanaIlet[data-adres]`) prototipteki gibi —
   DD.demo yerine gerçek uç (JSON POST; sunucu mesajı sonuç kaydından kurar), düğme "Uzmana iletildi" olur, toast prototipin metniyle;
   403'te (veri izni yok) sunucunun nedeni toast'la. Taşınmayanlar: DD.demo (test geçmişi), DD.misafir deposu ve
   DD.davet penceresi (misafir sonucu canlıda oturumda; hesaba aktarım girişte). Şık kartının ikon yuvası canlının şık göstergesini çizer
   (`SecenekGostergesi`: ikon · dilim · sıklık · kıyas); metinler kaçışlı (DOM API / textContent). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const veri = $('testVeri');
  if (!veri) return;
  const T = JSON.parse(veri.textContent), S = T.sorular, n = S.length;
  if (!n) return;
  let cevap = [], i = 0, zaman = null, gonderildi = false;

  /* Sunucu sonucu: bant payları ve işaret konumu nitelikten (satır içi stil yazılmaz) */
  document.querySelectorAll('#testSonuc [data-pay]').forEach((e) => e.style.setProperty('--pay', e.dataset.pay));
  const isaret = $('puanIsaret');
  if (isaret) isaret.style.setProperty('--konum', isaret.dataset.konum);
  if ($('testSonuc') && !$('testSonuc').hidden) {
    $('testKok').scrollIntoView({ block: 'start' });
    const b = $('sonucBaslik'); if (b) b.focus({ preventScroll: true });
  }

  const SVG = 'http://www.w3.org/2000/svg';
  const svgOge = (ad, n) => { const e = document.createElementNS(SVG, ad); Object.keys(n).forEach((k) => e.setAttribute(k, n[k])); return e; };
  function gosterge(g) {
    if (!g || g.tur === 'ikon') {
      const ik = document.createElement('i');
      ik.className = g ? g.sinif : 'fa-solid fa-circle-dot';
      ik.setAttribute('aria-hidden', 'true');
      return ik;
    }
    const svg = svgOge('svg', { viewBox: '0 0 24 24', width: '24', height: '24', 'aria-hidden': 'true', focusable: 'false' });
    if (g.tur === 'dilim') {
      svg.appendChild(svgOge('circle', { cx: 12, cy: 12, r: 10.6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 }));
      svg.appendChild(svgOge('circle', { cx: 12, cy: 12, r: 8, fill: 'currentColor', 'fill-opacity': 0.28 }));
      if (g.pay >= g.payda) svg.appendChild(svgOge('circle', { cx: 12, cy: 12, r: 8, fill: 'currentColor' }));
      else if (g.pay > 0) {
        const aci = (2 * Math.PI * g.pay) / g.payda, x = 12 + 8 * Math.sin(aci), y = 12 - 8 * Math.cos(aci);
        svg.appendChild(svgOge('path', { d: 'M12 12V4A8 8 0 ' + (aci > Math.PI ? 1 : 0) + ' 1 ' + x.toFixed(2) + ' ' + y.toFixed(2) + 'Z', fill: 'currentColor' }));
      }
    } else if (g.tur === 'kiyas') {
      const boy = { sol: [18, 8], sag: [8, 18], esit: [13, 13] }[g.yon] || [13, 13];
      svg.appendChild(svgOge('rect', { x: 3, y: 21, width: 18, height: 1.6, rx: 0.8, fill: 'currentColor' }));
      [5, 13].forEach((solX, k) => svg.appendChild(svgOge('rect', { x: solX, y: 20 - boy[k], width: 6, height: boy[k], rx: 1, fill: 'currentColor', 'fill-opacity': boy[k] < boy[1 - k] ? 0.35 : 1 })));
    } else {
      const adet = g.payda, en = (20 - 2 * (adet - 1)) / adet;
      for (let k = 0; k < adet; k++) {
        const b = 6 + (14 * k) / (adet - 1);
        svg.appendChild(svgOge('rect', { x: (2 + k * (en + 2)).toFixed(2), y: (22 - b).toFixed(2), width: en.toFixed(2), height: b.toFixed(2), rx: 1, fill: 'currentColor', 'fill-opacity': k < g.pay ? 1 : 0.28 }));
      }
    }
    return svg;
  }
  const ikon = (i) => { const e = document.createElement('i'); e.className = 'fa-solid ' + i; e.setAttribute('aria-hidden', 'true'); return e; };
  function sik(o, k) {
    const b = document.createElement('button');
    b.className = 'sik-kart'; b.type = 'button'; b.dataset.deger = k; b.setAttribute('aria-pressed', String(cevap[i] === k));
    const ik = document.createElement('span'); ik.className = 'sik-ikon'; ik.appendChild(gosterge(o.gosterge));
    const m = document.createElement('span'); m.className = 'sik-metin'; m.textContent = o.metin || '';
    const t = document.createElement('span'); t.className = 'sik-tik'; t.appendChild(ikon('fa-check'));
    b.append(ik, m, t);
    return b;
  }

  function ilerleme() {
    const oran = Math.round(((i + 1) / n) * 100);
    $('testCubuk').style.setProperty('--oran', oran);
    $('testCubuk').parentElement.setAttribute('aria-valuenow', oran);
    $('testMetin').textContent = T.adim + ' ' + (i + 1) + ' / ' + n;
    $('testYuzde').textContent = '%' + Math.round((i / n) * 100) + ' ' + T.ilerleme;
  }
  function soruCiz() {
    const s = S[i], kap = $('soruSecenek'), sahne = $('soruSahne');
    $('soruMetin').textContent = s.metin || '';
    kap.classList.remove('kilitli');
    kap.replaceChildren(...s.secenekler.map(sik));
    $('soruGeri').disabled = i === 0;
    ilerleme();
    sahne.classList.remove('oynat'); void sahne.offsetWidth; sahne.classList.add('oynat');
    $('soruMetin').focus({ preventScroll: true });
  }
  /* Canlı değerlendirme: tam sayfa form gönderimi; sunucu aynı test sayfasına sonuçla döner */
  function gonder() {
    if (gonderildi) return;
    gonderildi = true;
    const f = document.createElement('form');
    f.method = 'POST'; f.action = T.evaluateUrl; f.hidden = true;
    const gizli = (ad, deger) => { const g = document.createElement('input'); g.type = 'hidden'; g.name = ad; g.value = deger; f.appendChild(g); };
    gizli('_token', DD.csrf());
    gizli('istek_anahtari', window.crypto && crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 40));
    S.forEach((s, k) => { if (cevap[k] != null) gizli('cevaplar[' + s.id + ']', s.secenekler[cevap[k]].id); });
    document.body.appendChild(f);
    f.submit();
  }
  function basla() {
    cevap = Array(n).fill(null); i = 0; gonderildi = false;
    $('testKapak').hidden = true; $('testSonuc').hidden = true; $('testOyun').hidden = false;
    soruCiz();
    $('testKok').scrollIntoView({ block: 'start' });
  }

  $('testBasla').addEventListener('click', basla);
  $('soruGeri').addEventListener('click', () => { clearTimeout(zaman); if (i > 0) { i--; soruCiz(); } });
  $('soruSecenek').addEventListener('dd:secim', (e) => {
    if (gonderildi) return;
    cevap[i] = +e.detail.deger;
    $('soruSecenek').classList.add('kilitli');
    clearTimeout(zaman);
    zaman = setTimeout(() => { if (i < n - 1) { i++; soruCiz(); } else gonder(); }, 280);
  });
  $('testSonuc').addEventListener('click', (e) => {
    if (e.target.closest('#testTekrar')) { basla(); return; }
    if (e.target.closest('#paylasAc')) {
      const acik = $('paylasKutu').classList.toggle('acik');
      $('paylasAc').setAttribute('aria-expanded', String(acik));
      return;
    }
    const ilet = e.target.closest('#uzmanaIlet[data-adres]');
    if (ilet && !ilet.disabled) {
      ilet.disabled = true;
      fetch(ilet.dataset.adres, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') || {}).content || '', 'X-Requested-With': 'XMLHttpRequest' } })
        .then((r) => r.json().then((j) => ({ r, j }), () => ({ r, j: {} })))
        .then(({ r, j }) => {
          if (!r.ok) { ilet.disabled = r.status === 403; DD.toast((j && j.mesaj) || ilet.dataset.hata, 'hata'); return; }
          ilet.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i> ' + ilet.dataset.tamam.replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
          DD.toast(ilet.dataset.toast);
        }, () => { ilet.disabled = false; DD.toast(ilet.dataset.hata, 'hata'); });
      return;
    }
    const kopya = e.target.closest('#paylasKopya');
    if (kopya && navigator.clipboard) navigator.clipboard.writeText(kopya.dataset.adres).then(() => DD.toast(kopya.dataset.kopyalandi || 'Bağlantı kopyalandı.'), () => DD.toast('Bağlantı kopyalanamadı.', 'hata'));
  });
})();
