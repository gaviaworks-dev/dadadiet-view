/* Sağlık Dosyam (F3 uye-takip, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-saglik-dosyam.js.
   Taşınan: ölçü kutusuyla grafik seçimi ve dönem (Son 4 · Son 8 · Tümü), Ölçüm Geçmişi "Tümünü gör", Test Gelişimi grafiği ve test
   seçimi, rapor satırı yazdırma, rapor formunun "Varsayılana dön"ü, eski sekme adreslerinin (#not, #test, #hesap) yeni yerine gitmesi,
   e-Nabız bırakma alanı.
   Canlıya göre değişen: kartları sunucu basar (`v2/uye/_saglik-dosyam/*`); formlar canlı uçlara gider (sayfa yeniden yüklenir). Bu betik
   doğrulama dönüşünde ilgili pencereyi açar, sonucu toast'la söyler, belge penceresini güncelleme kipine alır, kaldırma penceresine
   adresi verir, ölçüm türüne göre birimi yazar, e-Nabız PDF'ini seçilince gönderir, Ölçümü düzelt / sil pencerelerini satırın ölçümleriyle
   kurar (Deploy-8 U3).
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): demo durumu (U.danisan, U.kaydet, tohumlar), IndexedDB belge kasası ve tarayıcıda
   önizleme, e-Nabız örnek değer seti, istemcide PDF raporu, CSV indirme, duyarlılık kipi. */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {}, U = window.DDU || {};
  const $ = (s) => document.querySelector(s);
  const veri = JSON.parse(($('#sdVeri') || {}).textContent || '{}');
  const noktali = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '.' + m[2] : ''; };

  /* Ölçüm grafiği: kutu ölçüyü, segment dönemi seçer */
  const AD = { kilo: 'Kilo', bki: UM('saglik_dosyam_bki', 'BKİ'), bel: 'Bel', yag: UM('saglik_dosyam_yag_orani', 'Yağ Oranı') };
  let metrik = 'kilo', donem = 0;
  function grafik() {
    const kap = $('#sdGrafik');
    if (!kap || !DD.grafik) return;
    const l = (veri.olcumler || []).filter((o) => o[metrik] != null), g = donem ? l.slice(-donem) : l;
    $('#sdGrafikBaslik').textContent = AD[metrik] + ' Seyri';
    $('#sdGrafikNot').textContent = g.length + ' ölçüm';
    document.querySelectorAll('[data-metrik]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.metrik === metrik)));
    if (!g.length) {
      kap.innerHTML = '<div class="bos-durum kart-ici"><span class="bos-ikon"><i class="fa-solid fa-chart-line" aria-hidden="true"></i></span><h3>Henüz ölçüm yok</h3><p>Bu ölçüyü eklediğinde grafiğin burada oluşur.</p><button class="dugme birincil" type="button" data-ac="#sdOlcumModal">Ölçüm ekle</button></div>';
      return;
    }
    DD.grafik.cizgi(kap, { baslik: AD[metrik] + ' seyri', etiketler: g.map((o) => noktali(o.tarih)), seriler: [{ ad: AD[metrik], degerler: g.map((o) => o[metrik]) }], hedef: null, basamak: 1 });
  }
  if ((veri.olcumler || []).length) grafik();

  /* Test gelişimi */
  const testler = veri.testGelisim || [];
  function testCiz(i) {
    const t = testler[i], kap = $('#sdTestGrafik');
    if (!t || !kap || !DD.grafik) return;
    const s = t.sonuclar, ilk = s[0], son = s[s.length - 1], f = son.puan - ilk.puan;
    const oz = $('#sdTestOzet');
    if (oz) oz.textContent = t.ad + ' · ' + s.length + ' sonuç · ilk ' + ilk.puan + ', son ' + son.puan + ' puan (' + (f > 0 ? '+' : f < 0 ? '−' : '±') + Math.abs(f) + ')';
    const sn = $('#sdTestSon'); if (sn) sn.textContent = son.sonuc || '';
    const ad = $('#sdTestAdres'); if (ad) ad.href = t.adres;
    DD.grafik.cizgi(kap, { baslik: t.ad + ' puanları', etiketler: s.map((x) => noktali(x.tarih)), seriler: [{ ad: 'Puan', degerler: s.map((x) => x.puan) }], basamak: 1 });
  }
  if (testler.length) testCiz(0);
  document.addEventListener('dd:secim', (e) => { if (e.target.id === 'sdTestSec') testCiz(Number(e.detail.deger) || 0); });

  /* Belge penceresi: "Güncelle" seçili belgenin güncelleme formuna, "Yeni belge yükle" yükleme kipine çevirir */
  const bf = $('#sdBelgeForm');
  function belgeKipi(d) {
    if (!bf) return;
    const g = !!d, baslik = $('#sdBelgeModal-b'), yardim = $('#sdBelgeYardim'), gonder = $('#sdBelgeGonder');
    bf.action = g ? d.dataset.belgeGuncelle : bf.dataset.yukle;
    $('#sdBelgeYontem').disabled = !g;
    const gu = $('#sdBelgeGuncellenen'); gu.disabled = !g; gu.value = g ? d.dataset.belgeUuid : '';
    $('#bDosya').required = !g;
    $('#sdBelgeDosyaZorunlu').hidden = g;
    baslik.textContent = baslik.dataset[g ? 'guncelleBaslik' : 'yukleBaslik'];
    yardim.textContent = yardim.dataset[g ? 'guncelleMetin' : 'yukleMetin'];
    gonder.textContent = gonder.dataset[g ? 'guncelleMetin' : 'yukleMetin'];
    const yaz = (ad, v) => { const e = bf.elements[ad]; if (e._flatpickr) e._flatpickr.setDate(v || null, false); else e.value = v || ''; };
    yaz('kategori', g ? d.dataset.kategori : '');
    yaz('belge_tarihi', g ? d.dataset.belgeTarih : '');
    yaz('kurum', g ? d.dataset.kurum : '');
  }
  document.addEventListener('click', (e) => {
    const gu = e.target.closest('[data-belge-guncelle]');
    if (gu) { belgeKipi(gu); return; }
    if (e.target.closest('[data-ac="#sdBelgeModal"]')) { belgeKipi(null); return; }
    const k = e.target.closest('[data-belge-kaldir]');
    if (k) { $('#sdBelgeKaldirForm').action = k.dataset.belgeKaldir; $('#sdBelgeKaldirAd').textContent = k.dataset.belgeAd; $('#sdBelgeKaldirOnay').checked = false; return; }
    const m = e.target.closest('[data-metrik]');
    if (m) { metrik = m.dataset.metrik; grafik(); return; }
    const dg = e.target.closest('[data-donem]');
    if (dg) { donem = Number(dg.dataset.donem); grafik(); return; }
    const hepsi = e.target.closest('#sdOlcumHepsi');
    if (hepsi) {
      const acik = hepsi.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('#sdOlcumler tr[data-fazla]').forEach((r) => { r.hidden = !acik; });
      hepsi.setAttribute('aria-expanded', String(acik));
      hepsi.textContent = acik ? UM('saglik_dosyam_daha_az_goster', 'Daha az göster') : UM('saglik_dosyam_tumunu_gor', 'Tümünü gör (') + document.querySelectorAll('#sdOlcumler tr').length + ')';
      return;
    }
    const yz = e.target.closest('[data-yazdir]');
    if (yz && DD.yazdir) DD.yazdir(yz.closest('.ayar-satir'), UM('saglik_dosyam_gelisim_raporu', 'Gelişim Raporu'));
  });

  /* Deploy-8 U3: Ölçüm Geçmişin › Düzenle / Sil. Satır (gün) birden çok ölçüm taşıyabilir: seçim satırın ölçümlerinden, formun adresi
     seçilen ölçümün ucu (`uye.health.measurements.update|destroy`); silme onay kutusu her açılışta boş gelir. */
  const olcumListesi = (b, ad) => { try { return JSON.parse(b.dataset[ad] || '[]'); } catch (x) { return []; } };
  const tarihYaz = (g, v) => { if (!g) return; if (g._flatpickr) g._flatpickr.setDate(v || null, false); else g.value = v || ''; };
  const secimKur = (sec, l) => { if (!sec) return; sec.innerHTML = ''; l.forEach((o, i) => { const op = document.createElement('option'); op.value = String(i); op.textContent = o.ad + ' · ' + String(o.deger).replace('.', ','); sec.appendChild(op); }); };
  let duzeltListe = [], silListe = [];
  const duzeltUygula = () => { const o = duzeltListe[Number(($('#oDzSec') || {}).value) || 0]; if (!o) return; $('#sdOlcumDuzeltForm').action = o.duzelt; $('#oDzDeger').value = o.deger; tarihYaz($('#oDzTarih'), o.tarih); };
  const silUygula = () => { const o = silListe[Number(($('#oSilSec') || {}).value) || 0]; if (o) $('#sdOlcumSilForm').action = o.sil; };
  document.addEventListener('click', (e) => {
    const dz = e.target.closest('[data-olcum-duzelt]');
    if (dz) { duzeltListe = olcumListesi(dz, 'olcumDuzelt'); secimKur($('#oDzSec'), duzeltListe); duzeltUygula(); return; }
    const sl = e.target.closest('[data-olcum-sil]');
    if (sl) { silListe = olcumListesi(sl, 'olcumSil'); secimKur($('#oSilSec'), silListe); silUygula(); const k = $('#sdOlcumSilOnay'); if (k) k.checked = false; }
  });
  if ($('#oDzSec')) $('#oDzSec').addEventListener('change', duzeltUygula);
  if ($('#oSilSec')) $('#oSilSec').addEventListener('change', silUygula);

  /* Deploy-8 U1: Tahlillerim › Değer ekle. Çekmecenin adresi ve alt satırı seçilen belgenin (`data-adres`, `data-belge-ad`); o belgenin
     girilmiş değerleri çekmecenin altında, Sil onay penceresini açar. Doğrulama dönüşünde çekmece `#sdVeri` › pencere ile açık gelir,
     alanlar `old()` ile dolu, liste aynı belgeye süzülür. */
  const degerForm = $('#sdDegerForm');
  const degerListesi = (uuid) => {
    let var_ = false;
    document.querySelectorAll('[data-deger-belge]').forEach((r) => { const g = r.dataset.degerBelge === uuid; r.hidden = !g; var_ = var_ || g; });
    const l = $('#sdDegerListesi'); if (l) l.hidden = !var_;
  };
  if (degerForm && $('#sdvBelge').value) degerListesi($('#sdvBelge').value);
  document.addEventListener('click', (e) => {
    const ek = e.target.closest('[data-deger-ekle]');
    if (ek && degerForm) {
      degerForm.action = ek.dataset.adres;
      $('#sdvBelge').value = ek.dataset.degerEkle;
      $('#sdvBelgeAd').value = ek.dataset.belgeAd || '';
      $('#sdDegerBelge').textContent = ek.dataset.belgeAd || '';
      ['sdvAd', 'sdvSonuc', 'sdvBirim', 'sdvAlt', 'sdvUst'].forEach((id) => { const g = $('#' + id); if (g) g.value = ''; });
      degerForm.querySelectorAll('.alan-hata').forEach((h) => h.remove());
      degerListesi(ek.dataset.degerEkle);
      return;
    }
    const sl = e.target.closest('[data-deger-sil]');
    if (sl) {
      $('#sdDegerSilForm').action = sl.dataset.degerSil;
      $('#sdDegerSilAd').textContent = sl.dataset.degerAd || '';
      $('#sdDegerSilOnay').checked = false;
      if (DD.kapat) DD.kapat($('#sdDegerPanel'));
      if (DD.ac) DD.ac('#sdDegerSilModal');
    }
  });

  /* Ölçüm türü değişince gizli birim alanı da değişir (uç `in:kg,cm,yuzde` doğrular) */
  const tur = $('#oTur');
  const birimYaz = () => { const o = tur && tur.selectedOptions[0]; if (o) $('#sdOlcBirim').value = o.dataset.birim; };
  if (tur) { tur.addEventListener('change', birimYaz); birimYaz(); }

  /* Rapor formu: Varsayılana dön tarihleri ilk ölçümden bugüne kurar */
  const rf = $('#sdRaporForm');
  if (rf) rf.addEventListener('reset', () => setTimeout(() => { ['rBas', 'rBit'].forEach((id) => { const g = $('#' + id); if (g._flatpickr) g._flatpickr.setDate(g.dataset.varsayilan || null, false); else g.value = g.dataset.varsayilan || ''; }); rf.elements.ad.value = UM('saglik_dosyam_gelisim_raporum', 'Gelişim raporum'); }));

  /* e-Nabız: seçilen ya da bırakılan PDF yükleme formuyla gönderilir */
  const ef = $('#sdENabizForm'), girdi = $('#sdENabizDosya'), birak = $('#sdENabizAlan');
  const pdfMi = (d) => d && (d.type === 'application/pdf' || /\.pdf$/i.test(d.name));
  const gonder = () => { if (!girdi.files[0]) return; if (!pdfMi(girdi.files[0])) { if (DD.toast) DD.toast('e-Nabız’dan indirdiğin PDF dosyasını seç.', 'hata'); girdi.value = ''; return; } ef.requestSubmit ? ef.requestSubmit() : ef.submit(); };
  if (ef && girdi && birak) {
    girdi.addEventListener('change', gonder);
    ['dragenter', 'dragover'].forEach((t) => birak.addEventListener(t, (e) => { e.preventDefault(); birak.classList.add('uzerinde'); }));
    ['dragleave', 'drop'].forEach((t) => birak.addEventListener(t, (e) => { e.preventDefault(); birak.classList.remove('uzerinde'); }));
    birak.addEventListener('drop', (e) => { const d = e.dataTransfer.files[0]; if (!d) return; const t = new DataTransfer(); t.items.add(d); girdi.files = t.files; gonder(); });
  }

  /* Eski sekme adresleri (bildirim ve eski bağlantılar) ve sayfalama bağlarının ?sekme= parametresi */
  const TASINAN = { not: 'ozet', test: 'gelisim', hesap: 'gelisim' };
  const adresAc = () => { const k = TASINAN[location.hash.slice(1)]; if (k && U.sekmeAc) U.sekmeAc(k); };
  document.addEventListener('DOMContentLoaded', () => {
    adresAc();
    const s = String(veri.sekme || '').split('.')[0];
    if (!location.hash && s && U.sekmeAc) U.sekmeAc(TASINAN[s] || s);
    /* Doğrulama dönüşü: pencere `old()` değerleriyle (belge güncelleme kipi dahil) sunucuda kuruldu, yalnız açılır */
    if (veri.pencere && DD.ac) DD.ac(veri.pencere);
    if (veri.durum && DD.toast) DD.toast(veri.durum);
  });
  window.addEventListener('hashchange', adresAc);
})();
