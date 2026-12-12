/* V2 Plan oluşturucu (F4a panel-plan). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-b-olustur.js (+ panel-b-ortak.js
   yardımcıları). Çizim, ızgara, gün/analiz görünümü, seçici, kalem/kopya/öğün/şablon/önizleme/alışveriş/gönder pencereleri,
   sürükle-bırak prototipin aynısı. Canlıya taşınırken değişen:
   · durum demo durumundan (`PB.demo`, localStorage) değil sayfaya gömülü JSON'dan (`#planKurguVeri`, PlanKurguSunumu::veri);
   · kayıt ve gönderim JSON uçlara (`uclar.olustur` / `uclar.kaydet`; gönderimde `yayinla`, çakışmada `cakisma_onay`);
   · seçici kataloğu uçtan (`uclar.besinler`, `uclar.tarifler`: arama · kategori · kalori · diyet · mikro kaynak; sayılar sunucuda);
   · Reçetelerim uçtan (`uclar.receteler`, `uclar.recete`); şablon / önceki plan / program gövdesi uçtan;
   · danışan kuralları (hassasiyet, protokol, tahlil bulgusu, öneriler) sunucuda izin kapısından geçerek gelir (`danisan`);
   · hassasiyet eşleşmesi katalog etiketi yerine ad + malzeme taraması (sunucunun kuralı `kural`la gelir).
   · öğün yuvaları sunucudan (`ogun_duzeni`): prototipin beş yuvası + eski formun günde 8 öğününden aynı türün tekrarı
     (`ara1-2` …) ve "Ek öğün ekle"; her yuva `tur` taşır, her gün kendi öğün saatini `saatler`de tutar (kayıtta öğünler
     birleşmez, saat kaybolmaz; f4a-son kusur 1).
   · d7 P-P3: "Ek öğün ekle" yalnız beşten fazla yuvalı planda; gönderilmiş planda "Üye ekranını gör" önizleme penceresini açar.
   Taşınmayan: "Dada Gastro Kiler aktarımı" örnek akış notu, hazır Dada şablonları (kaynak yok: d7 P-P2 raporu). */
(function () {
  'use strict';
  const veriEl = document.getElementById('planKurguVeri');
  if (!veriEl) return;
  const V = JSON.parse(veriEl.textContent || '{}');
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => Array.from((k || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kucuk = (s) => String(s || '').toLocaleLowerCase('tr');
  const sayi = (n, b) => DD.bicim.sayi(n || 0, b || 0);
  const tarih = (iso) => (iso ? DD.bicim.tarih(String(iso)) : '—');
  const gunEkle = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  // Gün de saat gibi tarayıcının yerel saatiyle: `toISOString()` UTC günüdür (TR 00.00–03.00 arası kayıt dünün tarihiyle basılıyordu).
  const iki = (n) => String(n).padStart(2, '0');
  const tarihSaat = (iso) => { if (!iso) return '—'; const d = new Date(iso); return tarih(d.getFullYear() + '-' + iki(d.getMonth() + 1) + '-' + iki(d.getDate())) + ' ' + iki(d.getHours()) + '.' + iki(d.getMinutes()); };
  const ADRES = (sablon, ad, deger) => String(sablon || '').replace(ad, encodeURIComponent(deger));
  const U = V.uclar || {};
  const KAT = { besin: Object.assign({}, (V.katalog || {}).besin), tarif: Object.assign({}, (V.katalog || {}).tarif) };
  let RECETELER = V.receteler || [];
  let D = V.danisan || null;
  const KURAL = V.kural || { kisitlar: {}, kural_kisitlari: {}, adlar: {}, esik: { hedefte: 0.05, sinirda: 0.15 } };
  const istek = (adres, yontem, govde) => fetch(adres, {
    method: yontem || 'GET', credentials: 'same-origin',
    headers: Object.assign({ Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': DD.csrf() }, govde ? { 'Content-Type': 'application/json' } : {}),
    body: govde ? JSON.stringify(govde) : undefined,
  }).then((r) => r.json().catch(() => ({})).then((v) => (r.ok ? v : Promise.reject({ durum: r.status, veri: v }))));
  const hataMetni = (h) => { const v = (h && h.veri) || {}; const e = v.errors ? Object.values(v.errors).flat()[0] : null; return e || v.message || 'İşlem tamamlanamadı, yeniden dene.'; };

  /* ── panel-b-ortak.js karşılıkları ─────────────────────────────────── */
  const HEPSI = ['kahvalti', 'ara', 'ogle', 'aksam'], ANA = ['ogle', 'aksam'];
  const ogunTipi = (planOgunId) => ({ kahvalti: 'kahvalti', ara1: 'ara', ogle: 'ogle', ara2: 'ara', aksam: 'aksam' }[yuvaTuru(planOgunId)] || '');
  const TARIF_ETIKET = { kahvalti: ['kahvalti', 'brunch'], ara: ['ara-ogun', 'ikindi-ve-cay-saati', 'beslenme-cantasi'], ogle: ['ogle-yemegi'], aksam: ['aksam-yemegi'] };
  const KATEGORILER = [
    { id: 'kahvaltilik', ad: 'Kahvaltılık', ogunler: ['kahvalti'] }, { id: 'corba', ad: 'Çorba', ogunler: ANA }, { id: 'ana-yemek', ad: 'Ana yemek', ogunler: ANA },
    { id: 'salata', ad: 'Salata', ogunler: ['ara', 'ogle', 'aksam'] }, { id: 'ara-ogun', ad: 'Ara öğün', ogunler: ['ara'] }, { id: 'tatli', ad: 'Tatlı', ogunler: ['ara'] },
    { id: 'icecek', ad: 'İçecek', ogunler: ['kahvalti', 'ara'] },
  ];
  const OGUN_KATEGORI = { kahvalti: 'kahvaltilik', ara: 'ara-ogun', ogle: 'ana-yemek', aksam: 'ana-yemek' };
  const ogunKategori = (tip) => OGUN_KATEGORI[tip] || '';
  const kategoriAd = (id) => (KATEGORILER.find((k) => k.id === id) || {}).ad || '';
  const receteKategorisi = (t) => t.kategori || OGUN_KATEGORI[(t.ogunler || [])[0]] || '';
  const OGUN_TIPLERI = [{ id: 'kahvalti', ad: 'Kahvaltı' }, { id: 'ara', ad: 'Ara öğün' }, { id: 'ogle', ad: 'Öğle' }, { id: 'aksam', ad: 'Akşam' }];
  const ogunAd = (tip) => (OGUN_TIPLERI.find((o) => o.id === tip) || {}).ad || '';
  const BESIN_IKON = { Tahıllar: 'fa-wheat-awn', 'Balık & Deniz': 'fa-fish', 'Et & Tavuk': 'fa-drumstick-bite', Kuruyemiş: 'fa-seedling', 'Yağlar & Soslar': 'fa-bottle-droplet', Sebzeler: 'fa-carrot', Baklagiller: 'fa-bowl-rice', 'Süt Ürünleri & Yumurta': 'fa-cheese', Meyveler: 'fa-apple-whole', 'Tatlılar & Atıştırmalıklar': 'fa-cookie' };
  const besinIkon = (b) => BESIN_IKON[b.kategori] || 'fa-carrot';
  const hassasiyetAd = (kod) => KURAL.adlar[kod] || kod;
  const sapma = (kcal, hedef) => {
    if (!kcal || !hedef) return { durum: '', etiket: '—', oran: 0 };
    const d = (kcal - hedef) / hedef, y = Math.round(Math.abs(d) * 100);
    const durum = Math.abs(d) <= KURAL.esik.hedefte ? 'hedefte' : Math.abs(d) <= KURAL.esik.sinirda ? 'sinirda' : 'sapma';
    return { durum, oran: d, etiket: y === 0 ? '%0' : (d > 0 ? '+%' : '−%') + y };
  };
  const gunSerit = (durumlar) => '<span class="gun-serit" role="img" aria-label="Hedefteki gün ' + durumlar.filter((d) => d === 'hedefte').length + ' / ' + durumlar.length + '">' + durumlar.map((d) => '<i class="' + d + '"></i>').join('') + '</span>';
  const makroGram = (kcal, m) => ({ protein: (kcal * m.p) / 400, karb: (kcal * m.k) / 400, yag: (kcal * m.y) / 900 });
  const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const haftaGunu = (iso, i) => (new Date(gunEkle(iso, i) + 'T12:00:00').getDay() + 6) % 7;
  /* 7f-plan A4: yeni planın 1. Günü bugünden sonraki ilk Pazartesi (sunucu `PlanKurguSunumu::varsayilanBaslangic` ile aynı kural) */
  const sonrakiPazartesi = (iso) => gunEkle(iso, 7 - haftaGunu(iso, 0));
  const bosGun = (duzen) => ({ ogunler: Object.fromEntries((duzen || S.ogun_duzeni).map((o) => [o.id, []])), saatler: {} });
  const bosGunler = (n, duzen) => Array.from({ length: n || 7 }, () => bosGun(duzen));
  /* Sunucudan gelen gün: yuvalar düzene tamamlanır, günün öğün saatleri (`saatler`) korunur */
  const gunAl = (g, duzen) => ({ ogunler: Object.assign(bosGun(duzen).ogunler, kopya(g.ogunler || {})), saatler: Object.assign({}, g.saatler || {}) });
  const EN_COK_OGUN = 8;
  const yuvaTuru = (id) => ((S.ogun_duzeni.find((o) => o.id === id) || {}).tur || String(id).split('-')[0]);
  /* Günün öğün saati: o gün kayıtlı saat (null dahil), yoksa yuvanın saati */
  const ogunSaati = (g, o) => (g.saatler && Object.prototype.hasOwnProperty.call(g.saatler, o.id) ? g.saatler[o.id] : o.saat);
  /* Eksik yuvayı düzene ekler (başka plandan/şablondan/programdan gelen ek öğün); bütün günlere boş liste açılır */
  function yuvaGarantile(id, tanim) {
    if (S.ogun_duzeni.some((o) => o.id === id)) return;
    const tur = (tanim && tanim.tur) || String(id).split('-')[0], ana = S.ogun_duzeni.find((o) => o.id === tur) || {};
    const y = { id, tur, ad: (tanim && tanim.ad) || ana.ad || 'Ara öğün', saat: (tanim && tanim.saat) || ana.saat || '21:30', ikon: (tanim && tanim.ikon) || ana.ikon || 'fa-apple-whole', acik: true };
    const i = S.ogun_duzeni.findIndex((o) => (o.saat || '') > (y.saat || ''));
    S.ogun_duzeni.splice(i < 0 ? S.ogun_duzeni.length : i, 0, y);
    S.gunler.forEach((g) => { if (!g.ogunler[id]) g.ogunler[id] = []; });
  }
  const duzenBirlestir = (liste, gunler) => {
    (liste || []).forEach((o) => yuvaGarantile(o.id, o));
    (gunler || []).forEach((g) => Object.keys(g.ogunler || {}).forEach((id) => yuvaGarantile(id)));
  };
  const planDurum = (d) => ({ gonderildi: { ad: 'Gönderildi', hap: 'cozulen' }, arsiv: { ad: 'Arşiv', hap: 'kapali' }, sablon: { ad: 'Şablon', hap: 'acik' } }[d] || { ad: 'Taslak', hap: 'bekleyen' });

  /* Kalem değeri: besin temel miktar başına değerden, tarif porsiyon başı değerden (yoksa kalemin kayıtlı değeri), reçete porsiyon
     başı (`baz`), serbest kalemin kendisi. Toplamı ilk seçenek belirler; alternatif toplama girmez. */
  const besinTemel = (k, b) => { const p = k.porsiyon_id && b ? (b.porsiyonlar || []).find((x) => x.id === k.porsiyon_id) : null; return p && p.miktar ? (k.miktar / p.miktar) * p.gram : k.miktar; };
  function kalemDeger(k) {
    const z = { kcal: 0, protein: 0, karb: 0, yag: 0, lif: 0 };
    if (k.tur === 'besin') {
      const b = KAT.besin[k.besin_id];
      if (!b || !b.temel_miktar) return z;
      const f = besinTemel(k, b) / b.temel_miktar, d = b.deger || {};
      return { kcal: (d.kcal || 0) * f, protein: (d.protein || 0) * f, karb: (d.karb || 0) * f, yag: (d.yag || 0) * f, lif: (d.lif || 0) * f };
    }
    if (k.tur === 'tarif' || k.tur === 'recete') {
      const t = k.tur === 'tarif' ? KAT.tarif[k.tarif_id] : null, b = t || k.baz || z;
      return { kcal: (b.kcal || 0) * k.miktar, protein: (b.protein || 0) * k.miktar, karb: (b.karb || 0) * k.miktar, yag: (b.yag || 0) * k.miktar, lif: (b.lif || 0) * k.miktar };
    }
    return { kcal: k.kcal || 0, protein: k.protein || 0, karb: k.karb || 0, yag: k.yag || 0, lif: k.lif || 0 };
  }
  const topla = (kalemler) => kalemler.reduce((t, k) => { const d = kalemDeger(k); t.kcal += d.kcal; t.protein += d.protein; t.karb += d.karb; t.yag += d.yag; t.lif += d.lif; return t; }, { kcal: 0, protein: 0, karb: 0, yag: 0, lif: 0 });
  function kalemAd(k) {
    if (k.tur === 'besin') { const b = KAT.besin[k.besin_id]; return (b && b.ad) || k.ad || ''; }
    if (k.tur === 'tarif') { const t = KAT.tarif[k.tarif_id]; return (t && t.ad) || k.ad || ''; }
    return k.ad || '';
  }
  /* Kalem cümlesi: miktar ve birim önde, temel karşılık parantezde. Örn. 1 orta boy Muz (100 g) */
  function kalemParca(k) {
    if (k.tur === 'serbest') return { on: k.olcu || '', ad: k.ad, son: '' };
    if (k.tur !== 'besin') return { on: sayi(k.miktar, 1) + ' porsiyon', ad: kalemAd(k), son: '' };
    const b = KAT.besin[k.besin_id], p = b && k.porsiyon_id ? (b.porsiyonlar || []).find((x) => x.id === k.porsiyon_id) : null, birim = (b && b.temel_birim) || 'g';
    if (p) return { on: sayi(k.miktar, 1) + ' ' + p.birim, ad: kalemAd(k), son: '(' + sayi(besinTemel(k, b)) + ' ' + birim + ')' };
    return { on: sayi(k.miktar) + ' ' + birim, ad: kalemAd(k), son: '' };
  }
  const kalemCumle = (k) => { const p = kalemParca(k); return [p.on, p.ad, p.son].filter(Boolean).join(' '); };
  const varsayilanMiktar = (tur, c) => (tur === 'tarif' ? 1 : (c && c.varsayilan_miktar) || 100);
  const adim = (k) => (k.tur === 'besin' && !k.porsiyon_id ? 10 : 0.5);

  /* Hassasiyet: sunucunun kuralı (PlanUyariKurali::kalemCakismalari), TEK SÖZLÜK — kural kodu → menü kısıtları (`kural_kisitlari`),
     kısıt → besin grubu / kod parçası / haric (`kisitlar`, config menu-planlayici.kisitlar); besin kalemi kodu + grubuyla, ötekiler adın
     ve malzemelerin slug'ıyla (MenuHavuzu::metinKodu); reçetenin işaretli alerjeni doğrudan. */
  const kodla = (m) => kucuk(m).replace(/[çğıöşü]/g, (h) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[h]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const parcaVar = (kod, l) => (l || []).some((p) => p !== '' && kod.includes(p));
  const degiyor = (kod, grup, kisitlar) => kisitlar.some((k) => { const t = KURAL.kisitlar[k]; return !!t && !parcaVar(kod, t.haric) && ((grup && (t.gruplar || []).includes(grup)) || parcaVar(kod, t.kodlar)); });
  const cip = (k) => (KURAL.adlar[k] ? k : ((KURAL.kural_kisitlari[k] || []).length === 1 && KURAL.adlar[KURAL.kural_kisitlari[k][0]] ? KURAL.kural_kisitlari[k][0] : null));
  function kalemBilgi(k) {
    if (k.tur === 'besin') { const b = KAT.besin[k.besin_id] || {}; return { ad: kalemAd(k), malzemeler: [], alerjenler: [], kod: b.kod || null, grup: b.grup || null }; }
    if (k.tur === 'tarif') { const t = KAT.tarif[k.tarif_id] || {}; return { ad: kalemAd(k), malzemeler: (t.malzemeler || []).map((m) => m.replace(/^[\d.,]+\s*(g|ml)\s+/, '')), alerjenler: [] }; }
    if (k.tur === 'recete') return { ad: k.ad, malzemeler: k.malzemeler || [], alerjenler: k.alerjenler || [] };
    return { ad: k.ad, malzemeler: [], alerjenler: [] };
  }
  function cakismalari(bilgi, kurallar) {
    if (!kurallar || !kurallar.length) return [];
    const kodlar = [bilgi.kod || kodla(bilgi.ad || ''), kodla(bilgi.ad || '')].concat((bilgi.malzemeler || []).map(kodla));
    const isaretli = (bilgi.alerjenler || []).map(cip).filter(Boolean);
    return kurallar.filter((h) => isaretli.includes(h) || kodlar.some((kod, i) => degiyor(kod, i === 0 ? bilgi.grup : null, KURAL.kural_kisitlari[h] || [])));
  }
  const kurallar = () => (D && D.kurallar) || [];
  const kalemUyariK = (k) => cakismalari(kalemBilgi(k), kurallar());
  const katalogUyari = (tur, c) => cakismalari(tur === 'besin' ? { ad: c.ad, kod: c.kod, grup: c.grup } : { ad: c.ad, malzemeler: (c.malzemeler || []).map((m) => m.replace(/^[\d.,]+\s*(g|ml)\s+/, '')) }, kurallar());

  const dar = window.matchMedia('(max-width:1199px)');
  let S, kirli = false, secGun = 0, hedefHucre = null, acikKalem = null, menuKalem = null, menuGun = null, acikMenu = null;
  /* Sağlıklı Tarifler kaldırılmışken (`hizalama.v2.tarifler`) Gastro kataloğu ucu yok: yemek kaynağı Reçetelerim'le açılır */
  const TARIF_VARSAYILAN = U.tarifler ? 'gastro' : 'kayitli';
  let kaynak = 'tarif', tarifKaynak = TARIF_VARSAYILAN, duzenTarif = null, kategori = '', katAlan = '', gastroKaynak = null, arama = '', mikroSuzgec = null, altHedef = null, degistirHedef = null;
  let gorunum = 'hafta', analizKapsam = 'hafta', analizOge = 'kcal', bosBasladi = false, kopyaKalem = null, sablonGun = null, onizGun = 0;
  let haftaSayfa = 0, yazdiriliyor = false, sonListe = { kalemler: [], sayilar: {}, toplam: 0 }, listeSayac = 0, listeZaman = null, gonderiliyor = false;
  const SURELER = [1, 7, 14];

  /* ── Durum ─────────────────────────────────────────────────────────── */
  const kopya = (o) => JSON.parse(JSON.stringify(o));
  function yukle() {
    const p = V.plan || {}, duzen = (V.ogun_duzeni || []).map((o) => Object.assign({}, o));
    S = {
      uuid: p.uuid || null, ad: p.ad || '', iliski: p.iliski || '', hedef_kcal: p.hedef_kcal || 1600, durum: p.durum || 'taslak', danisana_not: p.not || '',
      makro: p.makro || { p: 30, k: 40, y: 30 }, baslangic: p.baslangic || sonrakiPazartesi(V.bugun || DD.bugun), surum: p.surum || 0, guncelleme: p.guncelleme,
      degisiklik: !!p.degisiklik, sablon: !!p.sablon, kaynak: null,
      ogun_duzeni: duzen, gunler: (V.gunler && V.gunler.length ? V.gunler : bosGunler(7, duzen)).map((g) => gunAl(g, duzen)),
    };
  }
  const danisanAd = () => { const d = (V.danisanlar || []).find((x) => x.uuid === S.iliski); return d ? d.ad : ''; };
  const acikOgunler = () => S.ogun_duzeni.filter((o) => o.acik);
  const gunKalemleri = (g) => acikOgunler().flatMap((o) => g.ogunler[o.id]);
  const dolu = () => S.gunler.some((g) => Object.values(g.ogunler).some((l) => l.length));
  const degisti = () => { kirli = true; ciz(); };
  const gunAd = (i) => GUNLER[haftaGunu(S.baslangic, i)];
  const gunKisa = (i) => GUN_KISA[haftaGunu(S.baslangic, i)];
  const gunGrubu = (haftaSonu) => S.gunler.map((_, i) => i).filter((i) => (haftaGunu(S.baslangic, i) >= 5) === haftaSonu);
  const gunTarihi = (i) => tarih(gunEkle(S.baslangic, i)).slice(0, 5);
  const makroHedef = () => makroGram(S.hedef_kcal, S.makro);
  const makroToplam = () => S.makro.p + S.makro.k + S.makro.y;
  const uyariOf = (k) => kalemUyariK(k).concat(k.alternatif ? kalemUyariK(k.alternatif) : []);
  const gorselHtml = (k, sinif) => {
    const t = k.tur === 'tarif' ? KAT.tarif[k.tarif_id] : null, g = t && t.gorsel, c = k.tur === 'besin' ? KAT.besin[k.besin_id] : null;
    return '<span class="' + sinif + '">' + (g ? '<img src="' + esc(g) + '" alt="" loading="lazy">' : '<i class="fa-solid ' + (k.tur === 'recete' ? 'fa-bookmark' : k.tur === 'serbest' ? 'fa-pen' : c ? besinIkon(c) : 'fa-bowl-food') + '" aria-hidden="true"></i>') + '</span>';
  };
  const katalogBirlestir = (k) => { if (!k) return; Object.assign(KAT.besin, k.besin || {}); Object.assign(KAT.tarif, k.tarif || {}); };

  /* ── Hafta ızgarası ────────────────────────────────────────────────── */
  function kartHtml(k, gi, oid, ki) {
    const d = kalemDeger(k), uy = uyariOf(k), ad = esc(kalemAd(k)), cumle = esc(kalemCumle(k)), adr = ' data-g="' + gi + '" data-o="' + oid + '" data-k="' + ki + '"';
    return '<div class="plan-kart' + (uy.length ? ' uyarili' : '') + '" draggable="true"' + adr + ' title="' + cumle + '">' +
      '<button class="plan-kart-ac" type="button" data-plan="kalem-ac"' + adr + ' aria-label="' + cumle + ', ' + sayi(d.kcal) + ' kcal, porsiyonu düzenle">' +
      '<span class="plan-kart-ust">' + gorselHtml(k, 'plan-kart-gorsel') + '<span>' + sayi(d.kcal) + ' kcal</span>' + (uy.length ? '<i class="fa-solid fa-triangle-exclamation uyari-ikon" aria-hidden="true"></i>' : '') + '</span>' +
      '<span class="plan-kart-ad">' + ad + '</span>' + (k.alternatif ? '<span class="veya">veya ' + esc(kalemAd(k.alternatif)) + '</span>' : '') + '</button>' +
      '<button class="plan-mini-dugme plan-kart-menu" type="button" data-plan="kart-menu"' + adr + ' aria-haspopup="menu" aria-label="' + ad + ' işlemleri"><i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i></button>' +
      '<span class="yazdirma-metin">' + cumle + (k.alternatif ? ' veya ' + esc(kalemCumle(k.alternatif)) : '') + '</span></div>';
  }
  const haftaSayisi = () => Math.ceil(S.gunler.length / 7);
  function haftaSecCiz() {
    const n = haftaSayisi();
    if (haftaSayfa >= n) haftaSayfa = 0;
    $('#haftaSecKap').hidden = n < 2 || gorunum !== 'hafta';
    $('#haftaSec').innerHTML = Array.from({ length: n }, (_, i) => '<button type="button" data-deger="' + i + '" aria-pressed="' + (i === haftaSayfa) + '">' + (i + 1) + '. hafta <small>' + gunTarihi(i * 7) + ' – ' + gunTarihi(Math.min(S.gunler.length, i * 7 + 7) - 1) + '</small></button>').join('');
    $('#planKartBaslik').textContent = S.gunler.length === 1 ? 'Günlük Plan' : S.gunler.length === 7 ? 'Haftalık Plan' : S.gunler.length + ' Günlük Plan';
  }
  function izgaraCiz() {
    haftaSecCiz();
    const tum = S.gunler.map((_, i) => i), kap = $('#planIzgara'), gunler = yazdiriliyor ? tum : tum.slice(haftaSayfa * 7, haftaSayfa * 7 + 7);
    kap.style.setProperty('--plan-gun', gunler.length);
    let h = '<div class="plan-bas plan-kose"></div>';
    gunler.forEach((i) => {
      const t = topla(gunKalemleri(S.gunler[i])), s = sapma(t.kcal, S.hedef_kcal);
      h += '<div class="plan-bas' + (i === secGun ? ' secili' : '') + '"><div class="plan-bas-ust"><button class="plan-gun-ac" type="button" data-plan="gun-sec" data-g="' + i + '" aria-pressed="' + (i === secGun) + '">' + gunKisa(i) + '<small>' + (i + 1) + '. Gün · ' + gunTarihi(i) + '</small></button>' +
        '<button class="plan-mini-dugme" type="button" data-plan="gun-menu" data-g="' + i + '" aria-haspopup="menu" aria-label="' + gunAd(i) + ' işlemleri"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i></button></div>' +
        '<span class="gun-rozet ' + s.durum + '" title="' + (s.durum ? 'Hedefe göre ' + s.etiket : 'Gün boş') + '">' + (t.kcal ? sayi(t.kcal) : '—') + '<span class="rozet-hedef"> / ' + sayi(S.hedef_kcal) + '</span></span></div>';
    });
    acikOgunler().forEach((o) => {
      h += '<div class="plan-ogun"><i class="fa-solid ' + o.ikon + '" aria-hidden="true"></i>' + esc(o.ad) + '<small>' + esc(DD.bicim.saat(o.saat)) + '</small></div>';
      gunler.forEach((i) => {
        const l = S.gunler[i].ogunler[o.id];
        const ekle = '<button class="plan-ekle simge" type="button" data-plan="ekle-ac" data-g="' + i + '" data-o="' + o.id + '" aria-label="' + gunAd(i) + ' ' + esc(o.ad) + ' öğününe ekle"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>';
        h += '<div class="plan-hucre' + (l.length ? '' : ' bos') + '" data-g="' + i + '" data-o="' + o.id + '">' + l.map((k, ki) => kartHtml(k, i, o.id, ki)).join('') +
          '<div class="plan-hucre-alt">' + (l.length ? '<span class="plan-ogun-toplam">' + sayi(topla(l).kcal) + ' kcal</span><button class="plan-mini-dugme ogun-kopya" type="button" data-plan="kopyala-ac" data-g="' + i + '" data-o="' + o.id + '" aria-label="' + gunAd(i) + ' ' + esc(o.ad) + ' öğününü kopyala"><i class="fa-solid fa-clone" aria-hidden="true"></i></button>' : '') + ekle + '</div></div>';
      });
    });
    h += '<div class="plan-ogun">Makro</div>';
    gunler.forEach((i) => {
      const t = topla(gunKalemleri(S.gunler[i])), s = sapma(t.kcal, S.hedef_kcal);
      h += '<div class="plan-toplam yigilmis ' + s.durum + '"><small>P ' + sayi(t.protein) + ' · K ' + sayi(t.karb) + ' · Y ' + sayi(t.yag) + '</small></div>';
    });
    kap.innerHTML = h;
  }

  /* ── Gün görünümü ──────────────────────────────────────────────────── */
  function gunOzetCiz() {
    const t = topla(gunKalemleri(S.gunler[secGun])), h = makroHedef(), s = sapma(t.kcal, S.hedef_kcal);
    const olcu = (sinif, ad, v, hedef, birim) => '<div class="hedef-olcu ' + sinif + '"><span class="ust-satir">' + ad + '<b>' + sayi(v) + ' / ' + sayi(hedef) + ' ' + birim + '</b></span>' +
      '<span class="olcer"><span data-oran="' + (hedef ? Math.min(100, Math.round((v / hedef) * 100)) : 0) + '"></span></span></div>';
    const kap = $('#gunOzet');
    kap.innerHTML = '<div class="hedef-gun"><button class="plan-mini-dugme" type="button" data-plan="gun-sec" data-g="' + ((secGun + S.gunler.length - 1) % S.gunler.length) + '" aria-label="Önceki gün"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' +
      '<span>' + gunAd(secGun) + '<small>' + gunTarihi(secGun) + '</small></span>' +
      '<button class="plan-mini-dugme" type="button" data-plan="gun-sec" data-g="' + ((secGun + 1) % S.gunler.length) + '" aria-label="Sonraki gün"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></div>' +
      olcu('enerji ' + s.durum, 'Enerji', t.kcal, S.hedef_kcal, 'kcal') + olcu('protein', 'Protein', t.protein, h.protein, 'g') + olcu('karb', 'Karb.', t.karb, h.karb, 'g') + olcu('yag', 'Yağ', t.yag, h.yag, 'g');
    $$('[data-oran]', kap).forEach((e) => e.style.setProperty('--oran', e.dataset.oran));
  }
  function gunCiz() {
    $('#gunSecici').innerHTML = S.gunler.map((g, i) => {
      const t = topla(gunKalemleri(g)), s = sapma(t.kcal, S.hedef_kcal);
      return '<button type="button" data-plan="gun-sec" data-g="' + i + '" aria-pressed="' + (i === secGun) + '">' + gunKisa(i) + ' ' + gunTarihi(i) + '<span class="gun-rozet ' + s.durum + '">' + (t.kcal ? sayi(t.kcal) : '—') + '</span></button>';
    }).join('');
    gunOzetCiz();
    const g = secGun, mak = (d) => '<span class="num makro">' + sayi(d.protein, 1) + '</span><span class="num makro">' + sayi(d.karb, 1) + '</span><span class="num makro">' + sayi(d.yag, 1) + '</span><span class="num makro">' + sayi(d.lif, 1) + '</span>';
    $('#gunDetay').innerHTML = acikOgunler().map((o) => {
      const l = S.gunler[g].ogunler[o.id], t = topla(l);
      return '<section class="gun-ogun plan-hucre-gun" data-g="' + g + '" data-o="' + o.id + '"><div class="gun-ogun-bas"><b><i class="fa-solid ' + o.ikon + '" aria-hidden="true"></i>' + esc(o.ad) + ' <small>' + esc(DD.bicim.saat(ogunSaati(S.gunler[g], o) || o.saat)) + '</small></b><span class="num">kcal</span><span class="num makro">P</span><span class="num makro">K</span><span class="num makro">Y</span><span class="num makro">Lif</span><span></span></div>' +
        l.map((k, ki) => {
          const d = kalemDeger(k), uy = uyariOf(k), adr = ' data-g="' + g + '" data-o="' + o.id + '" data-k="' + ki + '"';
          return '<div class="gun-kalem' + (uy.length ? ' uyarili' : '') + '">' + gorselHtml(k, 'secim-gorsel') + '<button class="gun-kalem-ac" type="button" data-plan="kalem-ac"' + adr + '>' + esc(kalemCumle(k)) + (k.alternatif ? '<small>veya ' + esc(kalemCumle(k.alternatif)) + '</small>' : '') + (uy.length ? '<small>' + esc(uy.map(hassasiyetAd).join(', ')) + '</small>' : '') + '</button>' +
            '<span class="num">' + sayi(d.kcal) + '</span>' + mak(d) + '<button class="plan-mini-dugme" type="button" data-plan="kart-menu"' + adr + ' aria-haspopup="menu" aria-label="' + esc(kalemAd(k)) + ' işlemleri"><i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i></button></div>';
        }).join('') +
        '<div class="gun-ogun-alt"><button class="sonraki-bag" type="button" data-plan="ekle-ac" data-g="' + g + '" data-o="' + o.id + '"><i class="fa-solid fa-plus" aria-hidden="true"></i> Kalem ekle</button><span class="num">' + sayi(t.kcal) + '</span>' + mak(t) + '<span></span></div></section>';
    }).join('');
  }

  /* ── Analiz: gün tablosu, katkı listesi, makro ve öğün payı ─────────── */
  const kapsamGunleri = () => (analizKapsam === 'hafta' ? S.gunler.map((_, i) => i) : analizKapsam === 'hafta-ici' ? gunGrubu(false) : analizKapsam === 'hafta-sonu' ? gunGrubu(true) : [+analizKapsam]);
  function analizCiz() {
    const satir = S.gunler.map((g, i) => ({ i, t: topla(gunKalemleri(g)) }));
    const hucre = (t, ad) => {
      const s = sapma(t.kcal, S.hedef_kcal);
      return '<td>' + ad + '</td><td class="num" data-etiket="kcal">' + sayi(t.kcal) + '</td><td data-etiket="Sapma"><span class="plan-toplam yalin ' + s.durum + '">' + s.etiket + '</span></td><td class="num" data-etiket="Protein">' + sayi(t.protein) + ' g</td><td class="num" data-etiket="Karb.">' + sayi(t.karb) + ' g</td><td class="num" data-etiket="Yağ">' + sayi(t.yag) + ' g</td><td class="num" data-etiket="Lif">' + sayi(t.lif) + ' g</td>';
    };
    $('#analizSatirlar').innerHTML = satir.map((r) => '<tr>' + hucre(r.t, '<button class="plan-gun-ac" type="button" data-plan="analiz-gun" data-g="' + r.i + '">' + gunAd(r.i) + '</button>') + '</tr>').join('');
    const doluG = satir.filter((r) => r.t.kcal), n = doluG.length || 1;
    const ort = doluG.reduce((a, r) => { ['kcal', 'protein', 'karb', 'yag', 'lif'].forEach((k) => { a[k] += r.t[k] / n; }); return a; }, { kcal: 0, protein: 0, karb: 0, yag: 0, lif: 0 });
    $('#analizToplam').innerHTML = '<tr>' + hucre(ort, '<b>Ortalama</b>') + '</tr>';
    const sec = $('#analizKapsam');
    if (/^\d+$/.test(analizKapsam) && +analizKapsam >= S.gunler.length) analizKapsam = 'hafta';
    sec.innerHTML = [['hafta', S.gunler.length === 7 ? 'Hafta ortalaması' : 'Plan ortalaması']].concat(S.gunler.length > 1 ? [['hafta-ici', 'Hafta içi'], ['hafta-sonu', 'Hafta sonu']] : []).concat(S.gunler.map((_, i) => [String(i), gunAd(i)])).map(([v, a]) => '<option value="' + v + '">' + a + '</option>').join('');
    sec.value = analizKapsam;
    const gunler = kapsamGunleri(), harita = new Map();
    gunler.forEach((gi) => gunKalemleri(S.gunler[gi]).forEach((k) => {
      const anahtar = k.tur + ':' + (k.besin_id || k.tarif_id || k.recete_id || k.ad), d = kalemDeger(k), e = harita.get(anahtar) || { k, deger: 0, adet: 0 };
      e.deger += d[analizOge] / gunler.length; e.adet += 1; harita.set(anahtar, e);
    }));
    const l = [...harita.values()].sort((a, b) => b.deger - a.deger), toplam = l.reduce((a, x) => a + x.deger, 0), birim = analizOge === 'kcal' ? 'kcal' : 'g';
    $('#analizKatki').innerHTML = l.length ? l.slice(0, 5).map((x) => {
      const pay = toplam ? Math.round((x.deger / toplam) * 100) : 0;
      return '<div class="deger-satir"><span>' + esc(kalemAd(x.k)) + ' <small>' + x.adet + ' kez</small></span><b>' + sayi(x.deger) + ' ' + birim + ' · %' + pay + '</b></div><div class="olcer hap"><span data-oran="' + pay + '"></span></div>';
    }).join('') : '<div class="deger-satir"><span>Bu kapsamda kalem yok; önce plana kalem ekle.</span></div>';
    const kapsamT = topla(gunler.flatMap((gi) => gunKalemleri(S.gunler[gi])));
    const enerji = kapsamT.protein * 4 + kapsamT.karb * 4 + kapsamT.yag * 9;
    $('#analizMakro').innerHTML = [['Protein', kapsamT.protein * 4, S.makro.p, 'protein'], ['Karbonhidrat', kapsamT.karb * 4, S.makro.k, 'karb'], ['Yağ', kapsamT.yag * 9, S.makro.y, 'yag']].map(([ad, v, h, c]) => {
      const pay = enerji ? Math.round((v / enerji) * 100) : 0;
      return '<div class="hedef-olcu ' + c + '"><span class="ust-satir">' + ad + '<b>%' + pay + ' / %' + h + '</b></span><span class="olcer"><span data-oran="' + pay + '"></span></span></div>';
    }).join('');
    $('#analizOgun').innerHTML = acikOgunler().map((o) => {
      const v = topla(gunler.flatMap((gi) => S.gunler[gi].ogunler[o.id])).kcal, pay = kapsamT.kcal ? Math.round((v / kapsamT.kcal) * 100) : 0;
      return '<span class="halka-kalem"><span class="halka kucuk" data-oran="' + pay + '"><span>%' + pay + '</span></span><b>' + esc(o.ad) + '</b>' + sayi(v / gunler.length) + ' kcal</span>';
    }).join('');
    $$('#analizKatki [data-oran],#analizMakro [data-oran],#analizOgun [data-oran]').forEach((e) => e.style.setProperty('--oran', e.dataset.oran));
  }
  function gorunumSec(g) {
    gorunum = g;
    $('#haftaPano').hidden = g !== 'hafta';
    $('#gunPano').hidden = g !== 'gun';
    $('#analizPano').hidden = g !== 'analiz';
    $$('#planGorunum button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.deger === g)));
    haftaSecCiz();
    if (g === 'gun') gunCiz();
    if (g === 'analiz') analizCiz();
  }

  /* ── Sağ panel ─────────────────────────────────────────────────────── */
  function makroCiz() {
    const h = makroHedef(), n = makroToplam();
    $('#makroNot').innerHTML = n === 100 ? '<i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>Günlük hedef: P ' + sayi(h.protein) + ' g · K ' + sayi(h.karb) + ' g · Y ' + sayi(h.yag) + ' g</span>' :
      '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span>Toplam %' + n + '. Yüzdeler %100 etmeli.</span>';
    $$('#makroHazir .cip').forEach((c) => c.classList.toggle('aktif', c.dataset.deger === [S.makro.p, S.makro.k, S.makro.y].join(',')));
  }
  const makroDoldur = () => { $('#makroP').value = S.makro.p; $('#makroK').value = S.makro.k; $('#makroY').value = S.makro.y; makroCiz(); };
  function danisanCiz() {
    const kap = $('#danisanOzet');
    if (!S.iliski || !D) {
      kap.innerHTML = '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-user-plus" aria-hidden="true"></i></span><h3>Danışan seçilmedi</h3><p>Danışan seçince hassasiyet ve tahlil kuralları plana uygulanır.</p><button class="dugme hayalet" type="button" data-plan="danisan-odak">Danışan seç</button></div>';
      return;
    }
    const k = D.kunye || {}, iz = D.izinler || {};
    const alt = [k.yas ? k.yas + ' yaş' : '', k.boy ? sayi(k.boy) + ' cm' : '', k.kilo ? sayi(k.kilo, 1) + ' kg' + (k.hedef_kilo ? ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i> ' + sayi(k.hedef_kilo, 1) + ' kg' : '') : ''].filter(Boolean).join(' · ');
    const has = kurallar().map((h) => '<span class="rozet bekleme">' + esc(hassasiyetAd(h)) + '</span>').join(' ');
    const kr = (D.kronik || []).map((h) => '<span class="rozet pasif">' + esc(h) + '</span>').join(' ');
    const tah = D.bulgular || [];
    const izinMetin = [['olcumler', 'Ölçüm'], ['tahliller', 'Tahlil'], ['gunluk_takip', 'Günlük']].map(([a, ad]) => '<span class="rozet ' + (iz[a] ? 'olumlu' : 'pasif') + '">' + ad + (iz[a] ? ' açık' : ' kapalı') + '</span>').join(' ');
    kap.innerHTML = '<div class="yigin sik">' +
      '<a class="kisi-hucre" href="' + esc(k.adres || '#') + '"><span class="kisi-avatar" aria-hidden="true">' + esc(k.bas_harf || '') + '</span><span class="kisi-bilgi"><span class="kisi-ad">' + esc(k.ad || danisanAd()) + '</span>' + (alt ? '<span class="kisi-alt">' + alt + '</span>' : '') + '</span></a>' +
      (k.hedef ? '<p class="alan-yardim"><i class="fa-solid fa-bullseye" aria-hidden="true"></i><span>' + esc(k.hedef) + '</span></p>' : '') +
      '<div class="deger-liste"><div class="deger-satir"><span>Hassasiyet</span><span>' + (has || (iz.saglik_profili ? 'Kayıt yok' : 'Paylaşılmıyor')) + '</span></div>' +
      (kr ? '<div class="deger-satir"><span>Kronik</span><span>' + kr + '</span></div>' : '') +
      ((D.protokoller || []).length ? '<div class="deger-satir"><span>Protokol</span><span>' + D.protokoller.map((p) => '<span class="rozet olumlu">' + esc(p.ad) + '</span>').join(' ') + '</span></div>' : '') +
      (iz.tahliller ? (tah.length ? tah.map((x) => '<div class="deger-satir"><span>' + esc(x.test_adi) + '</span><b><span class="rozet durdu">' + (x.seviye === 'dusuk' ? 'Düşük' : 'Yüksek') + '</span></b></div>').join('') : '<div class="deger-satir"><span>Son tahlil</span><span>Referans dışı değer yok</span></div>') : '<div class="deger-satir"><span>Tahlil</span><span>Paylaşılmıyor</span></div>') +
      '<div class="deger-satir"><span>İzinler</span><span>' + izinMetin + '</span></div></div></div>';
  }
  /* Bütün plan için uyarılar: hassasiyet çakışması, tahlil notu, sapma, boş gün */
  function uyarilar() {
    const cakisma = [], sapan = [], bos = [];
    S.gunler.forEach((g, gi) => {
      acikOgunler().forEach((o) => g.ogunler[o.id].forEach((k, ki) => {
        kalemUyariK(k).forEach((h) => cakisma.push({ h, gi, o, ki, ad: kalemAd(k) }));
        if (k.alternatif) kalemUyariK(k.alternatif).forEach((h) => cakisma.push({ h, gi, o, ki, ad: kalemAd(k.alternatif) + ' (alternatif)' }));
      }));
      const t = topla(gunKalemleri(g));
      if (!t.kcal) bos.push(gi); else if (sapma(t.kcal, S.hedef_kcal).durum === 'sapma') sapan.push(gi);
    });
    return { cakisma, sapma: sapan, bos, oneri: (S.iliski && D && D.oneriler) || [] };
  }
  const gunListe = (l) => l.map((i) => gunKisa(i)).join(', ');
  function uyariCiz() {
    const u = uyarilar();
    let h = '';
    u.cakisma.forEach((c) => {
      h += '<div class="ayar-satir"><span class="as-ikon uyari"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i></span><span class="as-metin"><b>' + esc(c.ad) + '</b><span>' + esc(hassasiyetAd(c.h)) + ' · ' + gunAd(c.gi) + ' ' + esc(c.o.ad) + '</span></span>' +
        '<span class="as-eylem"><button class="dugme hayalet kucuk" type="button" data-plan="kalem-ac" data-g="' + c.gi + '" data-o="' + c.o.id + '" data-k="' + c.ki + '">Kalemi aç</button></span></div>';
    });
    if (u.sapma.length) h += '<div class="ayar-satir"><span class="as-ikon tehlike"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i></span><span class="as-metin"><b>Hedeften sapan gün</b><span>' + gunListe(u.sapma) + ' günleri ±%15 dışında.</span></span></div>';
    u.oneri.forEach((o) => {
      h += '<div class="ayar-satir"><span class="as-ikon bilgi"><i class="fa-solid fa-lightbulb" aria-hidden="true"></i></span><span class="as-metin"><b>' + esc(o.baslik) + '</b><span>' + esc(o.not) + '</span></span>' +
        (o.mikro ? '<span class="as-eylem"><button class="dugme hayalet kucuk" type="button" data-plan="mikro-ac" data-mikro="' + esc(o.mikro) + '" data-ad="' + esc(o.mikro_ad) + '">' + esc(o.mikro_ad) + '</button></span>' : '') + '</div>';
    });
    $('#uyariGovde').innerHTML = h ? '<div class="ayar-liste sarar">' + h + '</div>' :
      '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-circle-check" aria-hidden="true"></i></span><h3>Uyarı yok</h3><p>' + (S.iliski ? 'Plan danışanın hassasiyet ve tahlil verisiyle çakışmıyor.' : 'Danışan seçilince kurallar burada çalışır.') + '</p></div>';
    const n = u.cakisma.length + u.sapma.length, r = $('#uyariSayi');
    r.hidden = !n; r.textContent = n + ' uyarı';
  }
  function planOzet() {
    const g = S.gunler.map((x) => topla(gunKalemleri(x))), doluG = g.filter((x) => x.kcal > 0);
    const ort = doluG.length ? doluG.reduce((a, x) => a + x.kcal, 0) / doluG.length : 0, durumlar = g.map((x) => sapma(x.kcal, S.hedef_kcal).durum);
    return { ort, dolu: doluG.length, durumlar, hedefte: durumlar.filter((x) => x === 'hedefte').length };
  }
  function ozetCiz() {
    const o = planOzet(), tum = topla(S.gunler.flatMap(gunKalemleri)), n = S.gunler.length, b = o.dolu || 1;
    const mh = makroHedef(), makro = [['Protein', tum.protein / b, mh.protein], ['Karbonhidrat', tum.karb / b, mh.karb], ['Yağ', tum.yag / b, mh.yag]];
    $('#ozetGovde').innerHTML = '<div class="deger-satir"><span>Ortalama kcal' + (o.dolu < n ? ' (' + o.dolu + ' dolu gün)' : '') + '</span><b>' + sayi(o.ort) + '</b></div>' +
      '<div class="deger-satir"><span>Hedef</span><b>' + sayi(S.hedef_kcal) + '</b></div>' +
      '<div class="deger-satir"><span>Hedefteki gün</span><b>' + o.hedefte + ' / ' + n + '</b></div>' + gunSerit(o.durumlar) +
      makro.map(([ad, v, h]) => '<div class="deger-satir"><span>' + ad + '</span><b>' + sayi(v) + ' <small>/ ' + sayi(h) + ' g</small></b></div><div class="olcer hap"><span data-oran="' + Math.min(100, Math.round((v / h) * 100 || 0)) + '"></span></div>').join('');
    $$('#ozetGovde [data-oran]').forEach((e) => e.style.setProperty('--oran', e.dataset.oran));
    const dr = $('#ozetDurum'), iyi = o.hedefte >= Math.min(6, n), orta = o.hedefte >= Math.min(3, n);
    dr.textContent = iyi ? 'Hedefe uygun' : orta ? 'Dengelenmeli' : 'Eksik plan';
    dr.className = 'durum-hapi ' + (iyi ? 'cozulen' : orta ? 'bekleyen' : 'kapali');
    $('#kayitNot').innerHTML = 'Ort. <b>' + sayi(o.ort) + ' kcal</b> · <b>' + o.hedefte + '/' + n + '</b> hedefte · ' + (kirli ? 'Kaydedilmemiş değişiklik var' : S.uuid ? 'Son kayıt ' + tarihSaat(S.guncelleme) : 'Henüz kaydedilmedi');
  }
  function baslikCiz() {
    const d = planDurum(S.durum), hap = $('#planDurum');
    $('#planBaslik').textContent = S.ad || 'Yeni beslenme planı';
    hap.textContent = d.ad + (S.surum > 1 ? ' · sürüm ' + S.surum : '');
    hap.className = 'durum-hapi ' + d.hap;
    const dn = danisanAd();
    $('#yazdirmaBaslik').innerHTML = '<h1>' + esc(S.ad || 'Beslenme planı') + '</h1><p>' +
      [dn ? 'Danışan: ' + esc(dn) : '', 'Hedef: ' + sayi(S.hedef_kcal) + ' kcal/gün', tarih(S.baslangic) + ' – ' + tarih(gunEkle(S.baslangic, S.gunler.length - 1)), esc(V.diyetisyen || '')].filter(Boolean).join(' · ') + '</p>' +
      (S.danisana_not ? '<p>' + esc(S.danisana_not) + '</p>' : '');
    $('#planBitis').textContent = tarih(gunEkle(S.baslangic, S.gunler.length - 1)) + ' · ' + S.gunler.length + ' gün';
    $$('#planSure button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.deger === S.gunler.length)));
  }
  /* Gönderilmiş planda sıradaki iş: danışana haber, kontrol görüşmesi, danışan kartı */
  function sonrakiCiz() {
    const gonderildi = S.durum === 'gonderildi', dn = danisanAd(), kart = $('#sonrakiKart');
    kart.hidden = !gonderildi || !dn;
    if (kart.hidden) return;
    const degisik = kirli || S.degisiklik;
    $('#sonrakiAdim').innerHTML = '<span class="as-ikon"><i class="fa-solid fa-circle-check" aria-hidden="true"></i></span><span class="as-metin"><b>Plan ' + esc(dn) + ' için gönderildi' + (S.surum > 1 ? ', sürüm ' + S.surum : '') + '</b><span>' + (degisik ? 'Gönderilmemiş değişiklik var; danışan önceki sürümü görüyor.' : 'Sıradaki adım: danışana haber ver, kontrol görüşmesini planla.') + '</span></span>' +
      '<a class="dugme hayalet kucuk" href="' + esc(U.mesajlar) + '"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Danışana mesaj yaz</a>' +
      /* 7f-akis (önizleme bulgusu 3): bu ekranda Randevu Oluştur çekmecesi yok; bağ Takvim'de çekmeceyi danışan seçili açar
         (prototip `sonrakiCiz` `takvim/?yeni=1&danisan=`; `RandevuController::v2Takvim` `yeniDanisan`). */
      '<a class="dugme hayalet kucuk" href="' + esc(U.takvim + '?yeni=1&danisan=' + encodeURIComponent(S.iliski)) + '" data-randevu-ac data-danisan="' + esc(S.iliski) + '"><i class="fa-solid fa-calendar-plus" aria-hidden="true"></i> Kontrol randevusu oluştur</a>' +
      /* d7 P-P3 (prototip `sonrakiCiz`): "Üye ekranını gör" danışanın Beslenme Planım'da gördüğü hâlin salt okuma önizlemesini açar
         (mevcut "Danışanın Göreceği Hali" penceresi). Gönderilmemiş değişiklik varken önizleme üyenin gördüğü sürüm olmaz:
         o zaman danışan kartı bağı kalır. */
      (degisik ? '<a class="dugme hayalet kucuk" href="' + esc(ADRES(U.danisan_karti, '__ILISKI__', S.iliski)) + '"><i class="fa-solid fa-id-card" aria-hidden="true"></i> Danışan kartını aç</a>'
        : '<button class="dugme hayalet kucuk" type="button" data-plan="onizle-ac"><i class="fa-solid fa-mobile-screen" aria-hidden="true"></i> Üye ekranını gör</button>');
  }
  function ciz() {
    sonrakiCiz();
    $('#baslangic').hidden = !!S.uuid || dolu() || bosBasladi;
    izgaraCiz(); uyariCiz(); ozetCiz(); baslikCiz();
    if (gorunum === 'gun') gunCiz();
    if (gorunum === 'analiz') analizCiz();
  }
  function formDoldur() {
    const sec = $('#planDanisan');
    sec.innerHTML = '<option value="">Danışan seç</option>' + (V.danisanlar || []).map((d) => '<option value="' + esc(d.uuid) + '">' + esc(d.ad) + '</option>').join('');
    sec.value = S.iliski;
    sec.disabled = S.sablon;
    makroDoldur();
    $('#planAd').value = S.ad; $('#planHedef').value = S.hedef_kcal; $('#planNot').value = S.danisana_not || ''; $('#planBaslangic').value = S.baslangic;
    danisanCiz();
  }
  function danisanYukle(uuid) {
    S.iliski = uuid;
    if (!uuid) { D = null; danisanCiz(); degisti(); return; }
    istek(ADRES(U.danisan, '__ILISKI__', uuid)).then((v) => { if (S.iliski === uuid) { D = v.danisan; danisanCiz(); ciz(); } }, (h) => DD.toast(hataMetni(h), 'hata'));
    degisti();
  }

  /* ── Açılır menüler: kart ve gün ───────────────────────────────────── */
  function menuKapat() {
    if (!acikMenu) return;
    acikMenu.el.hidden = true;
    acikMenu.btn.removeAttribute('aria-expanded');
    acikMenu = null;
  }
  function menuAc(id, btn) {
    menuKapat();
    const el = $(id), r = btn.getBoundingClientRect();
    el.hidden = false;
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(r.left - 8, innerWidth - w - 8)) + 'px';
    el.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    acikMenu = { el, btn };
    $('button', el).focus();
  }

  /* ── Seçici drawer ─────────────────────────────────────────────────── */
  const hedefTip = () => (hedefHucre && !mikroSuzgec ? ogunTipi(hedefHucre.o) : '');
  const katKaynak = () => (kaynak === 'besin' ? 'besin' : 'tarif');
  const kategoriVarsayilan = () => (katKaynak() === 'tarif' ? ogunKategori(hedefTip()) : '');
  const katSecenek = (deger, ad, n, secili) => '<option value="' + esc(deger) + '"' + (secili ? ' selected' : '') + '>' + esc(ad) + (n == null ? '' : ' (' + n + ')') + '</option>';
  function kategoriCiz(sayilar, toplam) {
    const alan = katKaynak();
    const l = alan === 'tarif' ? KATEGORILER.map((k) => [k.id, k.ad]) : Object.keys(sayilar).filter(Boolean).sort((x, y) => x.localeCompare(y, 'tr')).map((k) => [k, k]);
    $('#suzKategori').innerHTML = katSecenek('', 'Tümü', toplam, !kategori) + l.map(([id, ad]) => katSecenek(id, ad, sayilar[id] || 0, kategori === id)).join('');
  }
  const kategoriSecenekleri = (secili) => KATEGORILER.map((k) => katSecenek(k.id, k.ad, null, k.id === secili)).join('');
  const eylemAd = () => (degistirHedef ? 'Seç' : altHedef ? 'Alternatif yap' : 'Ekle');
  const satirMeta = (tur, c, miktar) => {
    const k = tur === 'tarif' ? { tur, tarif_id: c.id, miktar } : { tur, besin_id: c.id, miktar }, d = kalemDeger(k), p = tur === 'besin' && (c.porsiyonlar || [])[0];
    return (p ? esc(p.ad) + ' = ' + sayi(p.gram) + ' ' + esc(c.temel_birim) + ' · ' : '') + sayi(d.kcal) + ' kcal · P ' + sayi(d.protein) + ' · K ' + sayi(d.karb) + ' · Y ' + sayi(d.yag) + ' g';
  };
  function satirHtml(c) {
    const tur = kaynak, m = varsayilanMiktar(tur, c), uy = katalogUyari(tur, c), ad = esc(c.ad);
    const step = tur === 'tarif' ? 0.5 : 10;
    return '<div class="secim-satir" data-id="' + c.id + '">' + gorselHtml(tur === 'tarif' ? { tur, tarif_id: c.id } : { tur, besin_id: c.id }, 'secim-gorsel') +
      '<span class="secim-metin"><b>' + ad + '</b><small data-rol="meta">' + satirMeta(tur, c, m) + '</small>' +
      (uy.length ? '<span class="secim-etiketler">' + uy.map((h) => '<span class="rozet bekleme"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ' + esc(hassasiyetAd(h)) + '</span>').join('') + '</span>' : '') + '</span>' +
      '<span class="adet"><button type="button" data-yon="azalt" aria-label="Azalt"><i class="fa-solid fa-minus" aria-hidden="true"></i></button><input type="number" min="' + step + '" step="' + step + '" value="' + m + '" aria-label="' + ad + ' miktarı, ' + (tur === 'tarif' ? 'porsiyon' : 'gram') + '"><button type="button" data-yon="artir" aria-label="Artır"><i class="fa-solid fa-plus" aria-hidden="true"></i></button></span>' +
      (tur === 'tarif' ? '<span class="secim-eylem"><button class="ikon-dugme" type="button" data-plan="gastro-uyarla" data-id="' + c.id + '" aria-label="' + ad + ' tarifinden reçete başlat"><i class="fa-solid fa-book-medical" aria-hidden="true"></i></button>' : '') +
      '<button class="dugme hayalet kucuk" type="button" data-plan="ekle" data-id="' + c.id + '">' + eylemAd() + '</button>' + (tur === 'tarif' ? '</span>' : '') + '</div>';
  }
  const receteKalemi = (t, m) => ({ tur: 'recete', recete_id: t.uuid, ad: t.ad, miktar: m, baz: { kcal: t.kcal || 0, protein: t.protein || 0, karb: t.karb || 0, yag: t.yag || 0, lif: t.lif || 0 }, alerjenler: t.alerjenler || [], malzemeler: t.malzemeler || [] });
  const tarifMeta = (t, m) => sayi(t.kcal * m) + ' kcal · P ' + sayi(t.protein * m) + ' · K ' + sayi(t.karb * m) + ' · Y ' + sayi(t.yag * m) + ' g';
  function kayitliSatir(t) {
    const uy = kalemUyariK(receteKalemi(t, 1));
    return '<div class="secim-satir" data-tarif="' + esc(t.uuid) + '"><span class="secim-gorsel"><i class="fa-solid fa-bookmark" aria-hidden="true"></i></span>' +
      '<span class="secim-metin"><b>' + esc(t.ad) + '</b><small data-rol="meta">' + tarifMeta(t, 1) + '</small>' +
      '<span class="secim-etiketler"><span class="rozet pasif">' + esc(kategoriAd(receteKategorisi(t))) + '</span>' + (t.kaynak && t.kaynak.tur === 'gastro' ? '<span class="rozet olumlu" title="' + esc(t.kaynak.ad) + ' tarifinden uyarlandı"><i class="fa-solid fa-utensils" aria-hidden="true"></i> Gastro uyarlaması</span>' : '') + uy.map((h) => '<span class="rozet bekleme"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ' + esc(hassasiyetAd(h)) + '</span>').join('') + '</span></span>' +
      '<span class="adet"><button type="button" data-yon="azalt" aria-label="Azalt"><i class="fa-solid fa-minus" aria-hidden="true"></i></button><input type="number" min="0.5" step="0.5" value="1" aria-label="' + esc(t.ad) + ' miktarı, porsiyon"><button type="button" data-yon="artir" aria-label="Artır"><i class="fa-solid fa-plus" aria-hidden="true"></i></button></span>' +
      '<span class="secim-eylem"><button class="ikon-dugme" type="button" data-plan="tarif-duzenle" data-id="' + esc(t.uuid) + '" aria-label="' + esc(t.ad) + ' reçetesini düzenle"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>' +
      '<button class="ikon-dugme yikici" type="button" data-plan="tarif-sil" data-id="' + esc(t.uuid) + '" aria-label="' + esc(t.ad) + ' reçetesini sil"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>' +
      '<button class="dugme hayalet kucuk" type="button" data-plan="tarif-ekle" data-id="' + esc(t.uuid) + '">' + eylemAd() + '</button></span></div>';
  }
  function receteTaban() {
    const q = kucuk(arama), kcal = $('#suzKcal').value;
    let l = RECETELER.filter((t) => kucuk(t.ad).includes(q));
    if (kcal) { const [a, b] = kcal.split('-').map(Number); l = l.filter((t) => t.kcal >= a && t.kcal < b); }
    return l;
  }
  function kayitliCiz() {
    const taban = receteTaban();
    if (katAlan !== 'tarif') { katAlan = 'tarif'; kategori = kategoriVarsayilan(); }
    const say = {};
    taban.forEach((t) => { const k = receteKategorisi(t); say[k] = (say[k] || 0) + 1; });
    kategoriCiz(say, taban.length);
    const l = kategori ? taban.filter((t) => receteKategorisi(t) === kategori) : taban;
    const uygunsuz = (t) => (kalemUyariK(receteKalemi(t, 1)).length ? 1 : 0);
    l.sort((a, b) => uygunsuz(a) - uygunsuz(b) || a.ad.localeCompare(b.ad, 'tr'));
    $('#sheetBos').hidden = true;
    const katta = RECETELER.length && kategori && taban.length > l.length;
    $('#sheetListe').innerHTML = l.length ? l.map(kayitliSatir).join('') :
      '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-book-bookmark" aria-hidden="true"></i></span><h3>' + (!RECETELER.length ? 'Henüz reçeten yok' : katta ? kategoriAd(kategori) + ' kategorisinde reçeten yok' : 'Bu aramayla reçete yok') + '</h3><p>' + (!katta ? (U.tarifler ? 'Yeni Tarif ile yazdığın ya da Dada Gastro tarifinden uyarladığın reçeteler' : 'Yeni Tarif ile yazdığın reçeteler') + ' burada kalır, başka planlarda da kullanırsın.' : 'Tüm kategorilere geçebilir ya da bu kategoride yeni reçete yazabilirsin.') + '</p><div class="eylem-satiri">' + (!katta ? '' : '<button class="dugme hayalet" type="button" data-plan="kategori-tum">Tüm kategorileri göster</button>') + '<button class="dugme hayalet" type="button" data-plan="tarif-yeni">Yeni reçete yaz</button></div></div>';
  }
  /* Katalog sunucudan: arama, kategori, kalori, diyet, mikro kaynak; sayılar kategori dışı süzgeçten */
  function katalogCiz() {
    const v = sonListe, dn = (c) => (katalogUyari(kaynak, c).length ? 1 : 0);
    kategoriCiz(v.sayilar || {}, v.toplam || 0);
    const l = (v.kalemler || []).slice();
    if (!mikroSuzgec) l.sort((a, b) => dn(a) - dn(b));
    const uygun = l.filter((x) => !dn(x)), uygunsuz = l.filter(dn);
    $('#sheetBos').hidden = l.length > 0;
    $('#sheetBosOgun').hidden = !kategori;
    $('#sheetListe').innerHTML = uygun.map(satirHtml).join('') + (uygunsuz.length ? '<div class="secim-ayrac">Danışanın hassasiyetiyle çakışanlar</div>' + uygunsuz.map(satirHtml).join('') : '');
  }
  function listeCiz() {
    if (kaynak === 'serbest') return;
    if (kaynak === 'tarif' && tarifKaynak === 'yeni') return;
    if (kaynak === 'tarif' && tarifKaynak === 'kayitli') { kayitliCiz(); return; }
    const alan = katKaynak();
    if (alan !== katAlan) { katAlan = alan; kategori = kategoriVarsayilan(); }
    const p = new URLSearchParams();
    if (arama) p.set('q', arama);
    if (kategori) p.set('kategori', kategori);
    if ($('#suzKcal').value) p.set('kcal', $('#suzKcal').value);
    $$('#suzDiyet .cip.aktif').forEach((c) => p.append('diyet[]', c.dataset.deger));
    if (mikroSuzgec && kaynak === 'besin') p.set('mikro', mikroSuzgec.oge);
    const no = ++listeSayac, uc = kaynak === 'besin' ? U.besinler : U.tarifler;
    clearTimeout(listeZaman);
    listeZaman = setTimeout(() => istek(uc + '?' + p.toString()).then((v) => {
      if (no !== listeSayac) return;
      (v.kalemler || []).forEach((c) => { KAT[kaynak][c.id] = c; });
      sonListe = v; katalogCiz();
    }, () => { if (no === listeSayac) { sonListe = { kalemler: [], sayilar: {}, toplam: 0 }; katalogCiz(); DD.toast('Liste yüklenemedi, yeniden dene.', 'hata'); } }), arama ? 250 : 0);
  }
  function sheetOzet() {
    if (!hedefHucre) return;
    const l = S.gunler[hedefHucre.g].ogunler[hedefHucre.o], t = topla(gunKalemleri(S.gunler[hedefHucre.g])), h = makroHedef(), kap = $('#sheetOzet');
    kap.className = 'not ' + sapma(t.kcal, S.hedef_kcal).durum;
    kap.innerHTML = (l.length ? 'Öğün ' + sayi(topla(l).kcal) + ' kcal · ' : '') + 'Gün <b>' + sayi(t.kcal) + ' / ' + sayi(S.hedef_kcal) + ' kcal</b> · P ' + sayi(t.protein) + '/' + sayi(h.protein) + ' · K ' + sayi(t.karb) + '/' + sayi(h.karb) + ' · Y ' + sayi(t.yag) + '/' + sayi(h.yag);
  }
  function kaynakSec(k) {
    kaynak = k;
    $$('#seciciPanel [role=tab]').forEach((t) => { const b = t.dataset.kaynak === k; t.classList.toggle('aktif', b); t.setAttribute('aria-selected', b); t.tabIndex = b ? 0 : -1; });
    const tarif = k === 'tarif', yeni = tarif && tarifKaynak === 'yeni';
    $('#tarifKaynak').hidden = !tarif;
    $$('#tarifKaynak button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.deger === tarifKaynak)));
    $('#tarifSayi').textContent = RECETELER.length;
    $('#yeniTarifAlan').hidden = !yeni;
    $('#serbestAlan').hidden = k !== 'serbest';
    $('#katalogAlan').hidden = k === 'serbest' || yeni;
    if (k === 'serbest' || yeni) return;
    const kayitli = tarif && tarifKaynak === 'kayitli';
    $('#suzDiyet').hidden = kayitli;
    $('#sheetAra').placeholder = kayitli ? 'Reçetelerinde ara' : tarif ? 'Yemek ara, örn. çorba' : 'Besin ara, örn. mercimek';
    katAlan = kayitli ? katAlan : '';
    listeCiz();
  }
  function tarifKaynakSec(d) {
    tarifKaynak = d;
    if (d !== 'yeni') tarifFormTemizle();
    katAlan = '';
    kaynakSec('tarif');
    if (d === 'yeni') $('#ytAd').focus(); else $('#sheetAra').focus();
  }
  const SAYI_ALANI = { kcal: '#ytKcal', protein: '#ytP', karb: '#ytK', yag: '#ytY', lif: '#ytLif' };
  const cipYaz = (kap, l) => $$(kap + ' .cip').forEach((c) => { const a = l.includes(c.dataset.deger); c.classList.toggle('aktif', a); c.setAttribute('aria-pressed', String(a)); });
  function tarifFormTemizle() {
    duzenTarif = null; gastroKaynak = null;
    $('#yeniTarifAlan').reset();
    cipYaz('#ytAlerjen', []);
    $('#ytKategori').innerHTML = '<option value="">Seç</option>' + kategoriSecenekleri(ogunKategori(hedefTip()));
    $('#ytKaynakNot').hidden = true;
    $('#ytVazgec').hidden = true; $('#ytYalniz').hidden = false;
    $('#ytKaydet').innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i> Plana ekle ve kaydet';
  }
  /* Gastro malzemesi tarifin tamamı içindir; gram ve ml porsiyon sayısına bölünür, ölçüsüz satır olduğu gibi kalır */
  const malzemeMetni = (m, porsiyon) => {
    const x = String(m), n = +porsiyon || 1, e = x.match(/^(\d+(?:[.,]\d+)?)\s*(g|ml)\s+(.+)$/);
    return e && n > 1 ? sayi(parseFloat(e[1].replace(',', '.')) / n) + ' ' + e[2] + ' ' + e[3] : x;
  };
  const gastroKategorisi = (g) => ({ Kahvaltılık: 'kahvaltilik', 'Yumurta Tarifleri': 'kahvaltilik', Ekmek: 'kahvaltilik', Reçel: 'kahvaltilik', Çorba: 'corba', Salata: 'salata', Meze: 'salata', Atıştırmalık: 'ara-ogun', 'Meyve Tarifleri': 'ara-ogun', 'Sandviç, Burger ve Dürüm': 'ara-ogun', 'Hamur İşi': 'ara-ogun', Tatlı: 'tatli', 'Kek ve Pasta': 'tatli', Kurabiye: 'tatli', 'Dondurma ve Soğuk Tatlılar': 'tatli', İçecek: 'icecek' }[g.kategori] || (g.kategori ? 'ana-yemek' : ''));
  /* Dada Gastro tarifinden reçete başlatma: değerler, malzemeler, adımlar kopyalanır; kaynak kayıtta kalır, Gastro tarifi değişmez */
  function gastroUyarla(id) {
    const g = KAT.tarif[id];
    if (!g) return;
    tarifKaynak = 'yeni'; kaynakSec('tarif');
    tarifFormTemizle();
    gastroKaynak = { tur: 'gastro', id: g.id, ad: g.ad };
    $('#ytAd').value = g.ad + ' (uyarlama)';
    $('#ytMalzeme').value = (g.malzemeler || []).map((m) => malzemeMetni(m, g.porsiyon)).join('\n');
    $('#ytAdim').value = (g.adimlar || []).map((a, i) => (i + 1) + '. ' + a).join('\n');
    Object.keys(SAYI_ALANI).forEach((a) => { $(SAYI_ALANI[a]).value = g[a] != null ? Math.round(g[a] * 10) / 10 : ''; });
    $('#ytKategori').value = gastroKategorisi(g) || $('#ytKategori').value;
    cipYaz('#ytAlerjen', []);
    $('#ytKaynakMetin').innerHTML = '<b>Dada Gastro: ' + esc(g.ad) + '</b> tarifinden kopyalandı. Değerler ve malzemeler bir porsiyona göredir; malzemeyi ve değerleri danışanına göre düzenle. Gastro tarifi değişmez.';
    $('#ytKaynakNot').hidden = false;
    $('#ytAd').focus(); $('#ytAd').select();
  }
  function tarifDuzenle(uuid) {
    const t = RECETELER.find((x) => x.uuid === uuid);
    if (!t) return;
    tarifKaynak = 'yeni'; kaynakSec('tarif');
    duzenTarif = uuid;
    gastroKaynak = t.kaynak || null;
    $('#ytAd').value = t.ad; $('#ytKategori').value = receteKategorisi(t); $('#ytMalzeme').value = (t.malzemeler || []).join('\n'); $('#ytAdim').value = t.hazirlanis || '';
    Object.keys(SAYI_ALANI).forEach((a) => { $(SAYI_ALANI[a]).value = t[a] || ''; });
    cipYaz('#ytAlerjen', t.alerjenler || []);
    $('#ytVazgec').hidden = false; $('#ytYalniz').hidden = true;
    $('#ytKaydet').textContent = 'Değişiklikleri kaydet';
    $('#ytAd').focus();
  }
  function formGecerli(kap) {
    let ilk = null;
    $$('.alan .alan-girdi,.alan .alan-secim,.alan .alan-metin', kap).forEach((g) => { if (g.offsetParent !== null && window.DM_ALAN_DENETLE && !window.DM_ALAN_DENETLE(g) && !ilk) ilk = g; });
    if (ilk) { ilk.focus(); DD.toast('Kaydedilmedi, zorunlu alanları doldur.', 'hata'); }
    return !ilk;
  }
  function tarifKaydet(yalniz) {
    if (!formGecerli($('#yeniTarifAlan'))) return;
    const say = (s) => ($(s).value === '' ? null : parseFloat($(s).value) || 0);
    const govde = {
      ad: $('#ytAd').value.trim(), kategori: $('#ytKategori').value, kalori: say('#ytKcal') || 0, protein: say('#ytP'), karbonhidrat: say('#ytK'), yag: say('#ytY'), lif: say('#ytLif'),
      malzemeler: $('#ytMalzeme').value.split('\n').map((x) => x.trim()).filter(Boolean), hazirlanis: $('#ytAdim').value.trim(),
      alerjenler: $$('#ytAlerjen .cip.aktif').map((c) => c.dataset.deger), kaynak_tarif_id: gastroKaynak && gastroKaynak.id ? gastroKaynak.id : null,
    };
    const duzen = duzenTarif;
    istek(duzen ? ADRES(U.recete, '__RECETE__', duzen) : U.receteler, duzen ? 'PUT' : 'POST', govde).then((v) => {
      const t = v.recete;
      if (duzen) { RECETELER = RECETELER.map((x) => (x.uuid === duzen ? t : x)); tarifKaynakSec('kayitli'); DD.toast(v.mesaj); return; }
      RECETELER = [t].concat(RECETELER);
      if (yalniz) { tarifKaynakSec('kayitli'); DD.toast(v.mesaj); return; }
      const y = receteKalemi(t, 1), yerlesti = kalemYerlestir(y);
      if (!yerlesti) { S.gunler[hedefHucre.g].ogunler[hedefHucre.o].push(y); degisti(); sheetOzet(); }
      const uy = kalemUyariK(y);
      tarifKaynak = 'kayitli'; tarifFormTemizle();
      if (!yerlesti) kaynakSec('tarif');
      DD.toast(uy.length ? hassasiyetAd(uy[0]) + ': tarif eklendi, uyarı listesine düştü.' : '“' + t.ad + '” öğüne eklendi, Reçetelerim listene kaydedildi.', uy.length ? 'uyari' : undefined);
    }, (h) => DD.toast(hataMetni(h), 'hata'));
  }
  function tarifSil(uuid) {
    const t = RECETELER.find((x) => x.uuid === uuid);
    if (!t) return;
    window.DM_ONAY('Reçete silinsin mi?', '“' + t.ad + '” Reçetelerim listenden kalkar. Plana eklenmiş kopyalar yerinde kalır.', 'Sil', (ok) => {
      if (!ok) return;
      istek(ADRES(U.recete, '__RECETE__', uuid), 'DELETE').then((v) => { RECETELER = RECETELER.filter((x) => x.uuid !== uuid); kaynakSec('tarif'); DD.toast(v.mesaj); }, (h) => DD.toast(hataMetni(h), 'hata'));
    });
  }
  /* Drawer örtüsüz açılır: ızgara görünür kalır, başka hücreye tıklayınca hedef değişir */
  function seciciAc(g, o, mikro) {
    hedefHucre = { g, o };
    mikroSuzgec = mikro || null;
    const og = S.ogun_duzeni.find((x) => x.id === o), odak = (k) => kalemCumle(S.gunler[k.g].ogunler[k.o][k.k]);
    $('#sheetBaslik').textContent = altHedef ? 'Alternatif seç · ' + odak(altHedef) : degistirHedef ? 'Değiştir · ' + odak(degistirHedef) : gunAd(g) + ' · ' + og.ad + ' · ' + DD.bicim.saat(og.saat) + (mikro ? ' · ' + mikro.ad : '');
    arama = ''; $('#sheetAra').value = '';
    katAlan = ''; kategori = ''; $('#suzKcal').value = '';
    $$('#suzDiyet .cip').forEach((c) => { c.classList.remove('aktif'); c.setAttribute('aria-pressed', 'false'); });
    if (tarifKaynak === 'yeni') tarifKaynak = TARIF_VARSAYILAN;
    tarifFormTemizle();
    kaynakSec(mikro ? 'besin' : kaynak === 'serbest' ? 'tarif' : kaynak);
    sheetOzet();
    $('#seciciPanel').hidden = false;
    $('#sheetAra').focus();
    if (secGun !== g) { secGun = g; izgaraCiz(); if (gorunum === 'gun') gunCiz(); }
  }
  function kalemYerlestir(y) {
    if (altHedef) {
      const a = altHedef; altHedef = null;
      delete y.alternatif;
      S.gunler[a.g].ogunler[a.o][a.k].alternatif = y;
      $('#seciciPanel').hidden = true; degisti(); kalemAc(a.g, a.o, a.k);
      return true;
    }
    if (degistirHedef) {
      const a = degistirHedef; degistirHedef = null;
      S.gunler[a.g].ogunler[a.o][a.k] = y;
      $('#seciciPanel').hidden = true; degisti(); DD.toast('Kalem değiştirildi.');
      return true;
    }
    return false;
  }

  /* ── Kalem penceresi ───────────────────────────────────────────────── */
  function kalemCiz() {
    const { g, o, k: ki } = acikKalem, k = S.gunler[g].ogunler[o][ki], serbest = k.tur === 'serbest', c = k.tur === 'besin' ? KAT.besin[k.besin_id] : null, d = kalemDeger(k), uy = kalemUyariK(k);
    $('#kalemBaslik').textContent = kalemAd(k);
    const notlar = uy.map((h) => '<div class="uyari-kutu uyari"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span><b>' + esc(hassasiyetAd(h)) + '.</b> Bu kalem danışanın hassasiyetiyle eşleşiyor.</span></div>').join('');
    const t = k.tur === 'tarif' ? KAT.tarif[k.tarif_id] : null, gorsel = t && t.gorsel;
    const sirala = '<div class="eylem-satiri"><button class="dugme hayalet kucuk" type="button" data-plan="kalem-tasi" data-yon="-1"' + (ki ? '' : ' disabled') + '><i class="fa-solid fa-arrow-up" aria-hidden="true"></i> Yukarı</button><button class="dugme hayalet kucuk" type="button" data-plan="kalem-tasi" data-yon="1"' + (ki < S.gunler[g].ogunler[o].length - 1 ? '' : ' disabled') + '><i class="fa-solid fa-arrow-down" aria-hidden="true"></i> Aşağı</button></div>';
    if (serbest && !$('#kalemSerbest')) {
      const alan = (ad, et, tip) => '<div class="alan"><label class="alan-etiket" for="ks' + ad + '">' + et + '</label><input class="alan-girdi" id="ks' + ad + '" type="' + tip + '" min="0" data-serbest="' + ad + '" value="' + esc(k[ad]) + '"></div>';
      $('#kalemGovde').innerHTML = '<div id="kalemSerbest"><div class="alan-izgara c2">' + alan('ad', 'Kalem adı', 'text') + alan('olcu', 'Ölçü', 'text') + alan('kcal', 'Enerji (kcal)', 'number') + alan('protein', 'Protein (g)', 'number') + alan('karb', 'Karbonhidrat (g)', 'number') + alan('yag', 'Yağ (g)', 'number') + '</div></div><div id="kalemSira"></div><div id="kalemAlt"></div><div id="kalemNot"></div>';
    } else if (!serbest && !$('#kalemMiktar')) {
      const p = c && k.porsiyon_id ? (c.porsiyonlar || []).find((x) => x.id === k.porsiyon_id) : null, ilk = c && (c.porsiyonlar || [])[0];
      $('#kalemGovde').innerHTML = (gorsel ? '<span class="gorsel-bant kisa"><img src="' + esc(gorsel) + '" alt=""></span>' : '') + '<div class="alan"><label class="alan-etiket" for="kalemMiktar">Miktar <span class="istege-bagli">' + (k.tur === 'besin' ? (p ? esc(p.birim) : 'gram') : 'porsiyon') + '</span></label>' +
        '<span class="adet"><button type="button" data-yon="azalt" aria-label="Azalt"><i class="fa-solid fa-minus" aria-hidden="true"></i></button><input id="kalemMiktar" type="number" min="' + adim(k) + '" step="' + adim(k) + '" value="' + k.miktar + '"><button type="button" data-yon="artir" aria-label="Artır"><i class="fa-solid fa-plus" aria-hidden="true"></i></button></span>' +
        (k.tur === 'besin' && (p || ilk) ? '<p class="alan-yardim"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>' + esc((p || ilk).ad) + ' = ' + sayi((p || ilk).gram) + ' ' + esc(c.temel_birim) + '</span></p>' : '') + '</div><div class="deger-liste" id="kalemDeger"></div><div id="kalemSira"></div><div id="kalemAlt"></div><div id="kalemNot"></div>';
    }
    $('#kalemSira').innerHTML = sirala;
    if (!serbest) $('#kalemDeger').innerHTML = '<div class="deger-satir"><span>Enerji</span><b>' + sayi(d.kcal) + ' kcal</b></div><div class="deger-satir"><span>Protein</span><b>' + sayi(d.protein, 1) + ' g</b></div><div class="deger-satir"><span>Karbonhidrat</span><b>' + sayi(d.karb, 1) + ' g</b></div><div class="deger-satir"><span>Yağ</span><b>' + sayi(d.yag, 1) + ' g</b></div>';
    $('#kalemNot').innerHTML = notlar;
    $('#kalemAlt').innerHTML = k.alternatif ?
      '<div class="ayar-satir"><span class="as-ikon"><i class="fa-solid fa-right-left" aria-hidden="true"></i></span><span class="as-metin"><b>veya ' + esc(kalemCumle(k.alternatif)) + '</b><span>Toplamı ilk seçenek belirler.</span></span><span class="as-eylem"><button class="ikon-dugme yikici" type="button" data-plan="alt-sil" aria-label="Alternatifi kaldır"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></span></div>' :
      '<button class="dugme hayalet kucuk" type="button" data-plan="alt-ac"><i class="fa-solid fa-right-left" aria-hidden="true"></i> Alternatif ekle</button>';
  }
  function kalemAc(g, o, k) {
    acikKalem = { g, o, k };
    if (secGun !== g) { secGun = g; izgaraCiz(); if (gorunum === 'gun') gunCiz(); }
    $('#kalemGovde').innerHTML = '';
    kalemCiz();
    DD.ac('#kalemModal');
  }

  /* ── Kopyalama: gün, öğün, tek kalem (kaynak bu plan; başka plan ve şablon gövdesi uçtan) ─────────── */
  const kaynakPlanlar = () => (V.planlar || []).map((p) => ({ id: 'p:' + p.uuid, uuid: p.uuid, ad: p.ad, bas: p.baslangic })).concat((V.sablonlar || []).map((p) => ({ id: 's:' + p.uuid, uuid: p.uuid, ad: 'Şablon: ' + p.ad })));
  const kaynakGovdeleri = {}, kaynakDuzenleri = {};
  const kopyaGunleri = () => { const v = $('#kopyaPlan').value; return v ? (kaynakGovdeleri[v] || []) : S.gunler; };
  const gunTopla = (g) => topla(Object.values(g.ogunler).flat()).kcal;
  function kopyaKaynakCiz(sec) {
    const l = kopyaGunleri(), secili = kaynakPlanlar().find((x) => x.id === $('#kopyaPlan').value);
    const etiket = (i) => (!secili ? gunAd(i) : secili.bas ? GUNLER[haftaGunu(secili.bas, i)] : (i + 1) + '. gün');
    $('#kopyaKaynak').innerHTML = l.map((_, i) => '<option value="' + i + '"' + (i === sec ? ' selected' : '') + '>' + etiket(i) + ' (' + sayi(gunTopla(l[i])) + ' kcal)</option>').join('');
    kopyaHedefCiz();
  }
  function kopyaPlanSec() {
    const v = $('#kopyaPlan').value, p = kaynakPlanlar().find((x) => x.id === v);
    if (!v || kaynakGovdeleri[v]) { kopyaKaynakCiz(0); return; }
    istek(ADRES(U.govde, '__PLAN__', p.uuid)).then((g) => { katalogBirlestir(g.katalog); kaynakGovdeleri[v] = g.gunler; kaynakDuzenleri[v] = g.ogun_duzeni || []; kopyaKaynakCiz(0); }, (h) => DD.toast(hataMetni(h), 'hata'));
  }
  const kopyaTuru = () => (kopyaKalem ? 'kalem' : $('#kopyaTur [aria-pressed=true]').dataset.deger);
  function kopyaTurSec(t) {
    $$('#kopyaTur button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.deger === t)));
    const kalem = !!kopyaKalem;
    $('#kopyaTurAlan').hidden = kalem;
    $('#kopyaKaynakAlan').hidden = kalem;
    $('#kopyaOgunKaynakAlan').hidden = kalem;
    $('#kopyaOgunAlan').hidden = !kalem && t !== 'ogun';
    $('#kopyaKip').hidden = kalem;
    $('#kopyaKalemKip').hidden = !kalem;
    $('#kopyaKipEtiket').textContent = kalem ? 'İşlem' : 'Hedefteki kalemler';
    $('#kopyaBaslik').textContent = kalem ? kalemCumle(S.gunler[kopyaKalem.g].ogunler[kopyaKalem.o][kopyaKalem.k]) : t === 'ogun' ? 'Öğünü kopyala' : 'Günü kopyala';
    kopyaHedefCiz();
  }
  function kopyaAc(g, o, kalem) {
    kopyaKalem = kalem || null;
    const secenek = acikOgunler().map((x) => '<option value="' + x.id + '">' + esc(x.ad) + ' · ' + esc(DD.bicim.saat(x.saat)) + '</option>').join('');
    $('#kopyaOgunKaynak').innerHTML = secenek; $('#kopyaOgunHedef').innerHTML = secenek;
    if (o) { $('#kopyaOgunKaynak').value = o; $('#kopyaOgunHedef').value = o; }
    $('#kopyaPlan').innerHTML = '<option value="">Bu plan</option>' + kaynakPlanlar().map((p) => '<option value="' + esc(p.id) + '">' + esc(p.ad) + '</option>').join('');
    kopyaKaynakCiz(g == null ? secGun : g);
    kopyaTurSec(o ? 'ogun' : 'gun');
    DD.ac('#kopyaModal');
  }
  function kopyaHedefCiz() {
    const k = +$('#kopyaKaynak').value, buPlan = !$('#kopyaPlan').value, tur = kopyaTuru();
    const ayniOgun = tur === 'gun' || $('#kopyaOgunKaynak').value === $('#kopyaOgunHedef').value;
    $('#kopyaHedef').innerHTML = S.gunler.map((_, i) => gunAd(i)).map((a, i) => (buPlan && ayniOgun && i === k && !kopyaKalem ? '' : '<button class="cip" type="button" data-deger="' + i + '" aria-pressed="false">' + a + '</button>')).join('');
    kopyaOnayCiz();
  }
  function kopyaOnayCiz() {
    const n = $$('#kopyaHedef .cip.aktif').length;
    $('#kopyaOnay').textContent = n ? n + ' güne kopyala' : 'Kopyala';
  }
  function kopyaHizli(d) {
    const k = +$('#kopyaKaynak').value, n = S.gunler.length;
    const hedef = d === 'tumu' ? S.gunler.map((_, i) => i) : d === 'hafta-ici' ? gunGrubu(false) : [1, 2, 3].filter((x) => x < n).map((x) => (k + x) % n);
    $$('#kopyaHedef .cip').forEach((b) => { const a = hedef.includes(+b.dataset.deger); b.classList.toggle('aktif', a); b.setAttribute('aria-pressed', String(a)); });
    kopyaOnayCiz();
  }
  function kopyala() {
    const hedefler = $$('#kopyaHedef .cip.aktif').map((b) => +b.dataset.deger);
    if (!hedefler.length) { DD.toast('En az bir hedef gün seç.', 'uyari'); return; }
    const ho = $('#kopyaOgunHedef').value;
    if (kopyaKalem) {
      const a = kopyaKalem, l = S.gunler[a.g].ogunler[a.o], k = l[a.k], tasi = $('#kopyaKalemKip [aria-pressed=true]').dataset.deger === 'tasi';
      hedefler.forEach((h) => S.gunler[h].ogunler[ho].push(kopya(k)));
      if (tasi) l.splice(a.k, 1);
      kopyaKalem = null;
      DD.kapat($('#kopyaModal')); degisti();
      DD.toast(tasi ? 'Kalem taşındı.' : 'Kalem ' + hedefler.length + ' güne kopyalandı.');
      return;
    }
    const k = +$('#kopyaKaynak').value, kip = $('#kopyaKip [aria-pressed=true]').dataset.deger, kaynakGun = kopyaGunleri()[k], ogunKipi = kopyaTuru() === 'ogun', ko = $('#kopyaOgunKaynak').value;
    if (!kaynakGun) { DD.toast('Kaynakta kopyalanacak kalem yok.', 'uyari'); return; }
    const eslesme = ogunKipi ? [[ko, ho]] : Object.keys(kaynakGun.ogunler).map((o) => [o, o]);
    if (!eslesme.some(([a]) => (kaynakGun.ogunler[a] || []).length)) { DD.toast('Kaynakta kopyalanacak kalem yok.', 'uyari'); return; }
    const kaynakDuzen = kaynakDuzenleri[$('#kopyaPlan').value] || [];
    eslesme.forEach(([, b]) => yuvaGarantile(b, kaynakDuzen.find((o) => o.id === b)));
    hedefler.forEach((h) => eslesme.forEach(([a, b]) => {
      const l = kopya(kaynakGun.ogunler[a] || []);
      S.gunler[h].ogunler[b] = kip === 'yaz' ? l : S.gunler[h].ogunler[b].concat(l);
    }));
    DD.kapat($('#kopyaModal'));
    degisti();
    DD.toast((ogunKipi ? 'Öğün ' : '') + hedefler.length + ' güne kopyalandı.');
  }
  const kalemKimligi = (x) => x.tur + ':' + (x.besin_id || x.tarif_id || x.recete_id || x.ad);
  function tumGunlere(a) {
    const k = S.gunler[a.g].ogunler[a.o][a.k];
    let n = 0;
    S.gunler.forEach((g, i) => {
      if (i === a.g || g.ogunler[a.o].some((x) => kalemKimligi(x) === kalemKimligi(k))) return;
      g.ogunler[a.o].push(kopya(k)); n++;
    });
    degisti();
    DD.toast(n ? 'Kalem ' + n + ' güne eklendi.' : 'Kalem zaten bütün günlerde var.', n ? undefined : 'uyari');
  }

  /* ── Şablon, önceki plan, program ──────────────────────────────────── */
  // Prototip `secenekHtml`: görseli olan seçenek (Hazır şablonlar = programın kapağı) ikon yerine görsel basar.
  const secenekHtml = (s, plan) => '<button class="secenek" type="button" data-plan="' + plan + '" data-id="' + esc(s.id) + '">' + (s.gorsel ? '<img src="' + esc(s.gorsel) + '" alt="" loading="lazy">' : '<i class="fa-solid ' + (s.ikon || 'fa-layer-group') + '" aria-hidden="true"></i>') + '<span>' + esc(s.ad) + '<small>' + esc(s.alt) + '</small></span></button>';
  // D7 P-P2 (Beyar 11.11 seçenek b): "Hazır şablonlar" = yayındaki, gün menüsü olan programlar (kimlik `p:<sürüm>`; gövde program ucundan).
  // 7f-plan A1: yalnız değerli (her kalemi besine/tarife bağlı) program; etiket prototip `sablonCiz` gibi "ad · 1.800 kcal".
  const hazirSablonlar = () => (V.programlar || []).filter((p) => p.degerli).map((p) => ({ id: 'p:' + p.id, program: p, ad: p.ad + (p.hedef_kcal ? ' · ' + sayi(p.hedef_kcal) + ' kcal' : p.enerji ? ' · ' + p.enerji : ''), alt: p.aciklama || p.gun + ' gün · yayındaki program', gorsel: p.gorsel || '' }));
  // Beyar K180: "Hazır şablonlar" ve "Programdan Başla" boşken gizlenmez — prototipin `.bos-durum` kalıbı + "Boş planla başla"
  // (metinler sunucudan `bos_metin`, `lang/{dil}/panel_plan_bos.php`; düğme başlangıçtaki "Boş plan" ile aynı eylem, pencereyi kapatır).
  const BM = V.bos_metin || {};
  const bosDurum = (ikon, baslik, ad) => '<div class="bos-durum kart-ici" data-plan-bos="' + ad + '"><span class="bos-ikon"><i class="fa-solid ' + ikon + '" aria-hidden="true"></i></span><h3>' + esc(baslik || '') + '</h3><p>' + esc(BM.metin || '') + '</p>'
    + '<button class="dugme birincil" type="button" data-plan="bos-basla" data-kapat><i class="fa-solid fa-table-cells" aria-hidden="true"></i> ' + esc(BM.dugme || '') + '</button></div>';
  function sablonCiz() {
    const l = (V.sablonlar || []).map((s) => ({ id: s.uuid, ad: s.ad + (s.kcal ? ' · ' + sayi(s.kcal) + ' kcal' : ''), alt: s.aciklama || (s.gun + ' gün · Kendi şablonun') }));
    const h = hazirSablonlar();
    const grup = (ad, x) => (x.length ? '<p class="alan-yardim"><b>' + ad + '</b></p>' + x.map((s) => secenekHtml(s, 'sablon-sec')).join('') : '');
    $('#sablonBaslik').textContent = sablonGun == null ? 'Şablondan Doldur' : gunAd(sablonGun) + ' gününü doldur';
    $('#sablonListe').innerHTML = grup('Kendi şablonlarım', l) + (h.length ? grup('Hazır şablonlar', h)
      : '<p class="alan-yardim"><b>Hazır şablonlar</b></p>' + bosDurum('fa-layer-group', BM.sablon_baslik, 'sablon'));
  }
  /* 7f-akis (önizleme bulgusu 2): plan adı şablon/program/kopya uygulanınca yalnız elle yazılmamışsa yenilenir. Ad otomatik sayılır:
     boşsa, bu sayfada en son otomatik verilen adsa ya da listelerdeki bir şablon/program/kopya adıyla aynıysa (kayıtlı planı açıp
     başka şablon uygulayınca da). Ad kutusuna yazılınca elle sayılır ve korunur (kutu boşaltılırsa yeniden otomatik). */
  let otoAd = '', adElle = false;
  const otomatikAdlar = () => new Set([...(V.programlar || []).map((p) => p.ad), ...(V.sablonlar || []).map((p) => p.ad), ...(V.planlar || []).map((p) => p.ad + ' (kopya)')]);
  function adAta(ad) {
    if (!ad) return;
    if (!S.ad.trim() || (!adElle && (S.ad === otoAd || otomatikAdlar().has(S.ad)))) { S.ad = ad; otoAd = ad; adElle = false; }
  }
  const govdeGetir = (uuid) => istek(ADRES(U.govde, '__PLAN__', uuid)).then((g) => { katalogBirlestir(g.katalog); return g; });
  function govdeUygula(g, adEki) {
    duzenBirlestir(g.ogun_duzeni, g.gunler);
    S.gunler = g.gunler.map((x) => gunAl(x));
    if (g.hedef_kcal) S.hedef_kcal = g.hedef_kcal;
    if (g.makro) S.makro = kopya(g.makro);
    adAta(g.ad + (adEki || ''));
    secGun = 0; haftaSayfa = 0; kirli = true;
  }
  function sablonKaydet() {
    if (!dolu()) { DD.toast('Şablon için plana en az bir kalem ekle.', 'uyari'); return; }
    kaydet(false).then((tamam) => {
      if (!tamam) return;
      istek(ADRES(U.sablon_yolu, '__PLAN__', S.uuid), 'POST').then((v) => { V.sablonlar = [v.sablon].concat(V.sablonlar || []); DD.toast(v.mesaj); }, (h) => DD.toast(hataMetni(h), 'hata'));
    });
  }
  /* 7f-panel-2: seçenek ikonu ve alt satırı prototipteki gibi (`panel-b-olustur.js` `programCiz`/`oncekiCiz`/`sablonCiz`: kapak yoksa
     fa-layer-group; program "N gün · enerji · yayımlanan N gün, besin ve gram ile"; şablonda açıklama). */
  function programCiz() {
    const l = V.programlar || [];
    $('#programListe').innerHTML = (l.length ? l.map((p) => secenekHtml({ id: p.id, ad: p.ad, alt: p.gun + ' gün · ' + (p.enerji ? p.enerji + ' · ' : '') + (p.degerli ? 'yayımlanan ' + p.gun + ' gün, besin ve gram ile' : p.gun + ' gün, menü metni (değer girilmeli)') }, 'program-sec')).join('') : bosDurum('fa-list-check', BM.program_baslik, 'program')) +
      '<p class="alan-yardim"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>Gün gün menüsü yayında olan programlar listelenir. Öteki programların menüsü üye satın alınca açılır, buraya aktarılamaz.</span></p>';
  }
  function programUygula(p, modal) {
    istek(ADRES(U.program, '__SURUM__', p.id)).then((v) => {
      katalogBirlestir(v.katalog);
      const n = SURELER.includes(v.gun_sayisi) ? v.gun_sayisi : 7;
      duzenBirlestir(v.ogun_duzeni, v.gunler);
      S.gunler = bosGunler(n);
      v.gunler.slice(0, n).forEach((g, i) => { S.gunler[i] = gunAl(g); });
      if (!S.uuid) S.kaynak = 'program:' + p.id;
      adAta(v.ad || p.ad);
      // 7f-plan A1: hazır şablon planın hedefini şablonun değerine çeker (prototip `sablonUygula` `S.hedef_kcal = s.kcal`).
      const sablon = modal === '#sablonModal';
      if (sablon && v.hedef_kcal) S.hedef_kcal = v.hedef_kcal;
      secGun = 0; haftaSayfa = 0; kirli = true;
      DD.kapat($(modal || '#programModal')); formDoldur(); ciz();
      if (sablon) { DD.toast('“' + (v.ad || p.ad) + '” şablonu ızgaraya uygulandı.' + (v.serbest ? ' Değeri olmayan kalem serbest kalem olarak geldi.' : '')); return; }
      const bosKalan = n - Math.min(n, v.dolu_gun || 0);
      // Prototip `programUygula` tostu: değerli programda aktarılan gün, metin menüde uyarı.
      if (!p.degerli && v.serbest) { DD.toast('“' + (v.ad || p.ad) + '” menüsü serbest kalem olarak aktarıldı. Programda besin değeri yayımlanmadığı için değerleri gir ya da kalemi katalogdan değiştir.', 'uyari'); return; }
      DD.toast('“' + (v.ad || p.ad) + '”: yayımlanan ' + (v.dolu_gun || 0) + ' gün aktarıldı' + (bosKalan ? ', kalan ' + bosKalan + ' gün boş.' : '.') + (v.serbest ? ' Değeri olmayan kalem serbest kalem olarak geldi.' : ''));
    }, (h) => DD.toast(hataMetni(h), 'hata'));
  }
  function oncekiCiz() {
    const l = (V.planlar || []).slice().sort((a, b) => (b.iliski === S.iliski ? 1 : 0) - (a.iliski === S.iliski ? 1 : 0));
    $('#oncekiListe').innerHTML = l.length ? l.map((p) => secenekHtml({ id: p.uuid, ad: p.ad, alt: (p.danisan ? p.danisan + ' · ' : '') + (p.kcal ? sayi(p.kcal) + ' kcal · ' : '') + planDurum(p.durum).ad }, 'onceki-sec')).join('') :
      '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i></span><h3>Kayıtlı plan yok</h3><p>Kaydettiğin planlar burada listelenir.</p></div>';
  }
  /* d7 P-P3: prototipin öğün penceresinde "Ek öğün ekle" yok; düğme yalnız beş yuvadan fazlası olan (eski formdan gelen) planda kalır */
  const PROTOTIP_YUVA = 5;
  function ogunCiz() {
    const ekle = $('#ogunEkle');
    if (ekle) ekle.hidden = S.ogun_duzeni.length <= PROTOTIP_YUVA;
    $('#ogunListe').innerHTML = S.ogun_duzeni.map((o, i) =>
      '<div class="ogun-sutun' + (o.acik ? '' : ' kapali') + '"><span class="as-ikon"><i class="fa-solid ' + o.ikon + '" aria-hidden="true"></i></span><b>' + esc(o.ad) + '</b>' +
      '<input class="alan-girdi" type="time" value="' + esc(o.saat) + '" data-ogun-saat="' + i + '" aria-label="' + esc(o.ad) + ' saati">' +
      '<label class="anahtar"><input type="checkbox" data-ogun-acik="' + i + '"' + (o.acik ? ' checked' : '') + ' aria-label="' + esc(o.ad) + ' açık"><span class="anahtar-ray"></span></label></div>').join('');
  }

  /* ── Önizleme: danışanın Beslenme Planım'da göreceği metin ─────────── */
  /* D7 11.11 ortak öğün kalemleri: üyenin `<x-v2.ogun-kalemleri>` satırıyla aynı işaretleme (ad · soluk ölçü "1 kupa · 150 g" · sağda
     kcal; `canli-ek.css`), sayı ile birim arasında bölünmez boşluk. `yerine` doluysa "veya … yerine" satırı. */
  const NB = '\u00a0', bolunmez = (m) => String(m || '').replace(/(\d)\s+(?=\S)/g, '$1' + NB);
  function okSatir(k, yerine) {
    const p = kalemParca(k), olcu = bolunmez([p.on, p.son.replace(/^\(|\)$/g, '')].filter(Boolean).join(' · '));
    return '<li class="ok-satir' + (yerine ? ' ok-veya' : '') + '"><span class="ok-ad">' + (yerine ? '<small>veya ' + esc(yerine) + ' yerine</small> ' : '') + esc(p.ad) + '</span>' +
      (olcu ? '<span class="ok-olcu">' + esc(olcu) + '</span>' : '') + '<span class="ok-kcal">' + sayi(kalemDeger(k).kcal) + NB + 'kcal</span></li>';
  }
  function onizleCiz() {
    const g = S.gunler[onizGun], t = topla(gunKalemleri(g)), dn = danisanAd();
    $('#onizleGovde').innerHTML = '<p class="alan-yardim"><i class="fa-solid fa-eye" aria-hidden="true"></i><span>' + (dn ? esc(dn) + ' planı' : 'Danışan') + ' Beslenme Planım ekranında böyle görür. Henüz kaydedilmemiş değişiklikler dahildir.</span></p>' +
      '<div class="deger-liste"><div class="deger-satir"><span>Plan</span><b>' + esc(S.ad || 'Adsız plan') + '</b></div><div class="deger-satir"><span>Diyetisyenin</span><b>' + esc(V.diyetisyen || '') + '</b></div><div class="deger-satir"><span>Hedef</span><b>' + sayi(S.hedef_kcal) + ' kcal/gün</b></div></div>' +
      (S.danisana_not ? '<div class="bilgi-notu"><i class="fa-solid fa-comment-medical" aria-hidden="true"></i><p>' + esc(S.danisana_not) + '</p></div>' : '') +
      '<div class="gun-sekme">' + S.gunler.map((_, i) => '<button type="button" data-plan="oniz-gun" data-g="' + i + '" aria-pressed="' + (i === onizGun) + '">' + gunKisa(i) + ' ' + gunTarihi(i) + '</button>').join('') + '</div>' +
      '<div>' + acikOgunler().map((o) => {
        const l = g.ogunler[o.id];
        return '<div class="oniz-ogun"><span><b>' + esc(DD.bicim.saat(ogunSaati(g, o) || o.saat)) + '</b><small>' + esc(o.ad) + '</small></span>' + (l.length ? '<ul class="ogun-kalemleri">' + l.map((k) => okSatir(k) + (k.alternatif ? okSatir(k.alternatif, kalemAd(k)) : '')).join('') + '</ul>' : '<ul><li><small>Bu öğün için kalem yok.</small></li></ul>') + '<b class="ok-toplam">' + sayi(topla(l).kcal) + NB + 'kcal</b></div>';
      }).join('') + '</div>' +
      '<div class="deger-satir"><span>Gün toplamı</span><b>' + sayi(t.kcal) + ' / ' + sayi(S.hedef_kcal) + ' kcal</b></div>';
  }

  /* ── Alışveriş listesi: planın malzemeleri toplanır, reyona göre gruplanır ── */
  const GRUPLAR = [
    ['Sebze ve meyve', ['domates', 'biber', 'salatalık', 'marul', 'roka', 'soğan', 'sarımsak', 'havuç', 'kabak', 'patlıcan', 'ıspanak', 'pırasa', 'patates', 'mantar', 'limon', 'muz', 'elma', 'portakal', 'çilek', 'armut', 'kivi', 'nar ', 'üzüm', 'maydanoz', 'dereotu', 'avokado', 'mandalina', 'şeftali', 'brokoli', 'karnabahar', 'taze']],
    ['Et, tavuk, balık', ['tavuk', 'piliç', 'hindi', 'dana', 'kıyma', 'levrek', 'somon', 'ton balığı', 'uskumru', 'alabalık', 'karides']],
    ['Süt ürünleri ve yumurta', ['süt', 'yoğurt', 'peynir', 'kefir', 'ayran', 'yumurta', 'tereyağ']],
    ['Tahıl ve baklagil', ['ekmek', 'bulgur', 'pirinç', 'makarna', 'yulaf', 'kinoa', 'mercimek', 'nohut', 'fasulye', 'barbunya', 'buğday', 'kuskus', 'mısır', 'irmik', 'un']],
    ['Kuruyemiş ve yağ', ['ceviz', 'badem', 'fındık', 'kaju', 'fıstık', 'zeytinyağı', 'zeytin', 'ayçiçek', 'tahin', 'susam']],
  ];
  const BAHARAT = ['karabiber', 'pul biber', 'salça', 'tuz', 'kimyon', 'kekik', 'nane', 'tarçın', 'sirke', 'ekşisi', 'baharat', 'zerdeçal', 'sumak'];
  const grubu = (ad) => {
    const a = kucuk(ad) + ' ';
    if (BAHARAT.some((k) => a.includes(k))) return 'Baharat ve diğer';
    const e = GRUPLAR.find((x) => x[1].some((k) => a.includes(k)));
    return e ? e[0] : 'Baharat ve diğer';
  };
  function alisverisListe() {
    const h = new Map(), ekle = (ad, gram, metin) => {
      const temiz = String(ad).replace(/\s*\(.*$/, ''), anahtar = kucuk(temiz);
      const e = h.get(anahtar) || { ad: temiz, gram: 0, metin: new Set() };
      e.gram += gram || 0; if (metin) e.metin.add(metin); h.set(anahtar, e);
    };
    const malzemeler = (liste, oran) => (liste || []).forEach((m) => {
      const r = String(m).match(/^([\d.,]+)\s*(g|ml)\s+(.+)$/);
      if (r) ekle(r[3], parseFloat(r[1].replace(/\./g, '').replace(',', '.')) * oran);
      else if (!/(^|\s)su(yu)?$/i.test(String(m).trim())) String(m).split(',').forEach((x) => ekle(x.trim().replace(/^./, (c) => c.toLocaleUpperCase('tr')), 0));
    });
    S.gunler.forEach((g) => gunKalemleri(g).forEach((k) => {
      if (k.tur === 'serbest') { ekle(k.ad, 0, k.olcu); return; }
      if (k.tur === 'besin') { const b = KAT.besin[k.besin_id]; if (b) ekle(b.ad, b.temel_birim === 'g' ? besinTemel(k, b) : 0, b.temel_birim === 'g' ? '' : kalemParca(k).on); return; }
      if (k.tur === 'recete') { if ((k.malzemeler || []).length) malzemeler(k.malzemeler, k.miktar); else ekle(k.ad, 0, sayi(k.miktar, 1) + ' porsiyon'); return; }
      const t = KAT.tarif[k.tarif_id];
      if (t && (t.malzemeler || []).length) malzemeler(t.malzemeler, k.miktar / (t.porsiyon || 1)); else ekle(kalemAd(k), 0, sayi(k.miktar, 1) + ' porsiyon');
    }));
    const sonuc = new Map();
    [...h.values()].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).forEach((e) => {
      const grup = grubu(e.ad), g = Math.round(e.gram / 5) * 5;
      const miktar = g >= 1000 ? sayi(g / 1000, 1) + ' kg' : g ? sayi(g) + ' g' : [...e.metin].join(', ');
      if (!sonuc.has(grup)) sonuc.set(grup, []);
      sonuc.get(grup).push({ ad: e.ad, miktar });
    });
    return [...GRUPLAR.map((x) => x[0]), 'Baharat ve diğer'].filter((a) => sonuc.has(a)).map((a) => [a, sonuc.get(a)]);
  }
  function alisverisCiz() {
    const l = alisverisListe(), n = l.reduce((a, x) => a + x[1].length, 0);
    $('#alisverisGovde').innerHTML = l.length ? l.map(([ad, x]) => '<div class="liste-grup"><h3>' + esc(ad) + '</h3><div class="deger-liste">' + x.map((m) => '<div class="deger-satir"><span>' + esc(m.ad) + '</span><b>' + esc(m.miktar) + '</b></div>').join('') + '</div></div>').join('') : '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-basket-shopping" aria-hidden="true"></i></span><h3>Liste boş</h3><p>Plana kalem ekleyince malzemeler burada toplanır.</p></div>';
    $('#alisverisNot').textContent = n ? n + ' malzeme, ' + S.gunler.length + ' günlük plan' : '';
  }

  /* ── Kayıt ve gönderim (JSON uçlar) ────────────────────────────────── */
  const kalemYaz = (k) => {
    const y = k.tur === 'besin' ? { tur: 'besin', besin_id: k.besin_id, porsiyon_id: k.porsiyon_id || null, miktar: k.miktar }
      : k.tur === 'tarif' ? { tur: 'tarif', tarif_id: k.tarif_id, miktar: k.miktar }
        : k.tur === 'recete' ? { tur: 'recete', recete_id: k.recete_id, miktar: k.miktar }
          : { tur: 'serbest', ad: k.ad, olcu: k.olcu || '', kcal: k.kcal || 0, protein: k.protein || 0, karb: k.karb || 0, yag: k.yag || 0, lif: k.lif || 0 };
    if (k.alternatif) y.alternatif = kalemYaz(k.alternatif);
    return y;
  };
  function planYaz(ek) {
    return Object.assign({
      ad: S.ad.trim(), iliski: S.sablon ? null : S.iliski || null, gun_sayisi: S.gunler.length, hedef_kcal: Math.round(S.hedef_kcal) || null,
      makro: { p: S.makro.p, k: S.makro.k, y: S.makro.y }, baslangic_tarihi: S.baslangic || null, diyetisyen_notu: S.danisana_not || null,
      kaynak: S.uuid ? null : S.kaynak,
      /* 7f-akis (doğrulama B-4): yeni planın sayfa başına istemci anahtarı — aynı oluşturma ikinci kez gelirse sunucu ilk planı döner */
      istemci_uuid: S.uuid ? null : (S.istemci = S.istemci || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }))),
      /* Günün öğünleri o günün saatine göre sıralı yazılır (yuva düzeni bütün günlerin ilk saatinden; gün saati farklı olabilir) */
      gunler: S.gunler.map((g) => ({ ogunler: acikOgunler().filter((o) => g.ogunler[o.id].length).map((o, i) => ({ o, i, anahtar: ogunSaati(g, o) || o.saat || '' }))
        .sort((x, y) => (x.anahtar < y.anahtar ? -1 : x.anahtar > y.anahtar ? 1 : x.i - y.i))
        .map(({ o }) => ({ tur: o.tur || o.id, saat: ogunSaati(g, o) || null, kalemler: g.ogunler[o.id].map(kalemYaz) })) })),
    }, ek || {});
  }
  function kayittan(v) {
    Object.assign(S, { uuid: v.plan.uuid, durum: v.plan.durum, surum: v.plan.surum || 0, guncelleme: v.plan.guncelleme, degisiklik: v.plan.degisiklik, kaynak: null });
    U.kaydet = v.uclar.kaydet; U.pdf = v.uclar.pdf;
    if (v.adres && location.pathname !== new URL(v.adres, location.href).pathname) history.replaceState(null, '', v.adres);
    kirli = false;
    ciz();
  }
  /* Kaydet: yeni plan `olustur`, kayıtlı plan `kaydet`; sonuç başarıda true */
  function kaydet(yayinla, onay) {
    if (!S.ad.trim()) { DD.toast('Plan adı zorunlu.', 'hata'); $('#planAd').focus(); return Promise.resolve(false); }
    return istek(S.uuid ? U.kaydet : U.olustur, S.uuid ? 'PUT' : 'POST', planYaz(yayinla ? { yayinla: true, cakisma_onay: !!onay } : null))
      .then((v) => { kayittan(v); return v; }, (h) => { DD.toast(hataMetni(h), 'hata'); return false; });
  }
  function gondermeyeHazir() {
    if (!S.ad.trim()) { DD.toast('Plan adı olmadan gönderilemez.', 'hata'); $('#planAd').focus(); return false; }
    if (S.sablon) { DD.toast('Şablon danışana gönderilmez; şablondan yeni plan başlat.', 'hata'); return false; }
    if (!S.iliski) { DD.toast('Göndermek için danışan seç.', 'hata'); $('#planDanisan').focus(); return false; }
    if (!dolu()) { DD.toast('Plan boş, önce kalem ekle.', 'hata'); return false; }
    if (makroToplam() !== 100) { DD.toast('Makro yüzdeleri %100 etmeli.', 'hata'); return false; }
    return true;
  }
  function gonderAc() {
    if (!gondermeyeHazir()) return;
    const u = uyarilar(), o = planOzet(), engel = u.cakisma.length > 0;
    let h = '<div class="deger-liste"><div class="deger-satir"><span>Danışan</span><b>' + esc(danisanAd()) + '</b></div><div class="deger-satir"><span>Plan</span><b>' + esc(S.ad) + '</b></div><div class="deger-satir"><span>Ortalama / hedef</span><b>' + sayi(o.ort) + ' / ' + sayi(S.hedef_kcal) + ' kcal</b></div></div>';
    if (u.cakisma.length) h += '<div class="uyari-kutu tehlike"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><span><b>' + u.cakisma.length + ' kalem danışanın hassasiyetiyle çakışıyor:</b> ' + esc([...new Set(u.cakisma.map((c) => c.ad))].join(', ')) + '.</span></div>';
    if (u.sapma.length) h += '<div class="uyari-kutu uyari"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i><span><b>' + u.sapma.length + ' gün hedeften sapıyor:</b> ' + gunListe(u.sapma) + '.</span></div>';
    if (u.bos.length) h += '<div class="uyari-kutu uyari"><i class="fa-solid fa-calendar-xmark" aria-hidden="true"></i><span><b>' + u.bos.length + ' gün boş:</b> ' + gunListe(u.bos) + '. Boş gün gönderilmez; her güne en az bir öğün ekle.</span></div>';
    if (u.oneri.length) h += '<div class="bilgi-notu"><i class="fa-solid fa-lightbulb" aria-hidden="true"></i><p><b>Tahlil ve kronik durum notları:</b> ' + esc(u.oneri.map((x) => x.baslik).join(', ')) + '. Önerileri planda kontrol ettiysen devam et.</p></div>';
    if (!u.cakisma.length && !u.sapma.length && !u.bos.length) h += '<div class="bilgi-notu"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><p>Plan kurallardan geçti. Danışan planı Beslenme Planım ekranında görecek.</p></div>';
    if (engel) h += '<label class="ayar-satir"><input type="checkbox" id="gonderOnayKutu"><span class="as-metin"><b>Çakışmaları gördüm, yine de göndereceğim.</b></span></label>';
    $('#gonderGovde').innerHTML = h;
    $('#gonderOnay').disabled = engel || u.bos.length > 0;
    DD.ac('#gonderModal');
  }
  /* 7f-akis (önizleme bulgusu 1): tek tık = tek istek. Yeni planda `olustur` kaydı ve gönderimi aynı işlemde yapar (önceden önce taslak
     kaydı, sonra ayrı gönderim isteği: ~10 sn soluk düğme, ilk tık "yalnız kaydetti" gibi görünüyordu). Beklerken düğme "Gönderiliyor…"
     (aria-busy) ve kilitli; çift tık ikinci isteği açmaz (sunucu da aynı gönderimi ikinci kez yayımlamaz). Hata olursa düğme açılır,
     neden pencerede yazar. */
  const GONDER_ETIKET = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Gönder';
  function gonderDurumu(bekliyor) {
    const d = $('#gonderOnay');
    d.disabled = bekliyor;
    d.setAttribute('aria-busy', String(bekliyor));
    d.innerHTML = bekliyor ? '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Gönderiliyor…' : GONDER_ETIKET;
    $$('#gonderModal [data-kapat]').forEach((b) => { b.disabled = bekliyor; });
  }
  function gonderHatasi(metin) {
    let k = $('#gonderHata');
    if (k) k.hidden = !metin;
    if (!metin) return;
    if (!k) { k = document.createElement('div'); k.id = 'gonderHata'; k.className = 'uyari-kutu tehlike'; k.setAttribute('role', 'alert'); $('#gonderGovde').prepend(k); }
    k.innerHTML = '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i><span>' + esc(metin) + '</span>';
  }
  function gonder() {
    if (gonderiliyor) return;
    gonderiliyor = true; gonderHatasi(''); gonderDurumu(true);
    const onay = !!($('#gonderOnayKutu') && $('#gonderOnayKutu').checked);
    istek(S.uuid ? U.kaydet : U.olustur, S.uuid ? 'PUT' : 'POST', planYaz({ yayinla: true, cakisma_onay: onay })).then((v) => {
      kayittan(v);
      gonderiliyor = false; gonderDurumu(false);
      DD.kapat($('#gonderModal'));
      DD.toast(v.mesaj);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, (h) => {
      gonderiliyor = false; gonderDurumu(false);
      const m = h && (h.durum === 419 || h.durum === 401) ? 'Oturumun sona erdi. Sayfayı yenileyip yeniden giriş yap; plan bu sekmede duruyor.'
        : h && h.durum >= 500 ? 'Plan gönderilemedi, sunucuda bir sorun oluştu. Biraz sonra yeniden dene.' : hataMetni(h);
      gonderHatasi(m);
      DD.toast(m, 'hata');
    });
  }
  function yanDegistir() {
    const kap = $('#planCalisma'), kapali = kap.classList.toggle('yan-kapali'), d = $('#yanDugme');
    d.setAttribute('aria-pressed', String(!kapali));
    d.setAttribute('aria-label', kapali ? 'Sağ paneli göster' : 'Sağ paneli gizle');
  }

  /* ── Olaylar ───────────────────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    const c = e.target.closest('[data-plan]');
    if (acikMenu && !(c && ['kart-menu', 'gun-menu'].includes(c.dataset.plan)) && !e.target.closest('.plan-menu')) menuKapat();
    const secilen = e.target.closest('#kopyaHedef .cip');
    if (secilen) { secilen.classList.toggle('aktif'); secilen.setAttribute('aria-pressed', secilen.classList.contains('aktif')); kopyaOnayCiz(); return; }
    const hizli = e.target.closest('#kopyaHizli .cip');
    if (hizli) { kopyaHizli(hizli.dataset.deger); return; }
    const makroCip = e.target.closest('#makroHazir .cip');
    if (makroCip) { const [p, k, y] = makroCip.dataset.deger.split(',').map(Number); S.makro = { p, k, y }; makroDoldur(); degisti(); return; }
    const diyet = e.target.closest('#suzDiyet .cip');
    if (diyet) { diyet.classList.toggle('aktif'); diyet.setAttribute('aria-pressed', diyet.classList.contains('aktif')); listeCiz(); return; }
    const alerjen = e.target.closest('#ytAlerjen .cip');
    if (alerjen) { const a = alerjen.classList.toggle('aktif'); alerjen.setAttribute('aria-pressed', String(a)); return; }
    const kay = e.target.closest('#seciciPanel [data-kaynak]');
    if (kay) { mikroSuzgec = null; kaynakSec(kay.dataset.kaynak); return; }
    if (!c) return;
    const g = +c.dataset.g, o = c.dataset.o, k = +c.dataset.k, a = menuKalem;
    switch (c.dataset.plan) {
      case 'ekle-ac': altHedef = null; degistirHedef = null; seciciAc(g, o); break;
      case 'danisan-odak': $('#planDanisan').focus(); break;
      case 'bos-basla': bosBasladi = true; ciz(); break;
      case 'yan-degistir': yanDegistir(); break;
      case 'serbest-gec': kaynakSec('serbest'); $('#sbAd').value = arama; $('#sbAd').focus(); break;
      case 'serbest-ekle': {
        const ad = $('#sbAd').value.trim(), kcal = parseFloat($('#sbKcal').value), sayiOku = (s) => parseFloat($(s).value) || 0;
        if (!ad) { DD.toast('Kalem adı zorunlu.', 'hata'); $('#sbAd').focus(); return; }
        if (!(kcal >= 0)) { DD.toast('Enerji değeri zorunlu.', 'hata'); $('#sbKcal').focus(); return; }
        const y = { tur: 'serbest', ad, olcu: $('#sbOlcu').value.trim() || '1 porsiyon', miktar: 1, kcal, protein: sayiOku('#sbP'), karb: sayiOku('#sbK'), yag: sayiOku('#sbY'), lif: 0 };
        ['#sbAd', '#sbOlcu', '#sbKcal', '#sbP', '#sbK', '#sbY'].forEach((s) => { $(s).value = ''; });
        if (kalemYerlestir(y)) return;
        S.gunler[hedefHucre.g].ogunler[hedefHucre.o].push(y);
        degisti(); sheetOzet();
        const uy = kalemUyariK(y);
        DD.toast(uy.length ? hassasiyetAd(uy[0]) + ': kalem eklendi, uyarı listesine düştü.' : 'Serbest kalem eklendi.', uy.length ? 'uyari' : undefined);
        $('#sbAd').focus();
        break;
      }
      case 'kalem-tasi': {
        const b = acikKalem, l = S.gunler[b.g].ogunler[b.o], yeni = b.k + +c.dataset.yon;
        [l[b.k], l[yeni]] = [l[yeni], l[b.k]]; b.k = yeni; degisti(); kalemCiz();
        break;
      }
      case 'mikro-ac': {
        const hc = hedefHucre || { g: secGun, o: 'ogle' };
        altHedef = null; degistirHedef = null;
        seciciAc(hc.g, hc.o, { ad: c.dataset.ad, oge: c.dataset.mikro });
        break;
      }
      case 'ekle': {
        const satir = c.closest('.secim-satir'), m = parseFloat(satir.querySelector('input').value), id = +c.dataset.id;
        if (!(m > 0)) { DD.toast('Miktar sıfırdan büyük olmalı.', 'uyari'); return; }
        const kat = KAT[kaynak][id], y = kaynak === 'tarif' ? { tur: 'tarif', tarif_id: id, miktar: m, ad: kat ? kat.ad : '' } : { tur: 'besin', besin_id: id, porsiyon_id: null, miktar: m, ad: kat ? kat.ad : '' };
        if (kalemYerlestir(y)) return;
        S.gunler[hedefHucre.g].ogunler[hedefHucre.o].push(y);
        degisti(); sheetOzet();
        const uy = kat ? katalogUyari(kaynak, kat) : [];
        if (uy.length) DD.toast(hassasiyetAd(uy[0]) + ': kalem eklendi, uyarı listesine düştü.', 'uyari');
        c.textContent = 'Eklendi'; setTimeout(() => { if (c.isConnected) c.textContent = 'Ekle'; }, 1200);
        break;
      }
      case 'tarif-ekle': {
        const t = RECETELER.find((x) => x.uuid === c.dataset.id), m = parseFloat(c.closest('.secim-satir').querySelector('input').value);
        if (!t) return;
        if (!(m > 0)) { DD.toast('Miktar sıfırdan büyük olmalı.', 'uyari'); return; }
        const y = receteKalemi(t, m);
        if (kalemYerlestir(y)) return;
        S.gunler[hedefHucre.g].ogunler[hedefHucre.o].push(y);
        degisti(); sheetOzet();
        const uy = kalemUyariK(y);
        if (uy.length) DD.toast(hassasiyetAd(uy[0]) + ': kalem eklendi, uyarı listesine düştü.', 'uyari');
        c.textContent = 'Eklendi'; setTimeout(() => { if (c.isConnected) c.textContent = 'Ekle'; }, 1200);
        break;
      }
      case 'tarif-yeni': tarifKaynakSec('yeni'); break;
      case 'tarif-yalniz': tarifKaydet(true); break;
      case 'gastro-uyarla': gastroUyarla(+c.dataset.id); break;
      case 'kategori-tum': kategori = ''; listeCiz(); break;
      case 'tarif-duzenle': tarifDuzenle(c.dataset.id); break;
      case 'tarif-sil': tarifSil(c.dataset.id); break;
      case 'tarif-vazgec': tarifKaynakSec('kayitli'); break;
      case 'kalem-ac': kalemAc(g, o, k); break;
      case 'kart-menu': menuKalem = { g, o, k }; if (acikMenu && acikMenu.btn === c) menuKapat(); else menuAc('#kartMenu', c); break;
      case 'gun-menu': menuGun = g; if (acikMenu && acikMenu.btn === c) menuKapat(); else menuAc('#gunMenu', c); break;
      case 'k-degistir': menuKapat(); altHedef = null; degistirHedef = a; seciciAc(a.g, a.o); break;
      case 'k-porsiyon': menuKapat(); kalemAc(a.g, a.o, a.k); break;
      case 'k-kopyala': menuKapat(); kopyaAc(a.g, a.o, a); $('#kopyaOgunHedef').value = a.o; break;
      case 'k-tumu': menuKapat(); tumGunlere(a); break;
      case 'k-sil': menuKapat(); S.gunler[a.g].ogunler[a.o].splice(a.k, 1); degisti(); break;
      case 'g-kopyala': menuKapat(); kopyaAc(menuGun); break;
      case 'g-sablon': menuKapat(); sablonGun = menuGun; sablonCiz(); DD.ac('#sablonModal'); break;
      case 'g-temizle': {
        menuKapat();
        const i = menuGun;
        window.DM_ONAY(gunAd(i) + ' temizlensin mi?', 'Bu günün bütün kalemleri kaldırılır.', 'Temizle', (ok) => {
          if (!ok) return;
          Object.keys(S.gunler[i].ogunler).forEach((x) => { S.gunler[i].ogunler[x] = []; });
          degisti(); DD.toast(gunAd(i) + ' temizlendi.');
        });
        break;
      }
      case 'alt-ac': altHedef = acikKalem; degistirHedef = null; DD.kapat($('#kalemModal')); seciciAc(altHedef.g, altHedef.o); break;
      case 'alt-sil': delete S.gunler[acikKalem.g].ogunler[acikKalem.o][acikKalem.k].alternatif; degisti(); kalemCiz(); break;
      case 'analiz-gun': analizKapsam = String(g); analizCiz(); break;
      case 'kalem-sil': {
        const b = acikKalem; S.gunler[b.g].ogunler[b.o].splice(b.k, 1);
        DD.kapat($('#kalemModal')); degisti(); break;
      }
      case 'gun-sec': secGun = g; izgaraCiz(); if (gorunum === 'gun') gunCiz(); break;
      case 'kopyala-ac': kopyaAc(Number.isNaN(g) ? null : g, o); break;
      case 'kopyala': kopyala(); break;
      case 'ogun-ac': ogunCiz(); DD.ac('#ogunModal'); break;
      case 'ogun-ekle': {
        if (acikOgunler().length >= EN_COK_OGUN) { DD.toast('Bir günde en çok ' + EN_COK_OGUN + ' öğün olur.', 'uyari'); break; }
        let n = 2;
        while (S.ogun_duzeni.some((o) => o.id === 'ara1-' + n)) n++;
        yuvaGarantile('ara1-' + n, { tur: 'ara1', ad: 'Ara öğün', saat: '21:30', ikon: 'fa-apple-whole' });
        ogunCiz(); degisti(); DD.toast('Ara öğün eklendi; saatini buradan değiştirebilirsin.');
        break;
      }
      case 'sablon-ac': sablonGun = null; sablonCiz(); DD.ac('#sablonModal'); break;
      case 'onceki-ac': oncekiCiz(); DD.ac('#oncekiModal'); break;
      case 'sablon-sec': {
        const hz = String(c.dataset.id).startsWith('p:') ? hazirSablonlar().find((x) => x.id === c.dataset.id) : null;
        if (hz) {
          const p = hz.program;
          if (sablonGun != null) {
            const i = sablonGun;
            istek(ADRES(U.program, '__SURUM__', p.id)).then((v) => {
              const kg = v.gunler[i % v.gunler.length];
              katalogBirlestir(v.katalog); duzenBirlestir(v.ogun_duzeni, [kg]);
              S.gunler[i] = gunAl(kg); sablonGun = null;
              DD.kapat($('#sablonModal')); degisti(); DD.toast(gunAd(i) + ', “' + p.ad + '” şablonundan dolduruldu.');
            }, (h) => DD.toast(hataMetni(h), 'hata'));
            return;
          }
          if (dolu()) window.DM_ONAY('Şablon uygulansın mı?', 'Izgaradaki kalemler “' + p.ad + '” şablonuyla değişir.', 'Uygula', (ok) => { if (ok) programUygula(p, '#sablonModal'); });
          else programUygula(p, '#sablonModal');
          break;
        }
        const s = (V.sablonlar || []).find((x) => x.uuid === c.dataset.id);
        if (!s) break;
        if (sablonGun != null) {
          const i = sablonGun;
          govdeGetir(s.uuid).then((gv) => {
            const kg = gv.gunler[i % gv.gunler.length];
            duzenBirlestir(gv.ogun_duzeni, [kg]);
            S.gunler[i] = gunAl(kg); sablonGun = null;
            DD.kapat($('#sablonModal')); degisti(); DD.toast(gunAd(i) + ', “' + s.ad + '” şablonundan dolduruldu.');
          }, (h) => DD.toast(hataMetni(h), 'hata'));
          return;
        }
        const uygula = () => govdeGetir(s.uuid).then((gv) => {
          govdeUygula(gv); if (!S.uuid) S.kaynak = 'sablon:' + s.uuid;
          DD.kapat($('#sablonModal')); formDoldur(); ciz(); DD.toast('“' + s.ad + '” şablonu ızgaraya uygulandı.');
        }, (h) => DD.toast(hataMetni(h), 'hata'));
        if (dolu()) window.DM_ONAY('Şablon uygulansın mı?', 'Izgaradaki kalemler “' + s.ad + '” şablonuyla değişir.', 'Uygula', (ok) => { if (ok) uygula(); });
        else uygula();
        break;
      }
      case 'onceki-sec': {
        const p = (V.planlar || []).find((x) => x.uuid === c.dataset.id);
        if (!p) break;
        govdeGetir(p.uuid).then((gv) => {
          govdeUygula(gv, ' (kopya)'); if (!S.uuid) S.kaynak = 'kopya:' + p.uuid;
          DD.kapat($('#oncekiModal')); formDoldur(); ciz(); DD.toast('“' + p.ad + '” planından kopyalandı.');
        }, (h) => DD.toast(hataMetni(h), 'hata'));
        break;
      }
      case 'sablon-kaydet': sablonKaydet(); break;
      case 'program-ac': programCiz(); DD.ac('#programModal'); break;
      case 'program-sec': {
        const p = (V.programlar || []).find((x) => String(x.id) === c.dataset.id);
        if (!p) break;
        if (dolu()) window.DM_ONAY('Program uygulansın mı?', 'Izgaradaki kalemler “' + p.ad + '” menüsüyle değişir.', 'Uygula', (ok) => { if (ok) programUygula(p); });
        else programUygula(p);
        break;
      }
      case 'onizle-ac': onizGun = secGun; onizleCiz(); DD.ac('#onizleModal'); break;
      case 'oniz-gun': onizGun = g; onizleCiz(); break;
      case 'alisveris-ac': alisverisCiz(); DD.ac('#alisverisModal'); break;
      case 'alisveris-kopyala': {
        const metin = alisverisListe().map(([ad, x]) => ad + '\n' + x.map((m) => '- ' + m.ad + (m.miktar ? ': ' + m.miktar : '')).join('\n')).join('\n\n');
        const yaz = navigator.clipboard ? navigator.clipboard.writeText(metin) : Promise.reject();
        yaz.then(() => DD.toast('Liste kopyalandı.'), () => DD.toast('Liste kopyalanamadı.', 'uyari'));
        break;
      }
      case 'yazdir': window.print(); break;
      case 'kaydet':
        kaydet(false).then((v) => { if (v) DD.toast(v.mesaj); });
        break;
      case 'gonder-ac': gonderAc(); break;
      case 'gonder': gonder(); break;
    }
  });
  $('#yeniTarifAlan').addEventListener('submit', (e) => { e.preventDefault(); tarifKaydet(); });
  document.addEventListener('dd:secim', function (e) {
    if (e.target.id === 'planGorunum') gorunumSec(e.detail.deger);
    if (e.target.id === 'kopyaTur') kopyaTurSec(e.detail.deger);
    if (e.target.id === 'tarifKaynak') tarifKaynakSec(e.detail.deger);
    if (e.target.id === 'analizOge') { analizOge = e.detail.deger; analizCiz(); }
    if (e.target.id === 'haftaSec') { haftaSayfa = +e.detail.deger; izgaraCiz(); }
    if (e.target.id === 'planSure') sureDegistir(+e.detail.deger);
  });
  /* Plan süresi 1 / 7 / 14 gün: kısalırken dolu gün düşecekse onay ister */
  function sureDegistir(n) {
    const eski = S.gunler.length;
    if (!SURELER.includes(n) || n === eski) return;
    const uygula = () => {
      S.gunler = n < eski ? S.gunler.slice(0, n) : S.gunler.concat(bosGunler(n - eski));
      if (secGun >= n) secGun = 0;
      if (onizGun >= n) onizGun = 0;
      haftaSayfa = 0;
      degisti();
      DD.toast('Plan süresi ' + n + ' gün oldu.');
    };
    const dusen = S.gunler.slice(n).filter((g) => Object.values(g.ogunler).some((l) => l.length)).length;
    if (n < eski && dusen) window.DM_ONAY('Plan kısaltılsın mı?', 'Son ' + (eski - n) + ' gün plandan çıkar; ' + dusen + ' dolu gündeki kalemler silinir.', 'Kısalt', (ok) => { if (ok) uygula(); else baslikCiz(); });
    else uygula();
  }
  window.addEventListener('beforeprint', () => { if (S.gunler.length > 7) { yazdiriliyor = true; izgaraCiz(); } });
  window.addEventListener('afterprint', () => { if (yazdiriliyor) { yazdiriliyor = false; izgaraCiz(); } });
  /* Drawer kapanınca değiştirme ve alternatif modu düşer, odak hücreye döner */
  new MutationObserver(() => {
    if (!$('#seciciPanel').hidden) return;
    altHedef = null; degistirHedef = null;
    const h = hedefHucre && $('.plan-hucre[data-g="' + hedefHucre.g + '"][data-o="' + hedefHucre.o + '"] .plan-ekle');
    if (h && gorunum === 'hafta') h.focus({ preventScroll: true });
  }).observe($('#seciciPanel'), { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && acikMenu) { const b = acikMenu.btn; menuKapat(); b.focus(); } });
  addEventListener('scroll', menuKapat, { passive: true });
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (t.id === 'sheetAra') { arama = t.value.trim(); listeCiz(); return; }
    if (t.id === 'kalemMiktar') {
      const v = parseFloat(t.value);
      if (v > 0) { const a = acikKalem; S.gunler[a.g].ogunler[a.o][a.k].miktar = v; degisti(); kalemCiz(); }
      return;
    }
    const satir = t.closest && t.closest('.secim-satir');
    if (satir && t.type === 'number') {
      if (satir.dataset.tarif) { satir.querySelector('[data-rol=meta]').innerHTML = tarifMeta(RECETELER.find((x) => x.uuid === satir.dataset.tarif), parseFloat(t.value) || 0); return; }
      const c = KAT[kaynak][+satir.dataset.id];
      if (c) satir.querySelector('[data-rol=meta]').innerHTML = satirMeta(kaynak, c, parseFloat(t.value) || 0);
      return;
    }
    if (t.dataset.makro) { S.makro[t.dataset.makro] = parseFloat(t.value) || 0; makroCiz(); degisti(); return; }
    if (t.dataset.serbest) {
      const a = acikKalem, k = S.gunler[a.g].ogunler[a.o][a.k];
      k[t.dataset.serbest] = t.type === 'number' ? parseFloat(t.value) || 0 : t.value;
      degisti(); kalemCiz();
      return;
    }
    if (t.dataset.ogunSaat != null) {
      /* Öğün Düzeni'nde yazılan saat bütün günlere uygulanır (günün kayıtlı saati düşer) */
      const o = S.ogun_duzeni[+t.dataset.ogunSaat];
      o.saat = t.value; S.gunler.forEach((g) => { if (g.saatler) delete g.saatler[o.id]; });
      degisti(); return;
    }
    if (t.id === 'planAd') { S.ad = t.value; adElle = t.value.trim() !== '' && t.value !== otoAd; kirli = true; baslikCiz(); ozetCiz(); }
    if (t.id === 'planHedef') { const v = parseFloat(t.value); if (v > 0) { S.hedef_kcal = v; degisti(); } }
    if (t.id === 'planNot') { S.danisana_not = t.value; kirli = true; baslikCiz(); ozetCiz(); }
  });
  document.addEventListener('change', function (e) {
    const t = e.target;
    if (t.id === 'planDanisan') danisanYukle(t.value);
    if (t.id === 'planBaslangic' && t.value) { S.baslangic = t.value; degisti(); }
    if (t.id === 'kopyaKaynak' || t.id === 'kopyaOgunKaynak' || t.id === 'kopyaOgunHedef') kopyaHedefCiz();
    if (t.id === 'kopyaPlan') kopyaPlanSec();
    if (t.id === 'analizKapsam') { analizKapsam = t.value; analizCiz(); }
    if (t.id === 'suzKcal') listeCiz();
    if (t.id === 'suzKategori') { kategori = t.value; listeCiz(); }
    if (t.dataset.ogunAcik != null) { S.ogun_duzeni[+t.dataset.ogunAcik].acik = t.checked; t.closest('.ogun-sutun').classList.toggle('kapali', !t.checked); degisti(); }
    if (t.id === 'gonderOnayKutu' && !gonderiliyor) $('#gonderOnay').disabled = !t.checked;
  });

  /* Sürükle-bırak: taşır, Alt basılıysa kopyalar. Kenara gelince sayfa kayar, uzak hücreye ulaşılır */
  let suruk = null;
  const izgara = $('#planIzgara');
  izgara.addEventListener('dragstart', (e) => {
    const k = e.target.closest('.plan-kart');
    if (!k) return;
    suruk = { g: +k.dataset.g, o: k.dataset.o, k: +k.dataset.k };
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('text/plain', k.title);
    k.classList.add('surukleniyor');
  });
  izgara.addEventListener('dragover', (e) => {
    const h = e.target.closest('.plan-hucre');
    if (!h || !suruk) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = e.altKey ? 'copy' : 'move';
    $$('.surukle-hedef', izgara).forEach((x) => x.classList.remove('surukle-hedef'));
    h.classList.add('surukle-hedef');
  });
  document.addEventListener('dragover', (e) => {
    if (!suruk) return;
    const alt = innerHeight - 96;
    if (e.clientY > alt) scrollBy(0, 24); else if (e.clientY < 136) scrollBy(0, -24);
  });
  izgara.addEventListener('dragend', () => { suruk = null; $$('.surukle-hedef,.surukleniyor', izgara).forEach((x) => x.classList.remove('surukle-hedef', 'surukleniyor')); });
  izgara.addEventListener('drop', (e) => {
    const h = e.target.closest('.plan-hucre');
    if (!h || !suruk) return;
    e.preventDefault();
    const kaynakL = S.gunler[suruk.g].ogunler[suruk.o], hedefL = S.gunler[+h.dataset.g].ogunler[h.dataset.o];
    if (e.altKey) hedefL.push(kopya(kaynakL[suruk.k]));
    else if (kaynakL !== hedefL) hedefL.push(kaynakL.splice(suruk.k, 1)[0]);
    suruk = null;
    degisti();
  });
  window.addEventListener('beforeunload', (e) => { if (kirli) e.preventDefault(); });

  /* Hafta görünümü için sol menü daralır: yedi gün ve sağ panel birlikte sığar */
  if (innerWidth >= 1200) {
    document.body.classList.add('panel-katli');
    const k = $('.panel-katla');
    if (k) k.setAttribute('aria-pressed', 'true');
  }
  new ResizeObserver(() => {
    const w = $('#planKart').offsetWidth, g = $('#planIzgara');
    g.classList.toggle('dar', w < 790); g.classList.toggle('cok-dar', w < 720);
  }).observe($('#planKart'));

  yukle();
  formDoldur();
  ciz();
  if (dar.matches) { gorunum = 'gun'; $$('#planGorunum button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.deger === 'gun'))); }
  gorunumSec(gorunum);
  const params = new URLSearchParams(location.search);
  if (V.baslangic_sablonu) {
    govdeGetir(V.baslangic_sablonu).then((gv) => { govdeUygula(gv); S.kaynak = 'sablon:' + V.baslangic_sablonu; formDoldur(); ciz(); }, (h) => DD.toast(hataMetni(h), 'hata'));
  }
  if (params.get('yazdir')) setTimeout(() => window.print(), 300);
  if (V.gonder_ac) gonderAc();
})();
