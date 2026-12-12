/* Dışarıda Ne Yesem — canlı sürüm. Donör: dadadiet-prototip @e22f726 `assets/js/sayfa/public-beslenme-disarida.js`.
   Prototipte süzgeç, sayaçlar ve sayfalama istemcide örnek kartlar üstünde çalışır; canlıda liste SUNUCU süzgeçli ve sayfalıdır
   (`MekanSuzgeci`, 24'lük sayfa): bu betik yalnız seçimi gizli GET formuna (`#dzForm`) yollar. Prototipten aynen kalanlar: panel
   aç/kapa (dar ekranda alttan çekmece, yığın z-index'i), grup başlığı katlama, "N … daha" / "Daha az göster", grup içi arama,
   mesafe kaydırıcısının boyası, konsept kartı seçimi (çoklu, Tümü temizler).
   Canlıya özgü: "Yakınımdakileri göster" tarayıcı konumunu yuvarlayıp gizli POST formuyla (`#dsKonumPost`) gönderir — konum adrese,
   oturuma ve sayfaya yazılmaz; konum kipinde süzgeç ve sayfa değişikliği konumu tarayıcıdan yeniden ister. Dar ekranda panel açıkken
   seçim hemen gönderilmez, "N Mekanı Göster" gönderir. */
(function () {
  'use strict';
  const al = (id) => document.getElementById(id);
  const panel = al('dzPanel'), form = al('dzForm'), post = al('dsKonumPost');
  if (!panel || !form || !post) return;
  const yakin = al('dzYakin'), hata = al('dsKonumHata');
  const konseptRay = al('dzKonseptler'), mesafeGirdi = al('dzMesafe');
  const konumKipi = panel.dataset.kip === 'konum';
  const GORUNUR = 6;

  function hataYaz(metin) {
    if (!hata) return;
    hata.querySelector('span').textContent = metin;
    hata.hidden = false;
  }

  /* Konum kipinde (ya da "Yakınımdakileri göster" işaretlenince) formun seçimi konumla birlikte POST'lanır; şehir ve ilçe gitmez. */
  function konumlaGonder(sayfa) {
    if (!navigator.geolocation) { if (yakin) yakin.checked = false; hataYaz(post.dataset.desteklenmiyor); return; }
    navigator.geolocation.getCurrentPosition(function (konum) {
      post.querySelectorAll('[data-suzgec]').forEach((g) => g.remove());
      post.elements.lat.value = konum.coords.latitude.toFixed(3);
      post.elements.lng.value = konum.coords.longitude.toFixed(3);
      const ekle = (ad, deger) => { const g = document.createElement('input'); g.type = 'hidden'; g.name = ad; g.value = deger; g.setAttribute('data-suzgec', ''); post.appendChild(g); };
      new FormData(form).forEach((deger, ad) => { if (ad !== 'sehir' && ad !== 'ilce[]' && ad !== 'sayfa' && deger !== '') ekle(ad, deger); });
      if (sayfa) ekle('sayfa', sayfa);
      post.submit();
    }, function () { if (yakin) yakin.checked = !!konumKipi; hataYaz(post.dataset.reddedildi); }, { maximumAge: 300000, timeout: 10000 });
  }

  /* Mesafe üst değerdeyken (şehir kipinde "sınırsız") adres temiz kalsın diye gönderilmez. */
  function gonder(sehirKipine) {
    if (mesafeGirdi) mesafeGirdi.disabled = !konumKipi && +mesafeGirdi.value >= +mesafeGirdi.max;
    if (konumKipi && !sehirKipine) { konumlaGonder(null); return; }
    form.submit();
  }

  const cekmecedeMi = () => panel.classList.contains('acik');

  panel.addEventListener('change', function (e) {
    const g = e.target;
    if (g === yakin) {
      if (yakin.checked) konumlaGonder(null);
      else location.href = panel.dataset.temiz;
      return;
    }
    if (!g.matches('input[name]')) return;
    /* Şehir seçmek konum kipinden şehir kipine geçer; şehir değişince eski ilçe seçimi düşer. */
    if (g.name === 'sehir') panel.querySelectorAll('input[name="ilce[]"]').forEach((x) => { x.checked = false; });
    if (cekmecedeMi()) return;
    gonder(g.name === 'sehir');
  });

  form.addEventListener('submit', function (e) {
    if (konumKipi) { e.preventDefault(); konumlaGonder(null); }
  });
  /* "N Mekanı Göster" (form= düğmesi) konum kipinde konumla gider. */
  al('dzGoster')?.addEventListener('click', function (e) {
    e.preventDefault();
    gonder(false);
  });

  /* Grup katlama ve grup içi arama ortak (`ortak.js` DD.grupDaha · DD.grupAra · DD.katla; Diyetisyen Bul şehir seçicisi de kullanır). */
  const dahaAc = DD.grupDaha, aramaSuz = DD.grupAra;

  panel.addEventListener('click', function (e) {
    const b = e.target.closest('.filtre-grup-bas');
    if (b) { b.setAttribute('aria-expanded', String(b.parentElement.classList.toggle('acik'))); return; }
    const d = e.target.closest('.filtre-daha');
    if (d) { const g = d.closest('.filtre-grup'); dahaAc(g, !g.classList.contains('daha-acik')); }
  });
  panel.addEventListener('input', function (e) {
    if (e.target.matches('.filtre-ara input')) aramaSuz(e.target.closest('.filtre-grup'));
  });
  panel.addEventListener('keydown', function (e) {
    if (!e.target.matches('.filtre-ara input')) return;
    if (e.key === 'Enter') e.preventDefault();
    if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = ''; aramaSuz(e.target.closest('.filtre-grup')); }
  });
  /* Satır sayısı eşiği aşmayan grupta "daha" düğmesi gizli (sunucu basar; arama kutusu 10 satırdan fazlaysa görünür). */
  panel.querySelectorAll('.filtre-grup').forEach((g) => {
    const satirlar = g.querySelectorAll(':scope > .filtre-grup-govde > .filtre-satir');
    const daha = g.querySelector(':scope > .filtre-grup-govde > .filtre-daha');
    if (daha && satirlar.length <= GORUNUR) daha.hidden = true;
  });

  /* 7e P3: aç/kapa, perde, odak, Esc ve yığın (z-index) düzeltmesi ortak denetleyicide (`js/v2/mobil/suzgec.js`, `DD.suzgec`). */

  const temizle = () => { location.href = panel.dataset.temiz; };
  al('dzTemizle')?.addEventListener('click', temizle);

  /* Aktif süzgeç çipi: ilgili girdiyi bırakır ve gönderir (çipler sunucuda basılır). */
  al('dzCipler')?.addEventListener('click', function (e) {
    if (e.target.closest('[data-temizle]')) { temizle(); return; }
    const c = e.target.closest('[data-cip-alan]');
    if (!c) return;
    const alan = c.dataset.cipAlan, deger = c.dataset.cipDeger;
    if (alan === 'km' && mesafeGirdi) {
      mesafeGirdi.value = mesafeGirdi.max;
    } else if (alan === 'konsept[]') {
      form.querySelectorAll('[data-konsept-girdi]').forEach((g) => { if (g.value === deger) g.remove(); });
    } else {
      document.querySelectorAll('input[form="dzForm"][name="' + alan + '"]').forEach((g) => { if (g.value === deger) g.checked = false; });
      if (alan === 'sehir') document.querySelectorAll('input[name="ilce[]"]').forEach((g) => { g.checked = false; });
    }
    gonder(false);
  });

  /* Konum kipinde sayfa bağı konumu yeniden ister ve `sayfa`yı POST'lar (konum adrese yazılmaz). */
  document.querySelectorAll('[data-konum-sayfalama] a.sayfa-dugme').forEach((bag) => {
    bag.addEventListener('click', function (e) {
      e.preventDefault();
      konumlaGonder(new URL(bag.href, location.href).searchParams.get('sayfa') || '1');
    });
  });

  /* S5-4 konsept rayı: çoklu seçim, Tümü seçimi temizler; seçim gizli `konsept[]` girdileriyle gider. */
  if (konseptRay) {
    konseptRay.addEventListener('click', function (e) {
      const b = e.target.closest('[data-konsept]');
      if (!b) return;
      const kod = b.dataset.konsept;
      if (!kod) {
        form.querySelectorAll('[data-konsept-girdi]').forEach((g) => g.remove());
      } else if (b.getAttribute('aria-pressed') === 'true') {
        form.querySelectorAll('[data-konsept-girdi]').forEach((g) => { if (g.value === kod) g.remove(); });
      } else {
        const g = document.createElement('input');
        g.type = 'hidden'; g.name = 'konsept[]'; g.value = kod; g.setAttribute('data-konsept-girdi', '');
        form.appendChild(g);
      }
      b.setAttribute('aria-pressed', String(kod ? b.getAttribute('aria-pressed') !== 'true' : true));
      gonder(false);
    });
  }

  if (mesafeGirdi) {
    const cubuk = mesafeGirdi.closest('.mesafe-cubuk'), deger = al('dzMesafeDeger');
    const ust = +mesafeGirdi.max, alt = +mesafeGirdi.min, sinirsiz = mesafeGirdi.dataset.sinirsiz;
    const boya = function () {
      const km = +mesafeGirdi.value;
      cubuk.style.setProperty('--mesafe-oran', ((km - alt) / (ust - alt) * 100) + '%');
      const sonsuz = sinirsiz && km >= ust;
      deger.textContent = sonsuz ? sinirsiz : km + ' km';
      mesafeGirdi.setAttribute('aria-valuetext', sonsuz ? 'Mesafe sınırı yok' : 'En fazla ' + km + ' km');
    };
    mesafeGirdi.addEventListener('input', boya);
    mesafeGirdi.addEventListener('change', function () { gonder(false); });
    boya();
  }
})();
