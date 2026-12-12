/* Besin detayı (canlı): porsiyon değiştirici ve "Favori besinlerime ekle". Donör: dadadiet-prototip @e22f726
   assets/js/sayfa/public-beslenme-besin.js. Değerler kaydın taban miktarından (`data-taban`, çoğunlukla 100 g) orantılanır; ham değer
   satırın `data-deger`inde sunucudan gelir (prototipte `DD_VERI` demo verisi). "Bugünkü öğünüme ekle" (Faz 2 parite): üyede Akıllı Tabak
   kayıt ucuna tek besinli tabak (`{ ogun, anahtar, kalemler: [{ tur: 'besin', slug, miktar: gram, birim: 'g' }] }`); misafirde misafir
   deposu (`tabak`, F3d aktarımı aynı uca) ve giriş daveti — prototipin akışı.
   Favori: mevcut kayıt ucu (`uye.kaydedilenler.degistir`, tür `besin`); misafirde 401 → giriş sayfası (niyet oturumda bekler). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const kart = $('besinPorsiyon');
  if (kart) {
    const taban = parseFloat(kart.dataset.taban) || 100;
    const birim = ($('porsiyonBaslik').textContent.trim().split(' ').pop()) || 'g';
    const gram = () => { const v = parseFloat($('porsiyonGram').value); return v > 0 ? Math.min(v, 2000) : taban; };
    const ciz = () => {
      const g = gram();
      $('porsiyonBaslik').textContent = DD.bicim.sayi(g) + ' ' + birim;
      kart.querySelectorAll('[data-porsiyon][data-deger]').forEach((td) => {
        td.textContent = DD.bicim.sayi((+td.dataset.deger * g) / taban, +td.dataset.basamak) + ' ' + td.dataset.birim;
      });
      $('porsiyonHizli').querySelectorAll('[data-gram]').forEach((c) => c.classList.toggle('aktif', +c.dataset.gram === g));
    };
    $('porsiyonGram').addEventListener('input', ciz);
    $('porsiyonHizli').addEventListener('click', (e) => { const c = e.target.closest('[data-gram]'); if (c) { $('porsiyonGram').value = c.dataset.gram; ciz(); } });

    const kutu = $('besinOgunKutu');
    if (kutu) {
      const OGUN_AD = {};
      $('besinOgun').querySelectorAll('option').forEach((o) => { OGUN_AD[o.value] = o.textContent; });
      const kac = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const anahtarUret = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));
      const durum = (ogun) => { const d = $('besinOgunDurum'); d.hidden = false; d.innerHTML = '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>' + kac(kart.dataset.ad) + ' ' + kac(OGUN_AD[ogun] || ogun) + ' öğününe eklendi · <a href="' + kac(kutu.dataset.gunluk) + '">Günlük takibimde gör</a></span>'; };
      /* Aynı seçim çift tıklamada iki kez yazılmasın: öğün ya da gram değişene kadar anahtar aynı (sunucu ilk kaydı döndürür) */
      let gonderilen = null, gonderiliyor = false;
      $('besinOgunEkle').addEventListener('click', () => {
        const ogun = $('besinOgun').value, g = gram();
        const imza = ogun + '|' + g;
        if (!gonderilen || gonderilen.imza !== imza) gonderilen = { imza, anahtar: anahtarUret() };
        const govde = { ogun, anahtar: gonderilen.anahtar, kalemler: [{ tur: 'besin', slug: kart.dataset.slug, miktar: g, birim: 'g' }] };
        if (!(DD.oturum && DD.oturum.acik())) {
          if (DD.misafir) DD.misafir.ekle('tabak', Object.assign({ gun: DD.bugun }, govde), 'besin-' + kart.dataset.slug + '-' + ogun);
          if (DD.davet) DD.davet.ac({ baslik: 'Bugünkü öğünüme ekle', metin: kart.dataset.ad + ' (' + DD.bicim.sayi(g) + ' ' + birim + ') bu tarayıcıda tutuluyor. Kaydolunca bugünkü ' + (OGUN_AD[ogun] || '') + ' öğününe eklenir ve takibe başlarsın.' });
          else location.href = kutu.dataset.giris;
          return;
        }
        if (gonderiliyor) return;
        gonderiliyor = true;
        const dugme = $('besinOgunEkle'); dugme.disabled = true;
        fetch(kutu.dataset.kayit, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf(), 'X-Requested-With': 'XMLHttpRequest' }, body: JSON.stringify(govde) })
          .then((r) => r.json().catch(() => ({})).then((j) => ({ ok: r.ok, kod: r.status, j })))
          .then(({ ok, kod, j }) => {
            if (!ok) {
              const ilk = j && j.errors ? Object.values(j.errors)[0] : null;
              DD.toast(kod === 419 ? 'Oturumun yenilendi, sayfayı yenileyip tekrar dene.' : (ilk && ilk[0]) || (kod === 403 && j && j.message) || 'Öğününe eklenemedi, tekrar dene.', 'hata');
              return;
            }
            durum(j.ogun || ogun);
            DD.toast(kart.dataset.ad + ' ' + (OGUN_AD[j.ogun || ogun] || '') + ' öğününe eklendi.');
          }, () => DD.toast('Bağlantı kurulamadı, tekrar dene.', 'hata'))
          .finally(() => { gonderiliyor = false; dugme.disabled = false; });
      });
    }
  }

  document.addEventListener('click', function (e) {
    const d = e.target.closest('[data-favori-besin]');
    if (!d || d.disabled) return;
    d.disabled = true;
    const govde = new URLSearchParams({ hedef_tur: 'besin', hedef_id: d.dataset.favoriBesin });
    fetch(d.dataset.uc, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': DD.csrf(), Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, body: govde })
      .then((r) => r.json().then((j) => ({ r, j })))
      .then(({ r, j }) => {
        if (r.status === 401) { location.href = j.giris || d.dataset.giris; return; }
        if (!r.ok || !j.ok) throw new Error('kayit');
        d.setAttribute('aria-pressed', String(j.kayitli));
        d.querySelector('span').textContent = j.kayitli ? d.dataset.etiketTamam : d.dataset.etiket;
        DD.toast(j.mesaj);
      })
      .catch(() => DD.toast('İşlem tamamlanamadı, yeniden dene.', 'hata'))
      .finally(() => { d.disabled = false; });
  });
})();
