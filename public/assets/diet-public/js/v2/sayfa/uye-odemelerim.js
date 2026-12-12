/* V2 Ödemelerim (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-gastro-odemelerim.js.
   Taşınan: fatura belgesi penceresi (#fdModal: künye, kalem tablosu, toplam, Yazdır = DD.yazdir, Belgeyi İndir = HTML dosyası), iade
   formunun istemci doğrulaması (tahsilat, neden, en az 20 karakter açıklama, 600 sayacı, seçilen tahsilatın tutarı).
   Canlı farkı: belge satırdan değil `data-belge-url` ucundan (`uye.payments.invoice`, JSON) okunur, geç gelen yanıt yeni açılışı ezmez;
   iade formu doğrulama geçince GERÇEKTEN gönderilir (`uye.payments.refund-request`). Sayfalama bağlarının `?sekme=<id>`si sekmeyi sunucuda
   açık basar; çapa yoksa adres çubuğuna o sekmenin çapası yazılır (eski `layouts/uye` betiğinin işi).
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): demo defter, demo kartlar ve kart ekleme, yenileme/kampanya kodu/dondurma-iptal
   demoları, Fatura Bilgilerim formu, istemci tarafı fatura süzgeci (canlıda sunucuda `?tur=`). */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  const $ = (id) => document.getElementById(id);
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let M = {};
  try { M = JSON.parse(($('odBelgeMetni') || {}).textContent || '{}'); } catch (e) { M = {}; }

  /* ?sekme=<id> (sayfalama): sekme sunucuda açık; çapası yoksa yazılır */
  const istenen = new URLSearchParams(location.search).get('sekme');
  if (istenen && !location.hash && document.getElementById('od-tab-' + istenen.split('.')[0])) history.replaceState(null, '', location.pathname + location.search + '#' + istenen.split('.')[0]);

  /* İade formu */
  (function () {
    const f = $('odIadeForm');
    if (!f) return;
    const tah = $('odIadeTahsilat'), neden = $('odIadeNeden'), ack = $('odIadeAciklama'), sayac = $('odIadeSayac'), tutar = $('odIadeTutar');
    const tutarIlk = tutar.querySelector('span').textContent;
    const hata = (id, ac) => {
      const h = $(id + 'Hata'), g = $(id);
      if (h) h.classList.toggle('goster', ac);
      if (g) { if (ac) g.setAttribute('aria-invalid', 'true'); else g.removeAttribute('aria-invalid'); }
      return !ac;
    };
    tah.addEventListener('change', () => {
      const o = tah.options[tah.selectedIndex], t = o ? o.getAttribute('data-tutar') : null;
      tutar.querySelector('span').textContent = t ? tutarIlk.replace(/\.$/, '') + ': ' + t : tutarIlk;
    });
    ack.addEventListener('input', () => { sayac.textContent = ack.value.length + ' / 600'; });
    f.addEventListener('submit', (e) => {
      let ok = true;
      ok = hata('odIadeTahsilat', !tah.value) && ok;
      ok = hata('odIadeNeden', !neden.value) && ok;
      ok = hata('odIadeAciklama', (ack.value || '').trim().length < 20) && ok;
      if (!ok) { e.preventDefault(); (f.querySelector('[aria-invalid="true"]') || f).focus(); }
    });
  })();

  /* Fatura belgesi penceresi */
  (function () {
    const modal = $('fdModal'), govde = $('fdGovde'), baslik = $('fdModal-b'), sonuc = $('fdSonuc'), yazdir = $('fdYazdir'), indir = $('fdIndir');
    if (!modal || !govde) return;
    let sira = 0, acik = null, acikUrl = null;
    const kilit = (k) => { yazdir.disabled = k; indir.disabled = k; };
    const sonucYaz = (m) => { if (!sonuc) return; sonuc.querySelector('span').textContent = m; sonuc.hidden = false; };
    const hap = (h, ad) => '<span class="durum-hapi ikonlu ' + kac(h.sinif) + '"><i class="fa-solid ' + kac(h.ikon) + '" aria-hidden="true"></i> ' + kac(ad) + '</span>';
    function ciz(b) {
      acik = b;
      kilit(false);
      baslik.textContent = b.no;
      const kunye = b.kunye.map((k) => '<div><dt>' + kac(k.etiket) + '</dt><dd>' + (k.hap ? hap(k.hap, k.deger) : kac(k.deger)) + (k.alt ? '<small>' + kac(k.alt) + '</small>' : '') + '</dd></div>').join('')
        + '<div><dt>Satıcı</dt><dd>' + kac(M.satici || UM('odemelerim_dada_diet', 'Dada Diet')) + (M.saticiNot ? '<small>' + kac(M.saticiNot) + '</small>' : '') + '</dd></div>'
        + '<div><dt>Alıcı</dt><dd>' + kac(b.alici.ad) + (b.alici.eposta ? '<small>' + kac(b.alici.eposta) + '</small>' : '') + '</dd></div>';
      const kalemler = b.kalemler.map((k) => '<tr><td>' + kac(k.ad) + '<small>' + kac(k.alt) + '</small></td><td>' + kac(k.adet) + '</td><td class="tutar">' + kac(k.birim) + '</td><td class="tutar">' + kac(b.toplam.kdv) + '</td><td class="tutar sag">' + kac(k.tutar) + '</td></tr>').join('');
      const ode = b.ode ? '<div class="ozet-satir"><span><i class="' + kac(b.ode.marka) + '" aria-hidden="true"></i> ' + kac(b.ode.baslik) + '</span><span>' + kac(b.ode.alt) + '</span></div>' : '';
      govde.innerHTML = '<p class="alan-yardim"><span>' + kac(b.konu) + '</span></p><dl class="kunye">' + kunye + '</dl>'
        + '<div class="tablo-kap gomulu"><table class="tablo panel"><thead><tr><th scope="col">Açıklama</th><th scope="col">Miktar</th><th scope="col">Birim fiyat</th><th scope="col">KDV</th><th scope="col" class="sag">Tutar</th></tr></thead><tbody>' + kalemler + '</tbody></table></div>'
        + '<div><div class="ozet-satir"><span>Ara toplam</span><span>' + kac(b.toplam.ara) + '</span></div><div class="ozet-satir"><span>KDV</span><span>' + kac(b.toplam.kdv) + '</span></div><div class="ozet-satir toplam"><span>Genel toplam</span><span>' + kac(b.toplam.genel) + '</span></div>' + ode + '</div>'
        + '<p class="alan-yardim"><span>' + kac(M.not || '') + '</span></p>';
      if (sonuc) sonuc.hidden = true;
    }
    function ac(d) {
      const s = ++sira;
      acik = null;
      acikUrl = d.getAttribute('data-belge-url');
      kilit(true);
      if (sonuc) sonuc.hidden = true;
      baslik.textContent = d.getAttribute('data-fatura');
      govde.innerHTML = '<p class="alan-yardim"><span>' + kac(M.okunuyor || '') + '</span></p>';
      DD.ac && DD.ac(modal);
      fetch(d.getAttribute('data-belge-url'), { headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then((b) => { if (s === sira) ciz(b); })
        .catch(() => { if (s !== sira) return; govde.innerHTML = ''; sonucYaz(M.ulasilamadi || ''); });
    }
    document.addEventListener('click', (e) => {
      const d = e.target.closest && e.target.closest('[data-belge-url]');
      if (d) { e.preventDefault(); ac(d); }
    });
    const dosyaAdi = (no) => {
      const g = new Date(), t = g.getFullYear() + '-' + String(g.getMonth() + 1).padStart(2, '0') + '-' + String(g.getDate()).padStart(2, '0');
      return 'dadadiet-' + String(no).toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100) + '-' + t;
    };
    yazdir.addEventListener('click', () => { if (!acik) { sonucYaz(M.hazirDegil || ''); return; } DD.yazdir ? DD.yazdir(govde, M.baslik || UM('odemelerim_fatura_belgesi', 'Fatura Belgesi'), acik.no) : window.print(); });
    indir.addEventListener('click', () => {
      if (!acik) { sonucYaz(M.hazirDegil || ''); return; }
      /* B-027 tutarlılık (lead 18:2x): "İndir" sunucunun ürettiği PDF'i indirir (mobil `hesabim/faturalar/{numara}` ile aynı belge,
         `FaturaPdf`); tarayıcıda HTML üretilmez. Dosya adı sunucunun `Content-Disposition`ından. */
      kilit(true);
      fetch(acikUrl + '/pdf', { headers: { Accept: 'application/pdf' }, credentials: 'same-origin' })
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          const m = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '');
          return r.blob().then((b) => ({ b, ad: m ? m[1] : dosyaAdi(acik.no) + '.pdf' }));
        })
        .then(({ b, ad }) => {
          const url = URL.createObjectURL(b);
          const a = document.createElement('a'); a.href = url; a.download = ad;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          sonucYaz(String(M.indirildi || '').replace(':ad', ad));
        })
        .catch(() => sonucYaz(M.indirilemedi || ''))
        .finally(() => kilit(false));
    });
  })();
})();
