/* Modüllerin ortak çekirdeği: besin değerleri, biçimleme, otomatik tamamlama, karşılaştırma motoru.
   Saf işlevler DOM'a dokunmaz: besin-karsilastir.mjs aynı dosyayı derlemede çalıştırıp statik sonucu üretir. */
(function (kok) {
  'use strict';
  const M = (kok.DDM = kok.DDM || {});

  /* ── Veri erişimi ───────────────────────────────────────────────────────── */
  const liste = () => { const b = kok.DD_VERI && kok.DD_VERI.besinler; return Array.isArray(b) ? b : (b && b.besinler) || []; };
  M.besinler = liste;
  /* Tarifler porsiyon değeriyle besin kaydına çevrilir: gramı yok, bölmesi enerji payından gelir */
  let tarifOnbellek = null;
  const tarifBolmesi = (t) => {
    if (!t.kcal) return 'sebze';
    if ((t.protein * 4) / t.kcal >= 0.3) return 'protein';
    return (t.karb * 4) / t.kcal >= 0.45 ? 'karb' : 'sebze';
  };
  M.yemekKayitlari = () => {
    if (tarifOnbellek) return tarifOnbellek;
    const k = kok.DD_VERI && kok.DD_VERI.tarifler, l = Array.isArray(k) ? k : (k && k.tarifler) || [];
    tarifOnbellek = l.filter((t) => t.kcal != null).map((t) => ({
      slug: 'tarif-' + t.slug, ad: t.ad, kategori: M.T('Tarif'), tarif_turu: t.kategori, kategori_kodu: 'tarif', kayit_turu: 'tarif', tabak_grubu: tarifBolmesi(t),
      porsiyon: { ad: M.T('1 porsiyon'), gram: null }, kcal: null, protein: null, yag: null, karb: null, lif: null, karb_lif_dahil: null,
      porsiyon_degerleri: { kcal: t.kcal, protein: t.protein, yag: t.yag, karb: t.karb, lif: t.lif }, alerjenler: t.hassasiyet || [], yol: t.yol,
      /* Görev 52 madde 2: tarifin kapağı (Akıllı Tabak satırında küçük görsel) */
      gorsel: t.gorsel || null,
    }));
    return tarifOnbellek;
  };
  /* Besin listesinde aynı adla duran kayıt iki kez çıkmasın */
  M.tarifKayitlari = () => { const var_ = new Set(liste().map((b) => b.slug)); return M.yemekKayitlari().filter((t) => !var_.has(t.slug.slice(6))); };
  M.tumKayitlar = () => liste().concat(M.tarifKayitlari());
  M.tarifMi = (b) => b.kayit_turu === 'tarif';
  M.besin = (slug) => liste().find((x) => x.slug === slug) || M.yemekKayitlari().find((x) => x.slug === slug) || null;
  M.kesir = (v) => {
    const tam = Math.floor(v), k = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[+(v - tam).toFixed(2)] || '';
    return (tam || !k ? tam : '') + k;
  };
  /* Kısa ad: Türkçede sondaki parantez hazırlık notudur ("Tavuk Göğsü (ızgara)" → "Tavuk Göğsü"). 8-saha-b B3 (canlı saha B-SC-01):
     öbür dillerde parantez çoğu kez Türkçe yemek adının açıklamasıdır ("Kısır (Bulgursalat)", çeviri belleği kuralı: yerel ad + parantezde
     açıklama); atılınca muadil kartında açıklamasız "kısır" kalıyordu. Kaynak dil dışında ad olduğu gibi. */
  M.kisaAd = (b) => (M.yerel() === 'tr-TR' ? b.ad.replace(/\s*\(.*\)\s*$/, '').trim() : String(b.ad).trim());
  /* R15 A3 (7f): sayfanın dilindeki metin sözlüğü (`#ddCeviri`, anahtar = Türkçe metin, `v2_tabak_js`); Türkçe sayfada sözlük boş,
     metin olduğu gibi. `:ad` yer tutucuları uzundan kısaya yerleşir. Derlemede (DOM yok) Türkçe döner. */
  let SOZLUK = null;
  M.T = (s, d) => {
    if (SOZLUK === null) {
      try { SOZLUK = (typeof document !== 'undefined' && JSON.parse((document.getElementById('ddCeviri') || {}).textContent || '{}')) || {}; } catch (e) { SOZLUK = {}; }
    }
    let t = SOZLUK[s] || s;
    if (d) Object.keys(d).sort((a, b) => b.length - a.length).forEach((k) => { t = t.split(':' + k).join(d[k]); });
    return t;
  };
  M.yerel = () => ({ tr: 'tr-TR', en: 'en-GB', de: 'de-DE', es: 'es-ES', ru: 'ru-RU' })[(typeof document !== 'undefined' && document.documentElement.lang) || 'tr'] || 'tr-TR';
  const kac = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  M.kac = kac;

  /* Yok değer 0 sayılmaz: çağıran null'ı "veri yok" diye gösterir */
  M.sayi = (v, b = 1) => (v == null || Number.isNaN(v) ? null : Number(v).toLocaleString(M.yerel(), { maximumFractionDigits: b }));
  /* Yüzde işareti dilin yerinde: TR "%15" (bugünkü bayt), EN "15%", DE/ES/RU "15 %" (bölünmez boşluk). Değer metin de olabilir ("40–50"). */
  M.yuzde = (v) => {
    const dil = (typeof document !== 'undefined' && document.documentElement.lang) || 'tr';
    return dil === 'tr' ? '%' + v : dil === 'en' ? v + '%' : v + ' %';
  };
  M.goster = (v, birim, b = 1) => (v == null ? M.T('veri yok') : M.sayi(v, b) + (birim ? ' ' + birim : ''));
  M.yuvarla = (v, adim) => Math.round(v / adim) * adim;
  M.kucult = (s) => String(s).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

  /* Kaynaklar arası tutarlılık: USDA karbonhidratı lif dahil, TürKomp lif hariç yazar. Hepsi lif dahil toplanır. */
  const karb100 = (b) => {
    if (b.karb == null) return null;
    return b.karb_lif_dahil === false && b.lif != null ? b.karb + b.lif : b.karb;
  };
  const yuzGram = (b, alan) => (alan === 'karb' ? karb100(b) : b[alan]);
  const pGram = (b) => (b.porsiyon && b.porsiyon.gram) || null;
  M.porsiyonGram = pGram;

  /* Tek alanın değeri. kip: '100' ya da 'porsiyon'. porsiyon_notu olan kayıtta porsiyon değeri esastır. */
  function deger(b, alan, kip) {
    const v = yuzGram(b, alan);
    if (kip === '100') return v == null ? null : v;
    const pd = b.porsiyon_degerleri || {}, g = pGram(b);
    if (kip === '100kcal') {
      if (b.kcal) return v == null ? null : (v * 100) / b.kcal;
      return pd.kcal && pd[alan] != null ? (pd[alan] * 100) / pd.kcal : null;
    }
    if (b.porsiyon_notu && pd[alan] != null) return pd[alan];
    if (v != null && g) return (v * g) / 100;
    return pd[alan] == null ? null : pd[alan];
  }
  M.deger = deger;
  const mikro = (b, alan, kip) => {
    const v = b.mikrolar ? b.mikrolar[alan] : null;
    if (v == null) return null;
    if (kip === '100') return v;
    if (kip === '100kcal') return b.kcal ? (v * 100) / b.kcal : null;
    const g = pGram(b);
    return g ? (v * g) / 100 : null;
  };
  const glisemikYuk = (b, kip) => {
    if (b.glisemik_yuk == null) return null;
    if (kip === 'porsiyon') return b.glisemik_yuk;
    const g = pGram(b);
    if (!g) return null;
    const yuz = (b.glisemik_yuk * 100) / g;
    return kip === '100kcal' ? (b.kcal ? (yuz * 100) / b.kcal : null) : yuz;
  };

  /* Belirli miktarın değerleri: gram ya da porsiyon adedi (gramı olmayan tarif kayıtları) */
  M.miktarDeger = function (b, alan, miktar, birim) {
    if (birim === 'porsiyon') { const v = deger(b, alan, 'porsiyon'); return v == null ? null : v * miktar; }
    const g = pGram(b);
    if (b.porsiyon_notu && g) { const v = deger(b, alan, 'porsiyon'); return v == null ? null : (v * miktar) / g; }
    const v = yuzGram(b, alan);
    return v == null ? null : (v * miktar) / 100;
  };

  /* ── Otomatik tamamlama (.oneri-kap içindeki girdi) ─────────────────────── */
  let oneriNo = 0;
  M.oneri = function (girdi, secenek) {
    const kap = girdi.closest('.oneri-kap');
    const kimlik = 'oneri-' + (++oneriNo);
    const ul = document.createElement('div');
    ul.className = 'oneri-liste'; ul.id = kimlik; ul.hidden = true; ul.setAttribute('role', 'listbox');
    ul.setAttribute('aria-label', M.T('Besin önerileri'));
    kap.appendChild(ul);
    girdi.setAttribute('role', 'combobox'); girdi.setAttribute('aria-autocomplete', 'list');
    girdi.setAttribute('aria-expanded', 'false'); girdi.setAttribute('aria-controls', kimlik); girdi.autocomplete = 'off';
    let sonuc = [], etkin = -1;
    const kapat = () => { ul.hidden = true; girdi.setAttribute('aria-expanded', 'false'); girdi.removeAttribute('aria-activedescendant'); etkin = -1; };
    const isaretle = () => {
      [...ul.children].forEach((k, i) => k.setAttribute('aria-selected', String(i === etkin)));
      if (etkin >= 0) { girdi.setAttribute('aria-activedescendant', kimlik + '-' + etkin); ul.children[etkin].scrollIntoView({ block: 'nearest' }); }
    };
    const ciz = () => {
      const q = M.kucult(girdi.value.trim());
      const haric = secenek.haric ? secenek.haric() : [];
      /* EK 13:41: sözcük sırası bağımsız; her sözcük adda, kategoride ya da `ara`da (İngilizce ad + eş anlamlılar); noktalama yok sayılır */
      const sozcukler = q.replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(Boolean);
      const uyar = (b) => { const m = ' ' + M.kucult([b.ad, b.kategori || '', b.ara || ''].join(' ')).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '; return sozcukler.every((s) => m.includes(s)); };
      sonuc = (secenek.kaynak || liste)().filter((b) => !haric.includes(b.slug) && (!secenek.suz || secenek.suz(b)) && (!sozcukler.length || uyar(b)))
        .sort((x, y) => (M.kucult(y.ad).startsWith(q) ? 1 : 0) - (M.kucult(x.ad).startsWith(q) ? 1 : 0)).slice(0, 8);
      if (!sonuc.length) {
        ul.innerHTML = '<div class="oneri-kalem" role="option" aria-disabled="true">' + (secenek.bosMetin ? secenek.bosMetin() : M.T('Bu adla kayıtlı besin yok')) + '</div>';
      } else {
        ul.innerHTML = sonuc.map((b, i) => '<button type="button" class="oneri-kalem" role="option" id="' + kimlik + '-' + i + '" aria-selected="false" data-slug="' + b.slug + '"><span>' + kac(b.ad) + '</span><small>' + kac(b.kategori || '') + '</small></button>').join('');
      }
      etkin = -1; ul.hidden = false; girdi.setAttribute('aria-expanded', 'true');
    };
    const sec = (slug) => { kapat(); secenek.secildi(M.besin(slug)); };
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
  };

  /* Karşılaştırma motoru (prototipte M.HAZIR / M.karsilastirma / M.karsilastirHtml) burada yok: Diet'te sunucuda
     (BesinKarsilastirici, BesinKarsilastirmaServisi) ve sayfanın dilinde çalışır; istemci kopyası çağrılmıyordu ve Türkçe metin taşıyordu (R15 K-1). */
})(typeof window !== 'undefined' ? window : globalThis);
