/* Besin Karşılaştır (F2d, bayrak `hizalama.v2.besin_karsilastir`). Donör: dadadiet-prototip @e22f726
   assets/js/sayfa/moduller-karsilastir.js (sayfa davranışı) + moduller-ortak.js (`M.oneri` otomatik tamamlama, `M.kucult`, `M.kisaAd`).
   Canlıda kural motoru sunucuda (`App\Besin\Servisler\BesinKarsilastirici`): ilk çizim Blade'den gelir; seçim, yer değiştirme ya da
   ölçü değişince sonuç blokları sonuç ucundan (`#karsilastir[data-sonuc]`) HTML olarak alınır ve aynı yerlere yazılır. Öneri
   kutusunun kaynağı sayfaya gömülü yayındaki besin dizini (`#besinDizini`). Prototipin `DD_VERI` / demo bağımlılığı taşınmadı. */
(function () {
  'use strict';
  const kap = document.getElementById('karsilastir');
  if (!kap) return;
  /* R15 A3 (7f): metinler sayfanın dilinde (`#karsilastir[data-metin]`, `v2_karsilastir`); yoksa Türkçe yedek */
  let METIN = {};
  try { METIN = JSON.parse(kap.dataset.metin || '{}') || {}; } catch (e) { METIN = {}; }
  const M = (k, y) => METIN[k] || METIN['js.' + k] || y;
  let dizin = [];
  try { dizin = JSON.parse((document.getElementById('besinDizini') || {}).textContent || '[]'); } catch (e) { dizin = []; }
  const kac = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const kucult = (s) => String(s).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
  /* 8-saha-b B3: kısa ad kuralı motordakiyle aynı (`M.kisaAd`: öbür dillerde parantez Türkçe adın açıklaması, atılmaz). */
  const kisaAd = (b) => ((document.documentElement.lang || 'tr') === 'tr' ? b.ad.replace(/\s*\(.*\)\s*$/, '').trim() : String(b.ad).trim());
  const besin = (slug) => dizin.find((x) => x.slug === slug) || null;

  /* ── Otomatik tamamlama (.oneri-kap içindeki girdi; moduller-ortak.js M.oneri, birebir) ── */
  let oneriNo = 0;
  function oneri(girdi, secenek) {
    const ok = girdi.closest('.oneri-kap');
    const kimlik = 'oneri-' + (++oneriNo);
    const ul = document.createElement('div');
    ul.className = 'oneri-liste'; ul.id = kimlik; ul.hidden = true; ul.setAttribute('role', 'listbox');
    ul.setAttribute('aria-label', M('oneriler', 'Besin önerileri'));
    ok.appendChild(ul);
    girdi.setAttribute('role', 'combobox'); girdi.setAttribute('aria-autocomplete', 'list');
    girdi.setAttribute('aria-expanded', 'false'); girdi.setAttribute('aria-controls', kimlik); girdi.autocomplete = 'off';
    let sonuc = [], etkin = -1;
    const kapat = () => { ul.hidden = true; girdi.setAttribute('aria-expanded', 'false'); girdi.removeAttribute('aria-activedescendant'); etkin = -1; };
    const isaretle = () => {
      [...ul.children].forEach((k, i) => k.setAttribute('aria-selected', String(i === etkin)));
      if (etkin >= 0) { girdi.setAttribute('aria-activedescendant', kimlik + '-' + etkin); ul.children[etkin].scrollIntoView({ block: 'nearest' }); }
    };
    const ciz = () => {
      const q = kucult(girdi.value.trim());
      const haric = secenek.haric ? secenek.haric() : [];
      /* EK 13:41: sözcük sırası bağımsız (her sözcük adda, kategoride ya da `ara`da: İngilizce ad + eş anlamlılar), noktalama yok sayılır */
      const sozcukler = q.replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(Boolean);
      const uyar = (b) => { const m = ' ' + kucult([b.ad, b.kategori || '', b.ara || ''].join(' ')).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '; return sozcukler.every((s) => m.includes(s)); };
      sonuc = dizin.filter((b) => !haric.includes(b.slug) && (!sozcukler.length || uyar(b)))
        .sort((x, y) => (kucult(y.ad).startsWith(q) ? 1 : 0) - (kucult(x.ad).startsWith(q) ? 1 : 0)).slice(0, 8);
      if (!sonuc.length) {
        ul.innerHTML = '<div class="oneri-kalem" role="option" aria-disabled="true">' + kac(M('yok', 'Bu adla kayıtlı besin yok')) + '</div>';
      } else {
        ul.innerHTML = sonuc.map((b, i) => '<button type="button" class="oneri-kalem" role="option" id="' + kimlik + '-' + i + '" aria-selected="false" data-slug="' + kac(b.slug) + '"><span>' + kac(b.ad) + '</span><small>' + kac(b.kategori || '') + '</small></button>').join('');
      }
      etkin = -1; ul.hidden = false; girdi.setAttribute('aria-expanded', 'true');
    };
    const sec = (slug) => { kapat(); secenek.secildi(besin(slug)); };
    girdi.addEventListener('focus', ciz);
    girdi.addEventListener('input', ciz);
    girdi.addEventListener('blur', () => setTimeout(kapat, 120));
    ul.addEventListener('mousedown', (e) => e.preventDefault());
    ul.addEventListener('click', (e) => { const k = e.target.closest('[data-slug]'); if (k) sec(k.dataset.slug); });
    girdi.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { kapat(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (ul.hidden) ciz();
        if (!sonuc.length) return;
        etkin = (etkin + (e.key === 'ArrowDown' ? 1 : -1) + sonuc.length) % sonuc.length;
        isaretle();
      } else if (e.key === 'Enter' && !ul.hidden && sonuc.length) {
        e.preventDefault(); sec(sonuc[Math.max(etkin, 0)].slug);
      }
    });
  }

  /* ── Sayfa ── */
  const ozet = document.getElementById('karsilastirSonuc'), baslik = document.getElementById('karsilastirBaslik');
  const alanlar = ['makro', 'fark', 'tablo', 'secim'].map((ad) => [ad, document.getElementById('sonuc-' + ad)]);
  const gA = document.getElementById('besinA'), gB = document.getElementById('besinB');
  const durum = { a: besin(kap.dataset.a), b: besin(kap.dataset.b), kip: '100' };
  const adresYaz = () => { if (durum.a && durum.b) history.replaceState(null, '', location.pathname + '?a=' + encodeURIComponent(durum.a.slug) + '&b=' + encodeURIComponent(durum.b.slug)); };
  const oranlar = () => document.querySelectorAll('.bolum-dizi [data-oran]').forEach((e) => e.style.setProperty('--oran', e.dataset.oran));
  let istek = 0;
  function ciz() {
    const tam = durum.a && durum.b;
    if (!tam) {
      alanlar.forEach((x) => { x[1].hidden = true; });
      ozet.innerHTML = '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-scale-balanced" aria-hidden="true"></i></span><h3>' + kac(M('bos_baslik', 'İki besin seç')) + '</h3><p>' + kac(M('bos_metin', 'Yukarıdaki iki kutuya birer besin yazınca karşılaştırma burada açılır.')) + '</p>'
        + (kap.dataset.acilis ? '<a class="dugme birincil" href="' + kac(kap.dataset.acilis) + '">' + kac(M('ornek_ac', 'Örnek karşılaştırmayı aç')) + '</a>' : '') + '</div>';
      return;
    }
    const no = ++istek;
    const adres = kap.dataset.sonuc + '?a=' + encodeURIComponent(durum.a.slug) + '&b=' + encodeURIComponent(durum.b.slug) + '&olcu=' + encodeURIComponent(durum.kip);
    ozet.setAttribute('aria-busy', 'true');
    fetch(adres, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((v) => {
        if (no !== istek) return;
        ozet.innerHTML = v.bloklar.ozet;
        alanlar.forEach((x) => { x[1].querySelector('.kap').innerHTML = v.bloklar[x[0]]; x[1].hidden = false; });
        oranlar();
        if (baslik) baslik.textContent = v.baslik;
      })
      .catch(() => { if (no === istek && window.DD && DD.toast) DD.toast(M('yuklenemedi', 'Karşılaştırma yüklenemedi, birazdan yeniden dene.'), 'hata'); })
      .finally(() => { if (no === istek) ozet.removeAttribute('aria-busy'); });
  }
  const bagla = (girdi, anahtar, diger) => {
    oneri(girdi, {
      haric: () => (durum[diger] ? [durum[diger].slug] : []),
      secildi(b) { if (!b) return; durum[anahtar] = b; girdi.value = kisaAd(b); ciz(); adresYaz(); },
    });
    girdi.addEventListener('input', () => { if (!girdi.value.trim()) { durum[anahtar] = null; ciz(); } });
    girdi.addEventListener('blur', () => { if (durum[anahtar] && girdi.value.trim()) setTimeout(() => { girdi.value = durum[anahtar] ? kisaAd(durum[anahtar]) : ''; }, 140); });
  };
  bagla(gA, 'a', 'b'); bagla(gB, 'b', 'a');
  kap.querySelector('.segment').addEventListener('dd:secim', (e) => { durum.kip = e.detail.deger; ciz(); });
  document.getElementById('yerDegistir').addEventListener('click', () => {
    [durum.a, durum.b] = [durum.b, durum.a];
    gA.value = durum.a ? kisaAd(durum.a) : ''; gB.value = durum.b ? kisaAd(durum.b) : ''; ciz(); adresYaz();
  });
  oranlar();
})();
