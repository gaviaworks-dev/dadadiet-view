/* Arama (v2, F2 arac). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-arama.js.
   Prototip aramayı istemcide gömülü dizinle yapar; canlıda sonuçlar SUNUCUDA basılır (AramaController). Burada kalan iki davranış:
   - yazarken öneri: canlı `arama/oneri` ucu (en çok 7 kalem, ayrı throttle sayacı), boş kutuda son aramalar; klavye gezinmesi prototipteki gibi;
   - son aramalar: yalnız bu tarayıcıda (localStorage `dd-son-aramalar`, en çok 5 terim), prototipteki gibi.
   Taşınmayan: istemci dizini (`#aramaDizin`, DD_VERI), sonuç kartı çizimi, sekme süzmesi (sekmeler sunucu panolarını `aria-controls` ile
   kabuk açar), tercih uyumu (tercih-uyum.js DD.demo'ya bağlı). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const kutu = $('aramaForm'), girdi = $('aramaGirdi'), oneri = $('aramaOneri');
  if (!kutu || !girdi || !oneri) return;
  let A = {};
  try { A = JSON.parse(($('aramaAyar') || {}).textContent || '{}'); } catch (e) { A = {}; }
  const M = A.metin || {};
  const kucult = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFC');
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const ikon = (x) => '<i class="fa-solid ' + x + '" aria-hidden="true"></i>';
  const aramaYolu = (t) => (A.aramaUrl || '/arama') + '?q=' + encodeURIComponent(t);

  /* Son aramalar: yalnız bu tarayıcıda, en çok 5 terim */
  const SON = 'dd-son-aramalar';
  const sonOku = () => { try { const l = JSON.parse(localStorage.getItem(SON)); return Array.isArray(l) ? l.filter((t) => typeof t === 'string').slice(0, 5) : []; } catch (e) { return []; } };
  const sonYaz = (l) => { try { if (l.length) localStorage.setItem(SON, JSON.stringify(l.slice(0, 5))); else localStorage.removeItem(SON); } catch (e) { /* gizli pencere */ } };
  function sonCiz() {
    const kap = $('sonAramaKap'), liste = $('sonArama');
    if (!kap || !liste) return;
    const l = sonOku();
    kap.hidden = !l.length;
    liste.innerHTML = l.map((t) => '<a class="son-arama-satir" href="' + kac(aramaYolu(t)) + '">' + ikon('fa-clock-rotate-left') + '<span class="terim">' + kac(t) + '</span>' + ikon('fa-arrow-right ok') + '</a>').join('');
  }
  const temizle = $('sonAramaTemizle');
  if (temizle) temizle.addEventListener('click', () => { sonYaz([]); sonCiz(); kutu.classList.remove('oneri-acik'); if (window.DD && DD.toast) DD.toast(M.temizlendi || 'Son aramaların temizlendi.'); });

  /* Yazarken öneri: canlı uç; boş kutuda son aramalar */
  let etkin = -1, istek = 0, zamanlayici = null;
  const isaretle = (ad, sorgu) => { const i = kucult(ad).indexOf(kucult(sorgu)); return i < 0 || !sorgu ? kac(ad) : kac(ad.slice(0, i)) + '<mark>' + kac(ad.slice(i, i + sorgu.length)) + '</mark>' + kac(ad.slice(i + sorgu.length)); };
  function goster(html) {
    oneri.innerHTML = html; etkin = -1;
    kutu.classList.toggle('oneri-acik', !!html);
    girdi.setAttribute('aria-expanded', String(!!html));
  }
  function oneriCiz() {
    const v = girdi.value.trim();
    clearTimeout(zamanlayici);
    if (!v) {
      const l = sonOku();
      goster(l.length ? '<div class="oneri-grup">' + ikon('fa-clock-rotate-left') + ' ' + kac(M.sonAramalar || 'Son aramaların') + '</div>' + l.map((t) => '<a class="oneri-kalem" role="option" href="' + kac(aramaYolu(t)) + '"><span class="oneri-ikon">' + ikon('fa-clock-rotate-left') + '</span><span class="oneri-govde"><span class="oneri-baslik">' + kac(t) + '</span></span></a>').join('') : '');
      return;
    }
    if (v.length < 2 || !A.oneriUrl) { goster(''); return; }
    const no = ++istek;
    zamanlayici = setTimeout(() => {
      fetch(A.oneriUrl + '?q=' + encodeURIComponent(v), { headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : { oneriler: [] }))
        .catch(() => ({ oneriler: [] }))
        .then((j) => {
          if (no !== istek) return;
          const l = Array.isArray(j.oneriler) ? j.oneriler : [];
          if (!l.length) { goster(''); return; }
          goster('<div class="oneri-grup">' + ikon('fa-magnifying-glass') + ' ' + kac(M.oneriler || 'Öneriler') + '</div>' + l.map((k) => '<a class="oneri-kalem" role="option" href="' + kac(k.url) + '"><span class="oneri-ikon">' + ikon(k.ikon || 'fa-magnifying-glass') + '</span><span class="oneri-govde"><span class="oneri-baslik">' + isaretle(k.baslik, v) + '</span><span class="oneri-alt">' + kac(k.rozet) + '</span></span></a>').join('')
            + '<a class="oneri-kalem" role="option" href="' + kac(aramaYolu(v)) + '"><span class="oneri-ikon">' + ikon('fa-arrow-right') + '</span><span class="oneri-govde"><span class="oneri-baslik">' + kac((M.tumSonuclar || '“:q” için tüm sonuçlar').replace(':q', v)) + '</span></span></a>');
        });
    }, 180);
  }
  girdi.addEventListener('input', oneriCiz);
  girdi.addEventListener('focus', oneriCiz);
  girdi.addEventListener('keydown', (e) => {
    const l = [...oneri.querySelectorAll('.oneri-kalem')];
    if (e.key === 'Escape') { kutu.classList.remove('oneri-acik'); girdi.setAttribute('aria-expanded', 'false'); return; }
    if (!l.length || !kutu.classList.contains('oneri-acik')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      /* -1 hiçbiri: ok tuşları kalemler ile "hiçbiri" arasında döner */
      const n = l.length, yer = ((etkin < 0 ? n : etkin) + (e.key === 'ArrowDown' ? 1 : -1) + n + 1) % (n + 1);
      etkin = yer === n ? -1 : yer;
      l.forEach((a, i) => { a.classList.toggle('etkin', i === etkin); a.setAttribute('aria-selected', String(i === etkin)); });
    } else if (e.key === 'Enter' && etkin >= 0) { e.preventDefault(); location.href = l[etkin].href; }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#aramaForm')) { kutu.classList.remove('oneri-acik'); girdi.setAttribute('aria-expanded', 'false'); } });

  const q = (new URLSearchParams(location.search).get('q') || '').trim();
  if (q) sonYaz([q].concat(sonOku().filter((t) => kucult(t) !== kucult(q))));
  sonCiz();
})();
