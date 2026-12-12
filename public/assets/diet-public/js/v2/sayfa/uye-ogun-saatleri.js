/* Hesap Ayarları › Öğün Saatlerim (PLAN §3.3). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-ogun-saatleri.js.
   Hesap DDOgun motorunda (js/v2/ogun-zamanlayici.js; sunucudaki karşılığı OgunZamanlayici). Demo durumu (DD.demo, uyeYerel) yerine
   ilk durum sunucudan gömülü JSON'da (#ohVeri), yazım PUT /hesabim/ayarlar/ogun-saatleri ucuna:
     hatırlatıcı anahtarı ve "kaç dakika önce" anında ({ acik } / { once_dk }), saat düzeni taslaktır, Kaydet ile
     ({ ara_sayisi, saatler: { tür: { saat, aktif } }, kahvalti? }) yazılır; yanıt yeni durumdur.
   Oruç açıkken kahvaltı = Tercihlerim'deki ilk öğün saati (tercih profilinin ilk_ogun_saati, tek kayıt): Kaydet onu yazar. */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {}, OG = window.DDOgun;
  const $ = (s) => document.querySelector(s);
  const veriEl = $('#ohVeri');
  if (!OG || !$('#ohForm') || !veriEl) return;
  let V = JSON.parse(veriEl.textContent);
  const sablon = V.sablon, enCok = sablon.ara_en_cok || 2;
  const ARA = sablon.kurallar.filter((k) => k.pencere_bit_dk != null).map((k) => k.tur);
  const kopya = (x) => JSON.parse(JSON.stringify(x));
  const KURAL = OG.hesapla({ sablon, uye: { ara_sayisi: enCok } }).ogunler; /* şablonun kural metinleri */
  const ikon = (i) => '<i class="fa-solid ' + i + '" aria-hidden="true"></i>';
  const saat = (s) => (DD.bicim ? DD.bicim.saat(s) : String(s || '').replace(':', '.'));
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ikonDugme = (i, ad, ek) => '<button class="ikon-dugme" type="button" aria-label="' + kac(ad) + '"' + (ek ? ' ' + ek : '') + '>' + ikon(i) + '</button>';
  const toast = (m, t) => (DD.toast ? DD.toast(m, t) : null);
  const protokolAd = (p) => (p === 'sirkadiyen' ? 'Sirkadiyen' : String(p).replace('-', ':'));
  const csrf = () => (DD.csrf ? DD.csrf() : (document.querySelector('meta[name="csrf-token"]') || {}).content || '');
  const yaz = (govde) => fetch(V.uclar.ayar, {
    method: 'PUT', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
    body: JSON.stringify(govde),
  }).then((y) => { if (!y.ok) throw new Error(String(y.status)); return y.json(); }).then((j) => { V = Object.assign(V, j.veri || {}); return V; });

  let taslak;
  const yukle = () => { taslak = { ara: V.ayar.ara_sayisi, saatler: kopya(V.saatler || []), ilk: V.oruc ? V.oruc.ilk_ogun_saati : null }; };
  const satir = (tur) => taslak.saatler.find((x) => x.tur === tur);
  const satirYaz = (tur, alan) => {
    let x = satir(tur);
    if (!x) { x = { tur, saat: null, aktif: true, kaynak: 'uye' }; taslak.saatler.push(x); }
    Object.assign(x, alan);
    if (x.saat == null && x.aktif !== false) taslak.saatler.splice(taslak.saatler.indexOf(x), 1); /* şablondaki hâline döndü: satır gerekmez */
  };
  const oruc = () => (V.oruc ? { ...V.oruc, ilk_ogun_saati: taslak.ilk || V.oruc.ilk_ogun_saati } : null);
  /* Form üyenin kendi düzenini gösterir: plan kümesi ve bugünkü işaretler olmadan */
  const hesap = () => OG.hesapla({ sablon, uye: { ara_sayisi: taslak.ara, saatler: taslak.saatler }, plan: null, isaretler: {}, oruc: oruc(), once_dk: V.ayar.once_dk, sessiz: V.sessiz, simdi: null });
  const planSaati = () => V.plan_saatleri || {};
  const ozet = (h) => h.ogunler.filter((o) => o.durum !== 'kapali').map((o) => o.ad + ' ' + saat(o.planlanan)).join(' · ');

  function ustCiz() {
    $('#ohAcik').checked = !!V.ayar.acik;
    $('#ohDurumMetin').textContent = V.durum_metni || '';
    $('#ohOnce').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.deger) === Number(V.ayar.once_dk || 0))));
    $('#ohSessiz').textContent = V.sessiz_metni || '';
  }

  function ciz() {
    const h = hesap(), o = oruc(), ps = planSaati();
    const not = [];
    if (h.oruc) not.push(kac(protokolAd(h.oruc.protokol)) + ' aralıklı oruç açık. Yeme penceren <b>' + saat(h.oruc.bas) + '–' + saat(h.oruc.bit) + '</b>; pencere dışına düşen öğün pencere sonuna çekilir ve Genel Bakış kartında not düşülür. Orucu <a href="' + kac(V.uclar.tercihlerim) + '">Tercihlerim</a>’den değiştirebilirsin.');
    if (V.plan_kaynagi === 'diyetisyen') not.push('Diyetisyen planın etkin. ' + (Object.keys(ps).length ? 'Planda saati olan öğünlerde plan saati önce gelir; ' : 'Planında öğün saati yok; ') + 'bu saatler planın öğünlerine uygulanır.');
    const notlar = $('#ohNotlar');
    notlar.innerHTML = not.map((m, i) => '<div class="bilgi-notu">' + ikon(i === 0 && h.oruc ? 'fa-hourglass-half' : 'fa-user-doctor') + '<p>' + m + '</p></div>').join('');
    notlar.hidden = !not.length;

    const kh = h.ogunler.find((x) => x.tur === 'kahvalti') || { planlanan: h.kahvalti, aktif: true };
    const kg = $('#ohKahvalti');
    if (document.activeElement !== kg) kg.value = o ? o.ilk_ogun_saati : kh.planlanan;
    $('#ohKahvaltiAktif').checked = kh.aktif !== false;
    $('#ohKahvaltiEtiket').textContent = o ? UM('ogun_saatleri_ilk_ogun_saatin_kahvalti', 'İlk öğün saatin (kahvaltı)') : UM('ogun_saatleri_kahvalti_saatin', 'Kahvaltı saatin');
    const zincir = KURAL.filter((x) => x.tur !== 'kahvalti' && x.tur !== ARA[1]).map((x) => (ARA.includes(x.tur) ? 'ara öğün' : x.ad.toLocaleLowerCase('tr')) + ' = ' + x.kural).join('; ');
    $('#ohKahvaltiYardim').textContent = (o ? 'Bu saat Tercihlerim’deki ilk öğün saatinle aynı kayıttır; burada değiştirirsen orada da değişir. ' : '') + 'Zincir: ' + zincir + '.' + (ps.kahvalti ? ' Planında kahvaltı ' + saat(ps.kahvalti) + '; plan saati önce gelir.' : '') + (kh.aktif === false ? ' Kahvaltı hatırlatması kapalı; zincir yine bu saatten kurulur.' : '');

    const araSay = h.ogunler.filter((x) => ARA.includes(x.tur)).length;
    $('#ohListe').innerHTML = h.ogunler.filter((x) => x.tur !== 'kahvalti').map((x) => {
      const elle = x.kaynak === 'elle', ara = ARA.includes(x.tur);
      const acik = [elle ? UM('ogun_saatleri_elle_girdin_kahvalti_kayinca_bu_saat', 'Elle girdin; kahvaltı kayınca bu saat değişmez.') : 'Şablon: ' + x.kural + '.'];
      if (x.pencere && !elle) acik.push('Pencere ' + saat(x.pencere.bas) + '–' + saat(x.pencere.bit) + ', hatırlatma ' + saat(x.planlanan) + '.');
      x.notlar.filter((n) => n.kod !== 'sessiz').forEach((n) => acik.push(n.metin));
      if (ps[x.tur]) acik.push('Planında ' + saat(ps[x.tur]) + '; plan saati önce gelir.');
      if (x.aktif === false) acik.push(UM('ogun_saatleri_hatirlatma_kapali', 'Hatırlatma kapalı.'));
      return '<div class="ayar-satir sarmali" data-oh-tur="' + x.tur + '"><span class="as-ikon">' + ikon(x.ikon) + '</span><div class="as-metin"><b>' + kac(x.ad) + (elle ? ' <span class="rozet pasif">Elle</span>' : '') + '</b><span>' + kac(acik.join(' ')) + '</span></div><div class="as-eylem">'
        + (elle ? ikonDugme('fa-rotate-left', x.ad + ' saatini şablona döndür', 'data-oh-coz="' + x.tur + '"') : '')
        + (ara ? ikonDugme('fa-trash', x.ad + ' öğününü kaldır', 'data-oh-kaldir="' + x.tur + '"') : '')
        + '<input class="alan-girdi saat-girdi" type="time" step="300" value="' + x.planlanan + '" data-oh-saat="' + x.tur + '" aria-label="' + kac(x.ad) + ' saati">'
        + '<label class="anahtar"><input type="checkbox" data-oh-aktif="' + x.tur + '"' + (x.aktif === false ? '' : ' checked') + ' aria-label="' + kac(x.ad) + ' hatırlatması"><span class="anahtar-ray"></span></label></div></div>';
    }).join('');
    const ekle = $('#ohAraEkle');
    ekle.disabled = araSay >= enCok;
    ekle.title = ekle.disabled ? 'En çok ' + enCok + ' ara öğün eklenebilir' : '';
    $('#ohOnizleme span').textContent = 'Bugün: ' + ozet(h);
  }

  /* Hatırlatıcı ve süre anında yazılır */
  $('#ohAcik').addEventListener('change', (e) => {
    const acik = e.target.checked;
    yaz({ acik }).then(() => { ustCiz(); toast(acik ? UM('ogun_saatleri_ogun_hatirlaticin_acildi_hatirlatmalar', 'Öğün hatırlatıcın açıldı. Hatırlatmalar Bildirimler akışına ve zile düşer.') : UM('ogun_saatleri_ogun_hatirlaticin_kapatildi', 'Öğün hatırlatıcın kapatıldı.')); })
      .catch(() => { e.target.checked = !acik; toast(UM('ogun_saatleri_ayar_kaydedilemedi_biraz_sonra_yeniden', 'Ayar kaydedilemedi. Biraz sonra yeniden dene.'), 'hata'); });
  });
  $('#ohOnce').addEventListener('dd:secim', (e) => {
    const d = Number(e.detail && e.detail.deger) || 0;
    yaz({ once_dk: d }).then(() => { ustCiz(); ciz(); toast(d ? 'Hatırlatma öğünden ' + d + ' dk önce gelecek.' : UM('ogun_saatleri_hatirlatma_ogun_saatinde_gelecek', 'Hatırlatma öğün saatinde gelecek.')); })
      .catch(() => { ustCiz(); toast(UM('ogun_saatleri_ayar_kaydedilemedi_biraz_sonra_yeniden', 'Ayar kaydedilemedi. Biraz sonra yeniden dene.'), 'hata'); });
  });

  /* Taslak: kahvaltı kayınca sabitlenmemiş öğünler anında değişir */
  $('#ohKahvalti').addEventListener('input', (e) => {
    const v = e.target.value;
    if (!v) return;
    if (V.oruc) taslak.ilk = v; else satirYaz('kahvalti', { saat: v === (sablon.kurallar[0] || {}).varsayilan_saat ? null : v });
    ciz();
  });
  const form = $('#ohForm');
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.ohSaat && t.value) { satirYaz(t.dataset.ohSaat, { saat: t.value, kaynak: 'uye' }); ciz(); }
    else if (t.dataset.ohAktif) { satirYaz(t.dataset.ohAktif, { aktif: t.checked }); ciz(); }
  });
  /* Ara öğünler sırayla ara1, ara2: ortadakini kaldırınca arkadaki öne geçer */
  const araKaldir = (tur) => {
    const l = ARA.slice(0, taslak.ara).map((t) => satir(t) || null), i = ARA.indexOf(tur);
    l.splice(i, 1);
    taslak.saatler = taslak.saatler.filter((x) => !ARA.includes(x.tur));
    l.forEach((x, n) => { if (x) taslak.saatler.push({ ...x, tur: ARA[n] }); });
    taslak.ara = Math.max(0, taslak.ara - 1);
  };
  form.addEventListener('click', (e) => {
    const c = e.target.closest('[data-oh-coz]'), s = e.target.closest('[data-oh-kaldir]');
    if (c) { satirYaz(c.dataset.ohCoz, { saat: null }); ciz(); toast(UM('ogun_saatleri_saat_sablona_dondu_artik_kahvaltiyla', 'Saat şablona döndü; artık kahvaltıyla birlikte kayar.')); }
    if (s) { const ad = (sablon.kurallar.find((k) => k.tur === s.dataset.ohKaldir) || {}).ad; araKaldir(s.dataset.ohKaldir); ciz(); toast((ad || UM('ogun_saatleri_ara_ogun', 'Ara öğün')) + ' kaldırıldı. Kaydetmeyi unutma.'); }
    if (e.target.closest('#ohAraEkle')) { if (taslak.ara < enCok) { taslak.ara += 1; ciz(); toast(UM('ogun_saatleri_ara_ogun_eklendi_ogleden_sonraki', 'Ara öğün eklendi; öğleden sonraki pencereye yerleşti.')); } }
    if (e.target.closest('#ohSablon')) {
      taslak.saatler = []; taslak.ara = sablon.varsayilan_ara_sayisi == null ? 1 : sablon.varsayilan_ara_sayisi;
      ciz();
      toast(UM('ogun_saatleri_sablon_saatleri_yuklendi', 'Şablon saatleri yüklendi') + (V.oruc ? '; ilk öğün saatin Tercihlerim’deki gibi kaldı' : '') + '. Kaydetmeyi unutma.');
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const saatler = {};
    taslak.saatler.forEach((x) => { saatler[x.tur] = { saat: x.saat || null, aktif: x.aktif !== false }; });
    const govde = { ara_sayisi: taslak.ara, saatler };
    if (V.oruc && taslak.ilk) govde.kahvalti = taslak.ilk;
    yaz(govde).then(() => {
      yukle(); ustCiz(); ciz();
      const k = form.querySelector('.kaydedildi');
      if (k) { k.classList.add('gorunur'); setTimeout(() => k.classList.remove('gorunur'), 2400); }
      toast(UM('ogun_saatleri_ogun_saatlerin_kaydedildi', 'Öğün saatlerin kaydedildi.'));
    }).catch(() => toast(UM('ogun_saatleri_ogun_saatlerin_kaydedilemedi_saatleri', 'Öğün saatlerin kaydedilemedi. Saatleri kontrol edip yeniden dene.'), 'hata'));
  });
  /* Sessiz saat Bildirim Tercihleri'nde kaydedilince durum sunucudan yeniden okunur */
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('[data-ayar-form="bildirim"]')) return;
    setTimeout(() => fetch(V.uclar.ayar, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then((y) => (y.ok ? y.json() : null)).then((j) => { if (j && j.veri) { V = Object.assign(V, j.veri); ustCiz(); ciz(); } }).catch(() => {}), 600);
  });

  yukle(); ustCiz(); ciz();
})();
