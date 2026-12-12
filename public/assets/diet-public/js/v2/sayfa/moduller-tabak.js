/* Akıllı Tabak ve Değişim
   V2 (F2d, prototip birleştirmesi): donör dadadiet-prototip @e22f726 assets/js/sayfa/moduller-tabak.js. Motor ve çizim birebir; değişenler
   yalnız veri ve kayıt kaynağı (her biri yerinde "Canlı:" notuyla):
   - Koda gömülü sabitler (ideal tabak aralıkları ve kuralları, yemek kataloğu ve bölme oranları, hazır tabaklar, tek tıkla değişim,
     doymuş yağ kalemi, eksik bölme önerisi, yan ve hızlı besinler, skor katsayısı) ve `veri.js`'in besin/tarif listesi sunucudan:
     `#akilliTabakVeri` (AkilliTabakController → TabakKatalogu; tablolar `tabak_*`, parametreler config/akilli-tabak.php).
   - Üyede "Bu tabağı bugünkü öğünlerime ekle" demo durumuna değil kayıt ucuna (`public.akilli-tabak.kaydet`) yazar; misafirde tabak
     misafir deposunda (js/v2/misafir.js) ve giriş daveti açılır.
   - Fotoğraf kipi (Görev 52): prototipin akışı birebir (DD.ogunFoto.gomulu, js/v2/ogun-foto.js); "Kaydet" fotoğrafı Ne Yedim? tanımasına
     gönderir, tanınan yemekler tabağa düşer ("Fotoğrafla ekle" bölümü). "Örnek akış" ve örnek görsel yok.
   - Satır ikonu: yemeğin ya da besinin kendi görseli varsa küçük görsel (Görev 52 madde 2), yoksa ikon. */
(function () {
  'use strict';
  const M = window.DDM, kac = M.kac;
  const $ = (id) => document.getElementById(id);
  /* Canlı: motorun verisi sayfaya gömülü JSON. `DD_VERI` moduller-ortak.js'in okuduğu biçimde (besinler, tarifler = tabak yemekleri) */
  const VERI = JSON.parse(($('akilliTabakVeri') || {}).textContent || '{}');
  const T = VERI.tabak || {};
  window.DD_VERI = Object.assign(window.DD_VERI || {}, { besinler: VERI.besinler || [], tarifler: VERI.yemekler || [] });

  /* İdeal tabak: Akıllı Tabak spesifikasyonu v1.2, Akdeniz tipi öğün hedefi */
  const BOLME = {
    sebze: { ad: M.T('Sebze'), aralik: [40, 50], renk: 'var(--makro-sebze)', ikon: 'fa-carrot', kural: M.T('Tabağın %40–50’si. Meyve de burada sayılır, patates sayılmaz.') },
    protein: { ad: M.T('Protein'), aralik: [20, 25], renk: 'var(--makro-protein)', ikon: 'fa-drumstick-bite', kural: M.T('Tabağın %20–25’i. Balık, tavuk, yumurta, baklagil ya da yoğurt.') },
    karb: { ad: M.T('Karbonhidrat'), aralik: [20, 25], renk: 'var(--makro-karb)', ikon: 'fa-wheat-awn', kural: M.T('Tabağın %20–25’i. Tam tahıl, bulgur ve patates burada.') },
    yag: { ad: M.T('Yağ'), aralik: [5, 10], renk: 'var(--makro-yag)', ikon: 'fa-droplet', kural: M.T('Tabağın %5–10’u: zeytinyağı, kuruyemiş ya da yemeğin kendi yağı.') },
  };
  /* Canlı: aralık ve kural config/akilli-tabak.php `bolmeler`den (sunucunun TabakHesabi'yle aynı değer); ad, renk, ikon burada */
  Object.keys(BOLME).forEach((id) => { const b = (T.bolmeler || {})[id]; if (b) Object.assign(BOLME[id], { aralik: b.aralik, kural: M.T(b.kural) }); });
  const bolmesi = (b) => {
    if (b.slug === 'avokado') return 'yag';
    return { sebze: 'sebze', meyve: 'sebze', protein: 'protein', sut: 'protein', karb: 'karb', diger: 'karb', yag: 'yag' }[b.tabak_grubu] || 'karb';
  };
  /* Yemek tek bölmeye yazılmaz: kategori dört bölmeye yüzde dağılım [sebze, protein, karb, yağ] taşır.
     et, bakliyat, zeytinyagli ve hamur spesifikasyon v1.2'den;
     salata, yumurta, meze, meyve ve tatli tariflerin malzeme gramlarından hesaplandı (onay/akilli-tabak sayfası).
     gram orta porsiyon, olcu küçük/orta/büyük el ve kap karşılığıdır.
     Canlı: kategori (KATEGORI) ve yemek (YEMEK, EK_YEMEK) sabitleri tabloya taşındı: her yemek kendi oran, gram ve ölçü satırıyla
     (`tabak_yemekleri`, `tabak_yemek_bolmeleri`; tohum göçü 2026_11_28_150100). Karnıyarık ve Somon Izgara da tabak yemeği satırı,
     tarif kaydı gerekmez. Anahtar sırası boş aramada önerilen sıradır. */
  const YEMEK = T.yemek || {};
  const BOLME_SIRA = ['sebze', 'protein', 'karb', 'yag'];
  const PORSIYON = [[M.T('Küçük'), 0.5], [M.T('Orta'), 1], [M.T('Büyük'), 1.5]];
  const yemekBilgi = (b) => { if (!M.tarifMi(b)) return null; const y = YEMEK[b.slug.slice(6)]; return y || null; };
  const yakinPorsiyon = (m) => PORSIYON.reduce((e, p) => (Math.abs(p[1] - m) < Math.abs(e[1] - m) ? p : e))[1];
  const yemekler = () => Object.keys(YEMEK).map((s) => M.besin('tarif-' + s)).filter(Boolean).map((b) => ({ ...b, kategori: b.tarif_turu }));
  /* Ana yemeğin yanına en sık eklenenler, ölçü birimiyle gelir */
  const YAN = T.yan || [];
  /* Favori besinler (besin detayındaki "Favori besinlerime ekle") tek besin aramasında önce gelir */
  /* Canlı: üyenin favorileri sunucudan (Kaydedilenler, `besin` türü), misafirinki misafir deposundan */
  const favoriSluglar = () => (DD.oturum.acik() ? (T.favoriler || []) : DD.misafir.kayitlar().filter((k) => k.tur === 'kaydet' && k.veri && k.veri.grup === 'besinler').map((k) => k.veri.slug));
  const besinKaynak = () => {
    const fav = favoriSluglar().map((s) => M.besin(s)).filter(Boolean).map((b) => ({ ...b, kategori: M.T('Favorin · ') + (b.kategori || '') }));
    const v = new Set(fav.map((b) => b.slug)), yan = YAN.filter((s) => !v.has(s)).map((s) => M.besin(s)).filter(Boolean);
    YAN.forEach((s) => v.add(s));
    return fav.concat(yan, M.besinler().filter((b) => !v.has(b.slug)));
  };
  /* Tabakta girdi ölçüsü: besinin ev ölçüsü varsa o (yoğurtta yemek kaşığı, USDA FNDDS 2705464: 1 tablespoon = 15 g), yoksa porsiyonu */
  const olcuAdi = (b) => (b.ev_olcusu ? b.ev_olcusu.ad : b.porsiyon && b.porsiyon.ad ? b.porsiyon.ad : M.T('porsiyon')).replace(/^1\s+/, '');
  const olcuGram = (b) => (b.ev_olcusu && b.ev_olcusu.gram) || M.porsiyonGram(b);
  /* Eksik bölme için tek dokunuşluk öneri ve tek tıkla değişim */
  const ONERI = T.oneri || {};
  /* Tek tıkla muadil. Değer dizi olabilir: skoru en çok yükselten aday seçilir, eşitlikte lifi yüksek olan (AT §5 örnekleri: beyaz pirinç → esmer pirinç
     ya da karabuğday, kızartma yerine fırın; karabuğday ve patates verisi USDA FDC 170686, 170698, 170093, 9 Kasım 2026) */
  /* Canlı: `tabak_muadil_kurallari` (tür takas), kaynak slug → hedef slug listesi */
  const TAKAS = T.takas || {};
  /* Tabakta durması tek başına muadil önerisi doğuran doymuş yağ kalemleri */
  const DOYMUS = T.doymus || [];
  /* Canlı: porsiyon birimi yalnız tabak yemeğinde (prototipte "porsiyonsuz ve kalorisiz" koşulu yemeği seçiyordu). Porsiyon kaydı ve
     enerji değeri olmayan besin de gramla eklenir: kayıt ucu porsiyonsuz besinde porsiyon birimini reddeder (TabakKayitServisi). */
  const olcusu = (b) => {
    if (M.tarifMi(b)) return { birim: 'porsiyon', adim: 0.5, ilk: 1 };
    const g = M.porsiyonGram(b) || 100;
    const yag = bolmesi(b) === 'yag';
    return { birim: 'g', adim: yag ? 5 : 10, ilk: yag ? Math.max(5, g) : Math.max(50, M.yuvarla(g, 10)) };
  };

  /* Canlı: hazır tabaklar config/akilli-tabak.php `hazir` (yalnız katalogdaki yemeklerle) */
  const HAZIR = T.hazir || [];
  let kalemler = [], hazirNo = 0, seciliBolme = null;
  const yukle = (i) => { hazirNo = i; kalemler = (HAZIR[i] ? HAZIR[i].kalem : []).filter((k) => M.besin('tarif-' + k[0])).map((k) => ({ slug: 'tarif-' + k[0], miktar: k[1], birim: 'porsiyon' })); };

  /* Çizim: yarım daire sebze, iki çeyrek, dışarıda sosluk */
  const CX = 190, CY = 200, R = 158, ARA = 3;
  const dilim = {
    sebze: `M${CX - ARA} ${CY - R} A${R} ${R} 0 0 0 ${CX - ARA} ${CY + R} Z`,
    protein: `M${CX + ARA} ${CY - ARA} L${CX + ARA} ${CY - R} A${R} ${R} 0 0 1 ${CX + R} ${CY - ARA} Z`,
    karb: `M${CX + ARA} ${CY + ARA} L${CX + R} ${CY + ARA} A${R} ${R} 0 0 1 ${CX + ARA} ${CY + R} Z`,
  };
  const SOS = { x: 344, y: 54, r: 38 };
  const SINIR = { sebze: [CY - R, 2 * R], protein: [CY - R, R], karb: [CY, R], yag: [SOS.y - SOS.r, 2 * SOS.r] };
  function cizimKur() {
    const clip = (id, d) => `<clipPath id="kirp-${id}">${d}</clipPath>`;
    const taban = (id, sekil) => `<g clip-path="url(#kirp-${id})"><rect class="tabak-zemin" x="0" y="0" width="400" height="400" fill="${BOLME[id].renk}" fill-opacity=".14"/><rect class="tabak-dolgu" data-bolme="${id}" x="0" y="${SINIR[id][0]}" width="400" height="${SINIR[id][1]}" fill="${BOLME[id].renk}" fill-opacity=".62"/></g>${sekil}`;
    const kenar = (id) => `<path d="${dilim[id]}" fill="none" stroke="${BOLME[id].renk}" stroke-width="1.5"/>`;
    const yazi = (x, y, sat1, id) => `<text class="tabak-yazi" x="${x}" y="${y}" text-anchor="middle">${sat1}</text><text class="tabak-yazi kucuk" data-etiket="${id}" x="${x}" y="${y + 18}" text-anchor="middle"></text>`;
    $('tabakCizim').innerHTML = `<svg class="cizim" viewBox="0 0 392 372" role="img" aria-label="${M.T('Dört bölmeli tabak: sebze, protein, karbonhidrat ve küçük soslukta yağ')}">
      <defs>${clip('sebze', `<path d="${dilim.sebze}"/>`)}${clip('protein', `<path d="${dilim.protein}"/>`)}${clip('karb', `<path d="${dilim.karb}"/>`)}${clip('yag', `<circle cx="${SOS.x}" cy="${SOS.y}" r="${SOS.r}"/>`)}</defs>
      <circle cx="${CX}" cy="${CY}" r="${R + 12}" fill="var(--kagit)" stroke="var(--cizgi)" stroke-width="2"/>
      ${taban('sebze', kenar('sebze'))}${taban('protein', kenar('protein'))}${taban('karb', kenar('karb'))}
      <circle cx="${SOS.x}" cy="${SOS.y}" r="${SOS.r + 6}" fill="var(--kagit)" stroke="var(--cizgi)" stroke-width="2"/>
      ${taban('yag', `<circle cx="${SOS.x}" cy="${SOS.y}" r="${SOS.r}" fill="none" stroke="${BOLME.yag.renk}" stroke-width="1.5"/>`)}
      ${['sebze', 'protein', 'karb'].map((id) => `<path class="tabak-dilim" d="${dilim[id]}" data-bolme-sec="${id}" role="button" tabindex="0" aria-pressed="false" aria-label="${M.T(':ad bölmesi: :kural', { ad: BOLME[id].ad, kural: BOLME[id].kural })}"/>`).join('')}
      <circle class="tabak-dilim" cx="${SOS.x}" cy="${SOS.y}" r="${SOS.r}" data-bolme-sec="yag" role="button" tabindex="0" aria-pressed="false" aria-label="${M.T(':ad bölmesi: :kural', { ad: BOLME.yag.ad, kural: BOLME.yag.kural })}"/>
      ${yazi(CX - R / 2 - 4, CY - 6, M.T('Sebze'), 'sebze')}${yazi(CX + R / 2 - 4, CY - R / 2 + 12, M.T('Protein'), 'protein')}${yazi(CX + R / 2 - 4, CY + R / 2 - 4, M.T('Karb'), 'karb')}${yazi(SOS.x, SOS.y - 4, M.T('Yağ'), 'yag')}
    </svg>`;
  }

  /* Skor: bölme oranlarının ideal aralığa uzaklığı. Spesifikasyon formül vermiyor, katsayı
     yalnız Mercimek Köftesi orta porsiyon ~72 örneğine göre ayarlandı */
  const SKOR_KATSAYI = T.skor_katsayisi == null ? 0.47 : T.skor_katsayisi;
  function hesap(liste) {
    const gram = { sebze: 0, protein: 0, karb: 0, yag: 0 };
    const top = { kcal: 0, protein: 0, yag: 0, karb: 0, lif: 0 }, eksik = new Set();
    (liste || kalemler).forEach((k) => {
      const b = M.besin(k.slug), y = yemekBilgi(b);
      if (y) BOLME_SIRA.forEach((id, i) => { gram[id] += (y.gram * k.miktar * y.oran[i]) / 100; });
      else gram[bolmesi(b)] += k.miktar;
      Object.keys(top).forEach((a) => {
        const v = M.miktarDeger(b, a, k.miktar, k.birim);
        if (v == null) eksik.add(a); else top[a] += v;
      });
    });
    const T = BOLME_SIRA.reduce((t, id) => t + gram[id], 0), oran = {};
    let sapma = 0;
    BOLME_SIRA.forEach((id) => {
      const o = T ? (gram[id] / T) * 100 : 0, [alt, ust] = BOLME[id].aralik;
      oran[id] = o; sapma += o < alt ? alt - o : o > ust ? o - ust : 0;
    });
    return { gram, top, eksik, oran, skor: T ? Math.round(Math.max(0, 100 - sapma * SKOR_KATSAYI)) : 0 };
  }

  /* Görev 52 madde 2: yemeğin (bağlı tarifin kapağı) ya da besinin kendi görseli varsa küçük görsel, yoksa genel ikon; görsel yüklenemezse ikon */
  const satirIkonu = (b, ikon) => (b.gorsel
    ? '<span class="as-ikon as-gorsel" aria-hidden="true"><img src="' + kac(b.gorsel) + '" alt="" loading="lazy" decoding="async" data-ikon="' + ikon + '"></span>'
    : '<span class="as-ikon" aria-hidden="true"><i class="fa-solid ' + ikon + '"></i></span>');
  document.addEventListener('error', (e) => {
    const g = e.target;
    if (!g || g.tagName !== 'IMG' || !g.parentNode || !g.parentNode.classList || !g.parentNode.classList.contains('as-gorsel')) return;
    const kap = g.parentNode; kap.classList.remove('as-gorsel'); kap.innerHTML = '<i class="fa-solid ' + g.dataset.ikon + '"></i>';
  }, true);
  function kalemCiz() {
    const kap = $('tabakKalemler');
    if (!kalemler.length) {
      kap.innerHTML = '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-utensils" aria-hidden="true"></i></span><h3>' + kac(M.T('Tabağın boş')) + '</h3><p>' + kac(M.T('Yukarıdan yemeğini ara ya da hazır bir tabak seç.')) + '</p><button class="dugme birincil" type="button" data-hazir="0">' + kac(M.T('Hazır tabakla başla')) + '</button></div>';
      return;
    }
    kap.innerHTML = '<div class="ayar-liste porsiyonlu">' + kalemler.map((k, i) => {
      const b = M.besin(k.slug), bo = BOLME[bolmesi(b)], o = olcusu(b);
      const y = yemekBilgi(b), pg = olcuGram(b);
      const gramBag = '<button class="metin-bag" type="button" data-gram-ac>' + (k.gram ? M.T('Porsiyona dön') : M.T('Gramajı kendim girmek istiyorum')) + '</button>';
      const sil = '<button class="kapat-dugme" type="button" data-sil="' + i + '" aria-label="' + kac(M.T(':ad kalemini sil', { ad: M.kisaAd(b) })) + '"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>';
      /* 22-tanima2: değeri diyetisyen onayı bekleyen besin (tarif bazlı hesap) satırda "Tahmini" rozetiyle */
      const tahmini = b.tahmini ? ' <span class="rozet bekleme" title="' + kac(M.T('Diyetisyen onayı bekliyor')) + '">' + kac(M.T('Tahmini')) + '</span>' : '';
      const metin = (bag) => '<div class="as-metin"><b>' + kac(b.ad) + '</b>' + tahmini + '<span data-kalem-alt="' + i + '">' + kac(altMetin(b, k, bo)) + '</span>' + bag + '</div>';
      if (y && !k.gram) return '<div class="ayar-satir porsiyon-satir" data-sira="' + i + '">' + satirIkonu(b, 'fa-bowl-food') + metin(gramBag)
        + '<div class="segment kucuk porsiyon-secim" role="group" aria-label="' + kac(M.T(':ad porsiyonu', { ad: b.ad })) + '">' + PORSIYON.map(([ad, c], n) => '<button type="button" data-porsiyon="' + c + '" aria-pressed="' + (yakinPorsiyon(k.miktar) === c) + '">' + ad + '<small>' + M.T(y.olcu[n]).replace(' / ', '\u00a0/ ') + '</small></button>').join('') + '</div>' + sil + '</div>';
      /* Girdi birimi: yemek gramda, besin ölçüsünde (dilim, kaşık, adet) ya da gramda */
      const olcu = !y && !k.gram && pg;
      const deger = y ? Math.round(y.gram * k.miktar) : olcu ? M.yuvarla(k.miktar / pg, 0.5) : k.miktar;
      const birimAd = olcu ? olcuAdi(b) : 'g';
      const adim = olcu ? 1 : y ? 10 : o.adim;
      return '<div class="ayar-satir porsiyon-satir" data-sira="' + i + '">' + satirIkonu(b, y ? 'fa-bowl-food' : bo.ikon) + metin(pg || y ? gramBag : '')
        + '<div class="miktar-secim"><div class="adet"><button type="button" data-yon="azalt" aria-label="' + kac(M.T(':ad miktarını azalt', { ad: M.kisaAd(b) })) + '"><i class="fa-solid fa-minus" aria-hidden="true"></i></button><input type="number" min="' + adim + '" step="' + adim + '" value="' + deger + '" aria-label="' + kac(M.T(':ad miktarı, :birim', { ad: M.kisaAd(b), birim: birimAd === 'g' ? M.T('gram') : birimAd })) + '"><button type="button" data-yon="artir" aria-label="' + kac(M.T(':ad miktarını artır', { ad: M.kisaAd(b) })) + '"><i class="fa-solid fa-plus" aria-hidden="true"></i></button></div>'
        + '<span class="adet-birim">' + kac(birimAd) + '</span></div>' + sil + '</div>';
    }).join('') + '<div class="yan-ekle"><button class="dugme hayalet kucuk" type="button" id="yanEkle"><i class="fa-solid fa-plus" aria-hidden="true"></i> ' + kac(M.T('Yanına Ekle')) + '</button><span class="not">' + kac(M.T('Ekmek, zeytinyağı, ceviz, yoğurt')) + '</span></div></div>';
  }
  /* Satırda gram ve kalori yok: yemek bölmelerini, besin bölmesini söyler. Toplamlar ayrı karttadır */
  const altMetin = (b, k, bo) => {
    const y = yemekBilgi(b);
    if (!y) return M.T(':ad bölmesi', { ad: bo.ad }) + (k.gram || !M.porsiyonGram(b) ? ' · ' + M.sayi(k.miktar, 0) + ' g' : '');
    return BOLME_SIRA.map((id, i) => [BOLME[id].ad, y.oran[i]]).filter((x) => x[1] > 0).map((x) => x[0] + ' ' + M.yuzde(x[1])).join(' · ');
  };

  const hedefYaz = (id) => M.yuzde(BOLME[id].aralik.join('–'));
  function ozetCiz() {
    const h = hesap(), t = h.top;
    /* Bölme dolgusu */
    Object.keys(BOLME).forEach((id) => {
      const dol = Math.min(1, h.oran[id] / BOLME[id].aralik[1]);
      const r = document.querySelector('.tabak-dolgu[data-bolme="' + id + '"]');
      if (r) r.style.transform = 'translateY(' + SINIR[id][1] * (1 - dol) + 'px)';
      const e = document.querySelector('[data-etiket="' + id + '"]');
      if (e) e.textContent = kalemler.length ? M.yuzde(M.sayi(h.oran[id], 0)) : M.T('hedef :aralik', { aralik: hedefYaz(id) });
    });
    /* Bölme listesi */
    const kalemVar = kalemler.length > 0;
    $('bolmeListe').innerHTML = Object.keys(BOLME).map((id) => {
      const bo = BOLME[id], oran = (h.oran[id] / bo.aralik[1]) * 100;
      const sag = !kalemVar ? M.T('hedef :aralik', { aralik: hedefYaz(id) }) : M.yuzde(M.sayi(h.oran[id], 0)) + ' <small>' + M.T('hedef :aralik', { aralik: hedefYaz(id) }) + '</small>';
      return '<div class="olcum-satir secilir" data-bolme-sec="' + id + '" role="button" tabindex="0" aria-pressed="false"><div class="olcum-bas"><span>' + bo.ad + '</span><b>' + sag + '</b></div><div class="olcer hap renkli" data-bolme="' + id + '"><span data-oran="' + Math.min(100, oran) + '"></span></div><small class="olcum-kural">' + bo.kural + '</small></div>';
    }).join('');
    document.querySelectorAll('#bolmeListe [data-oran]').forEach((e) => e.style.setProperty('--oran', e.dataset.oran));
    bolmeIsaretle();
    /* Makro */
    const pk = t.protein * 4, kk = t.karb * 4, yk = t.yag * 9, tk = pk + kk + yk;
    const dil = [[M.T('Protein'), pk, 'var(--makro-protein)', t.protein], [M.T('Karbonhidrat'), kk, 'var(--makro-karb)', t.karb], [M.T('Yağ'), yk, 'var(--makro-yag)', t.yag]];
    const yuzde = dil.map((d) => (tk ? Math.round((d[1] / tk) * 100) : 0));
    $('makroCubuk').innerHTML = tk ? dil.map((d, i) => '<span data-oran="' + yuzde[i] + '" data-renk="' + d[2] + '" title="' + d[0] + ' ' + M.yuzde(yuzde[i]) + '"></span>').join('') : '';
    $('makroCubuk').setAttribute('aria-label', tk ? dil.map((d, i) => M.T(':ad yüzde :yuzde', { ad: d[0], yuzde: yuzde[i] })).join(', ') : M.T('Tabak boş'));
    $('makroCubuk').querySelectorAll('span').forEach((e) => { e.style.setProperty('--oran', e.dataset.oran); e.style.setProperty('--renk', e.dataset.renk); });
    $('makroLejant').innerHTML = tk ? dil.map((d, i) => '<span class="lejant-kalem m-' + ['protein', 'karb', 'yag'][i] + '">' + d[0] + ' ' + M.yuzde(yuzde[i]) + '</span>').join('') : '<span>' + kac(M.T('Besin ekleyince makro dağılımın görünür.')) + '</span>';
    /* Toplam */
    const hucre = (ad, v, birim, a) => '<div><dt>' + ad + '</dt><dd>' + (h.eksik.has(a) ? M.T('en az') + ' ' : '') + M.sayi(v, birim === 'kcal' ? 0 : 1) + ' ' + birim + '</dd></div>';
    $('tabakToplam').hidden = !kalemVar; $('tabakToplamBos').hidden = kalemVar;
    $('tabakToplam').innerHTML = hucre(M.T('Kalori'), t.kcal, 'kcal', 'kcal') + hucre(M.T('Protein'), t.protein, 'g', 'protein') + hucre(M.T('Yağ'), t.yag, 'g', 'yag') + hucre(M.T('Karb'), t.karb, 'g', 'karb') + hucre(M.T('Lif'), t.lif, 'g', 'lif');
    const ek = $('tabakEksik'), adlar = { kcal: M.T('kalori'), protein: M.T('protein'), yag: M.T('yağ'), karb: M.T('karbonhidrat'), lif: M.T('lif') };
    ek.hidden = !h.eksik.size;
    ek.textContent = h.eksik.size ? M.T('Bazı kalemlerde :liste verisi yok; toplam bu kalemleri içermiyor.', { liste: [...h.eksik].map((a) => adlar[a]).join(', ') }) : '';
    $('tabakSayac').textContent = kalemVar ? M.T(':sayi kalem', { sayi: kalemler.length }) : M.T('Kalem yok');
    $('tabakTemizle').hidden = !kalemVar;
    /* Skor: sayı tek başına durmaz, cümle ve tek eylemle gelir */
    const skorMetin = kalemVar ? String(h.skor) : '–';
    $('skorDeger').textContent = skorMetin; $('skorKisa').textContent = skorMetin;
    const hal = $('skorHalka'); hal.dataset.oran = kalemVar ? h.skor : 0; hal.style.setProperty('--oran', kalemVar ? h.skor : 0);
    const c = skorCumleleri(h);
    $('skorParcalar').innerHTML = kalemVar ? c.satirlar.map((x) => '<li class="' + (x.iyi ? '' : 'eksi') + '"><i class="fa-solid ' + (x.iyi ? 'fa-plus' : 'fa-minus') + '" aria-hidden="true"></i><span>' + x.metin + '</span></li>').join('') : '<li class="eksi"><i class="fa-solid fa-utensils" aria-hidden="true"></i><span>' + kac(M.T('Yemek eklediğinde skorun burada cümleyle açıklanır.')) + '</span></li>';
    /* Bildirim tabağın yanında durur: önce eksik bölme, sonra muadil */
    const not = (c.oneri ? '<p class="kart-metin">' + c.oneri.metin + '</p>' : '') + (c.takas ? '<p class="kart-metin">' + c.takas.metin + '</p>' : '');
    const dugme = (c.oneri ? '<button class="dugme hayalet kucuk" type="button" data-oner-ekle="' + c.oneri.ekle + '"><i class="fa-solid fa-plus" aria-hidden="true"></i> ' + c.oneri.dugme + '</button>' : '')
      + (c.takas ? '<button class="dugme hayalet kucuk" type="button" ' + c.takas.attr + '><i class="fa-solid fa-right-left" aria-hidden="true"></i> ' + c.takas.dugme + '</button>' : '');
    const yalin = h.skor >= 90 ? M.T('Tabağın dengede. Porsiyonunu öğün hedefine göre ayarlayabilirsin.') : M.T('Bölmelerin bir kısmı ideal aralığın dışında. Porsiyonları değiştirerek dengeyi dene.');
    $('skorOneri').innerHTML = !kalemVar ? '' : not
      ? '<div class="uyari-kutu"><i class="fa-solid fa-bell" aria-hidden="true"></i><div class="yigin sik">' + not + '<div class="eylem-satiri">' + dugme + '</div></div></div>'
      : '<p class="alan-yardim' + (h.skor >= 90 ? ' tamam' : '') + '"><i class="fa-solid ' + (h.skor >= 90 ? 'fa-circle-check' : 'fa-circle-info') + '" aria-hidden="true"></i> <span>' + yalin + '</span></p>';
  }

  /* Ağır bölme: en büyük payı alan kalem bulunur, karşılığı varsa tek tıkla değişir, yoksa muadil bulucu açılır */
  function agirKalem(id) {
    const pay = (k) => hesap([k]).gram[id];
    const enBuyuk = (l) => l.reduce((e, k) => (pay(k) > (e ? pay(e) : 0) ? k : e), null);
    const k = enBuyuk(kalemler.filter((x) => TAKAS[x.slug])) || enBuyuk(kalemler);
    return k ? kalemler.indexOf(k) : null;
  }
  /* Tek tıkla değişim uygulanmadan önce hesaplanır: skoru düşüren değişim önerilmez */
  const takasOlur = (i, h) => {
    let en = null, enSkor = h.skor;
    [].concat(TAKAS[kalemler[i].slug] || []).filter((s) => M.besin(s)).forEach((s) => {
      const skor = hesap(kalemler.map((x, n) => (n === i ? { ...x, slug: s } : x))).skor;
      if (en === null ? skor >= enSkor : skor > enSkor || (skor === enSkor && (M.besin(s).lif || 0) > (M.besin(en).lif || 0))) { en = s; enSkor = skor; }
    });
    return en;
  };
  const takasDugme = (b, i, hedef) => ({ dugme: M.T(':ad ile değiştir', { ad: M.kisaAd(M.besin(hedef)) }), attr: 'data-takas="' + i + '" data-takas-hedef="' + hedef + '"' });
  function takasOneri(h) {
    const dy = kalemler.findIndex((k) => DOYMUS.includes(k.slug));
    const dyHedef = dy >= 0 ? takasOlur(dy, h) : null;
    if (dyHedef) { const b = M.besin(kalemler[dy].slug); return { metin: M.T(':ad doymuş yağı yüksek bir kalem.', { ad: M.kisaAd(b) }), ...takasDugme(b, dy, dyHedef) }; }
    if (h.skor >= 90) return null;
    const id = h.oran.karb > BOLME.karb.aralik[1] + 5 ? 'karb' : h.oran.yag > BOLME.yag.aralik[1] + 5 ? 'yag' : null;
    if (!id) return null;
    const i = agirKalem(id);
    if (i == null) return null;
    const b = M.besin(kalemler[i].slug);
    const metin = M.T(':bolme ağırlığı en çok :ad kaleminden geliyor.', { bolme: BOLME[id].ad, ad: M.kisaAd(b) });
    const hedef = TAKAS[b.slug] ? takasOlur(i, h) : null;
    if (hedef) return { metin, ...takasDugme(b, i, hedef) };
    /* Bulucu yalnız skoru düşürmeyen bir muadil varsa önerilir */
    const temel = id === 'karb' ? 'karb' : 'kcal';
    if (!muadilVar(b, temel)) return null;
    return { metin, dugme: 'Muadilini bul', attr: 'data-muadil-ac="' + i + '" data-temel="' + temel + '"' };
  }
  function skorCumleleri(h) {
    const satirlar = [], eksikler = [];
    BOLME_SIRA.forEach((id) => {
      const bo = BOLME[id], o = Math.round(h.oran[id]), [alt, ust] = bo.aralik;
      if (o >= alt && o <= ust) satirlar.push({ iyi: true, metin: M.T(':ad payın iyi', { ad: bo.ad }) });
      else satirlar.push({ iyi: false, metin: M.T(o < alt ? ':ad :puan puan eksik' : ':ad :puan puan fazla', { ad: bo.ad, puan: o < alt ? alt - o : o - ust }) });
      if (o < alt) eksikler.push({ id, fark: alt - o });
    });
    eksikler.sort((a, b) => b.fark - a.fark);
    let oneri = null;
    if (eksikler.length && ONERI[eksikler[0].id] && M.besin(ONERI[eksikler[0].id][0])) {
      const id = eksikler[0].id, [slug, gram, ne, dugme] = ONERI[id], b = BOLME[id];
      const sonra = hesap(kalemler.concat({ slug, miktar: gram, birim: 'g' })).skor;
      /* Öneri yalnız skoru gerçekten yükseltiyorsa çıkar */
      if (sonra > h.skor) {
        const sonuc = h.skor < 90 && sonra >= 90 ? M.T('puanını 90 üzerine çıkarabilirsin') : M.T('puanını :puan civarına çıkarabilirsin', { puan: sonra });
        oneri = { ekle: id, dugme: M.T(dugme), metin: M.T('Tabağında :bolme oranı düşük kaldı. Yanına :ne ekleyerek :sonuc.', { bolme: b.ad.toLocaleLowerCase(M.yerel()), ne: M.T(ne), sonuc }) };
      }
    }
    return { satirlar, oneri, takas: takasOneri(h) };
  }

  function bolmeIsaretle() {
    document.querySelectorAll('[data-bolme-sec]').forEach((e) => {
      const s = e.dataset.bolmeSec === seciliBolme;
      e.classList.toggle('secili', s); e.setAttribute('aria-pressed', String(s));
    });
    const c = $('bolmeSuzgec'), g = $('tabakArama');
    c.hidden = !seciliBolme;
    if (seciliBolme) c.innerHTML = kac(M.T(':ad bölmesine ekliyorsun', { ad: BOLME[seciliBolme].ad })) + ' <i class="fa-solid fa-xmark" aria-hidden="true"></i><span class="yalniz-okuyucu"> ' + kac(M.T('Süzgeci kaldır')) + '</span>';
    g.placeholder = seciliBolme ? M.T(':ad ara', { ad: BOLME[seciliBolme].ad }) : kip === 'yemek' ? M.T('Örneğin karnıyarık, mercimek köftesi, somon ızgara') : M.T('Örneğin brokoli, tavuk, bulgur');
  }
  /* Yemek ana yol, tek besin ikinci seçenek, fotoğraf üçüncü. Bölme süzgeci besin aramasıyla çalışır */
  let kip = 'yemek';
  function kipSec(k) {
    kip = k;
    document.querySelectorAll('#eklemeKipi button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.deger === k)));
    $('tabakAramaEtiket').textContent = k === 'yemek' ? M.T('Yemek ara') : M.T('Besin ara');
    if (k !== 'besin' && seciliBolme) seciliBolme = null;
    /* Canlı: fotoğraf kipi yok (`#tabakFoto` basılmaz) */
    const foto = $('tabakFoto');
    $('tabakAramaAlani').hidden = Boolean(foto) && k === 'foto'; if (foto) foto.hidden = k !== 'foto';
    bolmeIsaretle();
  }
  const bolmeSec = (id) => { seciliBolme = seciliBolme === id ? null : id; if (seciliBolme) kip = 'besin'; kipSec(kip); };

  function hazirCiz() {
    $('hazirTabaklar').innerHTML = HAZIR.map((t, i) => '<button class="cip' + (i === hazirNo ? ' aktif' : '') + '" type="button" data-hazir="' + i + '" aria-pressed="' + (i === hazirNo) + '">' + kac(M.T(t.ad)) + '</button>').join('');
  }
  /* Tabak taslağı tarayıcıda kalır: sayfa yenilenince hazır tabağa dönmez (misafir deposu, 24 saat) */
  const taslakYaz = () => DD.misafir.taslak('tabak', { kalemler, hazirNo });
  const yenile = () => { kalemCiz(); ozetCiz(); hazirCiz(); muadilCiz(); taslakYaz(); };

  function ekle(b, miktar, birim) {
    const o = olcusu(b), bir = birim || o.birim, var_ = kalemler.find((k) => k.slug === b.slug), pg = M.porsiyonGram(b);
    if (var_ && yemekBilgi(b)) { DD.toast(M.T(':ad zaten tabağında, porsiyonunu satırdan değiştir', { ad: b.ad })); return; }
    hazirNo = -1;
    const ilk = miktar || (bir === 'g' && pg ? pg : o.ilk);
    if (var_ && var_.birim === bir) var_.miktar += ilk;
    else kalemler.push({ slug: b.slug, miktar: yemekBilgi(b) ? yakinPorsiyon(ilk) : ilk, birim: bir });
    yenile();
    DD.toast(M.T(':ad tabağına eklendi', { ad: M.kisaAd(b) }));
  }

  document.addEventListener('click', (e) => {
    const hz = e.target.closest('[data-hazir]');
    if (hz) { yukle(+hz.dataset.hazir); yenile(); return; }
    const ps = e.target.closest('[data-porsiyon]');
    if (ps) {
      const i = ps.closest('[data-sira]').dataset.sira, c = ps.dataset.porsiyon;
      kalemler[+i].miktar = +c; hazirNo = -1; yenile();
      document.querySelector('[data-sira="' + i + '"] [data-porsiyon="' + c + '"]').focus();
      return;
    }
    const ga = e.target.closest('[data-gram-ac]');
    if (ga) {
      const k = kalemler[+ga.closest('[data-sira]').dataset.sira];
      k.gram = !k.gram; if (!k.gram && yemekBilgi(M.besin(k.slug))) k.miktar = yakinPorsiyon(k.miktar);
      yenile(); return;
    }
    if (e.target.closest('#yanEkle')) { seciliBolme = null; kipSec('besin'); $('tabakArama').focus(); return; }
    const oe = e.target.closest('[data-oner-ekle]');
    if (oe) { const [slug, gram] = ONERI[oe.dataset.onerEkle]; ekle(M.besin(slug), gram, 'g'); return; }
    const tk = e.target.closest('[data-takas]');
    if (tk) {
      const k = kalemler[+tk.dataset.takas], eski = M.kisaAd(M.besin(k.slug)), yeni = tk.dataset.takasHedef;
      const ayni = kalemler.find((x) => x.slug === yeni && x.birim === k.birim);
      if (ayni) { ayni.miktar += k.miktar; kalemler.splice(kalemler.indexOf(k), 1); } else k.slug = yeni;
      hazirNo = -1; yenile();
      DD.toast(eski + ' yerine ' + M.kisaAd(M.besin(yeni)) + ' geldi'); return;
    }
    const ma = e.target.closest('[data-muadil-ac]');
    if (ma) { muadilAc(M.besin(kalemler[+ma.dataset.muadilAc].slug), ma.dataset.temel); return; }
    const sil = e.target.closest('[data-sil]');
    if (sil) { const b = M.besin(kalemler[+sil.dataset.sil].slug); kalemler.splice(+sil.dataset.sil, 1); hazirNo = -1; yenile(); DD.toast(M.T(':ad tabaktan çıkarıldı', { ad: M.kisaAd(b) })); return; }
    if (e.target.closest('#tabakTemizle')) { kalemler = []; hazirNo = -1; yenile(); return; }
    const bs = e.target.closest('[data-bolme-sec]');
    if (bs) { bolmeSec(bs.dataset.bolmeSec); return; }
    if (e.target.closest('#bolmeSuzgec')) { seciliBolme = null; bolmeIsaretle(); return; }
    const on = e.target.closest('[data-oner]');
    if (on) { seciliBolme = on.dataset.oner; kipSec('besin'); $('tabakArama').focus(); return; }
    const fa = e.target.closest('[data-foto-ara]');
    if (fa) { seciliBolme = null; kipSec('besin'); arama.value = fa.dataset.fotoAra; arama.focus(); arama.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const kp = e.target.closest('#eklemeKipi [data-deger]');
    if (kp) { kipSec(kp.dataset.deger); if (kip !== 'foto') $('tabakArama').focus(); }
  });
  document.addEventListener('keydown', (e) => {
    const bs = e.target.closest && e.target.closest('[data-bolme-sec]');
    if (bs && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); bolmeSec(bs.dataset.bolmeSec); }
  });
  $('tabakKalemler').addEventListener('input', (e) => {
    const satir = e.target.closest('[data-sira]');
    if (!satir || e.target.tagName !== 'INPUT') return;
    const i = +satir.dataset.sira, v = parseFloat(e.target.value);
    if (!(v > 0)) return;
    const k = kalemler[i], b = M.besin(k.slug), y = yemekBilgi(b), pg = olcuGram(b);
    k.miktar = y ? v / y.gram : !k.gram && pg ? v * pg : v; hazirNo = -1;
    satir.querySelector('[data-kalem-alt]').textContent = altMetin(b, k, BOLME[bolmesi(b)]);
    ozetCiz(); hazirCiz();
  });
  const arama = $('tabakArama');
  M.oneri(arama, { kaynak: () => (kip === 'yemek' ? yemekler() : besinKaynak()), suz: (b) => !seciliBolme || bolmesi(b) === seciliBolme, bosMetin: () => (kip === 'yemek' ? M.T('Bu adla yemek yok, Tek besin sekmesinden ekleyebilirsin') : M.T('Bu adla kayıtlı besin yok')), secildi(b) { arama.value = ''; ekle(b); } });


  /* ── Muadil bulucu: temel seçilir, temelde eşit, ötekilerde nötr fark ─────── */
  const KEPCE = 0.75; /* 1 kepçe = 3/4 tarif porsiyonu */
  const muadil = { b: M.besin('tam-bugday-ekmegi') || M.besin((T.hizli || [])[0]) || null, adet: 1, temel: 'karb' };
  const TEMEL = {
    karb: { ad: M.T('karbonhidrat'), birim: 'g', esik: 5, baslik: M.T('Bu besinin karbonhidratı çok az'), metin: M.T('Bir tahıl, baklagil ya da meyve seç, ya da kalori temeline geç.') },
    kcal: { ad: M.T('kalori'), birim: 'kcal', esik: 10, baslik: M.T('Bu besinin kalorisi çok az'), metin: M.T('Bir ana öğün besini seç.') },
    protein: { ad: M.T('protein'), birim: 'g', esik: 3, baslik: M.T('Bu besinin proteini çok az'), metin: M.T('Et, balık, yumurta, baklagil ya da süt ürünü seç, ya da karbonhidrat temeline geç.') },
  };
  /* 8-saha-b B3: muadil kartının değer adları sayfanın dilinde (EN/DE/ES/RU'da "Karb", "Kalori" Türkçe kalıyordu). */
  const DEGER = [['karb', M.T('Karb'), 'g'], ['kcal', M.T('Kalori'), 'kcal'], ['protein', M.T('Protein'), 'g']];
  const HIZLI = T.hizli || [];
  const porsiyonAdi = (b) => (M.tarifMi(b) ? M.T('porsiyon') : b.porsiyon && M.porsiyonGram(b) ? b.porsiyon.ad.replace(/^1\s+/, '') : '100 g');
  const kaynakGram = () => (M.porsiyonGram(muadil.b) || 100) * muadil.adet;
  const tarifMi = M.tarifMi;
  const kaynakDeger = (a) => (tarifMi(muadil.b) ? M.miktarDeger(muadil.b, a, muadil.adet, 'porsiyon') : M.miktarDeger(muadil.b, a, kaynakGram(), 'g'));
  function ozelMuadil(kat) {
    return [
      { slug: 'bulgur-pismis', etiket: M.T(':sayi yemek kaşığı bulgur pilavı', { sayi: M.sayi(3 * kat) }), alt: M.T('yaklaşık :sayi g', { sayi: M.sayi(75 * kat, 0) }), miktar: 75 * kat, birim: 'g' },
      { slug: 'patates-haslanmis', etiket: M.T(':sayi küçük haşlanmış patates', { sayi: M.sayi(kat) }), alt: M.sayi(90 * kat, 0) + ' g', miktar: 90 * kat, birim: 'g' },
      /* Canlı: mercimek çorbası besin kütüphanesinde değil, tabak yemeği (`tarif-mercimek-corbasi`) */
      { slug: M.besin('mercimek-corbasi') ? 'mercimek-corbasi' : 'tarif-mercimek-corbasi', etiket: M.T(':sayi kepçe mercimek çorbası', { sayi: M.sayi(kat) }), alt: M.T('yaklaşık ¾ porsiyon'), miktar: KEPCE * kat, birim: 'porsiyon' },
    ].filter((m) => M.besin(m.slug) && !KISITLI.has(m.slug));
  }
  /* Aday havuzu temele göre: besin 100 g, tarif porsiyon değeriyle değerlendirilir */
  const TATLI = [M.T('Meyve Tarifleri'), M.T('Tatlı'), M.T('İçecek'), M.T('Dondurma ve Soğuk Tatlılar')];
  const birimDeger = (b, a) => M.deger(b, a, tarifMi(b) ? 'porsiyon' : '100');
  /* Canlı (Görev 61 E5): üyenin tercih kısıtına (beslenme tarzı, alerjen) değen kayıt muadil adayı olmaz; liste sunucudan (T.kisit), misafirde boş */
  const KISITLI = new Set(T.kisit || []);
  const adayMi = (b) => {
    if (b.slug === muadil.b.slug || KISITLI.has(b.slug) || birimDeger(b, 'kcal') == null || b.tabak_grubu === 'diger') return false;
    const t = tarifMi(b), karb = birimDeger(b, 'karb'), kcal = birimDeger(b, 'kcal'), meyveKaynak = muadil.b.tabak_grubu === 'meyve';
    /* Tatlı ve meyve, ana öğün besinine muadil gösterilmez */
    if (t && TATLI.includes(b.tarif_turu) && !meyveKaynak) return false;
    if (b.tabak_grubu === 'meyve' && !meyveKaynak) return false;
    if (muadil.temel === 'karb') return t ? karb >= 15 && (karb * 4) / kcal >= 0.4 : (b.tabak_grubu === 'karb' || b.kategori_kodu === 'baklagil' || meyveKaynak) && karb >= 10;
    if (muadil.temel === 'protein') return birimDeger(b, 'protein') >= 10;
    return bolmesi(b) === bolmesi(muadil.b);
  };
  function adayHesap(b, hedef, ikincil, kaynakIkincil) {
    const v = birimDeger(b, muadil.temel);
    if (!v) return null;
    const t = tarifMi(b), miktar = t ? M.yuvarla(hedef / v, 0.25) : M.yuvarla((hedef / v) * 100, 5), birim = t ? 'porsiyon' : 'g';
    if (t ? miktar < 0.5 || miktar > 2 : miktar < 5 || miktar > 400) return null;
    if (t && Math.abs(v * miktar - hedef) / hedef > 0.2) return null;
    const fark = Math.abs((M.miktarDeger(b, ikincil, miktar, birim) || 0) - kaynakIkincil);
    return { b, miktar, birim, puan: fark - (M.miktarDeger(b, 'lif', miktar, birim) || 0) * 4 };
  }
  /* Muadilin tabağa yazılacak hali: tabaktaki miktar kaynak miktarından farklıysa eşdeğer aynı oranda ölçeklenir */
  function degisimKalemi(m, k) {
    const oran = tarifMi(muadil.b) ? k.miktar / muadil.adet : k.miktar / kaynakGram();
    const miktar = m.birim === 'g' ? Math.max(5, M.yuvarla(m.miktar * oran, 5)) : Math.max(0.5, M.yuvarla(m.miktar * oran, 0.25));
    return { slug: m.slug, miktar, birim: m.birim };
  }
  /* Kaynak tabaktaysa muadil, değişimin skoru düşürmediği sürece önerilir */
  const skoruKorur = (m) => { const k = tabaktaki(); return !k || hesap(kalemler.map((x) => (x === k ? degisimKalemi(m, k) : x))).skor >= hesap().skor; };
  /* Ekleme de aynı kuralla: ekle() yemeği en yakın porsiyona yuvarlar */
  const eklemeKorur = (m) => hesap(kalemler.concat({ slug: m.slug, miktar: yemekBilgi(M.besin(m.slug)) ? yakinPorsiyon(m.miktar) : m.miktar, birim: m.birim })).skor >= hesap().skor;
  /* İki besin + uygunsa bir tarif: hazır yemek de seçenek olsun */
  function hesapliMuadil(hedef) {
    const ikincil = muadil.temel === 'kcal' ? 'protein' : 'kcal', kaynakIkincil = kaynakDeger(ikincil) || 0;
    const aday = M.tumKayitlar().filter(adayMi).map((b) => adayHesap(b, hedef, ikincil, kaynakIkincil)).filter(Boolean).filter((a) => skoruKorur({ slug: a.b.slug, miktar: a.miktar, birim: a.birim })).sort((x, y) => x.puan - y.puan);
    const tarif = aday.find((a) => tarifMi(a.b)), besinler = aday.filter((a) => !tarifMi(a.b));
    const secilen = [], tur = new Set(), kota = tarif ? 2 : 3;
    for (const a of besinler) { if (secilen.length === kota) break; if (tur.has(a.b.kategori_kodu)) continue; tur.add(a.b.kategori_kodu); secilen.push(a); }
    for (const a of besinler) { if (secilen.length === kota) break; if (!secilen.includes(a)) secilen.push(a); }
    if (tarif) secilen.push(tarif);
    return secilen.map((a) => {
      const ad = M.kisaAd(a.b).toLocaleLowerCase(M.yerel()), pg = M.porsiyonGram(a.b);
      if (a.birim === 'porsiyon') return { slug: a.b.slug, etiket: M.T(':sayi porsiyon :ad', { sayi: M.kesir(a.miktar), ad }), alt: M.T('Tarif'), tarif: true, miktar: a.miktar, birim: a.birim };
      return { slug: a.b.slug, etiket: M.sayi(a.miktar, 0) + ' g ' + ad, alt: pg ? M.T('yaklaşık :sayi :birim', { sayi: M.sayi(a.miktar / pg, 1), birim: porsiyonAdi(a.b) }) : '', miktar: a.miktar, birim: a.birim };
    });
  }
  /* Fark hapı nötr: yön iyi ya da kötü diye boyanmaz */
  function farkHapi(alan, v, k, birim) {
    if (v == null || k == null) return '';
    const fark = v - k, yakinlik = k ? Math.abs(fark) / k : 1;
    if (alan === muadil.temel) return '<span class="rozet olumlu">' + (yakinlik <= 0.05 ? M.T('eşit') : M.T('yakın')) + '</span>';
    if (Math.abs(fark) < (birim === 'kcal' ? 5 : 1)) return '<span class="rozet pasif">' + kac(M.T('aynı')) + '</span>';
    return '<span class="rozet pasif"><i class="fa-solid ' + (fark > 0 ? 'fa-arrow-up' : 'fa-arrow-down') + '" aria-hidden="true"></i> ' + M.sayi(Math.abs(fark), 0) + ' ' + birim + '<span class="yalniz-okuyucu"> ' + (fark > 0 ? M.T('daha fazla') : M.T('daha az')) + '</span></span>';
  }
  const tabaktaki = () => (muadil.b ? kalemler.find((k) => k.slug === muadil.b.slug) : null);
  /* Canlı: ozelMuadil'in ölçüleri 1 dilim (25 g) tam buğday ekmeğine göre yazıldı; canlı besinin porsiyonu başka gramdaysa
     (yerel kopyada 100 g) sabit liste kaynağın karbonhidratını tutmaz, hesaplı muadil kullanılır */
  const muadilListesi = (hedef) => (muadil.b.slug === 'tam-bugday-ekmegi' && muadil.temel === 'karb' && M.porsiyonGram(muadil.b) === 25 ? ozelMuadil(muadil.adet).filter(skoruKorur) : hesapliMuadil(hedef));
  /* Bulucu açılmadan sorulur: kaynak ve temel geçici yazılır, kullanıcının bulucu durumu geri gelir */
  function muadilVar(b, temel) {
    const eski = { ...muadil };
    Object.assign(muadil, { b, adet: 1, temel });
    const hedef = kaynakDeger(temel), var_ = hedef != null && hedef >= TEMEL[temel].esik && muadilListesi(hedef).length > 0;
    Object.assign(muadil, eski);
    return var_;
  }
  function muadilCiz() {
    const b = muadil.b, tm = TEMEL[muadil.temel];
    if (document.activeElement !== $('muadilArama')) $('muadilArama').value = b ? b.ad : '';
    $('muadilBirim').textContent = b ? '× ' + porsiyonAdi(b) + (M.porsiyonGram(b) ? ' (' + M.porsiyonGram(b) + ' g)' : '') : '';
    document.querySelectorAll('#muadilHizli .cip').forEach((c) => c.classList.toggle('aktif', Boolean(b) && c.dataset.slug === b.slug));
    $('muadilNot').textContent = M.T('Eşdeğerler :ad miktarına göre hesaplanır. Fark okları artı ya da eksi değer yargısı taşımaz.', { ad: tm.ad });
    const oz = $('muadilOzet'), son = $('muadilSonuc');
    if (!b) { oz.innerHTML = ''; son.innerHTML = ''; return; }
    const kay = { karb: kaynakDeger('karb'), kcal: kaynakDeger('kcal'), protein: kaynakDeger('protein') };
    /* Canlı: porsiyon kaydı olmayan besinde referans gramla yazılır ("100 g tam buğday ekmeği"; prototipte "1 100 g …" çıkıyordu) */
    const referans = tarifMi(b) || M.porsiyonGram(b) ? M.sayi(muadil.adet) + ' ' + porsiyonAdi(b) : M.sayi(kaynakGram(), 0) + ' g';
    oz.innerHTML = '<div class="muadil-ad"><span class="ust-etiket">' + kac(M.T('Referans')) + '</span><b>' + kac(referans) + ' ' + kac(M.kisaAd(b).toLocaleLowerCase(M.yerel())) + '</b>' + (M.porsiyonGram(b) ? '<span>' + M.sayi(kaynakGram(), 0) + ' g</span>' : '') + '</div><div class="deger-satir temel-secici" role="group" aria-label="' + kac(M.T('Eşitleme temeli: değere dokun')) + '">'
      + DEGER.map(([a, ad, br]) => '<button type="button" data-temel-sec="' + a + '" class="' + (a === muadil.temel ? 'temel' : '') + '" aria-pressed="' + (a === muadil.temel) + '"><span>' + ad + '</span><b>' + M.goster(kay[a], br, 0) + '</b></button>').join('') + '</div>';
    const hedef = kay[muadil.temel];
    if (hedef == null || hedef < tm.esik) {
      son.innerHTML = '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-scale-unbalanced" aria-hidden="true"></i></span><h3>' + tm.baslik + '</h3><p>' + tm.metin + '</p>' + (M.besin('tam-bugday-ekmegi') ? '<button class="dugme birincil" type="button" data-muadil-sec="tam-bugday-ekmegi">' + kac(M.T('Tam buğday ekmeğiyle dene')) + '</button>' : '') + '</div>';
      son._liste = []; return;
    }
    const l = muadilListesi(hedef), varMi = tabaktaki();
    if (!l.length) {
      son.innerHTML = '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-scale-balanced" aria-hidden="true"></i></span><h3>' + (varMi ? M.T('Skorunu düşürmeyen muadil yok') : M.T('Uygun muadil bulunamadı')) + '</h3><p>' + (varMi ? M.T('Eşdeğerlerin hepsi tabağının dengesini bozuyor. Temeli değiştirebilir ya da eksik bölmeyi tamamlayabilirsin.') : M.T('Temeli ya da miktarı değiştirip yeniden dene.')) + '</p></div>';
      son._liste = []; return;
    }
    const eklenir = l.map(eklemeKorur);
    if (eklenir.includes(false)) $('muadilNot').textContent += ' ' + M.T('Tabağa eklenince skoru düşürecek seçeneklerde ekleme düğmesi çıkmaz.');
    son.innerHTML = '<div class="kart-izgara c3">' + l.map((m, i) => {
      const x = M.besin(m.slug);
      return '<div class="kart dolgulu muadil-kart"><h3 class="kart-baslik">' + kac(m.etiket) + '</h3><p class="kart-metin">' + kac(m.alt) + '</p><dl class="deger-tablo">'
        + DEGER.map(([a, ad, br]) => { const v = M.miktarDeger(x, a, m.miktar, m.birim); return '<div' + (a === muadil.temel ? ' class="temel"' : '') + '><dt>' + ad + '</dt><dd>' + M.goster(v, br, 0) + '</dd>' + farkHapi(a, v, kay[a], br) + '</div>'; }).join('')
        + '</dl>' + (varMi || eklenir[i] ? '<div class="eylem-satiri">' + (varMi ? '<button class="dugme birincil kucuk" type="button" data-muadil-degistir="' + i + '"><i class="fa-solid fa-right-left" aria-hidden="true"></i> ' + kac(M.T('Tabağımda değiştir')) + '</button>' : '')
        + (eklenir[i] ? '<button class="dugme hayalet kucuk" type="button" data-muadil-ekle="' + i + '"><i class="fa-solid fa-plus" aria-hidden="true"></i> ' + kac(M.T('Tabağa ekle')) + '</button>' : '') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    son._liste = l;
  }
  $('muadilHizli').innerHTML = HIZLI.map((s) => { const b = M.besin(s); return b ? '<button class="cip" type="button" data-slug="' + s + '">' + kac(M.kisaAd(b)) + '</button>' : ''; }).join('');
  const muadilSec = (b) => { muadil.b = b; muadil.adet = 1; $('muadilAdet').value = 1; muadilCiz(); };
  const muadilAc = (b, temel) => {
    muadil.temel = temel;
    muadilSec(b); $('muadil').scrollIntoView({ block: 'start' });
  };
  M.oneri($('muadilArama'), { kaynak: M.tumKayitlar, secildi(b) { $('muadilArama').blur(); muadilSec(b); } });
  $('muadilArama').addEventListener('blur', () => setTimeout(() => { if (muadil.b) $('muadilArama').value = muadil.b.ad; }, 140));
  $('muadilHizli').addEventListener('click', (e) => { const c = e.target.closest('[data-slug]'); if (c) muadilSec(M.besin(c.dataset.slug)); });
  $('muadilAdet').addEventListener('input', (e) => { const v = parseFloat(e.target.value); if (v > 0) { muadil.adet = v; muadilCiz(); } });
  $('muadil').addEventListener('click', (e) => {
    const ts = e.target.closest('[data-temel-sec]');
    if (ts) { muadil.temel = ts.dataset.temelSec; muadilCiz(); $('muadilOzet').querySelector('[data-temel-sec="' + muadil.temel + '"]').focus(); return; }
    const s = e.target.closest('[data-muadil-sec]');
    if (s) { const yeni = M.besin(s.dataset.muadilSec); muadil.temel = 'karb'; muadilSec(yeni); return; }
    const liste = $('muadilSonuc')._liste;
    const a = e.target.closest('[data-muadil-ekle]');
    if (a) { const m = liste[+a.dataset.muadilEkle]; ekle(M.besin(m.slug), m.miktar, m.birim); return; }
    const d = e.target.closest('[data-muadil-degistir]');
    if (d) {
      const m = liste[+d.dataset.muadilDegistir], k = tabaktaki(), x = M.besin(m.slug), eski = M.kisaAd(muadil.b);
      kalemler[kalemler.indexOf(k)] = degisimKalemi(m, k);
      hazirNo = -1; yenile();
      DD.toast(eski + ' yerine ' + M.kisaAd(x) + ' geldi');
    }
  });

  /* Besin Karşılaştır'dan gelen besin: aynı bölmedeki ilk kalemin yerine geçer */
  function disaridan() {
    const b = M.besin(new URLSearchParams(location.search).get('besin'));
    if (!b) return;
    const o = olcusu(b), i = kalemler.findIndex((k) => bolmesi(M.besin(k.slug)) === bolmesi(b));
    const kalem = { slug: b.slug, miktar: o.ilk, birim: o.birim };
    if (i >= 0) kalemler[i] = kalem; else kalemler.push(kalem);
    hazirNo = -1; muadil.b = b;
    DD.toast(M.T(':ad tabağına eklendi', { ad: M.kisaAd(b) }));
  }
  /* Bant sayıları aramanın kapsamıdır: aramanın okuduğu listelerden sayılır */
  document.querySelector('[data-arama-sayi="yemek"]').textContent = M.sayi(yemekler().length, 0);
  document.querySelector('[data-arama-sayi="besin"]').textContent = M.sayi(besinKaynak().length, 0);
  /* Öğüne ekle (Web Kullanıcı Akışı: Akıllı Tabak). Üyede bugünkü günlüğe yazar; misafirde tabak depoda tutulur ve kayıt penceresi açılır.
     Canlı: üyede kayıt ucu (`uye_tabak_kayitlari`; skor ve değerler sunucuda yeniden hesaplanır, gövde ham tabak durumu), misafirde
     misafir deposu aynı gövdeyle (F3d aktarımı bu gövdeyi aynı uca gönderecek) ve giriş daveti. */
  const OGUN_AD = T.ogunler ? Object.fromEntries(Object.entries(T.ogunler).map(([k, v]) => [k, M.T(v)])) : { kahvalti: M.T('Kahvaltı'), ara1: M.T('Ara Öğün'), ogle: M.T('Öğle Yemeği'), ara2: M.T('İkindi'), aksam: M.T('Akşam Yemeği') };
  const ADRES = VERI.adresler || {};
  const anahtarUret = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));
  function kayitKalemleri() {
    return kalemler.map((k) => { const b = M.besin(k.slug), tarif = M.tarifMi(b); return { tur: tarif ? 'yemek' : 'besin', slug: tarif ? k.slug.slice(6) : k.slug, miktar: k.miktar, birim: k.birim }; });
  }
  function kayitDurum(ogun) {
    const d = $('tabakKayitDurum');
    d.hidden = false;
    d.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>' + kac(M.T('Tabağın :ogun öğününe eklendi', { ogun: OGUN_AD[ogun] })) + ' · <a href="' + kac(ADRES.gunluk || (DD.kok + 'hesabim/gunluk-takibim')) + '">' + kac(M.T('Günlük takibimde gör')) + '</a></span>';
  }
  const sorgu = new URLSearchParams(location.search);
  if (OGUN_AD[sorgu.get('ogun')]) $('tabakOgun').value = sorgu.get('ogun');
  /* Aynı tabak çift tıklamada iki kez yazılmasın: tabak değişene kadar anahtar aynı kalır (sunucu aynı anahtarı ilk kayda döndürür) */
  let gonderilen = null, gonderiliyor = false;
  $('tabakKaydet').addEventListener('click', () => {
    if (!kalemler.length) { DD.toast(M.T('Önce tabağına bir yemek ekle.'), 'uyari'); return; }
    const ogun = $('tabakOgun').value, l = kayitKalemleri(), h = hesap();
    const imza = JSON.stringify([ogun, l]);
    if (!gonderilen || gonderilen.imza !== imza) gonderilen = { imza, anahtar: anahtarUret() };
    const govde = { ogun, kalemler: l, anahtar: gonderilen.anahtar };
    if (DD.oturum.acik()) {
      if (gonderiliyor) return;
      gonderiliyor = true;
      const dugme = $('tabakKaydet'); dugme.disabled = true;
      fetch(ADRES.kayit, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf(), 'X-Requested-With': 'XMLHttpRequest' }, body: JSON.stringify(govde) })
        .then((r) => r.json().catch(() => ({})).then((j) => ({ ok: r.ok, durum: r.status, j })))
        .then(({ ok, durum, j }) => {
          if (!ok) {
            const ilk = j && j.errors ? Object.values(j.errors)[0] : null;
            /* Canlı: kayıt yalnız üye rolünde (AkilliTabakBayragi); diyetisyen/yönetici hesabı 403'ün iletisini görür */
            DD.toast(durum === 419 ? M.T('Oturumun yenilendi, sayfayı yenileyip tekrar dene.') : (ilk && ilk[0]) || (durum === 403 && j && j.message) || M.T('Tabağın kaydedilemedi, tekrar dene.'), 'hata');
            return;
          }
          /* Günlük Takibim'in "Yeni öğün ekle" penceresinden gelindiyse oraya dönülür */
          const donus = DD.davet.guvenliYol(sorgu.get('donus') || '');
          if (donus) { location.href = DD.kok + donus + (donus.includes('?') ? '&' : '?') + 'tabak=1'; return; }
          kayitDurum(j.ogun || ogun);
          DD.toast(j.mesaj || M.T('Tabağın :ogun öğününe eklendi.', { ogun: OGUN_AD[ogun] }));
        }, () => DD.toast(M.T('Bağlantı kurulamadı, tekrar dene.'), 'hata'))
        .finally(() => { gonderiliyor = false; dugme.disabled = false; });
      return;
    }
    DD.misafir.ekle('tabak', Object.assign({ skor: h.skor, gun: DD.bugun }, govde), 'tabak-' + ogun);
    DD.davet.ac({ baslik: M.T('Bu tabağı bugünkü öğünlerime ekle'), metin: M.T('Tabağın (:skor / 100) bu tarayıcıda tutuluyor. Kaydolunca bugünkü :ogun öğününe eklenir ve takibe başlarsın.', { skor: h.skor, ogun: OGUN_AD[ogun] }), giris: ADRES.giris });
  });

  /* ── Fotoğrafla ekle (Görev 52) ─────────────────────────────────────────────────────────────────────────────────────
     Prototipte (DD.ogunFoto.gomulu, "Örnek akış") fotoğraf yalnız tabağın kaydıydı, tanıma yoktu. Canlı: akış ve metinler aynı; "Kaydet"
     fotoğrafı Ne Yedim? tanımasına gönderir (ADRES.fotograf; mobil `yz/tabak` ile aynı servis ve kota), tanınan yemekler porsiyonlarıyla
     tabağa düşer, bölmeler ve puan güncellenir, kullanıcı satırdan düzeltir; fotoğraf bu tarayıcıda tabağa bağlanır (sunucuda saklanmaz).
     Gönderilen TEK görsel kullanıcının seçtiği dosyanın küçültülmüş kopyasıdır: örnek ya da yer tutucu görsel yoktur (AkilliTabakFotoTest). */
  let fotoSonuc = null, fotoEklenen = [];
  const fotoGiris = () => DD.davet.ac({ baslik: M.T('Fotoğrafla tabağını kur'), metin: M.T('Fotoğrafındaki yemekleri tabağına eklemek için giriş yap.'), giris: ADRES.giris });
  function fotoUygula(j) {
    /* Hazır tabak ya da önceki fotoğrafın eklediği kalemler yeni fotoğrafa yer açar; kullanıcının kendi eklediği kalem kalır */
    if (hazirNo >= 0) kalemler = [];
    kalemler = kalemler.filter((k) => !fotoEklenen.includes(k));
    fotoEklenen = [];
    const eklenen = [], bulunamayan = (j.bulunamayan || []).map((x) => x.ad);
    (j.kalemler || []).forEach((x) => {
      const slug = x.tur === 'yemek' ? 'tarif-' + x.slug : x.slug, b = M.besin(slug);
      if (!b) { bulunamayan.push(x.ad); return; }
      const var_ = kalemler.find((k) => k.slug === slug && k.birim === x.birim);
      if (var_ && x.birim === 'g') var_.miktar += x.miktar;
      else if (!var_) { const k = { slug, miktar: x.miktar, birim: x.birim }; kalemler.push(k); fotoEklenen.push(k); }
      eklenen.push({ ad: b.ad, dusuk: Boolean(x.dusuk_guven), tahmini: Boolean(x.tahmini), kontrol: Boolean(x.miktar_kontrol), uyari: x.uyari && x.uyari.metin ? x.uyari.metin : null });
    });
    hazirNo = -1;
    /* Canlı (Görev 61 E6): üyenin alerjeni ya da beslenme tarzıyla çakışan kalemin uyarısı (metin sunucudan, sayfa dilinde); kalem silinmez */
    const tabakta = new Set(eklenen.map((x) => x.ad));
    fotoSonuc = { eklenen, bulunamayan, not: j.not || null, uyarilar: (j.uyarilar || []).filter((u) => u && u.metin && bulunamayan.includes(u.ad) && !tabakta.has(u.ad)) };
    yenile();
  }
  function fotoTani(taslak) {
    if (!DD.oturum.acik()) { fotoGiris(); return Promise.resolve(false); }
    /* Aynı fotoğraf iki kez tanınmasın: fotoğraf değişene kadar anahtar aynı (sunucu aynı anahtara ilk sonucu döndürür) */
    taslak.anahtar = taslak.anahtar || anahtarUret();
    return DD.ogunFoto.kucult(taslak.dosya, 1568, true).then((yuklenecek) => {
      const fd = new FormData();
      fd.append('gorsel', yuklenecek, 'tabak-fotografi');
      fd.append('ogun', $('tabakOgun').value);
      return fetch(ADRES.fotograf, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf(), 'X-Requested-With': 'XMLHttpRequest', 'Idempotency-Key': taslak.anahtar }, body: fd })
        .then((r) => r.json().catch(() => ({})).then((j) => ({ ok: r.ok, durum: r.status, j })), () => ({ ok: false, durum: 0, j: {} }));
    }, () => ({ ok: false, durum: -1, j: {} })).then(({ ok, durum, j }) => {
      /* Canlı (23-yzhak): ücretsiz üyenin kalan hak şeridi sunucunun güncel metniyle (başarıda ve hak bitince); Pro'da şerit yok */
      const hakSeridi = $('tabakFoto').querySelector('[data-foto-hak]');
      if (hakSeridi && j && typeof j.ne_yedim_metni === 'string') hakSeridi.querySelector('span').textContent = j.ne_yedim_metni;
      if (ok) { fotoUygula(j); return true; }
      if (durum === 401) { fotoGiris(); return false; }
      /* B-071: yapay zekâ ile analiz izni yoksa okunur ileti + izin sayfası (verilince bu sayfaya döner) */
      if (durum === 403 && j && j.kod === 'riza_gerekli') { DD.toast(j.mesaj || M.T('Önce izin vermelisin.'), 'hata'); if (j.riza_adresi) setTimeout(() => { location.href = j.riza_adresi; }, 1800); return false; }
      const ilk = j && j.errors ? Object.values(j.errors)[0] : null;
      DD.toast(durum === 0 ? M.T('Bağlantı kurulamadı, tekrar dene.') : durum === -1 ? M.T('Bu fotoğraf açılamadı. JPG ya da PNG dene.')
        : durum === 419 ? M.T('Oturumun yenilendi, sayfayı yenileyip tekrar dene.')
          /* Canlı (23-yzhak): aylık hak / Pro günlük tavanı (429 + `kod`) sunucunun iletisiyle (aylık metin, sayfa dilinde); kodsuz 429 dakika sınırıdır */
          : durum === 429 ? ((j && j.kod && j.mesaj) || M.T('Şimdilik fotoğraf hakkın doldu. Biraz sonra yeniden dene ya da yemeğini aramadan ekle.'))
            : (ilk && ilk[0]) || (j && j.mesaj) || M.T('Fotoğraf okunamadı, tekrar dene.'), 'hata');
      return false;
    });
  }
  const fotoSonucu = () => {
    if (!fotoSonuc) return '';
    const s = fotoSonuc, ik = (i) => '<i class="fa-solid ' + i + '" aria-hidden="true"></i>';
    let h = '<div class="yigin sik foto-sonuc" data-foto-sonuc>';
    h += s.eklenen.length
      ? '<p class="alan-yardim tamam">' + ik('fa-circle-check') + ' <span>' + kac(M.T(':sayi yemek tabağına eklendi. Porsiyonları satırdan düzeltebilirsin.', { sayi: s.eklenen.length })) + '</span></p><ul class="isaretli-liste">'
        + s.eklenen.map((x) => '<li>' + ik('fa-plus') + '<span>' + kac(x.ad) + (x.dusuk ? ' <span class="rozet bekleme">' + kac(M.T('Emin değiliz, kontrol et')) + '</span>' : '')
          + (x.kontrol && !x.dusuk ? ' <span class="rozet bekleme">' + kac(M.T('Miktarı kontrol et')) + '</span>' : '')
          + (x.tahmini ? ' <span class="rozet bekleme" title="' + kac(M.T('Diyetisyen onayı bekliyor')) + '">' + kac(M.T('Tahmini')) + '</span>' : '')
          + (x.uyari ? ' <span class="rozet durdu" data-foto-uyari>' + ik('fa-triangle-exclamation') + ' ' + kac(x.uyari) + '</span>' : '') + '</span></li>').join('') + '</ul>'
      : '<p class="alan-yardim">' + ik('fa-circle-info') + ' <span>' + kac(M.T('Fotoğrafta tabağa eklenecek yemek bulamadık. Başka bir fotoğraf dene ya da yemeğini ara.')) + '</span></p>';
    (s.uyarilar || []).forEach((u) => { h += '<p class="alan-yardim" data-foto-uyari>' + ik('fa-triangle-exclamation') + ' <span><b>' + kac(u.ad) + '</b> · ' + kac(u.metin) + '</span></p>'; });
    if (s.bulunamayan.length) h += '<p class="alan-yardim">' + ik('fa-magnifying-glass') + ' <span>' + kac(M.T('Katalogda bulamadık, adıyla arayıp ekleyebilirsin:')) + '</span></p><div class="cipler">' + s.bulunamayan.map((ad) => '<button class="cip" type="button" data-foto-ara="' + kac(ad) + '">' + kac(ad) + '</button>').join('') + '</div>';
    if (s.not) h += '<p class="alan-yardim"><span>' + kac(s.not) + '</span></p>';
    return h + '</div>';
  };
  if ($('tabakFoto') && DD.ogunFoto && ADRES.fotograf) {
    DD.ogunFoto.gomulu($('tabakFoto'), {
      ogun: 'tabak', ad: M.T('Tabak'),
      kaynakNotu: {},
      kaydet: fotoTani,
      ek: fotoSonucu,
      silindi() { fotoSonuc = null; fotoEklenen = []; },
      kayitMesaj: () => (fotoSonuc && fotoSonuc.eklenen.length ? M.T('Fotoğrafın kaydedildi. Tanınan yemekler tabağına eklendi, porsiyonlarını kontrol et.') : M.T('Fotoğrafın kaydedildi.')),
      sonra: { metin: M.T('Yemek seçerek tabağı kur'), ikon: 'fa-utensils', tikla() { kipSec('yemek'); arama.focus(); } },
    });
  }
  /* ── Fotoğrafla ekle · son ─────────────────────────────────────────────────────────────────────────────────────── */

  cizimKur();
  const taslak = DD.misafir.taslak('tabak');
  if (taslak && Array.isArray(taslak.kalemler) && taslak.kalemler.every((k) => M.besin(k.slug))) { kalemler = taslak.kalemler; hazirNo = taslak.hazirNo; } else yukle(0);
  disaridan(); yenile();
})();
