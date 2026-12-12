/* Sol alt Mentör düğmesi. Kaynak gastro-mentor dalı dikey/mentor: public/kabuk/mentor.js, parcalar/kabuk/mentor.blade.php, MentorKabugu.php.
   Panel sohbet değildir: Mentör'ün ne yaptığını anlatır, "Pro pakette · Yakında" taşır, misafiri kayda, üyeyi /pro'ya götürür.
   Gastro kuralı: yönetim, tam ekran, kimlik sayfaları, /pro ve hata sayfalarında basılmaz. Durum tutulmaz, her sayfa kapalı başlar.
   V2 (F1, canlı): donör dadadiet-prototip @820b0fb assets/js/mentor.js; değişen yalnız hedefler — Pro / kayıt adresi ve panel videosu
   `DD.kabuk`tan (canlı rotalar `public.pro`, `kimlik.kayit`). Yükleme `hizalama.v2.mentor` bayrağına ve `MentorKabugu::uygun()`a bağlı
   (layouts/v2/_belge; hariç sayfalar sunucuda da ayıklanır). Canlı ekleri (Mentör ajanı, 10.11.2026; dadagastro.com /kabuk/mentor.js ile eş):
   · Odak panelden belge dışına çıkıp geri döndüğünde `relatedTarget` boş gelir; `focusin` dinleyicisi paneli o durumda da kapatır.
   · Panel açıkken `<html data-mentor-acik>` (mobilde sağ alttaki başa dön / sohbet düğmeleri çekilir; css/v2/canli-ek.css).
   · Alt yüzey (çerez bandı, alt çubuk) sınıf/öznitelik değiştirince ya da geçişi bitince yeniden ölçülür (Gastro `olcDingin`):
     çerez bandı kapanınca düğme beklemeden yerine iner. */
(function () {
  'use strict';
  const DD = window.DD;
  /* R15 K-1: panel metinleri sayfanın dilinde (`DD.T`, `v2_kabuk_js`; Türkçede metin olduğu gibi). */
  const T = (s) => (DD && DD.T ? DD.T(s) : s);
  /* d7-giris: canlı kimlik adresleri `/sifre/*` ve `/eposta/dogrula` de dışarıda (prototipin adlarıyla eşleşmiyordu). */
  const HARIC = ['giris', 'kayit', 'sifremi-unuttum', 'eposta-dogrula', 'sifre', 'eposta', 'pro'];
  /* Düğmeyle aynı sütunda dipten yer kaplayan yüzeyler; düğme bunların üstüne oturur */
  /* 7e-dogrula BULGU-13: reklam alt bandı (`.rk-std-altbar`, Gastro `reklam/standart.js` gecikmeli açar: `hidden` + animasyon) de engel —
     Gastro kalıbı (Diet'in Gastro kökenli eski `js/mentor.js` ENGEL'i): Mentör bandın 12 px üstüne kalkar. Bandın `hidden`/`style` değişimini
     aşağıdaki MutationObserver yakalar (ENGEL'e uyan her öğe), kapanınca iner. */
  const ENGEL = '#cookieBanner,.alt-cubuk,.bottom-nav,.sihirbaz-ayak,.alt-yapiskan,.rd-actbar,.actbar,.rk-std-altbar';
  /* Akışta duran denetimler: kapalı düğmenin dinlenme kutusuna girince düğme üstüne çıkar, kutudan çıkınca iner */
  const AKIS = '.sohbet-yaz-satir,.suzme-ac,.filtre-ac';

  function uygun() {
    if (!DD || document.body.classList.contains('yetkili') || !document.querySelector('[data-site-header]')) return false;
    if (['404', '410'].includes(document.body.dataset.durumEkrani)) return false; // Y-13 (yön.): başlık panelden değişebilir
    if (document.title.startsWith(T('Sayfa bulunamadı'))) return false;
    const kokYol = new URL(DD.kok, location.href).pathname;
    return !HARIC.includes(location.pathname.slice(kokYol.length).split('/')[0]);
  }

  function kur() {
    if (!uygun()) return;
    const ik = (ad) => '<i class="fa-solid ' + ad + '" aria-hidden="true"></i>';
    const kok = document.createElement('aside');
    kok.id = 'dadaMentor';
    kok.dataset.state = 'mini';
    kok.setAttribute('aria-label', 'DadaMentor');
    kok.innerHTML = '<div class="mp-media"><div class="mp-atmos"></div><video muted loop playsinline preload="none" aria-hidden="true"></video></div><div class="mp-fade"></div>'
      + '<button class="mp-mini-overlay" type="button" aria-expanded="false" aria-controls="dadaMentorGovde" aria-label="' + T('Mentör panelini aç') + '"><span class="mav">' + ik('fa-compass') + '</span><span class="mp-mini-lbl">' + T('Mentör') + '</span></button>'
      + '<div class="mp-top" inert><span class="mp-tag">' + ik('fa-comment-dots') + ' Mentor</span><button class="mp-toggle" type="button" aria-label="' + T('Paneli küçült') + '">' + ik('fa-minus') + '</button></div>'
      + '<div class="mp-chat" id="dadaMentorGovde" inert><div class="mp-id"><span class="mp-av">' + ik('fa-compass') + '</span><span class="mp-kimlik"><span class="nm"><span class="bd">Dada</span><span class="sf">Mentor</span></span><span class="mp-rozetler"><span class="mp-pro">' + ik('fa-crown') + ' ' + T('Pro pakette') + '</span><span class="mp-yakinda">' + T('Yakında') + '</span></span></span></div>'
      + '<div class="mp-bubble">' + T('Beslenmende sana yol gösteren kişisel rehberin.') + '</div><p class="mp-hint">' + T('Bugün ne yiyeceğini, tabağını nasıl dengeleyeceğini ve haftalık menünü Mentör\'le planlarsın.') + '</p><div class="mp-row"><a class="mp-opt active"></a></div></div>';
    document.body.append(kok);

    const ac = kok.querySelector('.mp-mini-overlay'), kucult = kok.querySelector('.mp-toggle'), ust = kok.querySelector('.mp-top');
    const govde = kok.querySelector('.mp-chat'), video = kok.querySelector('video'), cagri = kok.querySelector('.mp-opt');
    const hareketsiz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ana = document.getElementById('pageMain');
    let acik = false;

    const gorunur = (o) => !o.hidden && o.getClientRects().length > 0 && getComputedStyle(o).visibility !== 'hidden';
    function olc() {
      const sol = kok.offsetLeft, sag = sol + (acik ? Math.min(360, innerWidth - 32) : (innerWidth > 640 ? 148 : 56));
      let engel = 0;
      document.querySelectorAll(ENGEL).forEach((o) => {
        if (!gorunur(o)) return;
        /* Alttan yapışan öğe kendi bottom payıyla (ör. alt sekme çubuğunun üstünde) yapışmış olabilir */
        const st = getComputedStyle(o), r = o.getBoundingClientRect(), konum = st.position, alt = st.bottom === 'auto' ? null : parseFloat(st.bottom) || 0;
        const dipte = konum === 'fixed' || (konum === 'sticky' && alt !== null && r.bottom >= innerHeight - alt - 2);
        if (dipte && r.height > 0 && r.top < innerHeight && r.left < sag && r.right > sol) engel = Math.max(engel, Math.round(innerHeight - r.top));
      });
      if (!acik) {
        const taban = innerWidth > 640 ? 24 : 16, dinlenme = innerHeight - taban - 56;
        document.querySelectorAll(AKIS).forEach((o) => {
          if (!gorunur(o)) return;
          const r = o.getBoundingClientRect();
          if (r.left < sag && r.right > sol && r.top < innerHeight - taban && r.bottom > dinlenme) engel = Math.max(engel, Math.round(innerHeight - r.top));
        });
      }
      kok.style.setProperty('--mentor-engel', engel + 'px');
      /* Footer perdesi: içeriğin alt kenarı düğmenin dibine gelince kenara çekilir. Açık panel kullanıcının elinde, çekilmez */
      const en = document.documentElement.scrollHeight - innerHeight;
      kok.classList.toggle('foot-hide', !acik && en > 320 && !!ana && ana.getBoundingClientRect().bottom < innerHeight - 8);
    }
    let bekleyen = false;
    function olcSonra() {
      if (bekleyen) return;
      bekleyen = true;
      requestAnimationFrame(() => { bekleyen = false; olc(); });
    }

    function durum(yeni, odak) {
      acik = yeni;
      document.documentElement.toggleAttribute('data-mentor-acik', acik);
      kok.dataset.state = acik ? 'full' : 'mini';
      ac.setAttribute('aria-expanded', String(acik));
      ac.inert = acik;
      ust.inert = !acik;
      govde.inert = !acik;
      if (acik) {
        const uye = DD.oturum.acik();
        cagri.href = uye ? DD.kabuk.pro : DD.kabuk.kayit;
        cagri.textContent = uye ? T('Pro\'yu incele') : T('Üye ol');
        if (!video.getAttribute('src')) video.setAttribute('src', DD.kabuk.mentorVideo);
        if (!hareketsiz) { const oynat = video.play(); if (oynat) oynat.catch(() => {}); }
        kucult.focus({ preventScroll: true });
      } else {
        video.pause();
        if (odak) ac.focus({ preventScroll: true });
      }
      olcSonra();
    }

    ac.addEventListener('click', () => durum(true));
    kucult.addEventListener('click', () => durum(false, true));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && acik) durum(false, true); });
    document.addEventListener('click', (e) => { if (acik && !kok.contains(e.target)) durum(false); });
    kok.addEventListener('focusout', (e) => { if (acik && e.relatedTarget && !kok.contains(e.relatedTarget)) durum(false); });
    document.addEventListener('focusin', (e) => { if (acik && !kok.contains(e.target)) durum(false); });
    window.addEventListener('scroll', olcSonra, { passive: true });
    window.addEventListener('resize', olcSonra, { passive: true });
    window.addEventListener('load', olcSonra);
    /* Geçiş ortasında okunan değer ara değerdir ve iptal olan geçiş `transitionend` vermez: engel oynadıktan sonra son bir ölçüm */
    let dingin = null;
    const olcDingin = () => { olcSonra(); clearTimeout(dingin); dingin = setTimeout(olc, 500); };
    ['transitionend', 'transitioncancel', 'animationend'].forEach((olay) => {
      document.addEventListener(olay, (e) => { if (e.target.matches && e.target.matches(ENGEL)) olcDingin(); }, true);
    });
    new MutationObserver((kayitlar) => { if (kayitlar.some((k) => k.target.matches && k.target.matches(ENGEL))) olcDingin(); })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    olc();
  }
  document.addEventListener('DOMContentLoaded', kur);
})();
