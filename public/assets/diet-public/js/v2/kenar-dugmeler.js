/* Sağ alt kenar kalemleri: "Başa dön" ve diyetisyen sohbeti. Kaynak canlı dadadiet.com (#toTop, #msjFab, #sohbetPanel), kanon §26 ve §28.
   Mentör ile aynı yerlerde basılır: public ve üye kabuğu; panel, tam ekran, kimlik sayfaları, /pro ve hata sayfalarında yok.
   V2 (F1, canlı): donör dadadiet-prototip @820b0fb assets/js/kenar-dugmeler.js. Yerleşim, ölçü ve işaretleme birebir; değişen yalnız
   veri ve uçlar (prototipte demo durumu):
   · Sohbet: üyenin yazışması `DD.kabuk.sohbet`ten (V2Kabugu) ve canlı `uye.sohbet.*` uçlarından (aç → göster → gönder → okundu;
     eski `resources/js/public.js` sohbet akışı). İlişkisiz üye boş durum görür; "Prototip örneği yazışma" alt satırı yok.
   · Çerez bandı: karar sunucu çerezinde (`dadadiet_cookie_notice`: acknowledged · rejected), localStorage `dd-cerez-karar` değil.
   · Görüş Bildir: form canlı `public.geri-bildirim.store` ucuna gönderilir (eski public.js gönderimi), yerel başarı ekranı değil.
   · Dil menüsü bu dosyadan çıktı: `assets/diet-public/js/dil-menusu.js` (canlı; dil-menusu parçası bağlar) sahiplenir. */
(function () {
  'use strict';
  const DD = window.DD;
  /* d7-giris: canlı kimlik adresleri `/sifre/unuttum` · `/sifre/yenile` · `/eposta/dogrula` (prototipin adları `sifremi-unuttum`, `eposta-dogrula`);
     Gastro'nun kimlik ekranlarında da sağ alt kalem yok. */
  const HARIC = ['giris', 'kayit', 'sifremi-unuttum', 'sifre', 'eposta', 'pro'];
  /* 8-cerez: dip engeli listesi ve ölçüsü ortak yardımcıda (`js/paylasilan/dip-engel.js`, eski düzenle tek kaynak; `_belge` önce yükler) */
  const DIP = window.DDDipEngel;
  const ENGEL = DIP.ENGEL;
  const AKIS = '.sohbet-yaz-satir,.suzme-ac,.filtre-ac';
  /* D7d (Beyar 11.11 #24c): "Başa dön" Gastro'nun kuralıyla görünür (dadagastro.com portal betiği `#toTop`: scrollY > 620 ve sayfa
     sonuna 120 px'ten uzak). Sayfa sonunda footer'ın son satırlarının üstüne binmez; sağ sütunda yalnız sohbet kalır. */
  const ESIK = 620, DIP_PAYI = 120;

  function uygun() {
    if (!DD || document.body.classList.contains('yetkili') || !document.querySelector('[data-site-header]')) return false;
    /* Y-13 (yön.): durum ekranı gövde işaretinden (`data-durum-ekrani`); başlık panelden değişebilir, eski kural yedek. */
    if (['404', '410'].includes(document.body.dataset.durumEkrani)) return false;
    if (document.title.startsWith(DD.T('Sayfa bulunamadı'))) return false;
    const kokYol = new URL(DD.kok, location.href).pathname;
    return !HARIC.includes(location.pathname.slice(kokYol.length).split('/')[0]);
  }
  const ik = (ad) => '<i class="fa-solid ' + ad + '" aria-hidden="true"></i>';
  /* V2: nitelik içine de basılır (href, placeholder; metinler yönetimden) — çift tırnak da kaçar */
  const kac = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function kur() {
    if (!uygun()) return;
    const K = DD.kok;
    const basa = document.createElement('button');
    basa.className = 'basa-don';
    basa.type = 'button';
    basa.setAttribute('aria-label', DD.T('Başa dön'));
    basa.innerHTML = ik('fa-arrow-up');
    const dugme = document.createElement('button');
    dugme.className = 'yuzen-dugme';
    dugme.type = 'button';
    dugme.id = 'msjFab';
    dugme.setAttribute('aria-controls', 'sohbetPanel');
    dugme.setAttribute('aria-expanded', 'false');
    dugme.setAttribute('aria-label', DD.T('Diyetisyen sohbeti'));
    dugme.innerHTML = ik('fa-comment-dots') + '<span class="sohbet-rozet" hidden></span>';
    const ortu = document.createElement('div');
    ortu.className = 'sohbet-ortu';
    const panel = document.createElement('aside');
    panel.className = 'sohbet-panel';
    panel.id = 'sohbetPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', DD.T('Diyetisyen sohbeti'));
    panel.inert = true;
    document.body.append(basa, dugme, ortu, panel);

    const S = (DD.kabuk && DD.kabuk.sohbet) || { uye: false };
    const csrf = () => ({ Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', 'X-Requested-With': 'XMLHttpRequest' });
    let uuid = null, mesajlar = [], okunmamis = Number(S.okunmamis || 0), yukleniyor = false, hata = '';
    const rozet = () => {
      const r = dugme.querySelector('.sohbet-rozet');
      r.hidden = !okunmamis;
      r.textContent = okunmamis;
    };
    const bas = (ad, alt, mono) => '<div class="sohbet-bas">' + (mono ? '<span class="sohbet-mono buyuk ok" aria-hidden="true">' + kac(mono) + '</span>' : '')
      + '<div class="sohbet-bas-kimlik"><h2>' + kac(ad) + '</h2><p class="sohbet-bas-alt">' + kac(alt) + '</p></div>'
      + '<a class="dugme ikon" href="' + kac(S.tum || DD.kabuk.giris) + '" aria-label="' + kac(DD.T('Tüm mesajlar')) + '" title="' + kac(DD.T('Tüm mesajlar')) + '">' + ik('fa-up-right-from-square') + '</a>'
      + '<button class="sohbet-kapat" type="button" data-sohbet-kapat aria-label="' + kac(DD.T('Sohbeti kapat')) + '">' + ik('fa-xmark') + '</button></div>';
    const yerel = () => ({ en: 'en-GB', de: 'de-DE', es: 'es-ES', ru: 'ru-RU' })[document.documentElement.lang] || 'tr-TR';

    /* 7e R22: boş durumun reklam şeridi (SH-B1). Sunucu yalnız sunum varsa gizli `[data-rk-sohbet]` kabını basar (components/v2/dip);
       düğüm klonlanmaz, panele taşınır — `reklam.js` gözcüsü onu açılışta izlemeye almıştır (görünür gösterim tek jetonla sayılır).
       Panel yeniden çizilirken düğüm `innerHTML` ile yok olmasın diye önce kaba geri alınır. */
    const rkKap = document.querySelector('[data-rk-sohbet]');
    const rkSerit = rkKap && rkKap.firstElementChild;
    function ciz() {
      if (rkSerit && rkKap && rkSerit.parentNode !== rkKap) rkKap.append(rkSerit);
      if (!S.uye || !S.iliski) {
        panel.innerHTML = bas(S.baslik || DD.T('Diyetisyen sohbeti'), S.alt || '')
          + '<div class="sohbet-akis"><div class="bos-durum kart-ici"><span class="bos-ikon">' + ik('fa-comment-dots') + '</span><h4>' + kac(S.bosBaslik) + '</h4>'
          + '<p>' + kac(S.bosMetin) + '</p>'
          + (S.uye
            ? '<div class="sohbet-cta"><a class="dugme birincil" href="' + kac(DD.kabuk.diyetisyenler) + '">' + ik('fa-user-doctor') + ' ' + kac(S.bosDugme) + '</a></div>'
            : '<div class="sohbet-cta"><a class="dugme birincil" href="' + kac(DD.kabuk.giris) + '">' + ik('fa-right-to-bracket') + ' ' + kac(S.bosDugme) + '</a><a class="sohbet-cta-ikincil" href="' + kac(DD.kabuk.diyetisyenler) + '">' + kac(S.ikincil) + ' ' + ik('fa-arrow-right') + '</a></div>')
          + '</div></div>';
        if (rkSerit) { const yer = document.createElement('div'); yer.className = 'sohbet-rk'; yer.append(rkSerit); panel.querySelector('.sohbet-akis').append(yer); }
        return;
      }
      let gun = '';
      /* 7f-akis: paket önerisi iletisinin kartı (`paket_onerisi`, sunucu `PaketOnerisiServisi::kart`) — Mesajlarım'daki `sohbet-ek` kartının aynısı */
      const paketKarti = (k) => (!k ? '' : (k.adres ? '<a class="sohbet-ek" href="' + kac(k.adres) + '" data-paket-onerisi="' + kac(k.uuid) + '">' : '<span class="sohbet-ek" aria-disabled="true" data-paket-onerisi="' + kac(k.uuid) + '">')
        + ik('fa-box-open') + '<b>' + kac(k.ad) + '</b><small>' + kac(k.adres ? k.alt + ' · ' + k.eylem : k.alt) + '</small>' + (k.adres ? '</a>' : '</span>'));
      const akis = mesajlar.map((m) => {
        const d = new Date(m.gonderildi_at || ''), gecerli = !Number.isNaN(d.getTime());
        const t = gecerli ? d.toLocaleDateString(yerel(), { day: 'numeric', month: 'long' }) : '';
        const ayrac = t && t !== gun ? '<span class="sohbet-gun">' + kac(t) + '</span>' : '';
        if (t) gun = t;
        return ayrac + '<div class="sohbet-balon ' + (String(m.gonderen_hesap_id) === S.hesap ? 'uye' : 'karsi') + '"><p>' + kac(m.govde).replace(/\r?\n/g, '<br>') + '</p>' + paketKarti(m.paket_onerisi) + (gecerli ? '<span class="sohbet-kunye">' + kac(d.toLocaleTimeString(yerel(), { hour: '2-digit', minute: '2-digit' })) + '</span>' : '') + '</div>';
      }).join('');
      panel.innerHTML = bas(S.ad, S.alt, S.mono)
        + '<div class="sohbet-akis">' + (akis || (yukleniyor ? '' : '<div class="bos-durum kart-ici"><span class="bos-ikon">' + ik('fa-comments') + '</span><h4>' + kac(DD.T('Henüz mesaj yok')) + '</h4><p>' + kac(DD.T('Diyetisyenine ilk mesajını aşağıdan yaz.')) + '</p></div>')) + '</div>'
        + '<form class="sohbet-yaz" data-sohbet-form><div class="sohbet-yaz-satir"><label class="yalniz-okuyucu" for="sohbetMesaj">' + kac(DD.T('Mesajın')) + '</label><textarea id="sohbetMesaj" rows="1" maxlength="4000" placeholder="' + kac(S.yer) + '"></textarea><button class="sohbet-dugme-kucuk gonder" type="submit" aria-label="' + kac(DD.T('Gönder')) + '">' + ik('fa-paper-plane') + '</button></div><p class="sohbet-depo-uyari" role="alert"' + (hata ? '' : ' hidden') + '>' + kac(hata) + '</p></form>';
      const a = panel.querySelector('.sohbet-akis');
      a.scrollTop = a.scrollHeight;
    }
    async function yukle() {
      if (!S.iliski) return;
      try {
        if (!uuid) {
          yukleniyor = true;
          const r = await fetch(S.ac, { method: 'POST', credentials: 'same-origin', headers: csrf() });
          if (!r.ok) throw new Error('acilamadi');
          uuid = ((await r.json()).conversation || {}).uuid;
        }
        const r = await fetch(S.goster.replace('__UUID__', encodeURIComponent(uuid)), { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error('yuklenemedi');
        const veri = await r.json();
        mesajlar = veri.messages || [];
        okunmamis = Number((veri.conversation || {}).unread || 0);
        hata = '';
        const son = [...mesajlar].reverse().find((m) => String(m.gonderen_hesap_id) !== S.hesap);
        if (son && son.id && okunmamis > 0) {
          const o = await fetch(S.okundu.replace('__UUID__', encodeURIComponent(uuid)).replace('__MESSAGE__', encodeURIComponent(son.id)), { method: 'POST', credentials: 'same-origin', headers: csrf() });
          if (o.ok) okunmamis = 0;
        }
      } catch (h) { hata = S.yuklenemedi || DD.T('Sohbet yüklenemedi.'); }
      yukleniyor = false;
      rozet();
      if (panel.classList.contains('acik')) { const odak = document.activeElement && document.activeElement.id === 'sohbetMesaj'; ciz(); if (odak) panel.querySelector('textarea').focus(); }
    }

    let sonOdak = null;
    function ac() {
      ciz();
      sonOdak = document.activeElement;
      panel.inert = false;
      panel.classList.add('acik');
      ortu.classList.add('acik');
      dugme.setAttribute('aria-expanded', 'true');
      document.documentElement.style.overflow = 'hidden';
      (panel.querySelector('textarea') || panel.querySelector('[data-sohbet-kapat]')).focus();
      yukle();
    }
    function kapat() {
      if (!panel.classList.contains('acik')) return;
      panel.classList.remove('acik');
      ortu.classList.remove('acik');
      panel.inert = true;
      dugme.setAttribute('aria-expanded', 'false');
      document.documentElement.style.overflow = '';
      if (sonOdak) sonOdak.focus();
    }
    dugme.addEventListener('click', ac);
    ortu.addEventListener('click', kapat);
    panel.addEventListener('click', (e) => { if (e.target.closest('[data-sohbet-kapat]')) kapat(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapat(); });
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches('textarea')) { e.preventDefault(); e.target.form.requestSubmit(); }
    });
    let gonderiyor = false;
    panel.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alan = panel.querySelector('textarea'), metin = alan.value.trim();
      if (!metin || !uuid || gonderiyor) return;
      gonderiyor = true;
      try {
        const kimlik = window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
        const r = await fetch(S.gonder.replace('__UUID__', encodeURIComponent(uuid)), { method: 'POST', credentials: 'same-origin', headers: csrf(), body: new URLSearchParams({ istemci_uuid: kimlik, govde: alan.value }) });
        if (!r.ok) throw new Error('gonderilemedi');
        await yukle();
      } catch (h) { hata = S.gonderilemedi || DD.T('Mesaj gönderilemedi. Tekrar dene.'); ciz(); }
      gonderiyor = false;
      const yeni = panel.querySelector('textarea');
      if (yeni) yeni.focus();
    });

    const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
    basa.addEventListener('click', () => scrollTo({ top: 0, behavior: hareketsiz ? 'auto' : 'smooth' }));

    /* Dipteki sabit yüzeylerin ve akıştaki yazma satırlarının üstüne çıkar; Mentör'ün ölçüsünün sağ kenar karşılığı */
    const gorunur = DIP.gorunur;
    let bekliyor = false;
    function olc() {
      bekliyor = false;
      basa.classList.toggle('gorunur', scrollY > ESIK && document.documentElement.scrollHeight - innerHeight - scrollY > DIP_PAYI);
      const sol = innerWidth - 92;
      /* 8-cerez: çerez bandı için sınır başa dön düğmesinin gerçek sol kenarı (yanındaki bant kaldırmaz) */
      let engel = DIP.olc(sol, Math.min(innerWidth - 22 - 54, basa.getBoundingClientRect().left));
      document.querySelectorAll(AKIS).forEach((o) => {
        if (!gorunur(o) || panel.contains(o)) return;
        const r = o.getBoundingClientRect();
        if (r.right > sol && r.top < innerHeight - 16 && r.bottom > innerHeight - 92) engel = Math.max(engel, Math.round(innerHeight - r.top));
      });
      /* 7e-mobil-alt: görünür alt nav da engeldir (çıkarılmaz). CSS (canli-ek.css ≤640) Mentör'ün `--mentor-dip`iyle aynı formülü kurar:
         max(taban, engel + 12). Nav kaydırınca gizlenince (`bn-hidden`, ekran dışı) engel düşer, düğmeler tabana iner. */
      document.documentElement.style.setProperty('--kenar-engel', engel + 'px');
    }
    const iste = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(olc); } };
    addEventListener('scroll', iste, { passive: true });
    addEventListener('resize', iste);
    /* Engelin geçişi (alt nav gizlenip görünmesi .26 s) bitince son konum bir kez daha ölçülür */
    document.addEventListener('transitionend', (e) => { if (e.target.matches && e.target.matches(ENGEL)) iste(); }, true);
    /* 7e-dogrula BULGU-13: reklam alt bandı Gastro `reklam/standart.js`le gecikmeli açılır/kapanır (`hidden` + Web Animations; transitionend
       yok) ve kaydırmada `style.bottom` değişir: engel öğelerinin eklenmesi, `hidden`/`style`/`class` değişimi ve boy değişimi çözücüyü
       yeniden koşturur (Mentör'ün `mentor.js` gözcüsüyle aynı yöntem). Animasyon bitince bir kez daha */
    const engelDegisti = (k) => k.some((m) => (m.target.matches && m.target.matches(ENGEL)) || [...(m.addedNodes || [])].some((n) => n.nodeType === 1 && (n.matches(ENGEL) || n.querySelector?.(ENGEL))));
    let boyGozcu = null;
    const boyBagla = () => { if (!window.ResizeObserver) return; boyGozcu ||= new ResizeObserver(iste); document.querySelectorAll('.rk-std-altbar').forEach((o) => { if (!o.dataset.engelBoy) { o.dataset.engelBoy = '1'; boyGozcu.observe(o); } }); };
    if (window.MutationObserver) new MutationObserver((k) => { if (engelDegisti(k)) { boyBagla(); iste(); setTimeout(iste, 260); } })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
    boyBagla();
    rozet();
    olc();
  }

  /* Canlı kabuğun global öğeleri (9 Kasım): Görüş Bildir, çerez bandı. Markup _src/kabuk/canli-ogeler.mjs (canlıda components/v2/).
     V2: çerez kararı sunucu çerezine yazılır; Görüş Bildir canlı uca gönderilir; dil menüsü dil-menusu.js'te. */
  function globalOgeler() {
    const DEP = (DD.kabuk && DD.kabuk.cerez) || 'dadadiet_cookie_notice';
    const al = () => { const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + DEP + '=([^;]*)')); return m ? m[1] : null; };
    const yaz = (v) => { document.cookie = DEP + '=' + (v || '') + '; Max-Age=' + (v ? 31536000 : 0) + '; Path=/; SameSite=Lax'; };
    const bant = document.getElementById('cookieBanner');
    /* T8: bant açıkken sayfa altına bandın kapladığı yükseklik kadar boşluk (canlıda sabit 140/370 px; 768'de son satırı örtüyordu).
       K215 A-UY-02 / K-35: dipteki yasal onay bandı da (`parcalar/yasal-onay-bandi`, sunucuda `show` ile doğar) aynı ölçüye girer;
       çerez kararı verilmiş üyede pay 0 kalıyor, yasal bant son başlıkları örtüyordu. Pay, açık bantların en yükseğidir. */
    const DIP_BANTLARI = '#cookieBanner,[data-yasal-onay]';
    function dipBoyOlc() { let boy = 0; document.querySelectorAll(DIP_BANTLARI).forEach((b) => { if (b.classList.contains('show')) boy = Math.max(boy, Math.ceil(innerHeight - b.getBoundingClientRect().top + 12)); }); document.documentElement.style.setProperty('--cerez-boy', boy + 'px'); }
    document.querySelectorAll('[data-yasal-onay]').forEach((y) => { if (window.ResizeObserver) new ResizeObserver(dipBoyOlc).observe(y); });
    if (document.querySelector('[data-yasal-onay]')) { if (!bant) addEventListener('resize', dipBoyOlc); dipBoyOlc(); setTimeout(dipBoyOlc, 450); }
    if (bant) {
      /* Bant açılıp kapanınca yüzen düğmeler (--kenar-engel) yeniden ölçülür; geçiş bitince bir kez daha */
      const boyOlc = dipBoyOlc;
      if (window.ResizeObserver) new ResizeObserver(boyOlc).observe(bant);
      addEventListener('resize', boyOlc);
      const olcTetik = () => { boyOlc(); dispatchEvent(new Event('resize')); setTimeout(() => { boyOlc(); dispatchEvent(new Event('resize')); }, 450); };
      const goster = () => { bant.classList.add('show'); document.body.classList.add('cerez-acik'); olcTetik(); };
      const gizle = () => { bant.classList.remove('show'); document.body.classList.remove('cerez-acik'); olcTetik(); };
      if (!al()) goster();
      bant.addEventListener('click', (e) => {
        if (e.target.closest('[data-cookie-accept]')) { yaz('acknowledged'); gizle(); DD.toast(DD.T('Çerez tercihin kaydedildi: tümü kabul.')); }
        else if (e.target.closest('[data-cookie-reject]')) { yaz('rejected'); gizle(); DD.toast(DD.T('Çerez tercihin kaydedildi: yalnız gerekli çerezler.')); }
      });
      document.addEventListener('click', (e) => { if (e.target.closest('[data-cerez-sifirla]')) { yaz(null); goster(); } });
    }
    /* Görüş Bildir */
    const sekme = document.getElementById('fbTab'), modal = document.getElementById('fbModal'), ortu = document.getElementById('fbOverlay');
    if (!sekme || !modal) return;
    const form = document.getElementById('fbForm'), basari = document.getElementById('fbSuccess'), hata = document.getElementById('fbError');
    /* Canlı: e-posta alanı sürücüsü pencere ilk açılınca yüklenir (eski public.js `loadFeedbackEmailDriver`) */
    const epostaSurucusu = () => {
      if (!form.dataset.epostaBetigi || document.querySelector('script[data-eposta-surucusu]')) return;
      const b = document.createElement('script');
      b.src = form.dataset.epostaBetigi; b.setAttribute('data-eposta-surucusu', ''); b.setAttribute('data-mesajlar', form.dataset.epostaMesajlar || '');
      document.head.append(b);
    };
    let acan = null;
    const ac = () => { acan = document.activeElement; epostaSurucusu(); modal.classList.add('show'); ortu.classList.add('show'); modal.removeAttribute('inert'); modal.setAttribute('aria-hidden', 'false'); sekme.setAttribute('aria-expanded', 'true'); document.getElementById('fbPageUrl').value = location.href.slice(0, 512); setTimeout(() => modal.querySelector('.fb-topic.active')?.focus(), 50); };
    const kapa = () => { modal.classList.remove('show'); ortu.classList.remove('show'); modal.setAttribute('inert', ''); modal.setAttribute('aria-hidden', 'true'); sekme.setAttribute('aria-expanded', 'false'); (acan && acan !== document.body && acan.offsetParent !== null ? acan : sekme).focus(); };
    const konu = (t) => {
      modal.querySelectorAll('.fb-topic').forEach((b) => b.classList.toggle('active', b.dataset.topic === t));
      modal.querySelectorAll('.fb-fields').forEach((f) => { const on = f.dataset.for === t; f.classList.toggle('active', on); f.querySelectorAll('input,select,textarea,button').forEach((x) => { if (!x.hasAttribute('data-static-disabled')) x.disabled = !on; }); });
      document.getElementById('fbTopicValue').value = t; hata.hidden = true;
    };
    sekme.addEventListener('click', ac);
    sekme.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ac(); } });
    /* Menüdeki "Görüş Bildir" kalemi (`hedef = #fbTab`, MenuServisi `data-diet-feedback`) aynı pencereyi açar */
    document.addEventListener('click', (e) => { const t = e.target.closest('[data-diet-feedback]'); if (t) { e.preventDefault(); ac(); } });
    ortu.addEventListener('click', kapa);
    document.getElementById('fbClose').addEventListener('click', kapa);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('show')) kapa(); });
    modal.addEventListener('click', (e) => {
      const t = e.target.closest('.fb-topic'); if (t) { konu(t.dataset.topic); return; }
      const c = e.target.closest('.fb-chiprow .chip'); if (c) { c.parentElement.querySelectorAll('.chip').forEach((x) => x.classList.toggle('active', x === c)); document.getElementById('fbAreaValue').value = c.dataset.area; return; }
      const p = e.target.closest('.fb-emoji button'); if (p) { p.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === p)); document.getElementById('fbRatingValue').value = p.dataset.val; }
    });
    let gidiyor = false;
    const hataGoster = (m) => { document.getElementById('fbErrorText').textContent = m; hata.hidden = false; };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (gidiyor) return;
      const gecersiz = [...form.querySelectorAll('input,select,textarea')].find((x) => !x.disabled && !x.checkValidity());
      const puanEksik = document.getElementById('fbTopicValue').value === 'puan' && !document.getElementById('fbRatingValue').value;
      if (gecersiz || puanEksik) { hataGoster(puanEksik ? DD.T('Bir puan seç.') : gecersiz.type === 'checkbox' ? DD.T('KVKK onayını işaretle.') : DD.T('Zorunlu alanları doldur.')); (gecersiz || form).focus?.(); return; }
      gidiyor = true;
      const gonder = form.querySelector('.fb-send'); if (gonder) gonder.disabled = true;
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
        const veri = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error((veri.errors ? Object.values(veri.errors).flat().join(' ') : '') || veri.message || (r.status === 429 ? DD.T('Çok sık gönderdin. Biraz bekleyip yeniden dene.') : DD.T('Görüşün gönderilemedi. Lütfen yeniden dene.')));
        form.hidden = true; basari.hidden = false;
      } catch (h) { hataGoster(h && h.message ? h.message : DD.T('Bağlantını kontrol edip yeniden dene.')); }
      gidiyor = false; if (gonder) gonder.disabled = false;
    });
    document.getElementById('fbAgain').addEventListener('click', () => { kapa(); form.reset(); form.hidden = false; basari.hidden = true; konu('oneri'); });
    konu('oneri');
    /* d7-giris · Görüş Bildir girişleri = DadaGastro `kabuk/gorus-girisleri.js` (Revize 5 · m49) BİREBİR: kenar sekmesi ≤640px'te gizli,
       bu yüzden mobil menüye (`#drawer .drawer-nav`) pencereye bir giriş eklenir — komşu sade `.d-item`in (Diyetisyenler) render edilmiş
       DOM'u klonlanır, yalnız adres, ikon (sekmenin `fa-comment-dots`i) ve metin (sekmenin görünür metni) değişir. Açılışta menü kapanır,
       odak menünün açıcısına (`#hamburger`) geçer; pencere kapanınca oraya döner. Adres `?fb=1`: pencereyi açık yükler (yeni sekmede de). */
    const nav = document.querySelector('#drawer .drawer-nav');
    const komsu = nav && !nav.querySelector('[data-gorus-giris]') ? [...nav.querySelectorAll(':scope > .d-item:not(.d-has-sub):not(.d-acct-block)')].pop() : null;
    if (komsu && komsu.querySelector('a.d-link')) {
      const oge = komsu.cloneNode(true), bag = oge.querySelector('a.d-link');
      oge.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current'));
      oge.querySelectorAll('.active,.aktif').forEach((x) => x.classList.remove('active', 'aktif'));
      const u = new URL(location.href); u.searchParams.set('fb', '1'); u.hash = '';
      bag.setAttribute('href', u.pathname + u.search);
      bag.setAttribute('data-gorus-giris', 'menu');
      bag.innerHTML = ik('fa-comment-dots') + ' ';
      bag.appendChild(document.createTextNode((sekme.textContent || '').trim() || DD.T('Görüş Bildir')));
      bag.addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('drawerClose')?.click();
        document.getElementById('hamburger')?.focus();
        ac();
      });
      nav.insertBefore(oge, nav.querySelector(':scope > .d-acct-block'));
    }
    if (new URLSearchParams(location.search).get('fb') === '1') ac();
  }

  /* Alt kabuk (7e-mobil-alt, Beyar 11.11 F4): Gourmet prototipi @07437c0 ve canlı Gourmet `site.js` davranışı; kurallar canli-ek.css.
     Yüzen düğmelerin basılmadığı sayfalarda (kimlik ekranları vb.) da koşar: alt nav ve yazım kipi kabuğun kendisidir.
     · Alt nav kaydırınca gizlenir (`site.js` `updateBottomNavigation`: scrollY > 80 ve aşağı > 12 px → `bn-hidden`; yukarı kaydırınca geri).
       Gourmet son kaydırma olayıyla kıyaslıyor (yavaş kaydırmada olay başına fark < 12 px kalıp çubuk geri geliyordu); burada yön
       değişene kadar uç nokta tutulur, eşikler aynı. Çerez bandı açıkken çubuk yerinde kalır (Diet'te bant çubuğun üstüne oturur,
       `kabuk.css` ≤640 `bottom:80px`). Klavye odağı çubuğa girerse çubuk görünür.
     · Yazım kipi (`prototip.js` "kabuk katmanları"): telefonda ve dokunmatik tablette form alanı odaktayken ya da görsel görüntü alanı
       klavye yüzünden belirgin küçülünce kök `dg-yazim`; çıkış bir tık ertelenir (alanlar arasında gezerken titremesin).
     · Sayfa sonu: sona ≤120 px kala kök `dg-sonda`. */
  function altKabuk() {
    const kok = document.documentElement;
    const nav = document.querySelector('.bottom-nav');
    if (nav) {
      let uc = scrollY;
      const navBak = () => {
        const y = scrollY, gizli = nav.classList.contains('bn-hidden');
        if (y <= 80 || document.body.classList.contains('cerez-acik')) { if (gizli) nav.classList.remove('bn-hidden'); uc = y; return; }
        if (!gizli) { if (y > uc + 12) { nav.classList.add('bn-hidden'); uc = y; } else if (y < uc) uc = y; } else if (y < uc - 12) { nav.classList.remove('bn-hidden'); uc = y; } else if (y > uc) uc = y;
      };
      addEventListener('scroll', navBak, { passive: true });
      nav.addEventListener('focusin', () => nav.classList.remove('bn-hidden'));
      navBak();
    }
    const YAZIM = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=range]):not([type=color]):not([type=hidden]),textarea,select,[contenteditable="true"],[contenteditable=""]';
    const ACILIR = '.alan-tarih-katman,.acilir-yuzey,[role=listbox],[role=grid]';
    const kapsam = matchMedia('(max-width:640px), (pointer:coarse) and (max-width:1024px)');
    const yazimMi = (e) => !!(e && e.matches && ((e.matches(YAZIM) && !e.readOnly && !e.disabled) || e.closest(ACILIR)));
    let odak = false, klavye = false;
    const yaz = () => kok.classList.toggle('dg-yazim', kapsam.matches && (odak || klavye));
    document.addEventListener('focusin', (e) => { if (yazimMi(e.target)) { odak = true; yaz(); } });
    document.addEventListener('focusout', () => setTimeout(() => { odak = yazimMi(document.activeElement); yaz(); }, 120));
    if (window.visualViewport) visualViewport.addEventListener('resize', () => { klavye = visualViewport.height < innerHeight * 0.75; yaz(); });
    const sonda = () => kok.classList.toggle('dg-sonda', kok.scrollHeight - innerHeight - scrollY <= 120);
    addEventListener('scroll', sonda, { passive: true }); addEventListener('resize', sonda); addEventListener('load', sonda);
    sonda();
    /* Bildirim (`DD.toast`, `.dd-toast-kap` sağ alt 24; 7e-dogrula BULGU-11): çerez onayı sonrası "Çerez tercihin kaydedildi" ~3,5 sn alt navın
       tamamını (390) ve sohbet düğmesini (768) örtüyordu. Yüzen düğmelerin çözücüsüyle aynı ölçü: bildirimin yatay şeridine giren görünür
       alttaki sabit öğelerin (alt nav, Mentör, sohbet, başa dön, çerez bandı, reklam alt bandı, sihirbaz/eylem ayağı) en yükseğinin 12 px
       üstü → kök `--toast-dip` (kural canli-ek.css; tabanı 24 + güvenli alan). Bildirim görünürken ve engel oynadıkça yeniden ölçülür. */
    const TOAST_ENGEL = '.bottom-nav,#dadaMentor,#msjFab,.basa-don,#cookieBanner,.rk-std-altbar,.sihirbaz-ayak,.alt-yapiskan,.rd-actbar,.actbar';
    const gor = (o) => { if (o.hidden || !o.getClientRects().length) return false; const st = getComputedStyle(o); return st.visibility !== 'hidden' && +st.opacity > 0.05; };
    let toastKare = 0;
    const toastOlc = () => {
      toastKare = 0;
      const kap = document.querySelector('.dd-toast-kap'); if (!kap || !kap.children.length) return;
      const r = kap.getBoundingClientRect(), sol = r.left, sag = r.right;
      let dip = 0;
      document.querySelectorAll(TOAST_ENGEL).forEach((o) => {
        if (!gor(o)) return;
        const st = getComputedStyle(o), q = o.getBoundingClientRect(), alt = st.bottom === 'auto' ? null : parseFloat(st.bottom) || 0;
        const dipte = st.position === 'fixed' || (st.position === 'sticky' && alt !== null && q.bottom >= innerHeight - alt - 2);
        if (dipte && q.height > 0 && q.top < innerHeight && q.right > sol && q.left < sag) dip = Math.max(dip, Math.round(innerHeight - q.top) + 12);
      });
      kok.style.setProperty('--toast-dip', Math.min(dip, Math.round(innerHeight * 0.75)) + 'px');
    };
    const toastIste = () => { if (!toastKare) toastKare = requestAnimationFrame(toastOlc); };
    addEventListener('scroll', toastIste, { passive: true }); addEventListener('resize', toastIste);
    document.addEventListener('transitionend', (e) => { if (e.target.matches && e.target.matches(TOAST_ENGEL)) toastIste(); }, true);
    const toastBagla = () => { const kap = document.querySelector('.dd-toast-kap'); if (kap && !kap.dataset.dipBagli) { kap.dataset.dipBagli = '1'; new MutationObserver(toastOlc).observe(kap, { childList: true }); toastOlc(); } };
    /* Engel öğesi (reklam alt bandı dahil) açılıp kapanınca ya da yer değiştirince bildirim de yeniden yerleşir (BULGU-13) */
    if (window.MutationObserver) new MutationObserver((k) => { if (k.some((m) => m.target.matches && m.target.matches(TOAST_ENGEL))) { toastIste(); setTimeout(toastIste, 260); } })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
    if (window.MutationObserver) new MutationObserver(toastBagla).observe(document.body, { childList: true });
    toastBagla();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { kur(); globalOgeler(); altKabuk(); }); else { kur(); globalOgeler(); altKabuk(); }
})();
