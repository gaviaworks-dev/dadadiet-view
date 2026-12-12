/* Giriş, kayıt, şifre sıfırlama / yenileme, sosyal onay: canlı karşılığı (prototip `assets/js/sayfa/public-araclar-kimlik.js` @e22f726).
   Prototipten AYNEN: şifre göster/gizle, alan hatası kalıbı (`.alan-girdi.hatali` + `.alan-hata.goster`). Kayıtta sosyal düğme
   d7'den beri Gastro akışında (formun iki onayı; pencere yok). Gönderim artık gerçek: istemci denetimi yalnız eksik/yanlış alanda gönderimi durdurur, geçerli form
   sunucuya gider (asıl kapı sunucuda: GirisIstegi, KayitIstegi, SifreYenilemeIstegi, captcha, throttle).
   Prototipten ÇIKARILANLAR (demo): `DD.oturum.ac()` ile sahte oturum, misafir deposu aktarımı (`DD.misafir`, `data-misafir-not`), `?donus=`
   taşıma (canlıda `url.intended` sunucuda), rol değişince demo e-postasının dolması, E-posta/Telefon segmenti (telefonla giriş kapalı),
   e-posta doğrulamanın "örnek akış" düğmeleri ve sessionStorage adresi, şifre formunun sahte başarı şeridi.
   R17 (Beyar 12.11): rol düğmesi (Kullanıcı / Diyetisyen) prototipten AYNEN geri geldi ve işlevli: seçim `aktif` + `aria-pressed`,
   formun gizli `hedef` alanı, sosyal düğmelerin `?hedef=`i ve başlık/alt metin (`data-uye` / `data-diyetisyen`). Prototipin "rol
   değişince demo e-postası dolar" davranışı taşınmadı. Hedefi sunucu seçer (`GirisHedefi`); bu yalnız ipucunu taşır. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const epostaMi = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const hata = (id, var_) => { const g = $(id), h = $(id + 'Hata'); if (g) { g.classList.toggle('hatali', var_); g.setAttribute('aria-invalid', String(var_)); } if (h) h.classList.toggle('goster', var_); return var_; };
  const metin = (id) => ($(id) ? $(id).value.trim() : '');
  /* Canlı şifre kuralı: `Password::defaults()` — Y35: Ayarlar › Üyelik'ten, alanın `data-parola-kurali`ı (yoksa bugünkü kural:
     en az 8, büyük/küçük harf, rakam, sembol). */
  const sifreKurali = () => { try { return JSON.parse(($('sifre') && $('sifre').dataset.parolaKurali) || 'null') || {}; } catch (_) { return {}; } };
  const sifreGecerli = (s) => {
    const k = sifreKurali();
    return s.length >= (k.en_az || 8) && (k.buyuk_kucuk === false || (/[a-zçğıöşü]/.test(s) && /[A-ZÇĞİÖŞÜ]/.test(s)))
      && (k.rakam === false || /\d/.test(s)) && (k.sembol === false || /[^\p{L}\p{N}\s]/u.test(s));
  };
  const durdur = (e, hatali) => { if (hatali) { e.preventDefault(); const ilk = e.target.querySelector('.hatali'); if (ilk) ilk.focus(); } };

  document.addEventListener('click', (e) => {
    const goz = e.target.closest('[data-goz]');
    if (goz) {
      const g = $(goz.dataset.goz), ac = g.type === 'password';
      g.type = ac ? 'text' : 'password';
      goz.setAttribute('aria-pressed', String(ac));
      goz.setAttribute('aria-label', ac ? 'Şifreyi gizle' : 'Şifreyi göster');
      goz.querySelector('i').className = 'fa-solid ' + (ac ? 'fa-eye-slash' : 'fa-eye');
    }
    const sos = e.target.closest('[data-sosyal]');
    if (sos) {
      /* Kayıtta sosyal hesapla açılış önce formun iki yasal onayını ister (Gastro `sosyal-kayit-onayi.js`, Revize 5 · m51; d7'de pencere
         kalktı): eksikse onay hatası açılır, ilk boş kutu odaklanır ve satır ortaya gelir; tamsa onay gizli formla POST edilir. Girişte
         doğrudan sağlayıcıya gidilir. */
      const sosyalForm = $('sosyalKayitForm');
      if (sosyalForm && sos.dataset.kayitUrl) {
        const eksik = [$('kosul'), $('kvkk')].filter((k) => k && !k.checked);
        if (eksik.length) {
          $('onayHata').classList.add('goster');
          eksik[0].focus({ preventScroll: true });
          $('onayHata').scrollIntoView({ block: 'center', behavior: 'smooth' });
          return;
        }
        sosyalForm.action = sos.dataset.kayitUrl;
        sosyalForm.submit();
        return;
      }
      location.href = sos.dataset.adres;
    }
    const rol = e.target.closest('#girisRol button[data-rol]');
    if (rol) rolSec(rol.dataset.rol);
  });

  /* Rol seçici: düğmeler doğal <button> (Tab + Enter/Boşluk), durum `aria-pressed`. */
  function rolSec(deger) {
    const ray = $('girisRol');
    if (!ray) return;
    ray.querySelectorAll('button[data-rol]').forEach((b) => { const a = b.dataset.rol === deger; b.classList.toggle('aktif', a); b.setAttribute('aria-pressed', String(a)); });
    if ($('girisHedef')) $('girisHedef').value = deger;
    document.querySelectorAll('.giris-bas [data-uye][data-diyetisyen]').forEach((m) => { m.textContent = m.dataset[deger === 'diyetisyen' ? 'diyetisyen' : 'uye']; });
    document.querySelectorAll('[data-sosyal][data-adres]').forEach((b) => {
      if (b.dataset.kayitUrl) return;
      const u = new URL(b.dataset.adres, location.href);
      u.searchParams.set('hedef', deger);
      b.dataset.adres = u.toString();
    });
  }

  const giris = $('girisForm');
  if (giris) giris.addEventListener('submit', (e) => {
    const h1 = hata('eposta', !epostaMi(metin('eposta')));
    const h2 = hata('sifre', !$('sifre').value);
    durdur(e, h1 || h2);
  });

  /* Onay kutuları işaretlenince onay hatası kendiliğinden kapanır (sosyal düğmenin açtığı satır dahil) */
  document.addEventListener('change', (e) => {
    if (!e.target.matches('#kosul, #kvkk') || !$('onayHata')) return;
    if ($('kosul').checked && $('kvkk').checked) $('onayHata').classList.remove('goster');
  });

  const kayit = $('kayitForm');
  if (kayit) kayit.addEventListener('submit', (e) => {
    const l = [hata('ad', !metin('ad')), hata('soyad', !metin('soyad')), hata('eposta', !epostaMi(metin('eposta'))), hata('sifre', !sifreGecerli($('sifre').value))];
    const onay = $('kosul').checked && $('kvkk').checked;
    $('onayHata').classList.toggle('goster', !onay);
    durdur(e, l.some(Boolean) || !onay);
  });

  const sosyalOnay = $('sosyalOnayForm');
  if (sosyalOnay) sosyalOnay.addEventListener('submit', (e) => {
    const onay = $('soKosul').checked && $('soKvkk').checked;
    $('soOnayHata').classList.toggle('goster', !onay);
    if (!onay) e.preventDefault();
  });

  const sifre = $('sifreForm');
  if (sifre) sifre.addEventListener('submit', (e) => durdur(e, hata('eposta', !epostaMi(metin('eposta')))));

  const yeni = $('yeniSifreForm');
  if (yeni) yeni.addEventListener('submit', (e) => {
    const h1 = hata('sifre', !sifreGecerli($('sifre').value));
    const h2 = hata('sifreTekrar', $('sifreTekrar').value !== $('sifre').value);
    durdur(e, h1 || h2);
  });
})();
