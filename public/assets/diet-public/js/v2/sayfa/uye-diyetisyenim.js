/* Diyetisyenim (F3 uye-iliski, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-diyetisyenim.js.
   Taşınan: pencereleri açan düğmeler (randevu iptali ve saat değişikliği seçilen randevuyla dolar), tarih seçince saat listesinin
   o güne daralması, iptal ve indirme onay kutusu, takvime ekle (.ics, Türkiye saati), mesaj gönder, mesaj bildir, mesaj sekmesi
   açılınca okundu, değerlendirme penceresi.
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): DD.demo durumu (U.d, U.kaydet, randevu/sohbet/not/dosya tohumları), panolar
   JS ile çizilmez (sunucu basar), çoklu diyetisyen (kişi seçimi, geçmiş diyetisyenler; `coklu_diyetisyen` kapalı), belge kasası
   (Deploy-7d: mesaj eki geldi — ataç ortak `panel-a-sohbet-ek-canli.js`, gönderim çok parçalı form), plan PDF'i ve örnek dosya görüntüleme (dosyalar canlının indirme ucundan).
   Deploy-7 talep kuyruğu (`randevu_talep_kuyrugu`, K167 (c) karma): düğmede `data-hak="talep"` varsa iptal ve saat değişikliği
   pencereleri prototipin talep metinleriyle açılır (başlık, açıklama, kilit ve gönder düğmesi), `data-yine-de` reddedilen talepten
   sonra bugünkü geç iptaldir (hak yanar); öbür durumda pencere sunucunun bastığı metinlere döner. "Talebi geri al" düz form.
   8-uye-c U13: onay bekleyen randevu talebinin "Talebi geri al"ı (`data-geri-al`) `#dyGeriAl` onay penceresini açar (DELETE formu).
   Yazma uçları: `uye.sohbet.messages.store` / `.read` / `.report` (JSON), randevu ve dosya formları düz form gönderimi. */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const DD = window.DD || {};
  const $ = (s) => document.querySelector(s);
  const toast = (m, t) => { if (DD.toast) DD.toast(m, t); };
  const ac = (s) => { if (DD.ac) DD.ac(s); };
  const kapat = (o) => { if (DD.kapat) DD.kapat(o); };
  const json = (url, govde) => fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', 'X-Requested-With': 'XMLHttpRequest' },
    body: govde ? JSON.stringify(govde) : null,
  }).then((r) => r.json().catch(() => ({})).then((j) => {
    if (!r.ok) throw new Error((j.errors && Object.values(j.errors).flat()[0]) || j.message || UM('diyetisyenim_islem_tamamlanamadi_biraz_sonra_yeniden', 'İşlem tamamlanamadı. Biraz sonra yeniden dene.'));
    return j;
  }));
  const cokParca = (url, alanlar, dosya) => {
    const f = new FormData();
    Object.entries(alanlar).forEach(([k, v]) => f.append(k, v));
    f.append('dosya', dosya);
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-TOKEN': DD.csrf ? DD.csrf() : '', 'X-Requested-With': 'XMLHttpRequest' }, body: f })
      .then((r) => r.json().catch(() => ({})).then((j) => {
        if (!r.ok) throw new Error((j.errors && Object.values(j.errors).flat()[0]) || j.message || UM('diyetisyenim_islem_tamamlanamadi_biraz_sonra_yeniden', 'İşlem tamamlanamadı. Biraz sonra yeniden dene.'));
        return j;
      }));
  };
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));

  /* Saat listesi: tarih o günün, tür seçimi o kanalın açık seanslarına daraltır (JS'siz bütün seanslar listede) */
  document.querySelectorAll('[data-slot-gun]').forEach((tarih) => {
    const saat = document.getElementById(tarih.dataset.slotGun);
    if (!saat) return;
    const tur = document.querySelector('[data-slot-tur="' + saat.id + '"]');
    /* K-78 (7f-kopuk → 8-saha-a): tarayıcının tarih seçicisi tek tek günü kapatamıyor. Açık saati olmayan (kapalı / istisna) gün
       seçilirse prototipteki gibi (`uye-diyetisyenim.js` `saatBagla`: "Bu tarihte diyetisyenin müsait değil, başka bir gün seç")
       gün kapalı sayılır: tarih DEĞİŞTİRİLMEZ (önceki sürüm sessizce en yakın güne kaydırıyordu), alan geçersiz işaretlenir
       (gönderilemez), saat listesi boş kalır ve en yakın açık gün söylenir. Metin sunucudan (`data-kapali-gun`, beş dil). */
    const gunler = [...new Set([...saat.options].map((o) => o.dataset.gun).filter(Boolean))].sort();
    let not = null;
    const gunYaz = (g) => g.split('-').reverse().slice(0, 2).join('.');
    let kapali = false;
    /* 9-simb B-KIS-03 (sim 3. tur P2): not GÖRÜNEN kutunun altında ve hata biçiminde (`.alan-hata.goster`, kanonun alan hatası).
       flatpickr görünen kutuyu (`altInput`) gizli girdinin ARKASINA koyduğu için `tarih.after(not)` notu etiketle kutu arasına
       düşürüyordu; not artık alanın sonuna eklenir. Geçersizlik görünen kutuya da yansır (`aria-invalid`, `.hatali`,
       `aria-describedby`): tarih seçicisi açılışta öznitelikleri bir kez kopyalıyordu (`tarih-secici.js`). */
    const gorunen = () => (tarih._flatpickr && tarih._flatpickr.altInput) || tarih;
    const notId = (tarih.id || 'tarih') + 'KapaliNot';
    const isaretle = (gecersiz) => {
      [tarih, gorunen()].forEach((k) => {
        if (gecersiz) k.setAttribute('aria-invalid', 'true'); else k.removeAttribute('aria-invalid');
        const tanim = (k.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && x !== notId);
        if (gecersiz) tanim.push(notId);
        if (tanim.length) k.setAttribute('aria-describedby', tanim.join(' ')); else k.removeAttribute('aria-describedby');
      });
      gorunen().classList.toggle('hatali', gecersiz);
    };
    const gunAyarla = () => {
      kapali = !!(tarih.value && gunler.length && !gunler.includes(tarih.value));
      tarih.setCustomValidity('');
      isaretle(false);
      if (!kapali) { if (not) not.hidden = true; return; }
      const yakin = gunler.find((g) => g > tarih.value) || gunler[gunler.length - 1];
      const metin = (tarih.dataset.kapaliGun || UM('diyetisyenim_kapali_gun', 'Bu tarihte (:tarih) diyetisyeninin açık saati yok; başka bir gün seç. En yakın açık gün: :yakin.'))
        .replace(':tarih', gunYaz(tarih.value)).replace(':yakin', gunYaz(yakin));
      tarih.setCustomValidity(metin);
      if (!not) {
        not = document.createElement('p');
        not.className = 'alan-hata goster';
        not.id = notId;
        not.setAttribute('role', 'alert');
        not.dataset.kapaliGun = '';
        not.innerHTML = '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> <span></span>';
        (tarih.closest('.alan') || tarih.parentNode).appendChild(not);
      }
      not.hidden = false;
      const yazi = not.querySelector('span');
      if (yazi) yazi.textContent = metin; else not.textContent = metin;
      isaretle(true);
    };
    const daralt = () => {
      let ilk = null;
      [...saat.options].forEach((o) => {
        if (!o.value) return;
        const uygun = (!tarih.value || o.dataset.gun === tarih.value) && (!tur || !tur.value || !o.dataset.kanal || o.dataset.kanal === tur.value);
        o.hidden = !uygun; o.disabled = !uygun;
        if (uygun && !ilk) ilk = o;
      });
      const secili = saat.selectedOptions[0];
      if (ilk && (!secili || secili.disabled)) ilk.selected = true;
      // Kapalı gün: başka günün saati seçili kalıp gönderilmesin (zorunlu alan boş → gönderilmez).
      if (!ilk || kapali) saat.selectedIndex = -1;
    };
    tarih.addEventListener('change', () => { gunAyarla(); daralt(); });
    tarih.addEventListener('input', () => { gunAyarla(); daralt(); });
    if (tur) tur.addEventListener('change', daralt);
    gunAyarla();
    daralt();
  });

  /* Onay kutusu düğmeyi açar, kilit satırı gizlenir */
  const kapi = (kutu, dugme, kilit) => {
    const k = $(kutu), d = $(dugme), l = $(kilit);
    if (!k || !d) return () => {};
    const uygula = () => { d.disabled = !k.checked; if (l) l.hidden = k.checked; };
    k.addEventListener('change', uygula);
    return () => { k.checked = false; uygula(); };
  };
  const iptalSifirla = kapi('#dyIptalKutu', '#dyIptalOnay', '#dyIptalKilit');
  const indirSifirla = kapi('#dyDosyaIndirKutu', '#dyDosyaIndirOnay', '#dyDosyaIndirKilit');

  /* Pencere metinleri: talep kipinde prototipin metni, değilse sunucunun bastığı ilk metin (ilk açılışta saklanır) */
  const ilk = {};
  const yaz = (sec, metin) => { const el = $(sec); if (!el) return; if (!(sec in ilk)) ilk[sec] = el.textContent; el.textContent = metin == null ? ilk[sec] : metin; };
  const hakMetni = (h) => (h === 'geri' ? ' Randevuya 24 saatten fazla var; görüşme hakkın geri yüklenir.' : h === 'duser' ? ' Randevuya 24 saatten az kaldı; görüşme hakkın geri yüklenmez.' : '');

  /* Takvime ekle (SH-10-22): .ics dosyası; saat Türkiye saatiyle yazılır */
  const ics = (d) => {
    const iki = (n) => String(n).padStart(2, '0');
    const [g, s] = d.bas.split('T');
    const bas = new Date(d.bas + ':00'), son = new Date(bas.getTime() + (Number(d.sure) || 45) * 60000);
    const bit = son.getFullYear() + iki(son.getMonth() + 1) + iki(son.getDate()) + 'T' + iki(son.getHours()) + iki(son.getMinutes()) + '00';
    const simdi = new Date(), damga = simdi.getUTCFullYear() + iki(simdi.getUTCMonth() + 1) + iki(simdi.getUTCDate()) + 'T' + iki(simdi.getUTCHours()) + iki(simdi.getUTCMinutes()) + '00Z';
    const kac = (x) => String(x || '').replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', UM('diyetisyenim_prodid_dada_diet_hesabim_tr', 'PRODID:-//Dada Diet//Hesabim//TR'), 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + d.randevu + '@dadadiet.com', 'DTSTAMP:' + damga, 'DTSTART;TZID=Europe/Istanbul:' + g.replace(/-/g, '') + 'T' + s.replace(':', '') + '00', 'DTEND;TZID=Europe/Istanbul:' + bit, 'SUMMARY:' + kac(d.baslik), 'LOCATION:' + kac(d.yer), 'DESCRIPTION:' + kac(UM('diyetisyenim_randevunu_hesabim_diyetisyenim', 'Randevunu Hesabım › Diyetisyenim sayfasından yönetebilirsin.')), 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:' + kac(UM('diyetisyenim_gorusmen_30_dakika_sonra', 'Görüşmen 30 dakika sonra')), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  };

  let bildirUrl = null, bildirDugme = null;
  document.addEventListener('click', (e) => {
    const tk = e.target.closest('[data-takvim]');
    if (tk) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([ics(tk.dataset)], { type: 'text/calendar;charset=utf-8' }));
      a.download = 'dada-diet-gorusme-' + tk.dataset.bas.slice(0, 10) + '.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(UM('diyetisyenim_gorusmen_takvim_dosyasi_olarak_indirildi', 'Görüşmen takvim dosyası olarak indirildi; açınca takvimine eklenir.'));
      return;
    }
    /* 8-uye-c U13 "Talebi geri al" (prototip `data-randevu-geri`): onay penceresi tıklanan düğmenin adresi ve cümlesiyle dolar */
    const ga = e.target.closest('[data-geri-al]');
    if (ga && $('#dyGeriAl')) {
      $('#dyGeriAlForm').action = ga.dataset.geriAlUrl;
      $('#dyGeriAlMetin').textContent = ga.dataset.geriAlMetin;
      $('#dyGeriAlOnay').disabled = false;
      ac('#dyGeriAl');
      return;
    }
    const ip = e.target.closest('[data-iptal]');
    if (ip) {
      $('#dyIptalForm').action = ip.dataset.iptalUrl;
      const talep = ip.dataset.hak === 'talep' && !ip.dataset.yineDe, yineDe = !!ip.dataset.yineDe;
      if ($('#dyIptalYineDe')) $('#dyIptalYineDe').value = yineDe ? '1' : '';
      $('#dyIptalMetin').textContent = talep
        ? ip.dataset.ozet + ' görüşmen için iptal talebi gönderilecek. Diyetisyenin onayladığında randevu iptal olur ve seans hakkın geri yüklenir.'
        : yineDe
          ? ip.dataset.ozet + ' randevusu iptal edilecek. Diyetisyenin iptal talebini reddetti; görüşmeye 24 saatten az kaldığı için görüşme hakkın geri yüklenmez.'
          : ip.dataset.ozet + ' randevusu iptal edilecek.' + hakMetni(ip.dataset.hak) + ' Diyetisyenine iptal bildirimi gider.';
      yaz('#dyIptal-b', talep ? UM('diyetisyenim_randevu_iptal_talebi', 'Randevu İptal Talebi') : null);
      yaz('#dyIptalKilit span', talep ? UM('diyetisyenim_kutuyu_isaretlemeden_iptal_talebi', 'Kutuyu işaretlemeden iptal talebi gönderilemez.') : null);
      yaz('#dyIptalOnay', talep ? UM('diyetisyenim_iptal_talebi_gonder', 'İptal talebi gönder') : yineDe ? UM('diyetisyenim_yine_de_iptal_et', 'Yine de iptal et') : null);
      iptalSifirla();
      ac('#dyIptal');
      return;
    }
    const er = e.target.closest('[data-ertele]');
    if (er) {
      $('#dyErteleForm').action = er.dataset.erteleUrl;
      const talep = er.dataset.hak === 'talep';
      yaz('#dyErtele-b', talep ? UM('diyetisyenim_saat_degisikligi_talebi', 'Saat Değişikliği Talebi') : null);
      yaz('#dyErteleForm button[type="submit"]', talep ? UM('diyetisyenim_talebi_gonder', 'Talebi gönder') : null);
      $('#dyErteleMetin').textContent = 'Şu anki randevu: ' + er.dataset.ozet + '.' + (talep ? ' Randevun değişmez; talep diyetisyenin onaylayınca uygulanır.' : er.dataset.hak === 'duser' ? ' Randevuya 24 saatten az kaldı; saatini değiştirirsen bu görüşmenin hakkı düşer, yeni saat için bir hak daha ayrılır.' : ' Saat değişikliği görüşme hakkından düşmez.');
      ac('#dyErtele');
      return;
    }
    const di = e.target.closest('[data-dosya-indir]');
    if (di) {
      $('#dyDosyaIndirForm').action = di.dataset.dosyaIndir;
      $('#dyDosyaIndirAd').textContent = di.dataset.dosyaAd;
      indirSifirla();
      ac('#dyDosyaIndir');
      return;
    }
    const dg = e.target.closest('[data-degerlendir]');
    if (dg && $('#dyDegerlendir')) {
      $('#dyDegerlendirRandevu').value = dg.dataset.degerlendir;
      $('#dyDegerlendirOzet').textContent = dg.dataset.ozet;
      $('#dyDegerlendirOzet').hidden = !dg.dataset.ozet;
      ac('#dyDegerlendir');
      return;
    }
    const bl = e.target.closest('[data-mesaj-bildir]');
    if (bl) {
      bildirUrl = bl.dataset.bildirUrl; bildirDugme = bl;
      const p = bl.closest('.sohbet-balon') && bl.closest('.sohbet-balon').querySelector('p');
      $('#dyBildirAlinti').textContent = p ? p.innerText : '';
      $('#dyBildirForm').reset();
      ac('#dyBildir');
    }
  });

  /* Talebi geri al: çift tıklamada ikinci gönderim yok (sunucu da tekrarı etkisiz sayar) */
  const geriAlForm = $('#dyGeriAlForm');
  if (geriAlForm) geriAlForm.addEventListener('submit', () => setTimeout(() => { $('#dyGeriAlOnay').disabled = true; }, 0));

  /* İndirme formu GET ile dosyayı ister; pencere kapanır */
  const indirForm = $('#dyDosyaIndirForm');
  if (indirForm) indirForm.addEventListener('submit', () => setTimeout(() => kapat($('#dyDosyaIndir')), 300));

  /* Mesajı bildir (ES-HS-54): moderasyon kaydı; düğme "Bildirildi" rozetine döner */
  const bildirForm = $('#dyBildirForm');
  if (bildirForm) bildirForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const neden = $('#dyBildirGerekce').value;
    if (!neden) { toast(UM('diyetisyenim_bir_gerekce_sec', 'Bir gerekçe seç.'), 'hata'); return; }
    json(bildirUrl, { neden, aciklama: $('#dyBildirAciklama').value.trim() || null })
      .then(() => {
        kapat($('#dyBildir'));
        if (bildirDugme) bildirDugme.outerHTML = '<span class="rozet bekleme"><i class="fa-solid fa-flag" aria-hidden="true"></i> Bildirildi</span>';
        toast(UM('diyetisyenim_mesaj_moderasyon_ekibine_bildirildi', 'Mesaj moderasyon ekibine bildirildi.'));
      })
      .catch((h) => toast(h.message, 'hata'));
  });

  /* Mesaj gönder: Deploy-7d K178 — sıralı kuyruk ortak `js/v2/sohbet-kuyruk.js` (form `data-sohbet-kuyruk`); burada gönderim yok. */
  /* Akış en yeni mesajda açılır; pano gizliyken yükseklik 0 olduğundan sekme açılınca da kaydırılır */
  const akis = $('#dyAkis');
  const sonaKaydir = () => { if (akis) akis.scrollTop = akis.scrollHeight; };
  sonaKaydir();

  /* 7f-akis (önizleme bulgusu 5): seçili kişi çipinin alt satırı prototip `kisiSerit` gibi "N okunmamış" · son mesajın tarihi ·
     "Henüz mesaj yok". Gönderim sayfayı yenilemediğinden (sıralı kuyruk) çip gönderimden sonra bugünün tarihine, okundu işaretinden
     sonra son mesajın tarihine döner. */
  const kisiAlt = document.querySelector('.sohbet-kisi.secili [data-kisi-alt="aktif"]');
  const iki = (n) => String(n).padStart(2, '0');
  const bugun = () => { const d = new Date(); return iki(d.getDate()) + '.' + iki(d.getMonth() + 1) + '.' + d.getFullYear(); };
  document.addEventListener('sohbet:gonderildi', (e) => {
    if (!kisiAlt || !e.target.closest || !e.target.closest('#dyMesajForm')) return;
    kisiAlt.dataset.son = bugun();
    kisiAlt.textContent = kisiAlt.dataset.son;
  });
  /* Mesaj sekmesi açılınca son mesaj okundu işaretlenir (prototip `okundu()`), sekme sayacı söner */
  const kart = document.querySelector('.sohbet-kart[data-okundu-url]');
  let okundu = false;
  const okunduIsaretle = () => {
    if (okundu || !kart || !kart.dataset.okunduUrl) return;
    okundu = true;
    json(kart.dataset.okunduUrl).then(() => {
      const s = document.querySelector('[data-sayi="mesaj"]');
      if (s) { s.hidden = true; s.textContent = ''; }
      if (kisiAlt && kisiAlt.dataset.son) kisiAlt.textContent = kisiAlt.dataset.son;
    }).catch(() => { okundu = false; });
  };
  document.addEventListener('dd:sekme', (e) => { if (e.detail.id === 'dy-tab-mesaj') { requestAnimationFrame(sonaKaydir); okunduIsaretle(); } });
  const pano = document.getElementById('dy-pane-mesaj');
  if (pano && !pano.hidden) okunduIsaretle();

  /* P4 `coklu_diyetisyen`: Randevu Oluştur'daki diyetisyen seçimi o ilişkinin sayfasına gider (saatler diyetisyene özel). */
  document.addEventListener('change', (e) => {
    const sec = e.target.closest && e.target.closest('[data-iliski-sec]');
    const adres = sec && sec.selectedOptions[0] && sec.selectedOptions[0].dataset.adres;
    if (adres) window.location.assign(adres);
  });
})();
