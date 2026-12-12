/* ═══════════════════════════════════════════════════════════════════════
   eklendi: diyetisyen paneli üst çubuğu (B21-13 D) — zil ve panel araması. Gastro'da panel zili kapalı
   (cc17491424); sayaç ilkesi DadaGastro@52fb0d7bfc:app/Kabuk/ZilSayaci.php (ölçüt tek yerde, sunucuda).
   ═══════════════════════════════════════════════════════════════════════

   ZİL. Açılır listeyi kabuk betiği (`panel/panel.js`, `[aria-expanded][aria-controls]`) açar; bu betik yalnız okundu
   işaretini yapar. `[data-zil-okundu]` taşıyan bağ (zildeki kalem, Bildirimler listesindeki "Git") tıklanınca satır
   POST ile okundu işaretlenir, sonra bağa gidilir; sunucunun döndürdüğü okunmamış sayısı beneği ve düğmenin adını
   günceller (sıfırda benek `hidden`, K-D1). Betik çalışmazsa bağ doğrudan gider, satır okunmamış kalır — yanlış sayı
   gösterilmez. "Tümünü okundu işaretle" gizli forma bağlı düğmedir, betiksiz çalışır.

   ARAMA. Üst arama kutusu (`.panel-arama-girdi`) yazıldıkça `diyetisyen.arama` ucunu çağırır (betik etiketinin
   `data-arama-ucu`su) ve sonuç yüzeyine (`#ustAramaAcilir`) donörün sonuç kalemini basar:
   `a.acilir-kalem > i + metin + span.yan`. Kapsamı sunucu belirler (yalnız kendi aktif danışanları, randevuları,
   konuşmaları, planları). Metinler yüzeydeki `[data-arama-durum]`un niteliklerinden (dil dosyası sunucuda). */
(function () {
  'use strict';

  var betik = document.currentScript;
  var csrf = document.querySelector('meta[name="csrf-token"]');

  function postJson(url) {
    var govde = new FormData();
    if (csrf) govde.append('_token', csrf.content);
    return fetch(url, {
      method: 'POST', body: govde, credentials: 'same-origin', keepalive: true,
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
    }).then(function (r) { return r.ok ? r.json() : null; });
  }

  /* ── ZİL ──────────────────────────────────────────────────────────── */
  function sayaciYaz(n) {
    var kap = document.querySelector('[data-zil]');
    if (!kap || typeof n !== 'number') return;
    var dugme = kap.querySelector('.panel-ust-dugme');
    var benek = kap.querySelector('.benek');
    if (benek) benek.hidden = n === 0;
    if (dugme) {
      dugme.setAttribute('aria-label', n === 0
        ? kap.getAttribute('data-zil-etiket-sifir')
        : kap.getAttribute('data-zil-etiket').replace(':n', String(n)));
    }
    var tumu = kap.querySelector('[data-zil-tumu]');
    if (tumu) tumu.hidden = n === 0;
  }

  document.addEventListener('click', function (e) {
    var bag = e.target.closest && e.target.closest('a[data-zil-okundu]');
    if (!bag || e.button !== 0) return;
    var url = bag.getAttribute('data-zil-okundu');
    bag.removeAttribute('data-zil-okundu');
    var yeniSekme = e.metaKey || e.ctrlKey || e.shiftKey || bag.target === '_blank';
    var istek = postJson(url).then(function (v) { if (v) sayaciYaz(v.okunmamis); }).catch(function () {});
    if (yeniSekme) return;
    e.preventDefault();
    var git = function () { window.location.href = bag.href; };
    /* İşaret yetişmezse de gidilir: gezinti okundu isteğine rehin kalmaz. */
    Promise.race([istek, new Promise(function (r) { setTimeout(r, 1500); })]).then(git, git);
  });

  /* ── ARAMA ────────────────────────────────────────────────────────── */
  var uc = betik && betik.getAttribute('data-arama-ucu');
  var girdi = document.querySelector('.panel-ust .panel-arama-girdi');
  var yuzey = document.getElementById('ustAramaAcilir');
  var durum = yuzey && yuzey.querySelector('[data-arama-durum]');
  if (!uc || !girdi || !yuzey || !durum) return;

  var zamanlayici = null;
  var son = '';

  function durumYaz(anahtar) {
    durum.textContent = durum.getAttribute('data-' + anahtar) || '';
    durum.hidden = false;
  }

  function temizle() {
    yuzey.querySelectorAll('[data-arama-sonuc]').forEach(function (k) { k.remove(); });
  }

  function ac() {
    if (girdi.getAttribute('aria-expanded') !== 'true') girdi.click();
  }

  function bas(sonuclar) {
    temizle();
    if (!sonuclar.length) { durumYaz('bos'); return; }
    durum.hidden = true;
    sonuclar.forEach(function (s) {
      var a = document.createElement('a');
      a.className = 'acilir-kalem';
      a.href = s.baglanti;
      a.setAttribute('role', 'option');
      a.setAttribute('data-arama-sonuc', '');
      var i = document.createElement('i');
      i.className = 'fa-solid ' + s.ikon;
      var yan = document.createElement('span');
      yan.className = 'yan';
      yan.textContent = s.yan;
      a.appendChild(i);
      a.appendChild(document.createTextNode(s.baslik));
      a.appendChild(yan);
      yuzey.appendChild(a);
    });
  }

  function ara() {
    var q = girdi.value.trim();
    son = q;
    if (q.length < 2) { temizle(); durumYaz('kisa'); return; }
    fetch(uc + '?q=' + encodeURIComponent(q), {
      credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (v) { if (v && v.q === son) bas(v.sonuclar || []); })
      .catch(function () { if (q === son) { temizle(); durumYaz('hata'); } });
  }

  girdi.addEventListener('input', function () {
    ac();
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(ara, 200);
  });

  girdi.addEventListener('keydown', function (e) {
    var ilk = yuzey.querySelector('[data-arama-sonuc]');
    if (e.key === 'Enter' && ilk) { e.preventDefault(); window.location.href = ilk.href; }
    else if (e.key === 'ArrowDown' && ilk) { e.preventDefault(); ac(); ilk.focus(); }
  });

  yuzey.addEventListener('keydown', function (e) {
    var kalem = e.target.closest && e.target.closest('[data-arama-sonuc]');
    if (!kalem || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    var hepsi = Array.prototype.slice.call(yuzey.querySelectorAll('[data-arama-sonuc]'));
    var i = hepsi.indexOf(kalem) + (e.key === 'ArrowDown' ? 1 : -1);
    if (i < 0) girdi.focus(); else if (hepsi[i]) hepsi[i].focus();
  });
})();
