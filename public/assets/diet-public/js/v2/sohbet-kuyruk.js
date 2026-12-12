/* Deploy-7d (K178, akis-dogrula BULGU-07): sohbet gönderimi SIRALI KUYRUK — üye Diyetisyenim sohbeti ve diyetisyen paneli (Mesajlar +
   danışan kartı) ortak. `form[data-sohbet-kuyruk]` her basışta o anki metni (ve ataç dosyasını) alır, kutuyu HEMEN temizler, kendi balonunu
   "Gönderiliyor…" ile akışa ekler; istekler sırayla gider (her balonun istemci anahtarı: sunucu aynı anahtarı ikinci kez yazmaz, yeniden
   denemede çift kayıt olmaz). Başarıda balon kalıcı (saat). 429: "Çok hızlı gönderiyorsun…"; 401/419: oturum iletisi.
   Ataçlı gönderim aynı kural; kuyruk boşalınca dosyalı gönderim olduysa sayfa yenilenir (kart sunucudan, yetkili indirme bağıyla).

   7f-kopuk K-40 — hiçbir ileti sessizce kaybolmaz:
   (a) Sayaç: 3.500 karakterden sonra "N / 4.000", sınır aşılınca kaç karakter fazla olduğu yazılır ve gönderim durur. Kutunun `maxlength`i
       kaldırılır (tarayıcı yapıştırılan metni SESSİZCE kesiyordu); sunucu da aynı iletiyle reddeder.
   (b) Kalıcı ret (sunucunun 4xx doğrulama yanıtı: reddedilen ek, uzun metin): balon "Gönderilmedi" olur, NEDEN balonda yazar (ek reddedildiyse
       hangi dosyanın neden reddedildiği; metin de gönderilmedi), kuyruktan çıkar ve SIRADAKİLER GÖNDERİLMEYE DEVAM EDER. Geçici hatada
       (bağlantı, 5xx, 429) sıra bekler, "Tekrar dene" sunulur.
   (c) Gönderilemeyen her ileti (kalıcı ya da geçici) sayfa yenilense de iz bırakır: tarayıcıda konuşma başına saklanır (`localStorage`,
       `sohbet-iz:<adres>`), açılışta akışın sonunda "Gönderilmedi" balonu olarak geri gelir; "Kutuya al" metni yazma kutusuna koyar,
       "Tekrar gönder" (yalnız metin, aynı istemci anahtarı: çift kayıt yok) yeniden sıraya alır, "Kaldır" izi siler. Dosyanın kendisi
       saklanamaz; adı ve nedeni kalır, dosya yeniden seçilir.
   (d) Sınırı aşan ek (ör. 25 MB) seçildiğinde ve gönderimde açık, kalıcı uyarı (künyede, `role=alert`): dosya eklenmez, metin kutuda kalır;
       uyarı kapatılmadan ya da başka dosya seçilmeden gönderilmez (metin eksiz gitmesin). */
(function () {
  'use strict';
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));
  const csrf = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
  const toast = (m, t) => { if (window.DD && DD.toast) DD.toast(m, t); };
  const saat = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); };
  const binlik = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const boyut = (b) => (b >= 1024 * 1024 ? (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const AZAMI = 4000;
  const SAYAC_ESIGI = 3500;
  const ILETI = {
    429: 'Çok hızlı gönderiyorsun, birkaç saniye sonra tekrar dene.',
    oturum: 'Oturumun sona erdi. Giriş sayfasına yönlendiriliyorsun; yazdığın mesaj kutuda seni bekleyecek.',
    geri: 'Gönderilemeyen mesajın kutuya geri kondu.',
    taslak: 'Yazdığın taslak kutuya geri kondu.',
    genel: 'Mesaj gönderilemedi. Bağlantını kontrol edip tekrar dene.',
  };
  const uzunIleti = (n) => 'Mesaj en fazla ' + binlik(AZAMI) + ' karakter olabilir; ' + binlik(n - AZAMI) + ' karakter fazla. Kısalt ya da iki mesaja böl.';
  const depo = (tur) => { try { return window[tur]; } catch (_) { return null; } };

  /* (a) Sayaç — sohbet formlarında ve "Yeni mesaj" çekmecesinde (`textarea[data-sohbet-sayac-kur]`). */
  function sayacKur(yazi) {
    if (!yazi || yazi.__sayac) return;
    yazi.__sayac = true;
    yazi.removeAttribute('maxlength');
    const s = document.createElement('p');
    s.className = 'alan-yardim sohbet-sayac';
    s.setAttribute('aria-live', 'polite');
    s.hidden = true;
    s.dataset.sohbetSayac = '';
    (yazi.closest('.sohbet-yaz-satir') || yazi).insertAdjacentElement('afterend', s);
    const ciz = () => {
      const n = yazi.value.trim().length;
      const asti = n > AZAMI;
      s.hidden = n < SAYAC_ESIGI;
      s.classList.toggle('hata', asti);
      s.setAttribute('role', asti ? 'alert' : 'status');
      s.innerHTML = '<span>' + binlik(n) + ' / ' + binlik(AZAMI) + '</span>' + (asti ? '<span> · ' + binlik(n - AZAMI) + ' karakter fazla; kısalt ya da iki mesaja böl.</span>' : '');
      yazi.setAttribute('aria-invalid', asti ? 'true' : 'false');
    };
    yazi.addEventListener('input', ciz);
    ciz();
    yazi.__sayacCiz = ciz;
    // Kuyruksuz formlar (ör. "Yeni mesaj" çekmecesi) da sınırı aşan metni göndermez.
    const f = yazi.form;
    if (f && !f.matches('[data-sohbet-kuyruk]')) {
      f.addEventListener('submit', (e) => { const n = yazi.value.trim().length; if (n > AZAMI) { e.preventDefault(); toast(uzunIleti(n), 'hata'); yazi.focus(); } });
    }
  }

  function kur(form) {
    if (form.__kuyruk) return;
    const yazi = form.querySelector('textarea');
    const ek = form.querySelector('[data-sohbet-dosya]');
    // Görev 58: sohbet fotoğrafı (`gorsel`; seçim ve künye `sayfa/sohbet-gorsel.js`).
    const foto = form.querySelector('[data-sohbet-gorsel-sec]');
    const kunye = form.querySelector('[data-sohbet-kunye]');
    const akis = (form.dataset.sohbetAkis ? document.querySelector(form.dataset.sohbetAkis) : null)
      || (form.closest('.sohbet-kart, #sohbetAlan, section, .kart') || document).querySelector('.sohbet-akis');
    const adres = form.dataset.gonderUrl || form.getAttribute('action');
    if (!yazi || !akis || !adres) return;
    const kuyruk = [];
    let calisiyor = false;
    let dosyaliGitti = false;
    form.__kuyruk = true;
    sayacKur(yazi);
    // BULGU-06c: oturum düşünce gönderilemeyen metinler sekme belleğinde tutulur; yeniden girişten sonra kutuya geri konur.
    const taslakAnahtari = 'sohbet-taslak:' + adres;
    const bellek = { al() { try { return depo('sessionStorage').getItem(taslakAnahtari); } catch (_) { return null; } },
      yaz(v) { try { depo('sessionStorage').setItem(taslakAnahtari, v); } catch (_) { /* özel kip */ } },
      sil() { try { depo('sessionStorage').removeItem(taslakAnahtari); } catch (_) { /* özel kip */ } } };
    /* 9-simb B-KIS-01 (sim 3. tur P2): yazılan ama gönderilmeyen metin de konuşma başına sekme belleğinde durur (her `input`ta);
       yenileme ve geri/ileri taslağı silmez. Gönderimde ya da kutu boşalınca silinir. Oturum düşünce saklanan metin (yukarıda) önce gelir. */
    const yazilanAnahtari = 'sohbet-yazilan:' + adres;
    const yazilan = { al() { try { return depo('sessionStorage').getItem(yazilanAnahtari); } catch (_) { return null; } },
      yaz(v) { try { if (v.trim()) depo('sessionStorage').setItem(yazilanAnahtari, v); else depo('sessionStorage').removeItem(yazilanAnahtari); } catch (_) { /* özel kip */ } } };
    const taslak = bellek.al();
    const yarim = yazilan.al();
    if (taslak) { yazi.value = taslak; bellek.sil(); toast(ILETI.geri); yazi.__sayacCiz(); }
    else if (yarim && !yazi.value.trim()) { yazi.value = yarim; toast(ILETI.taslak); yazi.__sayacCiz(); }
    yazilan.yaz(yazi.value);
    yazi.addEventListener('input', () => yazilan.yaz(yazi.value));

    /* (c) Gönderilemeyenlerin izi: konuşma başına, yenilemede kaybolmaz. */
    const izAnahtari = 'sohbet-iz:' + adres;
    const iz = {
      oku() { try { return JSON.parse(depo('localStorage').getItem(izAnahtari) || '[]') || []; } catch (_) { return []; } },
      yaz(liste) { try { if (liste.length) depo('localStorage').setItem(izAnahtari, JSON.stringify(liste)); else depo('localStorage').removeItem(izAnahtari); } catch (_) { /* özel kip */ } },
      ekle(k, neden) {
        const liste = iz.oku().filter((x) => x.anahtar !== k.anahtar);
        liste.push({ anahtar: k.anahtar, metin: k.metin || '', dosyaAdi: k.dosya ? k.dosya.name : (k.dosyaAdi || null), neden: neden || '', an: Date.now() });
        iz.yaz(liste.slice(-20));
      },
      sil(anahtar) { iz.yaz(iz.oku().filter((x) => x.anahtar !== anahtar)); },
    };

    const azamiKb = () => (ek ? parseInt(ek.dataset.azamiKb || '0', 10) : 0);
    const buyukIleti = (dosya) => {
      const kb = azamiKb();
      const sinir = kb > 0 ? 'en fazla ' + Math.floor(kb / 1024) + ' MB' : 'sınırın altında';
      return dosya ? '“' + dosya.name + '” ' + boyut(dosya.size) + '; ek ' + sinir + ' olabilir. Daha küçük bir dosya seç ya da eki kaldır.' : 'Dosya çok büyük (' + sinir + ').';
    };

    /* (d) Sınırı aşan ek: kalıcı uyarı künyede; kapatılana ya da başka dosya seçilene kadar gönderim durur. */
    function ekUyarisi(dosya) {
      form.dataset.ekReddi = '1';
      if (!kunye) { toast(buyukIleti(dosya), 'hata'); return; }
      kunye.hidden = false;
      kunye.innerHTML = '<span class="rozet durdu" role="alert"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ' + kac(buyukIleti(dosya)) + '</span>'
        + '<button class="ikon-dugme" type="button" data-ek-uyari-kapat aria-label="Uyarıyı kapat"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>';
    }
    const ekUyarisiKapat = () => { delete form.dataset.ekReddi; if (kunye && kunye.querySelector('[data-ek-uyari-kapat]')) { kunye.innerHTML = ''; kunye.hidden = true; } };
    if (ek) {
      // Ataç betiği (panel-a-sohbet-ek-canli.js) sınırı aşan dosyayı temizleyip künyeyi yeniden çizer; uyarı ondan SONRA dosya adı ve
      // boyutuyla künyeye yazılır (sonraki tik).
      ek.addEventListener('change', () => {
        const d = ek.files && ek.files[0];
        const kb = azamiKb();
        if (d && kb > 0 && d.size > kb * 1024) {
          const bilgi = { name: d.name, size: d.size };
          setTimeout(() => ekUyarisi(bilgi), 0);
        } else if (d) {
          delete form.dataset.ekReddi;
        }
      }, true);
    }
    form.addEventListener('click', (e) => { if (e.target.closest('[data-ek-uyari-kapat]')) { ekUyarisiKapat(); yazi.focus({ preventScroll: true }); } });

    function balon(k) {
      const b = document.createElement('div');
      b.className = 'sohbet-balon uye';
      b.dataset.kuyruk = k.anahtar;
      const ad = k.dosya ? k.dosya.name : k.dosyaAdi;
      let fotoAdres = '';
      if (k.gorsel) { try { fotoAdres = URL.createObjectURL(k.gorsel); } catch (_) { fotoAdres = ''; } }
      b.innerHTML = (k.metin ? '<p>' + kac(k.metin).replace(/\r?\n/g, '<br>') + '</p>' : '')
        + (ad ? '<span class="sohbet-ek"><i class="fa-solid fa-paperclip" aria-hidden="true"></i><b>' + kac(ad) + '</b></span>' : '')
        + (k.gorsel ? '<span class="sohbet-ek gorsel">' + (fotoAdres ? '<img class="sohbet-ek-resim" src="' + kac(fotoAdres) + '" alt="">' : '<i class="fa-solid fa-camera" aria-hidden="true"></i>') + '<small>' + kac(k.gorsel.name) + '</small></span>' : '')
        + '<span class="sohbet-kunye" data-kuyruk-durum>Gönderiliyor…</span>';
      const bos = akis.querySelector('.bos-durum');
      if (bos) bos.remove();
      akis.appendChild(b);
      akis.scrollTop = akis.scrollHeight;
      return b;
    }

    function durum(k, html) { const d = k.balon.querySelector('[data-kuyruk-durum]'); if (d) d.innerHTML = html; }

    /* Gönderilmedi balonu: neden + eylemler. "Tekrar gönder" yalnız metinli (dosyasız, sınır içinde) iletide. */
    function reddedildi(k, neden) {
      k.balon.classList.add('gonderilemedi');
      k.balon.dataset.iz = k.anahtar;
      delete k.balon.dataset.kuyruk;
      const tekrar = !k.dosya && !k.dosyaAdi && !k.gorsel && k.metin && k.metin.trim().length <= AZAMI;
      durum(k, '<span role="alert"><b>Gönderilmedi</b> · ' + kac(neden) + '</span>'
        + (tekrar ? ' <button class="bag-dugme" type="button" data-iz-eylem="tekrar">Tekrar gönder</button>' : '')
        + (k.metin ? ' <button class="bag-dugme" type="button" data-iz-eylem="kutu">Kutuya al</button>' : '')
        + ' <button class="bag-dugme" type="button" data-iz-eylem="kaldir">Kaldır</button>');
    }

    async function gonder(k) {
      const veri = new FormData();
      veri.append('istemci_uuid', k.anahtar);
      if (k.metin) veri.append('govde', k.metin);
      if (k.dosya) veri.append('dosya', k.dosya);
      if (k.gorsel) veri.append('gorsel', k.gorsel);
      form.querySelectorAll('input[type="hidden"][name]').forEach((g) => { if (g.name !== 'istemci_uuid' && !veri.has(g.name)) veri.append(g.name, g.value); });
      const yanit = await fetch(adres, { method: 'POST', credentials: 'same-origin', body: veri,
        headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' } });
      if (yanit.ok) return null;
      // Gövde JSON değilse (ön sunucu sayfası) ya da başına PHP uyarısı eklenmişse ilk `{`ten okunur; okunamazsa boş.
      const metin = await yanit.text().catch(() => '');
      let j = {};
      try { j = JSON.parse(metin.slice(Math.max(0, metin.indexOf('{')))); } catch (_) { j = {}; }
      if (yanit.status === 429) return { neden: ILETI[429], gecici: true };
      if (yanit.status === 401 || yanit.status === 419) return { oturum: true };
      const ekli = k.dosya || k.gorsel;
      const adli = (m) => (ekli ? '“' + ekli.name + '” reddedildi: ' + m + (k.metin ? ' Metin de gönderilmedi.' : '') : m);
      // 413: istek PHP/sunucu sınırını aştı (gövde JSON olmayabilir — ön sunucu ya da PHP uyarısı); ileti girdinin etkin sınırıyla.
      if (yanit.status === 413) return { neden: adli(j.message || buyukIleti(null)) };
      // BULGU-06 f3: dosya hatası önce (dosyası reddedilen istekte "önce bir mesaj yaz" gövde hatası yanıltıcıdır).
      if (j.errors && j.errors.dosya && j.errors.dosya[0]) return { neden: adli(j.errors.dosya[0]) };
      if (j.errors && j.errors.gorsel && j.errors.gorsel[0]) return { neden: adli(j.errors.gorsel[0]) };
      if (yanit.status >= 400 && yanit.status < 500) return { neden: adli((j.errors && Object.values(j.errors).flat()[0]) || j.message || ILETI.genel) };
      return { neden: ILETI.genel, gecici: true };
    }

    async function isle() {
      if (calisiyor) return;
      calisiyor = true;
      while (kuyruk.length) {
        const k = kuyruk[0];
        durum(k, 'Gönderiliyor…');
        let hata;
        try { hata = await gonder(k); } catch (_) { hata = { neden: ILETI.genel, gecici: true }; }
        if (hata && hata.oturum) {
          // Oturum yok (401) ya da CSRF süresi doldu (419): metinler saklanır, sayfa yenilenir → oturum yoksa giriş ekranı açılır
          // (`auth` ara katmanı bu sayfayı `url.intended` yapar; girişten sonra aynı sohbete dönülür).
          bellek.yaz(kuyruk.map((x) => x.metin).filter(Boolean).join('\n\n'));
          kuyruk.forEach((x) => iz.sil(x.anahtar));
          durum(k, 'Gönderilemedi');
          toast(ILETI.oturum, 'uyari');
          calisiyor = false;
          setTimeout(() => { const h = form.dataset.sohbetDonus; if (h) location.hash = h; location.reload(); }, 1500);
          return;
        }
        if (hata && hata.gecici) {
          // Geçici hata: sıra korunur (sonrakiler bekler), hepsi iz olarak saklanır — yenilense de kaybolmaz.
          k.balon.classList.add('gonderilemedi');
          durum(k, 'Gönderilemedi · <button class="bag-dugme" type="button" data-kuyruk-tekrar>Tekrar dene</button>');
          kuyruk.forEach((x, i) => { iz.ekle(x, i === 0 ? hata.neden : 'Sırada bekliyordu; gönderilmedi.'); if (i > 0) durum(x, 'Sırada…'); });
          toast(hata.neden, 'hata');
          calisiyor = false;
          return;
        }
        kuyruk.shift();
        if (hata) {
          // Kalıcı ret: neden balonda, iz saklanır; sıra DEVAM eder.
          iz.ekle(k, hata.neden);
          reddedildi(k, hata.neden);
          toast(hata.neden, 'hata');
          continue;
        }
        iz.sil(k.anahtar);
        k.balon.classList.remove('gonderilemedi');
        delete k.balon.dataset.kuyruk;
        durum(k, kac(saat()));
        // Görev 58: fotoğraf da sunucudan (imzalı adresli kart) çizilsin diye kuyruk bitince sayfa yenilenir.
        if (k.dosya || k.gorsel) dosyaliGitti = true;
        // 7f-akis (önizleme bulgusu 5): sayfa başka yüzeyleri (üye Mesajlarım kişi çipi) güncellesin.
        form.dispatchEvent(new CustomEvent('sohbet:gonderildi', { bubbles: true, detail: { anahtar: k.anahtar } }));
      }
      calisiyor = false;
      if (dosyaliGitti) { const h = form.dataset.sohbetDonus; if (h) location.hash = h; location.reload(); }
    }

    function sirala(k) {
      kuyruk.push(k);
      if (kuyruk.length > 1 && !calisiyor) durum(k, 'Sırada…');
      isle();
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const metin = yazi.value.trim();
      const dosya = ek && ek.files && ek.files[0] ? ek.files[0] : null;
      const gorsel = foto && foto.files && foto.files[0] ? foto.files[0] : null;
      if (form.dataset.ekReddi === '1') { toast('Ek eklenemedi; uyarıyı kapat ya da başka bir dosya seç. Metnin kutuda duruyor.', 'uyari'); return; }
      if (!metin && !dosya && !gorsel) { toast('Önce bir mesaj yaz.', 'uyari'); yazi.focus({ preventScroll: true }); return; }
      if (metin.length > AZAMI) { toast(uzunIleti(metin.length), 'hata'); yazi.__sayacCiz(); yazi.focus({ preventScroll: true }); return; }
      // BULGU-06 f3: sınırı aşan dosya hiç gönderilmez (sunucu da aynı iletiyle reddeder); metin ve dosya kutuda kalır.
      const kb = azamiKb();
      if (dosya && kb > 0 && dosya.size > kb * 1024) { ekUyarisi(dosya); return; }
      const k = { anahtar: uuid(), metin, dosya, gorsel };
      yazi.value = '';
      yazilan.yaz('');
      yazi.__sayacCiz();
      if (ek) { ek.value = ''; ek.dispatchEvent(new Event('change', { bubbles: true })); }
      if (foto) { foto.value = ''; foto.dispatchEvent(new Event('change', { bubbles: true })); }
      k.balon = balon(k);
      sirala(k);
      // BULGU-10b: odak sayfayı kaydırmaz (390'da düğme alt kenara yakınken her gönderimde sayfa 2–12 px oynuyordu); kaydırma yalnız akışta.
      yazi.focus({ preventScroll: true });
    }, true);

    akis.addEventListener('click', (e) => {
      if (e.target.closest('[data-kuyruk-tekrar]')) { isle(); return; }
      const d = e.target.closest('[data-iz-eylem]');
      if (!d) return;
      const b = d.closest('.sohbet-balon');
      const anahtar = b && b.dataset.iz;
      if (!anahtar) return;
      const kayit = iz.oku().find((x) => x.anahtar === anahtar) || { anahtar, metin: ((b.querySelector('p') || {}).innerText || '') };
      if (d.dataset.izEylem === 'kutu') {
        yazi.value = yazi.value.trim() ? yazi.value.replace(/\s+$/, '') + '\n\n' + kayit.metin : kayit.metin;
        yazi.__sayacCiz();
        yazilan.yaz(yazi.value);
        iz.sil(anahtar); b.remove(); yazi.focus({ preventScroll: true });
      } else if (d.dataset.izEylem === 'kaldir') {
        iz.sil(anahtar); b.remove();
      } else if (d.dataset.izEylem === 'tekrar') {
        b.classList.remove('gonderilemedi');
        delete b.dataset.iz;
        b.dataset.kuyruk = anahtar;
        sirala({ anahtar, metin: kayit.metin, dosya: null, balon: b });
      }
    });

    // Açılış: önceki gönderilemeyenler (yenileme, sekme kapanışı) akışın sonunda "Gönderilmedi" olarak geri gelir.
    iz.oku().forEach((x) => {
      const k = { anahtar: x.anahtar, metin: x.metin, dosya: null, dosyaAdi: x.dosyaAdi };
      k.balon = balon(k);
      reddedildi(k, (x.neden || 'Gönderilmedi.') + (x.dosyaAdi ? ' Dosyayı yeniden seç.' : ''));
    });
  }

  const hepsi = () => {
    document.querySelectorAll('form[data-sohbet-kuyruk]').forEach(kur);
    document.querySelectorAll('textarea[data-sohbet-sayac-kur]').forEach(sayacKur);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hepsi); else hepsi();
})();
