/* V2 (F2d Akıllı Tabak, prototip birleştirmesi): misafir deposu ve yumuşak kayıt daveti. Donör dadadiet-prototip @e22f726
   `assets/js/misafir.js` (Web Kullanıcı Akışı v1.0, K24.1). Misafire sert duvar yok: ürettiği değer (tabak, test ya da hesap sonucu,
   hedef, favori besin) bu tarayıcıda tek anahtarda (`dd-misafir`) 24 saat tutulur.

   Taşınan (birebir): DD.misafir.{kayitlar, sayi, var, ekle, sil, taslak}, DD.davet.{ac, serit, guvenliYol}; davet penceresi d7'de Gastro giriş kapısı (`.lg-gate`) kalıbına geçti.
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): demo hızlı kayıt formu (e-posta/şifre alanları demo oturumu açıyordu; canlıda kayıt ve
   giriş kendi sayfalarında), Dada Mentor SSO düğmesi, `DD.misafir.aktar()`ın demo hesaba yazması, `DD.kaydet` (favori düğmesi; canlıda
   sunucu `KayitServisi`), `dd:oturum` olayı.
   F3d AKTARIM (uye-program): girişli sayfada (`<html data-oturum="1">`) depo boş değilse `DD.misafir.aktar()` kendiliğinden bir kez koşar.
   `tabak` kayıtları (`veri = { ogun, kalemler: [{ tur, slug, miktar, birim }], skor, gun, anahtar }`) Akıllı Tabak kayıt ucuna
   (`public.akilli-tabak.kaydet`) aynı gövdeyle gider; sunucu `anahtar`ı (istemci anahtarı) ilk kayda döndürür, çift aktarım yazmaz.
   `kaydet` kayıtları (`veri = { hedef_tur, hedef_id }`) Kaydet ucuna (`uye.kaydedilenler.degistir`) `yalniz_ekle=1` ile gider (var olan
   kaydı çıkarmaz). Yanıt 2xx ya da 422 (geçersiz kalem) ise kayıt depodan silinir; başka hata (bayrak kapalı 404, ağ) kaydı bırakır.
   19-parite (B1, A2): `hesap` kayıtları (`veri = { slug, girdi, … }`, hesaplayıcı sonuç kartı) `public.hesaplayicilar.kaydet` ucuna
   (`{ girdi }`, sunucu yeniden hesaplar), `hedef` kayıtları (`veri = { kcal, tur }`, "Hedefimi belirle") tercih ucuna (PATCH
   `uye.tercihlerim.guncelle`, `alanlar.hedef_kcal`) gider. `test` kayıtlarının v2'de yazanı yok (test sonucu sunucuda
   `MisafirSonuclariniBagla` ile girişte bağlanır); depoda kalır.

   API
   DD.misafir.ekle(tur, veri, anahtar)  tur: tabak | test | hesap | hedef | kaydet. Anahtar verilirse aynı kaydın yerine geçer.
   DD.misafir.sil(tur, anahtar), .var(tur, anahtar), .kayitlar(), .sayi(), .taslak(ad[, deger]), .aktar() → Promise<aktarılan sayı> (F3d)
   DD.davet.ac({ baslik, metin, giris })  davet penceresi; giris: "Giriş yap" adresi (varsayılan kabuğun giriş adresi)
   DD.davet.serit({ ikon, metin, dugme, davet })  .bilgi-notu.ortali davet şeridi HTML'i */
(function () {
  'use strict';
  const DD = (window.DD = window.DD || {});
  /* R15: metinler sayfanın dilinde (`DD.T`, ortak.js; o yüklenmemişse metin olduğu gibi). */
  const T = (s) => (DD.T ? DD.T(s) : s);
  const ANAHTAR = 'dd-misafir', OMUR = 24 * 3600 * 1000;
  const bos = () => ({ zaman: Date.now(), kayitlar: [], taslak: {} });
  const oku = () => {
    try {
      const v = JSON.parse(localStorage.getItem(ANAHTAR));
      if (v && Array.isArray(v.kayitlar) && Date.now() - (v.zaman || 0) < OMUR) return Object.assign(bos(), v);
    } catch (e) { /* gizli pencere ya da bozuk kayıt: boş depo */ }
    return bos();
  };
  let depo = oku();
  const yaz = () => { depo.zaman = Date.now(); try { localStorage.setItem(ANAHTAR, JSON.stringify(depo)); } catch (e) { /* bellekte kalır */ } };
  const kac = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ikon = (i) => '<i class="fa-solid ' + i + '" aria-hidden="true"></i>';
  const kabuk = () => DD.kabuk || {};
  /* Yalnız site içi göreli yol kabul edilir: dış adrese yönlendirme yok */
  const guvenliYol = (y) => (y && !/^[a-z]+:|^\/\/|\\/i.test(y) ? y.replace(/^\/+/, '') : '');

  DD.misafir = {
    kayitlar: () => depo.kayitlar.slice(),
    sayi: () => depo.kayitlar.length,
    var: (tur, anahtar) => depo.kayitlar.some((x) => x.tur === tur && x.anahtar === anahtar),
    ekle(tur, veri, anahtar) {
      const k = { tur, veri, anahtar: anahtar == null ? null : String(anahtar), tarih: DD.bugun };
      const i = k.anahtar == null ? -1 : depo.kayitlar.findIndex((x) => x.tur === tur && x.anahtar === k.anahtar);
      if (i >= 0) depo.kayitlar[i] = k; else depo.kayitlar.push(k);
      yaz();
      return k;
    },
    sil(tur, anahtar) { depo.kayitlar = depo.kayitlar.filter((x) => !(x.tur === tur && x.anahtar === String(anahtar))); yaz(); },
    taslak(ad, deger) { if (arguments.length > 1) { if (deger == null) delete depo.taslak[ad]; else depo.taslak[ad] = deger; yaz(); } return depo.taslak[ad]; },
    /* F3d: girişten sonra depo hesaba aktarılır (yukarıdaki sözleşme); aynı anda ikinci çağrı beklemez, 0 döner */
    aktar() {
      const kok = document.documentElement.dataset.kok || '/';
      if (document.documentElement.dataset.oturum !== '1' || aktariliyor) return Promise.resolve(0);
      const gidecek = depo.kayitlar.map((k) => {
        const v = k.veri || {};
        if (k.tur === 'tabak' && v.anahtar && Array.isArray(v.kalemler)) return [k, kok + 'akilli-tabak-ve-degisim/kayit', { ogun: v.ogun, anahtar: v.anahtar, kalemler: v.kalemler }];
        if (k.tur === 'kaydet' && v.hedef_tur && v.hedef_id) return [k, kok + 'hesabim/kaydedilenler/degistir', { hedef_tur: v.hedef_tur, hedef_id: v.hedef_id, yalniz_ekle: 1 }];
        /* 19-parite B1 / A2: hesaplayıcı sonucu (girdi sunucuda yeniden hesaplanır) ve "Hedefimi belirle"nin kcal hedefi */
        if (k.tur === 'hesap' && v.slug && v.girdi && typeof v.girdi === 'object') return [k, kok + 'hesaplayici/' + encodeURIComponent(v.slug) + '/kaydet', { girdi: v.girdi }];
        if (k.tur === 'hedef' && +v.kcal > 0) return [k, kok + 'hesabim/tercihlerim', { alanlar: { hedef_kcal: Math.round(+v.kcal) } }, 'PATCH'];
        return null;
      }).filter(Boolean);
      if (!gidecek.length) return Promise.resolve(0);
      aktariliyor = true;
      const csrf = DD.csrf ? DD.csrf() : ((document.querySelector('meta[name="csrf-token"]') || {}).content || '');
      return Promise.all(gidecek.map(([k, adres, govde, yontem]) => fetch(adres, { method: yontem || 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrf, 'X-Requested-With': 'XMLHttpRequest' }, body: JSON.stringify(govde) })
        .then((r) => { if (r.ok || r.status === 422) DD.misafir.sil(k.tur, k.anahtar); return r.ok ? 1 : 0; }, () => 0)))
        .then((l) => {
          aktariliyor = false;
          const n = l.reduce((t, x) => t + x, 0);
          if (n && DD.toast) DD.toast(T('Misafirken kaydettiğin :sayi kayıt hesabına aktarıldı.').replace(':sayi', n));
          return n;
        });
    },
  };
  let aktariliyor = false;

  /* Davet penceresi = DadaGastro giriş kapısı `#lgGate` BİREBİR (d7-giris; Beyar: ortak pencereler Gastro kanonu, Revize 7 · m87):
     `.lg-gate > .lg-panel` · sağ üstte ayrı `.lg-close` · ortalı `.lg-ico` dairesi · `h4` + `p` · `.lg-acts` iki eşit düğme. Kurallar
     v2 `kabuk.css`te hazırdı (§lg-gate); önceden prototipin `.modal-ortu` iskeletiydi (başlık solda, × şeritte). Görünürlük Gastro'daki gibi
     `.show` ile; kapatma ×, örtü tıklaması ve Esc. Demo formun yerine canlının kayıt ve giriş sayfalarına iki bağ; düğme adları kısa
     (Gastro'nun 144px'lik iki eşit düğmesi: "Hesabımı oluştur" iki satıra kırılıyordu), kimlik sekmelerindeki "Kayıt Ol" / "Giriş Yap". */
  let sonOdak = null;
  function kapat(o) {
    if (!o || o.hidden) return;
    o.classList.remove('show');
    setTimeout(() => { o.hidden = true; }, 250);
    document.documentElement.style.overflow = '';
    if (sonOdak && sonOdak.focus) sonOdak.focus();
  }
  function pencere() {
    let o = document.getElementById('hizliKayit');
    if (o) return o;
    o = document.createElement('div');
    o.className = 'lg-gate'; o.id = 'hizliKayit'; o.hidden = true;
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'hizliKayitBaslik'); o.setAttribute('aria-describedby', 'hizliKayitMetin');
    o.innerHTML = '<div class="lg-panel">'
      + '<button class="lg-close" type="button" data-lg-close aria-label="' + kac(T('Kapat')) + '">' + ikon('fa-xmark') + '</button>'
      + '<span class="lg-ico">' + ikon('fa-user-plus') + '</span>'
      + '<h4 id="hizliKayitBaslik"></h4><p id="hizliKayitMetin"></p><p class="sonuc-kayit" id="hizliKayitAktarim" hidden></p>'
      + '<div class="lg-acts"><a class="btn btn-primary" id="hizliKayitKayit" href="' + kac(kabuk().kayit || '/kayit') + '">' + ikon('fa-user-plus') + ' ' + kac(T('Kayıt Ol')) + '</a>'
      + '<a class="btn btn-ghost" id="hizliKayitGiris" href="' + kac(kabuk().giris || '/giris') + '">' + kac(T('Giriş Yap')) + '</a></div>'
      + '</div>';
    o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-lg-close]')) kapat(o); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapat(o); });
    document.body.appendChild(o);
    return o;
  }
  DD.davet = {
    ac({ baslik, metin, giris } = {}) {
      const o = pencere();
      o.querySelector('#hizliKayitBaslik').textContent = baslik || T('Ücretsiz Hesabını Oluştur');
      o.querySelector('#hizliKayitMetin').textContent = metin || T('Kaydolunca sonuçların, tabakların ve kayıtların hesabında kalır; gelişimini zaman içinde izlersin.');
      const n = DD.misafir.sayi(), ak = o.querySelector('#hizliKayitAktarim');
      ak.hidden = !n;
      ak.innerHTML = ikon('fa-box-archive') + '<span>' + kac(T('Misafirken kaydettiğin :sayi kayıt bu tarayıcıda duruyor.').replace(':sayi', n)) + '</span>';
      o.querySelector('#hizliKayitGiris').href = giris || kabuk().giris || '/giris';
      sonOdak = document.activeElement;
      o.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      requestAnimationFrame(() => { o.classList.add('show'); o.querySelector('#hizliKayitKayit').focus(); });
    },
    serit({ ikon: i = 'fa-user-plus', metin, dugme, davet, dugmeIkon = 'fa-bookmark' }) {
      return '<div class="bilgi-notu ortali davet-serit">' + ikon(i) + '<p>' + metin + '</p><button class="dugme birincil kucuk" type="button" data-davet="' + kac(dugme) + '"' + (davet ? ' data-davet-metin="' + kac(davet) + '"' : '') + '>' + ikon(dugmeIkon) + ' ' + kac(dugme) + '</button></div>';
    },
    guvenliYol,
  };
  /* F3d: girişli sayfada depo boş değilse bir kez aktar (başarılı kayıt depodan silinir; sunucu istemci anahtarıyla çifti yazmaz) */
  if (document.documentElement.dataset.oturum === '1' && DD.misafir.sayi()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => DD.misafir.aktar()); else DD.misafir.aktar();
  }
})();
