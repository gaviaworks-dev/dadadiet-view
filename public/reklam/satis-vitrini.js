/* kaynak: DadaGastro@9c7ce22275:public/reklam/satis-vitrini.js · uyarlama: kök yokken teklif formu için sürer (Beyar 28 Eki, b; 242. satır); Diet'te sayfa sözlüğü `<main>` yerine hero bandında (`data-l-js`, betik her `[data-l-js]`i okur) */
/* /reklam-ver Vitrin (Faz 10) — maketin A · Vitrin davranışı (tasarim-faz10/index.html), sitenin bileşenleriyle.
   · sahne(): gerçek sayfa kesiti tarayıcı penceresinde (kaydırılabilir; alan ortada) ya da telefonda; tek ekran
     çekimler sığdırılır. İşaret çerçevesi ve kod + ölçü etiketi. Görsel yalnız açılan sahneye yüklenir.
   · mac(): hero'daki MacBook ekranında tarif sayfası üst şeridi.
   · Sekme, alan, cihaz, Büyüt/Kapat, teklif listesi, paketler, süre, müsaitlik, SSS, teklif kartı, "Teklif listen".
   Öznitelikler `data-vt-*`: kanon betiği `data-rv-tab`/`data-dev`i sayfa genelinde dinliyor. Seçimler yalnız sayfanın
   belleğinde (depoya yazılmaz); teklif formu doğrudan sunucuya gönderilir (Beyar 3 Eki): seçimin gönderilen kısmı formun
   gizli girdilerinde (`tur`, `alanlar[]`, `konum`), kişisel veri adres çubuğuna yazılmaz. */
(function () {
    'use strict';
    /* Aşama 2 · B (ajan-b4): EN sayfada kabuk sözlüğü (`KabukSozlugu`, <script type="application/json" data-l-js-kabuk>) ve
       sayfanın kendi sözlüğü (<main data-l-js>) basılı; ikisi de okunur. TR'de sözlük yok → TR yedek AYNEN döner. */
    var dmLk = window.dmLk = window.dmLk || function (k, tr, p) {
      var s = null, els = document.querySelectorAll('[data-l-js-kabuk], [data-l-js]');
      for (var i = 0; i < els.length && s === null; i++) {
        try { var a = els[i].getAttribute('data-l-js'); var o = JSON.parse(a ? a : els[i].textContent); if (o && typeof o[k] === 'string') s = o[k]; } catch (e) { /* bozuk sözlük → TR yedek */ }
      }
      var kayitli = s !== null;
      if (s === null) s = tr;
      /* Çoğul (EN): sözlük değeri 'tekil|çoğul' — sayı p.sayi, yoksa p.toplam, yoksa p.n; 1 → ilk biçim, gerisi son biçim. */
      if (kayitli && s.indexOf('|') >= 0) { var cn = p ? [p.sayi, p.toplam, p.n].filter(function (x) { return x !== undefined && x !== null && x !== ''; })[0] : undefined; var cb = s.split('|'); s = Number(cn) === 1 ? cb[0] : cb[cb.length - 1]; }
      if (!p) return s;
      /* Laravel'in kuralı: adlar uzundan kısaya, doğrudan değiştirilir (`:minpx` içinde `:min` dolar). */
      Object.keys(p).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) { s = s.split(':' + n).join(String(p[n])); });
      return s;
    };
    /* Sayıya göre tekil|çoğul (sözlük değeri "tekil|çoğul" ise sayfanın diline göre seçilir); TR yedekte `|` yok → aynen. */
    function vtSayili(k, tr, n, p) {
        var s = dmLk(k, tr);
        if (s.indexOf('|') !== -1) { var b = s.split('|'); s = new Intl.PluralRules(document.documentElement.lang || 'tr').select(+n) === 'one' ? b[0] : b[b.length - 1]; }
        Object.keys(p || {}).sort(function (a, c) { return c.length - a.length; }).forEach(function (x) { s = s.split(':' + x).join(String(p[x])); });
        return s;
    }
    /* innerHTML'e giren sözlük metni kaçırılır (TR yedeklerinde & < > " yok → TR DOM aynı). */
    function vtH(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var sayi = function (e, a) { return parseFloat(e.getAttribute(a)) || 0; };
    var kok = $('[data-vt]');

    /* ── açılır liste (Beyar 2 Eki): sayfanın bütün <select>'leri (Pay, Süre, Paket) sitenin açılır menü diliyle
       (tarif listesindeki "Sıralama" `.sort-menu`: beyaz yüzey, ince çizgi, gölge, 12 px köşe, seçili öğe primary ve tik).
       Asıl <select> yerinde kalır ve gizlenir: değer ve `change` olayı bugünküyle aynı (sayfanın betiği select'i okur).
       Liste düğmenin altında, düğme genişliğinde; aşağıda yer yoksa yukarı açılır, uzunsa kendi içinde kayar. Klavye: Enter /
       Boşluk / ↓ açar, ↑ ↓ Home End gezer, Enter seçer, Esc kapatır; dışarı tıklama ve Tab kapatır. ARIA: düğme
       `aria-haspopup=listbox`, liste `role=listbox`, öğe `role=option` + `aria-selected`, gezinme `aria-activedescendant`.
       Konum listesi değerin önekinden kademelenir: Global en üstte, ülke başlık gibi kalın, şehir ülkesinin altında girintili.
       390'da da aynı bileşen (lead kararı): liste kısa, dokunma satırı 44 px; sistem seçicisi gruplamayı gösteremiyor. */
    var seciciNo = 0;
    function seciciEsitle(sel) {
        var k = sel && sel._vtSecici; if (!k) return;
        var o = sel.selectedOptions[0];
        k.metin.textContent = o ? o.textContent.trim() : '';
        $$('[role="option"]', k.liste).forEach(function (x) { x.setAttribute('aria-selected', x._vtDeger === sel.value ? 'true' : 'false'); });
    }
    function seciciKur(sel) {
        if (sel._vtSecici) return;
        var no = ++seciciNo, kap = document.createElement('div'), btn = document.createElement('button'), liste = document.createElement('div'), metin = document.createElement('span');
        kap.className = 'vt-dd'; btn.type = 'button'; btn.className = 'fk-select vt-dd-btn'; btn.id = 'vtDd' + no;
        btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'vtDdL' + no);
        metin.className = 'vt-dd-metin'; btn.appendChild(metin);
        liste.className = 'vt-dd-menu'; liste.id = 'vtDdL' + no; liste.setAttribute('role', 'listbox'); liste.tabIndex = -1; liste.hidden = true;
        var etiket = sel.id && document.querySelector('label[for="' + sel.id + '"]');
        if (etiket) { etiket.id = etiket.id || ('vtDdE' + no); etiket.htmlFor = btn.id; btn.setAttribute('aria-labelledby', etiket.id + ' ' + btn.id); liste.setAttribute('aria-labelledby', etiket.id); }
        else { btn.setAttribute('aria-label', (sel.getAttribute('aria-label') || '') + ': '); liste.setAttribute('aria-label', sel.getAttribute('aria-label') || ''); }
        var ekle = function (o, hedef) {
            var x = document.createElement('div'), v = o.value;
            x._vtDeger = v; x.id = 'vtDdO' + no + '-' + o.index; x.setAttribute('role', 'option'); x.className = 'vt-dd-opt';
            x.textContent = o.textContent.trim(); hedef.appendChild(x);
        };
        Array.prototype.forEach.call(sel.children, function (c) {
            if (c.tagName === 'OPTGROUP') {
                var g = document.createElement('div'), b = document.createElement('div');
                g.setAttribute('role', 'group');
                b.className = 'vt-dd-grup'; b.id = 'vtDdG' + no + '-' + liste.childElementCount; b.textContent = c.label; g.setAttribute('aria-labelledby', b.id);
                g.appendChild(b); Array.prototype.forEach.call(c.children, function (o) { ekle(o, g); }); liste.appendChild(g);
            } else ekle(c, liste);
        });
        /* Devamı var işareti (Beyar 2 Eki, ikinci tur): alt kenarda soluklaşma ve aşağı ok; ok tıklanınca liste bir sayfa kayar. */
        var devam = document.createElement('div'), ok = document.createElement('span');
        devam.className = 'vt-dd-devam'; devam.setAttribute('aria-hidden', 'true'); ok.className = 'vt-dd-ok'; ok.title = dmLk('vitrin.js.devam', 'Aşağıda devamı var');
        ok.innerHTML = '<i class="fa-solid fa-chevron-down"></i>'; devam.appendChild(ok); liste.appendChild(devam);
        var devamGuncelle = function () { kap.classList.toggle('devam', !liste.hidden && liste.scrollHeight - liste.scrollTop - liste.clientHeight > 4); };
        liste.addEventListener('scroll', devamGuncelle, { passive: true });
        ok.addEventListener('click', function (e) { e.stopPropagation(); liste.scrollBy({ top: Math.max(80, liste.clientHeight - 60), behavior: 'smooth' }); });
        sel.parentNode.insertBefore(kap, sel); kap.appendChild(btn); kap.appendChild(liste); kap.appendChild(sel); sel.hidden = true; sel.tabIndex = -1;
        sel._vtSecici = { kap: kap, btn: btn, liste: liste, metin: metin };
        var secenekler = function () { return $$('[role="option"]', liste); };
        var etkin = -1;
        var etkinle = function (i) {
            var s = secenekler(); if (!s.length) return; etkin = Math.max(0, Math.min(s.length - 1, i));
            s.forEach(function (x, j) { x.classList.toggle('etkin', j === etkin); });
            liste.setAttribute('aria-activedescendant', s[etkin].id); s[etkin].scrollIntoView({ block: 'nearest' });
        };
        var kapat = function (odak) { if (liste.hidden) return; liste.hidden = true; kap.classList.remove('acik', 'yukari', 'devam'); btn.setAttribute('aria-expanded', 'false'); if (odak) btn.focus(); };
        var ac = function () {
            seciciEsitle(sel); $$('.vt-dd.acik').forEach(function (d) { if (d !== kap) d.querySelector('select')._vtSecici && kapatDis(d); });
            liste.hidden = false; kap.classList.add('acik'); btn.setAttribute('aria-expanded', 'true');
            /* Aşağıda yer yoksa ve yukarıda daha çok varsa yukarı açılır; yükseklik görünüm alanına sığar. */
            /* Alt sınır görünümün altı ya da oradaki sabit çubuk (390'da alt menü): liste onun arkasında kalmaz. */
            var taban = innerHeight, ustSinir = 0;
            for (var e0 = document.elementFromPoint(Math.min(innerWidth - 2, btn.getBoundingClientRect().left + 8), innerHeight - 2); e0 && e0 !== document.body; e0 = e0.parentElement) {
                if (getComputedStyle(e0).position === 'fixed') { taban = Math.min(taban, e0.getBoundingClientRect().top); break; }
            }
            var r = btn.getBoundingClientRect(), alt = taban - r.bottom - 12, ust = r.top - ustSinir - 12, hedef = Math.min(liste.scrollHeight, 320);
            var yukari = alt < hedef && ust > alt; kap.classList.toggle('yukari', yukari);
            liste.style.setProperty('--vt-dd-azami', Math.max(140, Math.min(320, yukari ? ust : alt)) + 'px');
            etkinle(Math.max(0, secenekler().findIndex(function (x) { return x._vtDeger === sel.value; })));
            devamGuncelle(); liste.focus({ preventScroll: true });
        };
        var sec = function (x) { if (!x) return; if (sel.value !== x._vtDeger) { sel.value = x._vtDeger; sel.dispatchEvent(new Event('change', { bubbles: true })); } seciciEsitle(sel); kapat(true); };
        sel._vtKapat = kapat;
        btn.addEventListener('click', function () { liste.hidden ? ac() : kapat(true); });
        btn.addEventListener('keydown', function (e) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) >= 0) { e.preventDefault(); ac(); } });
        liste.addEventListener('keydown', function (e) {
            var s = secenekler();
            if (e.key === 'ArrowDown') { e.preventDefault(); etkinle(etkin + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); etkinle(etkin - 1); }
            else if (e.key === 'Home') { e.preventDefault(); etkinle(0); }
            else if (e.key === 'End') { e.preventDefault(); etkinle(s.length - 1); }
            else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(s[etkin]); }
            else if (e.key === 'Escape') { e.preventDefault(); kapat(true); }
            else if (e.key === 'Tab') kapat(false);
        });
        liste.addEventListener('click', function (e) { var x = e.target.closest('[role="option"]'); if (x) sec(x); });
        liste.addEventListener('mousemove', function (e) { var x = e.target.closest('[role="option"]'); if (x) etkinle(secenekler().indexOf(x)); });
        seciciEsitle(sel);
    }
    function kapatDis(d) { var s = d.querySelector('select'); if (s && s._vtKapat) s._vtKapat(false); }
    document.addEventListener('pointerdown', function (e) { $$('.vt-dd.acik').forEach(function (d) { if (!d.contains(e.target)) kapatDis(d); }); });
    $$('[data-vt] select.fk-select, [data-vt-teklif] select.fk-select').forEach(seciciKur);
    var st = { liste: [], tur: 'ozel', paket: null, ekler: [], sure: '6', dev: innerWidth <= 640 ? 'm' : 'd' };

    /* ── sahne: maketin sahne()si ─────────────────────────────────────────────────────────────────────── */
    function sahne(el) {
        var vp = $('.vt-vp', el); if (!vp) return;
        var W = sayi(el, 'data-vt-w'), H = sayi(el, 'data-vt-h'), tek = el.hasAttribute('data-vt-tek');
        var mob = el.classList.contains('is-mobil');
        var zoom = !!el.closest('.vt-panel.is-zoom');
        var vpH = zoom ? Math.max(480, innerHeight - 260) : (el.clientWidth < 500 ? 470 : 560);
        var s, innerH;
        if (mob) {
            /* iPhone (Beyar 2 Eki, üçüncü tur; maketten bilerek ayrılır): bütün alanlarda aynı telefon — ekran 390 × 844
               mantıksal px, gösterimde en çok TEL_EN px genişlik, oran sabit; Büyüt'te de aynı. Üstte 47 px durum çubuğu,
               sayfa onun altındaki 797 px'lik görünümde. Çekim tek ekransa da aynı telefon (fazlası kaydırılır). Ekran
               genişliği dosyanın gerçek boyutunu aşmaz (dosya pikseli / DPR). */
            var TEL_EN = 300, tel = Math.min(TEL_EN, el.clientWidth - 64), gw0 = sayi(el, 'data-vt-gw');
            if (gw0 > W) tel = Math.min(tel, gw0 / Math.max(1, window.devicePixelRatio || 1));
            var ph = $('.vt-iphone', el); if (ph) ph.style.setProperty('--vt-tel', tel + 'px');
            s = tel / W;
            vp.style.width = tel + 'px'; vp.style.height = ((844 - 47) / 390 * tel) + 'px';
        } else {
            innerH = vpH - 34;
            s = el.clientWidth / W;
            if (tek) { s = Math.min(s, innerH / H); vp.style.width = (W * s) + 'px'; vp.style.height = (H * s) + 'px'; }
            else {
                vp.style.width = ''; vp.style.height = innerH + 'px';
                /* Seçili alan görünümden uzunsa (ör. Büyüt'te dolap sahnesi) ölçek alanı sığdıracak kadar küçülür: alan
                   bütünüyle görünür ve ortada kalır; görsel yatayda ortalanır. */
                var rh0 = sayi(el, 'data-vt-rh'), PAY = 16;
                if (rh0 * s > innerH - 2 * PAY) s = (innerH - 2 * PAY) / rh0;
            }
        }
        /* Netlik (Beyar 2 Eki): yüksek çözünürlüklü çekim (dosya > kaynak genişlik) hiçbir görünümde gerçek boyutundan
           büyük basılmaz: CSS genişlik ≤ dosya pikseli / ekranın piksel oranı. Sığmazsa görsel ortalanır, kesilmez. */
        var gw = sayi(el, 'data-vt-gw');
        if (gw > W) {
            var tavan = gw / Math.max(1, window.devicePixelRatio || 1) / W;
            if (!mob && s > tavan) {
                s = tavan;
                if (mob || tek) { vp.style.width = (W * s) + 'px'; if (tek) vp.style.height = (H * s) + 'px'; }
            }
        }
        vp.classList.toggle('tek', tek && !mob);
        var sz = $('.vt-sizer', vp);
        if (!sz) {
            sz = document.createElement('div'); sz.className = 'vt-sizer';
            var img = document.createElement('img'); img.src = el.getAttribute('data-vt-gorsel'); img.alt = ''; img.draggable = false; img.decoding = 'async';
            var cer = document.createElement('div'); cer.className = 'vt-cerceve';
            var etk = document.createElement('div'); etk.className = 'vt-etk';
            etk.innerHTML = '<span></span><span></span>';
            etk.children[0].textContent = el.getAttribute('data-vt-etiket'); etk.children[1].textContent = el.getAttribute('data-vt-olcu');
            sz.appendChild(img); sz.appendChild(cer); sz.appendChild(etk); vp.appendChild(sz);
        }
        var x = sayi(el, 'data-vt-x'), y = sayi(el, 'data-vt-y'), rw = sayi(el, 'data-vt-rw'), rh = sayi(el, 'data-vt-rh');
        sz.style.width = (W * s) + 'px'; sz.style.height = (H * s) + 'px';
        var cer2 = $('.vt-cerceve', sz);
        var c2 = cerceveYeri(el, s);
        var e = $('.vt-etk', sz);
        /* Kod ve ölçü etiketi çerçevenin sağ üst köşesine hizalı: kreatifin solundaki sitenin "Sponsorlu" yazısını örtmez. */
        e.style.top = c2.y + 'px'; e.classList.remove('alt');
        if (c2.y < 40) { e.classList.add('alt'); e.style.top = (c2.y + c2.h) + 'px'; }
        e.style.left = Math.max(4, c2.x) + 'px';
        requestAnimationFrame(function () { e.style.left = Math.max(4, Math.min(c2.x + c2.w - e.offsetWidth, W * s - e.offsetWidth - 4)) + 'px'; });
        ekleriKur(el, sz, s, c2);
        /* Revize 19.11 (Beyar): ek işaretli alan varsa (ör. SF-L1 önizlemesinde koridor sponsorluğu KL-HOSPITAL) seçili alanla
           eklerin birleşik kutusu görünüme sığıyorsa o kutu esas alınır — koridorun üstü, kapı noktaları ve etiketleri kesilmez.
           Sığmıyorsa bugünkü kural: seçili alan ortada. */
        var ekHam = el.getAttribute('data-vt-ekler');
        if (ekHam) {
            var bY = y, bA = y + rh;
            try { (JSON.parse(ekHam) || []).forEach(function (ek) { var r = ek && ek.rect; if (r) { bY = Math.min(bY, r.y); bA = Math.max(bA, r.y + r.h); } }); } catch (err) { bY = y; bA = y + rh; }
            if ((bA - bY) * s + 16 <= vp.clientHeight) { y = bY; rh = bA - bY; }
        }
        /* Seçili alan görünümde dikeyde ortada; ortalanamıyorsa (sayfanın sonu) en azından bütünüyle görünür. */
        if (!tek || mob) { var ust = y * s - (vp.clientHeight - rh * s) / 2; vp.scrollTop = rh * s > vp.clientHeight ? y * s - 8 : Math.max(0, ust); }
    }

    /* ── vurgu çerçevesi (Beyar 2 Eki, üçüncü tur; maketten bilerek ayrılır) — bütün alanlarda tek kural: kreatifin kendi
       kutusunu (`rect`, "Sponsorlu" etiketi hariç) ARALIK px dışarıdan sarar; köşe kreatifin köşesi (`kose`, ölçekli; köşesiz
       kreatifte en az EN_AZ_KOSE) + aralık, yani kreatifle eş merkezli. Çizgi, parlama ve perde CSS'te (`.vt-cerceve`). */
    function cerceveYeri(el, s) {
        return kutuYeri($('.vt-cerceve', el), el, s, { x: sayi(el, 'data-vt-x'), y: sayi(el, 'data-vt-y'), w: sayi(el, 'data-vt-rw'), h: sayi(el, 'data-vt-rh') }, sayi(el, 'data-vt-kose'));
    }
    function kutuYeri(c, el, s, r, kose) {
        var ARALIK = 3, EN_AZ_KOSE = 4, g = ARALIK;
        var k = { x: r.x * s - g, y: r.y * s - g, w: r.w * s + 2 * g, h: r.h * s + 2 * g };
        /* Görüntünün kenarına dayanan kreatifte (ör. ekranın altına yaslı ürün penceresi) çerçeve kenarda kesilmez: o yanda
           görüntünün içine çekilir (çizgi 1,5 px içeride). */
        var gW = sayi(el, 'data-vt-w') * s, gH = sayi(el, 'data-vt-h') * s, ic = 1.5;
        var x1 = Math.min(k.x + k.w, gW - ic), y1 = Math.min(k.y + k.h, gH - ic);
        k.x = Math.max(ic, k.x); k.y = Math.max(ic, k.y); k.w = x1 - k.x; k.h = y1 - k.y;
        c.style.left = k.x + 'px'; c.style.top = k.y + 'px'; c.style.width = k.w + 'px'; c.style.height = k.h + 'px';
        k.r = Math.max(kose * s, EN_AZ_KOSE) + g;
        c.style.borderRadius = k.r + 'px';
        return k;
    }

    /* Revize 19.11 (Beyar, /diyetisyenler üst şeridi): kesitte ayrıca işaretlenen alanlar (`data-vt-ekler`, ör. koridor sponsorluğu
       KL-HOSPITAL) seçili alanla aynı çerçeve ve kod + ölçü etiketini alır; perde tek SVG katmanıdır ve bütün kutularda açıktır (koridorun
       kapı noktaları ve etiketleri perdenin altında kalmaz). Eki olmayan sahnede hiçbir şey değişmez (perde çerçevenin gölgesinde kalır). */
    function ekleriKur(el, sz, s, ana) {
        var ham = el.getAttribute('data-vt-ekler'); if (!ham) return;
        var ekler; try { ekler = JSON.parse(ham); } catch (e) { return; }
        if (!ekler || !ekler.length) return;
        var NS = 'http://www.w3.org/2000/svg';
        sz.classList.add('vt-cok');
        var perde = $('.vt-perde', sz);
        if (!perde) {
            perde = document.createElementNS(NS, 'svg'); perde.setAttribute('class', 'vt-perde'); perde.setAttribute('aria-hidden', 'true');
            var yol0 = document.createElementNS(NS, 'path'); yol0.setAttribute('fill-rule', 'evenodd'); perde.appendChild(yol0);
            sz.insertBefore(perde, $('.vt-cerceve', sz));
            ekler.forEach(function (ek) {
                var c = document.createElement('div'); c.className = 'vt-cerceve vt-cerceve-ek';
                var etk = document.createElement('div'); etk.className = 'vt-etk vt-etk-ek'; etk.innerHTML = '<span></span><span></span>';
                etk.children[0].textContent = ek.kod; etk.children[1].textContent = ek.olcu;
                sz.appendChild(c); sz.appendChild(etk);
            });
        }
        var gW = sayi(el, 'data-vt-w') * s, gH = sayi(el, 'data-vt-h') * s;
        perde.setAttribute('viewBox', '0 0 ' + gW + ' ' + gH); perde.setAttribute('width', gW); perde.setAttribute('height', gH);
        var delik = function (k) {
            var r = Math.min(k.r || 0, k.w / 2, k.h / 2), x = k.x, y = k.y, w = k.w, h = k.h;
            return 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + w) + ' ' + (y + r) + 'V' + (y + h - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + w - r) + ' ' + (y + h)
                + 'H' + (x + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + y + 'Z';
        };
        var d = 'M0 0H' + gW + 'V' + gH + 'H0Z' + delik(ana);
        var cerceveler = $$('.vt-cerceve-ek', sz), etiketler = $$('.vt-etk-ek', sz);
        ekler.forEach(function (ek, i) {
            var c = cerceveler[i], e = etiketler[i]; if (!c || !e) return;
            var k = kutuYeri(c, el, s, ek.rect, ek.kose || 0);
            d += delik(k);
            /* Etiket kutunun sağ üstünde; kutu kesitin tepesine dayanıyorsa (koridor sayfanın en üstünde) kutunun içinde, alt kenarın üstünde. */
            var icte = k.y < 40;
            e.style.top = (icte ? k.y + k.h - 4 : k.y) + 'px';
            e.style.left = Math.max(4, k.x) + 'px';
            requestAnimationFrame(function () { e.style.left = Math.max(4, Math.min(k.x + k.w - e.offsetWidth - (icte ? 8 : 0), gW - e.offsetWidth - 4)) + 'px'; });
        });
        perde.firstChild.setAttribute('d', d);
    }

    /* ── hero: maketin mac()i ─────────────────────────────────────────────────────────────────────────── */
    function mac() {
        var el = $('[data-vt-mac]'); if (!el || !el.offsetParent) return;
        var W = sayi(el, 'data-vt-w'), H = sayi(el, 'data-vt-h'), x = sayi(el, 'data-vt-x'), y = sayi(el, 'data-vt-y'), rw = sayi(el, 'data-vt-rw'), rh = sayi(el, 'data-vt-rh');
        var cw = el.clientWidth, s = cw / W, ch = cw * 10 / 16;
        var y0 = Math.max(0, Math.min(H - ch / s, y + rh / 2 - (ch / s) * 0.56));
        var sz = $('.vt-sizer', el);
        if (!sz) {
            sz = document.createElement('div'); sz.className = 'vt-sizer';
            var img = document.createElement('img'); img.alt = dmLk('vitrin.js.mac_alt', 'Gerçek tarif sayfası, üst şerit alanı örnek kreatifle'); img.decoding = 'async';
            /* srcset (Beyar 2 Eki, dördüncü tur): `sizes` Mac ekranının gerçek genişliği; tarayıcı gereken pikselden küçük
               kademe seçmez, görsel büyütülmez. */
            var ss = el.getAttribute('data-vt-srcset'); if (ss) { img.sizes = Math.ceil(cw) + 'px'; img.srcset = ss; } /* boyut değişince aşağıda yeniden */
            img.src = el.getAttribute('data-vt-gorsel');
            var cer = document.createElement('div'); cer.className = 'vt-cerceve';
            sz.appendChild(img); sz.appendChild(cer); el.appendChild(sz);
        }
        sz.style.width = cw + 'px'; sz.style.height = (H * s) + 'px'; sz.style.marginTop = (-y0 * s) + 'px';
        var im = $('img', sz); if (im && im.srcset) im.sizes = Math.ceil(cw) + 'px';
        cerceveYeri(el, s);
    }

    /* Diet uyarlaması (Beyar 28 Eki, b): vitrinde satışta alan yokken `[data-vt]` kökü basılmıyor ve betik burada çıkıyordu — teklif
       formunun paket/ek seçimi, gönderim denetimi ve alan adı önerisi de ölüyordu. Teklif formu varsa betik belgeye bağlanmamış boş bir
       kökle sürer: vitrin işlevlerinin sorguları boş döner (hepsi zaten yokluğa karşı korunuyor), form tam çalışır. */
    if (!kok) { mac(); addEventListener('resize', mac); if (!$('[data-vt-teklif]')) return; kok = document.createElement('div'); }

    function acikPanel() { return $('[data-vt-pane]:not([hidden])', kok); }
    function cihazSec(panel, cihaz) {
        var var_ = $$('[data-vt-cerceve]', panel).map(function (c) { return c.getAttribute('data-vt-cerceve'); });
        if (var_.indexOf(cihaz) < 0) cihaz = var_[0];
        $$('[data-vt-cerceve]', panel).forEach(function (c) { c.hidden = c.getAttribute('data-vt-cerceve') !== cihaz; });
        $$('[data-vt-cihaz]', panel).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vt-cihaz') === cihaz ? 'true' : 'false'); });
        var sh = $('[data-vt-cerceve="' + cihaz + '"] [data-vt-sahne]', panel); if (sh) sahne(sh);
    }
    function alanSec(k) {
        $$('[data-vt-alan]', kok).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-vt-alan') === k ? 'true' : 'false'); });
        var p = null;
        $$('[data-vt-pane]', kok).forEach(function (x) { var on = x.getAttribute('data-vt-pane') === k; x.hidden = !on; if (on) p = x; });
        if (!p) return;
        cihazSec(p, st.dev);
        var cr = $('[data-vt-cipler]:not([hidden])', kok), ac = cr && $('[aria-selected=true]', cr);
        if (ac && cr.offsetParent) cr.scrollLeft = ac.offsetLeft - 16;
    }
    /* Üst sekme Web · App · Medya (G M1, Beyar 9 Kas; 20 Kas): yalnız seçili grubun alt sekmeleri görünür. Alt sekmesiz grubun
       (Medya) kendi panosu var: o açıkken alt sekme satırı, çipler ve alan listesi + panel gizlenir. */
    function grupGoster(grup) {
        $$('[data-vt-ust]', kok).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-vt-ust') === grup ? 'true' : 'false'); });
        $$('[data-vt-sekme]', kok).forEach(function (b) { b.hidden = b.getAttribute('data-vt-grup') !== grup; });
        var pano = $('[data-vt-grup-pano="' + grup + '"]', kok);
        $$('[data-vt-grup-pano]', kok).forEach(function (p) { p.hidden = p !== pano; });
        $$('[data-vt-sekmeli]', kok).forEach(function (x) { x.hidden = !!pano; });
        if (pano) $$('[data-vt-cipler]', kok).forEach(function (c) { c.hidden = true; });
    }
    function sekmeSec(kod, ilkAlan) {
        var sb = $('[data-vt-sekme="' + kod + '"]', kok);
        if (sb && sb.getAttribute('data-vt-grup')) grupGoster(sb.getAttribute('data-vt-grup'));
        $$('[data-vt-sekme]', kok).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-vt-sekme') === kod ? 'true' : 'false'); });
        $$('[data-vt-ray]', kok).forEach(function (r) { r.hidden = r.getAttribute('data-vt-ray') !== kod; });
        $$('[data-vt-cipler]', kok).forEach(function (r) { r.hidden = r.getAttribute('data-vt-cipler') !== kod; });
        var ilk = ilkAlan || ($('[data-vt-ray="' + kod + '"] [data-vt-alan]', kok) || {}).getAttribute && $('[data-vt-ray="' + kod + '"] [data-vt-alan]', kok).getAttribute('data-vt-alan');
        if (ilk) alanSec(ilk);
        var ray = $('.vt-rail', kok); if (ray) ray.scrollTop = 0;
        var pt = $('.vt-ptabs [aria-selected=true]', kok); if (pt && pt.parentElement.scrollWidth > pt.parentElement.clientWidth) pt.parentElement.scrollLeft = pt.offsetLeft - 16;
    }
    function alanaGit(k) {
        var b = $('[data-vt-ray] [data-vt-alan="' + k + '"]', kok); if (!b) return;
        sekmeSec(b.closest('[data-vt-ray]').getAttribute('data-vt-ray'), k);
        document.documentElement.style.scrollBehavior = 'auto';
        $('.vt-ptabs', kok).scrollIntoView({ block: 'start' }); scrollBy(0, -96);
        document.documentElement.style.scrollBehavior = '';
    }

    /* ── teklif listesi, paketler, teklif kartı ───────────────────────────────────────────────────────── */
    var teklif = $('[data-vt-teklif]');
    var alanAdi = function (k) { var p = $('[data-vt-pane="' + k + '"]', kok); return p ? p.getAttribute('data-vt-ad') : k; };
    /* "Bu paketi iste"den sonra Paket alanı kısa ana renk ışımasıyla belli olur (Beyar 2 Eki, üçüncü tur): görünen denetim
       (sitenin açılır liste düğmesi; yoksa asıl seçici) sayfa forma indikten sonra 1,6 sn ışır, sonra dinlenme hâline döner.
       Kaydırma bitişi `scrollend`le; olay gelmezse (kaydırma yok ya da desteklenmiyor) 700 ms sonra. Seçimi değiştirmez. */
    var paketIsit = function () {
        var sel = $('[data-vt-paket-sec]', teklif); if (!sel) return;
        var d = (sel._vtSecici && sel._vtSecici.btn) || sel, bitti = false;
        var bas = function () {
            if (bitti) return; bitti = true; window.removeEventListener('scrollend', bas);
            d.classList.remove('vt-isima'); void d.offsetWidth; d.classList.add('vt-isima');
        };
        d.addEventListener('animationend', function son(e) { if (e.animationName !== 'vt-isima') return; d.classList.remove('vt-isima'); d.removeEventListener('animationend', son); });
        window.addEventListener('scrollend', bas); setTimeout(bas, 700);
    };
    var paketAdi = function (kod) { var o = $('[data-vt-paket-sec] option[value="' + kod + '"]'); return o ? o.textContent.trim() : kod; };
    /* ── Revize 2 (B seçildi): seçili alanların özeti ve "Teklif listen" paneli ─────────────────────────────────────────────── */
    var LP = $('[data-vt-liste-panel]');
    /* Panel sayfa gövdesinin doğrudan çocuğu olur: bölümün atası kendi katman bağlamını kuruyor ve z 1000 o bağlamda kalıp sitenin
       üst çubuğunun (z 60) altına düşüyordu (ölçüldü). */
    if (LP && LP.parentElement !== document.body) document.body.appendChild(LP);
    var el = function (ad, sinif, metin) { var e = document.createElement(ad); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; };
    /* Seçim sayfaya göre gruplanır ("Sayfa · Alan" adından), sayfalar ilk seçiliş sırasıyla. */
    function gruplar() {
        var g = [], yer = {};
        st.liste.forEach(function (k) {
            var p = String(alanAdi(k)).split(' · '), sayfa = p[0], ad = p.slice(1).join(' · ') || p[0];
            if (!(sayfa in yer)) { yer[sayfa] = g.length; g.push({ sayfa: sayfa, alanlar: [] }); }
            g[yer[sayfa]].alanlar.push({ kod: k, ad: ad });
        });
        return g;
    }
    function cikarDugmesi(k, ad) {
        var x = el('button'); x.type = 'button'; x.setAttribute('data-vt-cikar', k); x.setAttribute('aria-label', dmLk('vitrin.js.cikar', ':ad (:kod) alanını listeden çıkar', { ad: ad, kod: k }));
        x.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'; return x;
    }
    /* Satır: alan adı kalın; altında küçük "kod · sayfa" (kod uzunluğu hizayı bozmaz). */
    function satir(a, sayfa) {
        var li = el('li', 'vt-oz-satir');
        var m = el('span', 'vt-oz-ad'); m.appendChild(el('b', null, a.ad)); m.appendChild(el('small', null, a.kod + (sayfa ? ' · ' + sayfa : ''))); li.appendChild(m);
        li.appendChild(cikarDugmesi(a.kod, a.ad)); return li;
    }
    function sayim() { var g = gruplar(); return vtSayili('vitrin.js.sayfa_sayisi', ':n sayfa', g.length, { n: g.length }) + ' · ' + vtSayili('vitrin.js.alan_sayisi', ':n alan', st.liste.length, { n: st.liste.length }); }
    /* Sayaçlı tek satır ("N alan · M sayfada" + "Listeyi gör") ve açılır kompakt liste (kendi içinde kayar). */
    function ozetCiz(kutu) {
        kutu.textContent = ''; kutu.classList.toggle('vt-oz', !!st.liste.length);
        if (!st.liste.length) { kutu.textContent = dmLk('vitrin.js.secim_bos', 'Henüz alan eklemedin; yukarıdaki önizlemeden ekleyebilirsin.'); return; }
        var g = gruplar(), bas = el('div', 'vt-oz-bas');
        bas.appendChild(el('b', null, vtSayili('vitrin.js.alan_sayisi', ':n alan', st.liste.length, { n: st.liste.length })));
        /* "8 alan · 2 sayfada" (Beyar 3 Eki): ayraç kendi öğesi, aynı yazı çizgisinde; okuyucuya okunmaz. */
        var ayrac = el('span', 'vt-oz-ayrac', '·'); ayrac.setAttribute('aria-hidden', 'true'); bas.appendChild(ayrac);
        bas.appendChild(el('span', 'vt-oz-sayfa-sayisi', vtSayili('vitrin.js.sayfada', ':n sayfada', g.length, { n: g.length })));
        var ac = el('button', 'vt-oz-ac'); ac.type = 'button'; ac.setAttribute('data-vt-oz-ac', ''); ac.setAttribute('aria-expanded', st.ozAcik ? 'true' : 'false');
        ac.innerHTML = '<span>' + (st.ozAcik ? vtH(dmLk('vitrin.js.liste_gizle', 'Listeyi gizle')) : vtH(dmLk('vitrin.js.liste_gor', 'Listeyi gör'))) + '</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
        bas.appendChild(ac); kutu.appendChild(bas);
        if (st.ozAcik) { var ul = el('ul', 'vt-oz-liste'); g.forEach(function (o) { o.alanlar.forEach(function (a) { ul.appendChild(satir(a, o.sayfa)); }); }); kutu.appendChild(ul); }
    }
    function lpCiz() {
        if (!LP) return;
        var gov = $('[data-vt-lp-govde]', LP); gov.textContent = '';
        if (st.tur === 'paket') {
            $('[data-vt-lp-sayi]', LP).textContent = dmLk('vitrin.js.hazir_paket', 'Hazır paket');
            var ul = el('ul', 'vt-oz-liste'), li = el('li', 'vt-oz-satir vt-oz-paket');
            var m = el('span', 'vt-oz-ad'); m.appendChild(el('b', null, paketAdi(st.paket))); m.appendChild(el('small', null, dmLk('vitrin.js.paket_sure', 'Paket · :sure', { sure: vtSayili('vitrin.js.ay', ':n ay', st.sure, { n: st.sure }) }))); li.appendChild(m); ul.appendChild(li);
            st.ekler.forEach(function (kod) { var c = $('[data-vt-ek="' + kod + '"]'); var e = el('li', 'vt-oz-satir'); var em = el('span', 'vt-oz-ad'); em.appendChild(el('b', null, c ? c.getAttribute('data-vt-ek-ad') : kod)); em.appendChild(el('small', null, dmLk('vitrin.js.ek', 'Ek'))); e.appendChild(em); ul.appendChild(e); });
            gov.appendChild(ul); $('[data-vt-lp-temizle]', LP).hidden = true; return;
        }
        $('[data-vt-lp-temizle]', LP).hidden = !st.liste.length;
        $('[data-vt-lp-sayi]', LP).textContent = st.liste.length ? sayim() : '';
        if (!st.liste.length) { gov.appendChild(el('p', 'vt-lp-bos', dmLk('vitrin.js.liste_bos', 'Listen boş. Önizlemelerdeki "Teklif listeme ekle" ile alan ekle.'))); return; }
        gruplar().forEach(function (o) {
            var bl = el('section', 'vt-lp-grup'); bl.appendChild(el('h4', null, o.sayfa + ' · ' + o.alanlar.length));
            var ul = el('ul', 'vt-oz-liste'); o.alanlar.forEach(function (a) { ul.appendChild(satir(a, null)); }); bl.appendChild(ul); gov.appendChild(bl);
        });
    }
    function lpAc(ac) {
        if (!LP) return;
        var fab = $('[data-vt-fab]'); LP.hidden = !ac; if (fab) fab.setAttribute('aria-expanded', ac ? 'true' : 'false');
        if (ac) { lpCiz(); var k = $('[data-vt-lp-kapat]', LP); if (k) k.focus({ preventScroll: true }); } else if (fab && !fab.hidden) fab.focus({ preventScroll: true });
    }

    function ciz() {
        $$('[data-vt-ray] [data-vt-alan]', kok).forEach(function (b) { b.classList.toggle('has', st.liste.indexOf(b.getAttribute('data-vt-alan').replace(/^uygulama-(?:[^~]*~)?/, '')) >= 0); });
        $$('[data-vt-pane]', kok).forEach(function (p) {
            var var_ = st.liste.indexOf(p.getAttribute('data-vt-pane').replace(/^uygulama-(?:[^~]*~)?/, '')) >= 0;
            var c = $('[data-vt-chip-listede]', p); if (c) c.hidden = !var_;
            var d = $('[data-vt-listeye]', p);
            d.className = 'btn ' + (var_ ? 'vt-btn-o' : 'vt-btn-p');
            d.innerHTML = var_ ? '<i class="fa-solid fa-check" aria-hidden="true"></i><span>' + vtH(dmLk('vitrin.js.listende', 'Teklif listende')) + '</span>' : '<i class="fa-solid fa-plus" aria-hidden="true"></i><span>' + vtH(dmLk('vitrin.js.listeme_ekle', 'Teklif listeme ekle')) + '</span>';
        });
        if (teklif) {
            $$('[data-vt-tur]', teklif).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vt-tur') === st.tur ? 'true' : 'false'); });
            $$('[data-vt-tur-alani]', teklif).forEach(function (a) { a.hidden = a.getAttribute('data-vt-tur-alani') !== st.tur; });
            ozetCiz($('[data-vt-secim]', teklif));
            /* Paket bölümü kapalıyken (config bolumler.paketler) paket alanı basılmaz: tür hep "Kendi seçimim". */
            var sel = $('[data-vt-paket-sec]', teklif);
            if (sel) {
                if (st.paket) sel.value = st.paket; else st.paket = sel.value;
                var set = sel.selectedOptions[0] ? sel.selectedOptions[0].getAttribute('data-vt-set-kodu') : '', ekVar = false;
                $$('[data-vt-ek-set]', teklif).forEach(function (g) { var on = g.getAttribute('data-vt-ek-set') === set; g.hidden = !on; ekVar = ekVar || on; });
                $('[data-vt-ek-yok]', teklif).hidden = ekVar;
            } else st.tur = 'ozel';
            $('[data-vt-sure-sec]', teklif).value = st.sure;
            $$('select', teklif).forEach(seciciEsitle);
            /* Gönderilecek seçim formun gizli girdilerinde: tür ve alan listesi (paket, ekler, pay, süre kendi denetimlerinde). */
            $('[data-vt-tur-girdi]', teklif).value = st.tur;
            var gk = $('[data-vt-alan-girdileri]', teklif); gk.textContent = '';
            if (st.tur === 'ozel') st.liste.forEach(function (k) { var g = document.createElement('input'); g.type = 'hidden'; g.name = 'alanlar[]'; g.value = k; gk.appendChild(g); });
        }
        lpCiz();
        var fab = $('[data-vt-fab]');
        if (fab) { fab.hidden = !(st.liste.length || st.tur === 'paket'); $('[data-vt-fab-metin]', fab).textContent = dmLk('vitrin.js.fab', 'Teklif listen · :ozet', { ozet: st.tur === 'paket' ? paketAdi(st.paket).split(' · ').pop() : vtSayili('vitrin.js.alan_sayisi', ':n alan', st.liste.length, { n: st.liste.length }) }); }
        $$('[data-vt-sure-metin]').forEach(function (s) { s.textContent = vtSayili('vitrin.js.ay', ':n ay', +st.sure, { n: st.sure }); });
        $$('[data-vt-sure]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vt-sure') === st.sure ? 'true' : 'false'); });
    }
    /* Zorunlu alanlar (Ad, Soyad, Marka, E-posta, KVKK onayı) gönderimde denetlenir: hata alanın altında cümleyle, alan
       `aria-invalid`, ilk hatalı alana odak; düzelince hata kalkar. Geçerli değilse form gönderilmez; sunucu aynı kuralları
       yeniden denetler ve hatayı aynı yere yazar.
       E-posta sunucudaki `App\Servisler\Kimlik\EpostaAdresi`nin eşi (aynı kural, alan adı listesi ve hata cümleleri
       markup'tan): kırp + küçük harf; biçim; alandan çıkınca hata ya da alan adı yazım hatasına öneri ("gmail.com mu
       demek istediniz?" · Düzelt). Öneri bilgidir, gönderimi durdurmaz. */
    var epostaGirdi = teklif ? $('[data-vt-eposta]', teklif) : null;
    var ALAN_ADLARI = epostaGirdi ? JSON.parse(epostaGirdi.getAttribute('data-vt-eposta-alanlari') || '[]') : [];
    function epostaDuzelt(v) { return String(v || '').trim().toLowerCase(); }
    /* E-posta tek alan (Beyar 2 Eki, üçüncü tur; sektör deseni): görünen girdi `data-vt-eposta-gorunen`. Tam adres yine gizli
       girdide (`data-vt-eposta`) tutulur; denetim, öneri ve gönderim onu okur (gönderim değişmedi). */
    var epGorunen = teklif ? $('[data-vt-eposta-gorunen]', teklif) : null;
    function epostaTam() { return epGorunen.value.trim(); }
    function epostaParcala(v) { epGorunen.value = String(v || ''); }
    function epostaEsitle() { epostaGirdi.value = epostaDuzelt(epostaTam()); }
    function epostaGecerli(v) { return v.length <= 190 && /^[\x21-\x7e]+$/.test(v) && /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v) && !/\.\.|^\.|\.@|@\./.test(v); }
    function uzaklik(a, b) {
        var o = [], i, j;
        for (j = 0; j <= b.length; j++) o[j] = j;
        for (i = 1; i <= a.length; i++) { var on = o[0]; o[0] = i; for (j = 1; j <= b.length; j++) { var t = o[j]; o[j] = Math.min(o[j] + 1, o[j - 1] + 1, on + (a[i - 1] === b[j - 1] ? 0 : 1)); on = t; } }
        return o[b.length];
    }
    function epostaOneri(v) {
        var p = v.split('@'); if (p.length !== 2 || !p[0] || !p[1] || ALAN_ADLARI.indexOf(p[1]) >= 0) return null;
        var iyi = null, az = Infinity;
        ALAN_ADLARI.forEach(function (a) { var u = uzaklik(p[1], a); if (u <= (a.length <= 8 ? 1 : 2) && u < az) { iyi = a; az = u; } });
        return iyi ? p[0] + '@' + iyi : null;
    }
    var ZORUNLU = { ad: '#vtAd', soyad: '#vtSoyad', marka: '#vtMarka', kvkk: '#vtKvkk' };
    function hataYaz(ad, var_, metin) {
        var g = ad === 'eposta' ? epGorunen : $(ZORUNLU[ad], teklif), h = $('[data-vt-hata="' + ad + '"]', teklif);
        if (g) { if (var_) g.setAttribute('aria-invalid', 'true'); else g.removeAttribute('aria-invalid'); }
        if (h) { h.hidden = !var_; if (metin) h.textContent = metin; }
    }
    function oneriYaz(oneri) {
        var k = $('[data-vt-eposta-oneri]', teklif); if (!k) return;
        k.hidden = !oneri; k.setAttribute('data-vt-oneri', oneri || '');
        if (oneri) $('[data-vt-eposta-oneri-metin]', k).textContent = dmLk('vitrin.js.oneri', ':alan mu demek istediniz?', { alan: oneri.split('@')[1] });
    }
    /* Alandan çıkınca (ve gönderimde): düzeltilmiş değer alana yazılır; boşsa sessiz (gönderimde "yaz"), biçimsizse hata,
       geçerliyse yazım hatası önerisi. Dönüş: hata metni ya da null. */
    function epostaDenetle(gonderim) {
        var v = epostaDuzelt(epostaTam()); epostaGirdi.value = v; if (v) epostaParcala(v);
        var hata = !v ? (gonderim ? epostaGirdi.getAttribute('data-vt-hata-bos') : null) : (epostaGecerli(v) ? null : epostaGirdi.getAttribute('data-vt-hata-bicim'));
        hataYaz('eposta', !!hata, hata);
        oneriYaz(hata || !v ? null : epostaOneri(v));
        return hata;
    }
    function denetle() {
        var ilk = null;
        ['ad', 'soyad', 'marka'].forEach(function (ad) {
            var g = $(ZORUNLU[ad], teklif), bos = !g.value.trim();
            hataYaz(ad, bos); if (bos && !ilk) ilk = g;
        });
        if (epostaDenetle(true) && !ilk) ilk = epGorunen;
        var onay = $(ZORUNLU.kvkk, teklif), onaysiz = !onay.checked;
        hataYaz('kvkk', onaysiz); if (onaysiz && !ilk) ilk = onay;
        if (ilk) ilk.focus();
        return !ilk;
    }
    /* Alandan çıkınca denetlenir. */
    if (epGorunen) epGorunen.addEventListener('blur', function () { epostaDenetle(false); });
    function setSec(kod) {
        $$('[data-vt-set]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-vt-set') === kod ? 'true' : 'false'); });
        $$('[data-vt-set-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-vt-set-pane') !== kod; });
        $$('[data-vt-set-aciklama]').forEach(function (p) { p.hidden = p.getAttribute('data-vt-set-aciklama') !== kod; });
    }
    function zoom(panel, ac) { panel.classList.toggle('is-zoom', ac); var sh = $('[data-vt-cerceve]:not([hidden]) [data-vt-sahne]', panel); if (sh) sahne(sh); }

    document.addEventListener('click', function (e) {
        var t = e.target.closest('button, a'); if (!t) return;
        if (t.hasAttribute('data-vt-ust')) {
            var ilkSekme = $('[data-vt-sekme][data-vt-grup="' + t.getAttribute('data-vt-ust') + '"]', kok);
            if (ilkSekme) sekmeSec(ilkSekme.getAttribute('data-vt-sekme')); else grupGoster(t.getAttribute('data-vt-ust'));
            return;
        }
        if (t.hasAttribute('data-vt-sekme')) { sekmeSec(t.getAttribute('data-vt-sekme')); return; }
        if (t.hasAttribute('data-vt-alan')) { alanSec(t.getAttribute('data-vt-alan')); return; }
        if (t.hasAttribute('data-vt-cihaz')) { st.dev = t.getAttribute('data-vt-cihaz'); cihazSec(t.closest('[data-vt-pane]'), st.dev); return; }
        if (t.hasAttribute('data-vt-buyut')) { zoom(t.closest('[data-vt-pane]'), true); return; }
        if (t.hasAttribute('data-vt-kapat')) { zoom(t.closest('[data-vt-pane]'), false); return; }
        if (t.hasAttribute('data-vt-listeye')) { var k = t.getAttribute('data-vt-listeye'), i = st.liste.indexOf(k); if (i < 0) st.liste.push(k); else st.liste.splice(i, 1); st.tur = 'ozel'; ciz(); return; }
        if (t.hasAttribute('data-vt-fab')) { e.preventDefault(); lpAc(LP ? LP.hidden : false); return; }
        if (t.hasAttribute('data-vt-lp-kapat')) { lpAc(false); return; }
        if (t.hasAttribute('data-vt-lp-temizle')) { st.liste = []; ciz(); return; }
        if (t.hasAttribute('data-vt-lp-forma')) { e.preventDefault(); LP.hidden = true; var fb = $('[data-vt-fab]'); if (fb) fb.setAttribute('aria-expanded', 'false'); var tk = document.getElementById('teklif'); if (tk) tk.scrollIntoView({ block: 'start' }); return; }
        if (t.hasAttribute('data-vt-oz-ac')) { st.ozAcik = !st.ozAcik; ciz(); var y = $('[data-vt-oz-ac]', teklif); if (y) y.focus({ preventScroll: true }); return; }
        if (t.hasAttribute('data-vt-cikar')) { st.liste.splice(st.liste.indexOf(t.getAttribute('data-vt-cikar')), 1); ciz(); return; }
        if (t.hasAttribute('data-vt-paket-git')) { setSec(t.getAttribute('data-vt-paket-git')); var pk = $('#paketler'); if (pk) pk.scrollIntoView({ block: 'start' }); return; }
        if (t.hasAttribute('data-vt-set')) { setSec(t.getAttribute('data-vt-set')); return; }
        if (t.hasAttribute('data-vt-onizle')) { alanaGit(t.getAttribute('data-vt-onizle')); return; }
        if (t.hasAttribute('data-vt-sure')) { st.sure = t.getAttribute('data-vt-sure'); ciz(); return; }
        if (t.hasAttribute('data-vt-tur')) { st.tur = t.getAttribute('data-vt-tur'); ciz(); return; }
        /* "Bu paketi iste" (Beyar 2 Eki, son karar): teklif formu o paket seçili açılır. Betiksiz bağ `?paket=<kod>#teklif`
           adresine gider ve aynı seçim adresten okunur. */
        if (t.hasAttribute('data-vt-paket-iste')) {
            var pk = t.getAttribute('data-vt-paket-iste');
            if (!teklif || !$('[data-vt-paket-sec] option[value="' + pk + '"]', teklif)) return;
            e.preventDefault();
            st.tur = 'paket'; st.paket = pk; st.ekler = []; $$('[data-vt-ek]').forEach(function (c) { c.checked = false; });
            ciz();
            try { history.replaceState(null, '', '?paket=' + encodeURIComponent(pk) + '#teklif'); } catch (x) { /* adres yazılamazsa seçim yine geçerli */ }
            (document.getElementById('teklif') || teklif).scrollIntoView({ block: 'start' });
            paketIsit();
            return;
        }
        if (t.hasAttribute('data-vt-eposta-duzelt')) { var on = t.closest('[data-vt-eposta-oneri]').getAttribute('data-vt-oneri'); if (on) { epostaParcala(on); epostaEsitle(); oneriYaz(null); hataYaz('eposta', false); epGorunen.focus(); } return; }
    });
    /* Gönderim: tarayıcıda denetlenir, geçerliyse form sunucuya gider (gövdede; adres çubuğuna veri yazılmaz). Seçim gizli
       girdilere son kez yazılır; düğme ikinci tıklamaya kapanır. */
    if (teklif) teklif.addEventListener('submit', function (e) {
        if (!denetle()) { e.preventDefault(); return; }
        epostaEsitle(); epGorunen.value = epostaGirdi.value;
        ciz();
        var d = $('[data-vt-teklif-git]', teklif); d.disabled = true; d.setAttribute('aria-busy', 'true');
    });
    document.addEventListener('change', function (e) {
        var t = e.target;
        if (t.matches('[data-vt-paket-sec]')) { st.paket = t.value; st.ekler = []; $$('[data-vt-ek]').forEach(function (c) { c.checked = false; }); ciz(); }
        if (t.matches('[data-vt-ek]')) { var kod = t.getAttribute('data-vt-ek'); st.ekler = st.ekler.filter(function (x) { return x !== kod; }); if (t.checked) st.ekler.push(kod); }
        if (t.matches('[data-vt-sure-sec]')) { st.sure = t.value; ciz(); }
        if (t.matches('[data-vt-kvkk]') && t.checked) hataYaz('kvkk', false);
    });
    document.addEventListener('input', function (e) {
        var t = e.target;
        ['ad', 'soyad', 'marka'].forEach(function (ad) { if (teklif && t === $(ZORUNLU[ad], teklif) && t.value.trim()) hataYaz(ad, false); });
        if (t === epGorunen) { epostaEsitle(); oneriYaz(null); if (t.hasAttribute('aria-invalid') && epostaGecerli(epostaGirdi.value)) hataYaz('eposta', false); }
        if (t.matches('[data-vt-not]')) { var c = $('[data-vt-not-sayac]', teklif); if (c) c.textContent = t.value.length + '/' + t.maxLength; }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { $$('.vt-panel.is-zoom').forEach(function (p) { zoom(p, false); }); if (LP && !LP.hidden) lpAc(false); } });
    /* Panelin dışına tıklayınca kapanır (kapatma düğmesi ve Esc de kapatır). */
    document.addEventListener('click', function (e) { if (LP && !LP.hidden && document.contains(e.target) && !LP.contains(e.target) && !e.target.closest('[data-vt-fab]')) lpAc(false); /* × satırı yeniden çizince hedef belgeden düşer: dış tıklama sayılmaz */ });
    $$('[data-vt-sss] details').forEach(function (d) { d.addEventListener('toggle', function () { if (d.open) $$('[data-vt-sss] details').forEach(function (o) { if (o !== d) o.open = false; }); }); });
    var yeniden; addEventListener('resize', function () { clearTimeout(yeniden); yeniden = setTimeout(function () { mac(); var p = acikPanel(); if (p) { var sh = $('[data-vt-cerceve]:not([hidden]) [data-vt-sahne]', p); if (sh) sahne(sh); } }, 120); });

    /* Maketin adres parametreleri: ?slot=TD-ING · ?sec=TD-T1,AS-DAY · ?dev=m · ?paket=urun-plus */
    var q = new URLSearchParams(location.search);
    if (q.get('dev') === 'd' || q.get('dev') === 'm') st.dev = q.get('dev');
    /* "Yeni teklif iste"den gelindi (`?yeni=1#teklif`): form temiz açıldı; adres çubuğu sade adrese döner, sayfa forma iner. */
    if (q.has('yeni')) {
        try { history.replaceState(null, '', location.pathname + '#teklif'); } catch (x) { /* adres yazılamazsa da form temiz */ }
        /* Görseller yüklendikçe sayfa uzuyor (ölçüldü, 390): erken kaydırma forma denk gelmez; yükleme bitince bir kez daha. */
        var formaIn = function () { var tk = document.getElementById('teklif'); if (tk) tk.scrollIntoView({ block: 'start' }); };
        setTimeout(formaIn, 0);
        if (document.readyState !== 'complete') addEventListener('load', function () { setTimeout(formaIn, 0); });
    }
    if (teklif && teklif.hasAttribute('data-vt-eski')) {
        /* Sunucu hatasından dönüş: seçim formun kendi girdilerinden (`old()`), adres parametreleri yok sayılır. */
        st.tur = $('[data-vt-tur-girdi]', teklif).value === 'paket' && $('[data-vt-paket-sec]', teklif) ? 'paket' : 'ozel';
        var ps = $('[data-vt-paket-sec]', teklif); if (ps) st.paket = ps.value;
        st.ekler = $$('[data-vt-ek]:checked', teklif).map(function (c) { return c.getAttribute('data-vt-ek'); });
        $$('[data-vt-alan-girdileri] input', teklif).forEach(function (g) { if ($('[data-vt-pane="' + g.value + '"]', kok)) st.liste.push(g.value); });
        st.sure = $('[data-vt-sure-sec]', teklif).value;
        setTimeout(function () { (document.getElementById('teklif') || teklif).scrollIntoView({ block: 'start' }); }, 0);
    } else {
        (q.get('sec') || '').split(',').forEach(function (k) { if (k && $('[data-vt-pane="' + k + '"]', kok)) st.liste.push(k); });
        if (q.get('paket') && $('[data-vt-paket-sec] option[value="' + q.get('paket') + '"]')) { st.tur = 'paket'; st.paket = q.get('paket'); var o = $('[data-vt-paket-sec] option[value="' + st.paket + '"]'); setSec(o.getAttribute('data-vt-set-kodu')); }
    }
    /* Teşekkür durumu: odak duruma gider (ekran okuyucu okur; sayfa `#teklif`e iner). Sayfa yüklendikten SONRA: adresin
       `#teklif` parçasına gidiş odağı belgeye geri alıyor (ölçüldü: erken verilen odak `focusout` ile düşüyordu). */
    var tesekkur = $('[data-vt-tesekkur]');
    if (tesekkur) { var odakla = function () { setTimeout(function () { tesekkur.focus({ preventScroll: true }); }, 0); }; if (document.readyState === 'complete') odakla(); else addEventListener('load', odakla); }
    mac();
    var slot = q.get('slot') && $('[data-vt-ray] [data-vt-alan="' + q.get('slot') + '"]', kok);
    if (slot) sekmeSec(slot.closest('[data-vt-ray]').getAttribute('data-vt-ray'), q.get('slot'));
    else { var ilk = acikPanel(); if (ilk) cihazSec(ilk, st.dev); }
    ciz();
})();
