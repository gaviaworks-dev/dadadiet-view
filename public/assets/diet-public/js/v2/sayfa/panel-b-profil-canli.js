/* V2 Profilim (F4a panel-ticari): prototipin `assets/js/sayfa/panel-b-profil.js` dosyasının canlı karşılığı.
   Donör: dadadiet-prototip @e22f726. Değerler sunucuda basılır, form bugünkü uca gönderilir (`diyetisyen.profil.update`). Burada:
   uzmanlık (en çok `data-en-fazla`, bekleyen/onaylı özel alanlar dahil — Görev 59/7) ve dil çipleri → gizli `uzmanliklar` / `diller` (virgüllü liste), eğitim satırları (ekle/sil) → gizli `egitim`
   (satır başına "Kurum · Program"), kısa tanıtım sayacı, görsel önizlemesi (dosya sunucuda küçültülür; kırpma penceresi yok),
   fotoğrafı / kapağı kaldır (`avatar_kaldir` / `kapak_kaldir`, ortak görsel düzenleme bileşeninin `gorsel:kaldir` olayı), Public Önizleme'nin yazdıkça güncellenmesi, kaydedilmemiş değişiklik notu ve `?sekme=` açılışı.
   Görev 59/4: eğitim satırı "Kurum adı · Bölüm / program" + belge dosyası; sertifika satırları (ekle/sil) → gizli `sertifikalar`
   ("Ad · Veren kurum"). Satırın dosyası `egitim_belge[i]` / `sertifika_belge[i]`, satırın metni gizli `*_etiket[i]` (yazdıkça güncellenir);
   satır anahtarı sayaçla tekil (silinen satırın anahtarı yeniden kullanılmaz). Dosya alanı yalnız `data-belge-yukleme="1"` iken basılır.
   Taşınmayan (demo): `PB.*`/`PBD.*` durumu, demo onay geçişi, data URL saklama. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m, t) => { if (window.DD && DD.toast) DD.toast(m, t); };
  function kur() {
    const form = $('#profilForm');
    if (!form) return;
    let kirli = false, gonderiliyor = false;
    const not = $('#profilNot');
    const durumYaz = (d) => { kirli = d; if (not) not.textContent = d ? 'Kaydedilmemiş değişiklik var' : 'Kaydedilmiş profil'; };
    /* Seçim sırası korunur (ilk seçilen kartta öne çıkar): sıra gizli alandaki kayıtla başlar, yeni seçilen sona eklenir */
    const sira = { '#uzmanlikCip': $('#fUzmanliklar').value.split(',').filter(Boolean), '#dilCip': $('#fDiller').value.split(',').filter(Boolean) };
    const secili = (kap) => sira[kap].slice();
    const uzKap = () => $('#uzmanlikCip') || { dataset: {} };
    const uzSinir = () => parseInt(uzKap().dataset.enFazla, 10) || 15;
    const uzOzel = () => parseInt(uzKap().dataset.ozel, 10) || 0;
    const resim = (u) => '<img src="' + esc(u) + '" alt="">';
    let foto = ($('#fotoOnizleme img') || {}).src || '', kapak = ($('#kapakOnizleme img') || {}).src || '';

    function cipYaz() {
      const uz = secili('#uzmanlikCip');
      $('#fUzmanliklar').value = uz.join(',');
      $('#fDiller').value = secili('#dilCip').join(',');
      const s = $('#uzmanlikSayac'); if (s) s.textContent = (uz.length + uzOzel()) + ' / ' + uzSinir();
    }
    /* Satır listeleri: eğitim (kurum · program) ve sertifika (ad · veren kurum); her satırın metni gizli listeye ve satırın `data-etiket`ine */
    const LISTE = {
      egitim: { kap: '#egitimListe', satir: '[data-egitim]', gizli: '#fEgitim', alanlar: ['kurum', 'program'] },
      sertifika: { kap: '#sertifikaListe', satir: '[data-sertifika]', gizli: '#fSertifikalar', alanlar: ['ad', 'kurum'] }
    };
    const belgeAcik = (($('#egitimListe') || {}).dataset || {}).belgeYukleme === '1';
    const sayac = { egitim: document.querySelectorAll('#egitimListe [data-egitim]').length, sertifika: document.querySelectorAll('#sertifikaListe [data-sertifika]').length };
    function listeYaz(tur) {
      const L = LISTE[tur], g = $(L.gizli);
      if (!g) return;
      g.value = [...document.querySelectorAll(L.kap + ' ' + L.satir)].map((r) => {
        const metin = L.alanlar.map((a) => r.querySelector('[data-alan-ad="' + a + '"]').value.trim()).filter(Boolean).join(' · ');
        const e = r.querySelector('[data-etiket]'); if (e) e.value = metin;
        return metin;
      }).filter(Boolean).join('\n');
    }
    const egitimYaz = () => { listeYaz('egitim'); listeYaz('sertifika'); };
    const dosyaAlani = (onek, i, etiket, ipucu) => belgeAcik ? '<div class="alan"><label class="alan-etiket" for="' + onek[0] + 'B' + i + '">' + etiket + ' <span class="istege-bagli">' + ipucu + '</span></label><input class="alan-girdi" id="' + onek[0] + 'B' + i + '" name="' + onek + '_belge[' + i + ']" type="file" accept=".pdf,.jpg,.jpeg,.png"><input type="hidden" name="' + onek + '_etiket[' + i + ']" value="" data-etiket></div>' : '';
    function egitimSatir(i) {
      return '<div class="yigin sik" data-egitim="' + i + '"><div class="alan-izgara c2"><div class="alan"><label class="alan-etiket" for="eK' + i + '">Kurum adı</label><input class="alan-girdi" id="eK' + i + '" type="text" value="" data-alan-ad="kurum" placeholder="Örn. Hacettepe Üniversitesi"></div>' +
        '<div class="alan"><label class="alan-etiket" for="eP' + i + '">Bölüm / program</label><div class="girdi-satir"><input class="alan-girdi" id="eP' + i + '" type="text" value="" data-alan-ad="program" placeholder="Örn. Beslenme ve Diyetetik (Lisans)"><button class="ikon-dugme yikici" type="button" data-profil="egitim-sil" data-i="' + i + '" aria-label="Eğitim satırını sil"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></div></div></div>' +
        dosyaAlani('egitim', i, 'Belge', 'diploma vb. · PDF, JPG ya da PNG, en çok 10 MB') + '</div>';
    }
    function sertifikaSatir(i) {
      return '<div class="yigin sik" data-sertifika="' + i + '"><div class="alan-izgara c2"><div class="alan"><label class="alan-etiket" for="sA' + i + '">Sertifika adı</label><input class="alan-girdi" id="sA' + i + '" type="text" value="" data-alan-ad="ad" placeholder="Örn. Sporcu Beslenmesi"></div>' +
        '<div class="alan"><label class="alan-etiket" for="sK' + i + '">Veren kurum</label><div class="girdi-satir"><input class="alan-girdi" id="sK' + i + '" type="text" value="" data-alan-ad="kurum" placeholder="Sertifikayı aldığın kurum"><button class="ikon-dugme yikici" type="button" data-profil="sertifika-sil" data-i="' + i + '" aria-label="Sertifika satırını sil"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></div></div></div>' +
        dosyaAlani('sertifika', i, 'Dosya', 'PDF, JPG ya da PNG, en çok 10 MB') + '</div>';
    }
    function kisaSayac() {
      const t = $('#fKisa'), s = $('#fKisaSayac');
      if (!t || !s) return;
      const azami = +t.getAttribute('maxlength') || 180;
      s.textContent = t.value.length + ' / ' + azami; s.classList.toggle('sinirda', t.value.length >= azami);
    }
    function gorselCiz() {
      const f = $('#fotoOnizleme'), k = $('#kapakOnizleme');
      if (foto) f.innerHTML = resim(foto); else f.textContent = f.dataset.basHarf || '';
      k.innerHTML = kapak ? resim(kapak) : '<i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i>&nbsp;Görsel seçmek için tıkla';
      /* Görsel düzenleme bileşeninin çarpısı yalnız görsel varken (`components/v2/gorsel-duzenle`) */
      const xa = $('[data-gorsel-kaldir="avatar"]'), xk = $('[data-gorsel-kaldir="kapak"]');
      if (xa) xa.hidden = !foto;
      if (xk) xk.hidden = !kapak;
    }
    /* Önizleme formun o anki değerinden çizilir: kaydedilmemiş değişiklik de görünür */
    function onizlemeCiz() {
      const o = $('#onizleme');
      if (!o) return;
      const yil = $('#fDeneyim').value || 0, sehir = $('#fSehir').value;
      const kipler = [$('#fOnline').checked ? 'Online' : '', $('#fYuz').checked ? 'Yüz yüze' : ''].filter(Boolean).join(' · ');
      o.innerHTML = '<div class="onizleme-kapak">' + (kapak ? resim(kapak) : '') + '</div><div class="onizleme-govde"><span class="gorsel-kare">' + (foto ? resim(foto) : esc($('#fotoOnizleme').dataset.basHarf)) + '</span>' +
        '<h3>' + esc(o.dataset.ad) + '</h3><p><b>' + esc(($('#fBaslik') && $('#fBaslik').value.trim()) || o.dataset.unvan) + '</b></p><p>' + esc($('#fKisa').value) + '</p>' +
        '<p>' + esc(yil) + ' yıl deneyim · ' + esc(sehir) + (kipler ? ' · ' + kipler : '') + '</p>' +
        '<div class="etiketler">' + secili('#uzmanlikCip').slice(0, 3).map((u) => '<span class="rozet olumlu">' + esc(u) + '</span>').join('') + '</div>' +
        (o.dataset.seans ? '<p>Seans ' + esc(o.dataset.seans) + ' başlayan fiyatlarla</p>' : '') + '</div>';
    }

    document.addEventListener('click', (e) => {
      const cip = e.target.closest('#uzmanlikCip .cip,#dilCip .cip');
      if (cip) {
        const kap = cip.closest('#uzmanlikCip') ? '#uzmanlikCip' : '#dilCip', acik = cip.getAttribute('aria-pressed') === 'true';
        if (!acik && kap === '#uzmanlikCip' && sira[kap].length + uzOzel() >= uzSinir()) { toast('En çok ' + uzSinir() + ' uzmanlık alanın olabilir.', 'uyari'); return; }
        cip.setAttribute('aria-pressed', acik ? 'false' : 'true'); cip.classList.toggle('aktif', !acik);
        if (acik) sira[kap] = sira[kap].filter((x) => x !== cip.dataset.deger); else sira[kap].push(cip.dataset.deger);
        cipYaz(); durumYaz(true); onizlemeCiz();
        return;
      }
      const d = e.target.closest('[data-profil]');
      if (!d) return;
      switch (d.dataset.profil) {
        case 'egitim-ekle':
        case 'sertifika-ekle': {
          const tur = d.dataset.profil === 'egitim-ekle' ? 'egitim' : 'sertifika', L = LISTE[tur], l = $(L.kap);
          if (l.querySelectorAll(L.satir).length >= 10) { toast(tur === 'egitim' ? 'En çok 10 eğitim satırı eklenebilir.' : 'En çok 10 sertifika satırı eklenebilir.', 'uyari'); return; }
          l.insertAdjacentHTML('beforeend', (tur === 'egitim' ? egitimSatir : sertifikaSatir)(sayac[tur]++));
          durumYaz(true);
          break;
        }
        case 'egitim-sil':
        case 'sertifika-sil': {
          const r = d.closest('[data-egitim],[data-sertifika]'); if (r) r.remove();
          egitimYaz(); durumYaz(true);
          break;
        }
        case 'kaydet': gonderiliyor = true; break;
      }
    });
    form.addEventListener('change', (e) => {
      const t = e.target;
      /* Satır belgesi: erken uyarı (10 MB, PDF/JPG/PNG); asıl denetim sunucuda */
      if (/_belge\[/.test(t.name || '') && t.files && t.files[0]) {
        const f = t.files[0];
        if (f.size > 10 * 1024 * 1024) { toast('Belge en çok 10 MB olabilir.', 'hata'); t.value = ''; return; }
        if (f.type && ['application/pdf', 'image/jpeg', 'image/png'].indexOf(f.type) === -1) { toast('Belge PDF, JPG ya da PNG olmalı.', 'hata'); t.value = ''; return; }
        egitimYaz(); durumYaz(true);
      }
      if (t.dataset.gorsel && t.files && t.files[0]) {
        const f = t.files[0];
        if (f.size > 5 * 1024 * 1024) { toast('Görsel en çok 5 MB olabilir.', 'hata'); t.value = ''; return; }
        const u = URL.createObjectURL(f);
        if (t.id === 'kapakDosya') { kapak = u; $('#kapakKaldir').disabled = true; } else { foto = u; $('#fotoKaldir').disabled = true; }
        gorselCiz(); durumYaz(true);
      }
      onizlemeCiz();
    });
    /* Görsel düzenleme bileşeninin onaylı çarpısı (`js/v2/gorsel-duzenle.js` → `gorsel:kaldir`): kaldırma kaydetle gider
       (`avatar_kaldir` / `kapak_kaldir`; dosya seçilirse yeniden kapanır) */
    form.addEventListener('gorsel:kaldir', (e) => {
      if (e.detail.tur === 'kapak') {
        kapak = ''; $('#kapakDosya').value = ''; $('#kapakKaldir').disabled = false;
        toast('Kapak görseli kaldırıldı, kaydedince hazır kapak görünecek.');
      } else {
        foto = ''; $('#fotoDosya').value = ''; $('#fotoKaldir').disabled = false;
        toast('Fotoğraf kaldırıldı, kaydedince baş harfler görünecek.');
      }
      gorselCiz(); onizlemeCiz(); durumYaz(true);
    });
    form.addEventListener('input', (e) => {
      if (e.target.closest('[data-egitim],[data-sertifika]')) egitimYaz();
      if (e.target.id === 'fKisa') kisaSayac();
      durumYaz(true); onizlemeCiz();
    });
    form.addEventListener('submit', () => { cipYaz(); egitimYaz(); gonderiliyor = true; });
    window.addEventListener('beforeunload', (e) => { if (kirli && !gonderiliyor) e.preventDefault(); });

    const sk = new URLSearchParams(location.search).get('sekme'), t = sk && document.getElementById('t-' + sk);
    if (t) t.click();
    kisaSayac();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
