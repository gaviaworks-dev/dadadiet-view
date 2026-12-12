/* V2 üye ekranlarının ortak davranışı (F3a, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-ortak.js.
   Taşınan: sekmenin adres çapasıyla açılması, [data-sekme-git], rayın sabit üst kabuğun altında durması, sekme değişince çapanın
   yazılması, kapak ve profil fotoğrafı örtüleri, şifre göster/gizle, [data-mesaj] bilgi toast'ı.
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): DD.demo durumu (U.d, U.kaydet, U.yerel, tohumlar), ?bos=1 kipi, kimlik/özet şeridini
   JS ile doldurma (U.ozet; canlıda sunucu basar), zil sayısı (U.zil; sunucu), demo ayar formları ([data-ayar-form]; canlıda gerçek
   formlar uçlara gider), öğün modeli ve Öğün Hatırlatıcı demo katmanı (canlıda `ogun` modülü).
   Kapak/avatar: prototipte görsel tarayıcıda saklanır; canlıda `uye.settings.image.upload|remove` uçlarına gider (A11.5). */
(function () {
  'use strict';
  const DD = window.DD || {};
  const U = (window.DDU = window.DDU || {});
  /* K-70 (7f-moduller): üye betiklerinin metin sözlüğü — `#ddUyeCeviri` (`v2_uye_js`, anahtar = Türkçe metin; Türkçe sayfada
     basılmaz), yoksa kabuk sözlüğü (`DD.T`), o da yoksa metnin kendisi. */
  let uyeSozluk = null;
  const T = (s) => {
    if (uyeSozluk === null) { try { uyeSozluk = JSON.parse((document.getElementById('ddUyeCeviri') || {}).textContent || '{}') || {}; } catch (e) { uyeSozluk = {}; } }
    return uyeSozluk[s] || (DD.T ? DD.T(s) : s);
  };
  U.T = T;
  /* Y-26 (yön.): panelde yazılan metin (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`) önce;
     yoksa `T()` ile bu dile çevrilmiş bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };

  /* Sekme: adres parçası ile açılır, [data-sekme-git] aynı sayfada sekme değiştirir */
  const sekmeBul = (id) => document.querySelector('.sekmeler[role=tablist] [id$="-tab-' + id + '"]');
  U.sekmeBul = sekmeBul;
  U.sekmeAc = function (id) {
    const t = sekmeBul(id);
    if (!t) return false;
    t.click();
    U.rayaGit('smooth');
    return true;
  };
  /* Sabit üst kabuğun altında kalmasın diye ray kabuk yüksekliği kadar aşağıda durur */
  U.rayaGit = function (davranis) {
    const r = document.querySelector('.sekme-ray'), h = document.querySelector('[data-site-header]');
    if (r) window.scrollTo({ top: r.getBoundingClientRect().top + window.scrollY - (h ? h.offsetHeight : 0) - 16, behavior: davranis || 'auto' });
  };
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-sekme-git]');
    if (g && U.sekmeAc(g.dataset.sekmeGit)) e.preventDefault();
  });
  document.addEventListener('dd:sekme', (e) => {
    const parca = e.detail.id.split('-tab-')[1];
    if (parca) history.replaceState(null, '', '#' + parca);
    const t = document.getElementById(e.detail.id);
    if (t) t.scrollIntoView({ block: 'nearest', inline: 'center' });
  });

  /* Şifre göster/gizle: .alan-sifre > input + button.alan-goz[data-goz] */
  document.addEventListener('click', (e) => {
    const d = e.target.closest('.alan-goz[data-goz]');
    if (!d) return;
    const g = d.parentElement.querySelector('input');
    if (!g) return;
    const acik = g.type === 'text';
    g.type = acik ? 'password' : 'text';
    d.setAttribute('aria-pressed', String(!acik));
    d.setAttribute('aria-label', acik ? UM('ortak_sifreyi_goster', T('Şifreyi göster')) : UM('ortak_sifreyi_gizle', T('Şifreyi gizle')));
    const i = d.querySelector('i');
    if (i) i.className = 'fa-solid ' + (acik ? 'fa-eye' : 'fa-eye-slash');
  });

  /* Kapak ve profil fotoğrafı (A11.5 uçları; yanıt JSON: { ok, url, mesaj }, hata 422 { message, errors }) */
  const hataMetni = (j) => (j && (j.errors ? Object.values(j.errors).flat()[0] : j.message)) || UM('ortak_gorsel_kaydedilemedi_biraz_sonra_yeniden', T('Görsel kaydedilemedi. Biraz sonra yeniden dene.'));
  function gonder(url, yontem, dosya) {
    const v = new FormData();
    if (dosya) v.append('dosya', dosya);
    return fetch(url, { method: yontem, body: dosya ? v : undefined, credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then((r) => r.json().catch(() => ({})).then((j) => { if (!r.ok || !j.ok) throw new Error(hataMetni(j)); return j; }));
  }
  /* Ortak görsel düzenleme bileşeninin çarpısı (`components/v2/gorsel-duzenle`) yalnız yüklenmiş görselde görünür */
  const kapakVarsayilan = () => { const v = document.querySelector('[data-kapak-varsayilan]'); return v ? v.dataset.kapakSec : ''; };
  const carpi = (tur, goster) => document.querySelectorAll('[data-gorsel-kaldir="' + tur + '"]').forEach((x) => { x.hidden = !goster; });
  function kapakYaz(url) {
    document.querySelectorAll('[data-kapak]').forEach((e) => { e.dataset.arkaplan = url; e.style.backgroundImage = 'url("' + url + '")'; });
    carpi('kapak', !!url && url !== kapakVarsayilan());
  }
  function avatarYaz(url) {
    document.querySelectorAll('[data-uye-avatar]').forEach((e) => {
      e.style.backgroundImage = url ? 'url("' + url + '")' : '';
      if (url) e.dataset.arkaplan = url; else delete e.dataset.arkaplan;
      const h = e.querySelector('[data-uye="harf"]');
      if (h) h.hidden = !!url;
      e.classList.toggle('harf', !url);
    });
    carpi('avatar', !!url);
  }
  const ortu = (id) => document.getElementById(id);
  const kapat = (o) => { if (DD.kapat) DD.kapat(o); else o.hidden = true; };
  const toast = (m, t) => { if (DD.toast) DD.toast(m, t); };
  let mesgul = false;
  function yukle(o, dosya, basari) {
    if (mesgul || !o) return;
    if (dosya && dosya.size > 5 * 1024 * 1024) { toast(UM('ortak_dosya_5_mbtan_buyuk_olamaz', T('Dosya 5 MB’tan büyük olamaz.')), 'hata'); return; }
    mesgul = true;
    o.setAttribute('aria-busy', 'true');
    const p = dosya ? gonder(o.dataset.gorselYukle, 'POST', dosya) : gonder(o.dataset.gorselKaldir, 'DELETE');
    p.then((j) => { basari(j); kapat(o); toast(j.mesaj || 'Kaydedildi.'); })
      .catch((h) => toast(h.message, 'hata'))
      .finally(() => { mesgul = false; o.removeAttribute('aria-busy'); });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-kapak-uygula]')) {
      const o = ortu('kabukKapak');
      const dosya = (ortu('kabukKapakDosya') || {}).files;
      if (dosya && dosya[0]) { yukle(o, dosya[0], (j) => kapakYaz(j.url)); return; }
      const s = o.querySelector('[data-kapak-sec][aria-pressed="true"]');
      if (!s) { kapat(o); return; }
      if (s.hasAttribute('data-kapak-varsayilan')) { yukle(o, null, () => kapakYaz(s.dataset.kapakSec)); return; }
      /* Hazır kapak: görselin kendisi dosya olarak yüklenir (sunucu ölçüye kırpar, kayıt hesaba bağlı kalır) */
      fetch(s.dataset.kapakSec, { credentials: 'same-origin' }).then((r) => r.blob())
        .then((b) => yukle(o, new File([b], s.dataset.kapakSec.split('/').pop(), { type: b.type || 'image/jpeg' }), (j) => kapakYaz(j.url)))
        .catch(() => toast(UM('ortak_kapak_yuklenemedi_biraz_sonra_yeniden', T('Kapak yüklenemedi. Biraz sonra yeniden dene.')), 'hata'));
    }
    if (e.target.closest('[data-avatar-sil]')) yukle(ortu('kabukAvatar'), null, () => avatarYaz(null));
  });
  /* Bandın onaylı çarpısı (`js/v2/gorsel-duzenle.js` → `gorsel:kaldir`): aynı kaldırma uçları; kapak hazır kapağa döner */
  document.addEventListener('gorsel:kaldir', (e) => {
    if (e.detail.tur === 'kapak') yukle(ortu('kabukKapak'), null, () => kapakYaz(kapakVarsayilan()));
    else yukle(ortu('kabukAvatar'), null, () => avatarYaz(null));
  });
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'kabukAvatarDosya') return;
    const d = e.target.files[0];
    if (d) yukle(ortu('kabukAvatar'), d, (j) => avatarYaz(j.url));
    e.target.value = '';
  });

  /* Yalnız bilgi veren eylemler: [data-mesaj] düğmesi toast verir */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mesaj],a[data-mesaj]');
    if (!b || b.type === 'submit') return;
    e.preventDefault();
    toast(b.dataset.mesaj, b.dataset.mesajTip);
  });

  /* Tehlikeli işlem onay kapısı (`form[data-onay]`; Hesap Ayarları dondur/sil, Tercihlerim sıfırla). Donör: prototip
     uye-gastro-ayarlar.js `hesapCiz` + Gastro kanon §20 "YIKICI İŞLEM ONAY KAPISI". Düğme kutu işaretlenene (ve varsa
     `data-onay-ifade` birebir yazılana) kadar kapalı (`disabled` + `aria-disabled`); sebep `role=status` taşıyan durum satırında
     kilit ikonu ve metinle yazılır (düğme `aria-describedby` ile ona bağlı), renk tek başına anlam taşımaz. JS düşerse düğme açık
     kalır ve sunucu doğrulaması (`onay` accepted, `ifade`) aynı koşulu ister. Açık metin durum satırının `data-acik`ından. */
  document.querySelectorAll('form[data-onay]').forEach((form) => {
    const kutu = form.querySelector('[data-onay-kutu]'), girdi = form.querySelector('[data-onay-girdi]'), dugme = form.querySelector('[data-onay-dugme]');
    const satir = form.querySelector('[data-onay-durum]'), ifade = form.dataset.onayIfade || '';
    if (!kutu || !dugme) return;
    const metin = satir && satir.querySelector('span'), kapaliMetin = metin ? metin.textContent : '';
    const tazele = () => {
      const acik = kutu.checked && (!ifade || (girdi && girdi.value.trim() === ifade));
      dugme.disabled = !acik;
      dugme.setAttribute('aria-disabled', String(!acik));
      if (!satir) return;
      satir.classList.toggle('kapali', !acik);
      if (metin) metin.textContent = acik ? (satir.dataset.acik || '') : kapaliMetin;
      satir.querySelector('i').className = 'fa-solid ' + (acik ? 'fa-lock-open' : 'fa-lock');
    };
    kutu.addEventListener('change', tazele);
    if (girdi) girdi.addEventListener('input', tazele);
    tazele();
  });

  /* Sayfa betikleri çizdikten sonra sekmeye git */
  /* m-hesap (mobil boşluk 2) + D-B-203: "Programı bırak" — onay sorulur, plan bırakılır (`uye.plan.leave`), sayfa yenilenir. Beslenme
     Planım (görünen program; Görev 61: önceki plan varsa data-sonra="onceki_plan" | "plansiz") ve Programlarım (başlamamış program). */
  document.querySelectorAll('[data-birak-adresi]').forEach((birak) => birak.addEventListener('click', () => {
    if (!window.confirm(birak.dataset.onayMetni)) return;
    birak.disabled = true;
    const anahtar = window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    fetch(birak.dataset.birakAdresi, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', 'X-Requested-With': 'XMLHttpRequest', 'Idempotency-Key': anahtar },
      body: JSON.stringify(birak.dataset.sonra ? { sonra: birak.dataset.sonra } : {}),
    }).then((r) => r.json().catch(() => ({})).then((j) => {
      if (!r.ok) throw new Error((j && (j.errors ? Object.values(j.errors).flat()[0] : j.message)) || UM('beslenme_planim_kaydedilemedi_biraz_sonra_yeniden_dene', T('Kaydedilemedi. Biraz sonra yeniden dene.')));
      window.location.reload();
    })).catch((h) => { birak.disabled = false; if (DD.toast) DD.toast(h.message, 'hata'); });
  }));

  document.addEventListener('DOMContentLoaded', () => {
    const t = location.hash && sekmeBul(location.hash.slice(1));
    if (t) { t.click(); U.rayaGit(); }
  });
})();
