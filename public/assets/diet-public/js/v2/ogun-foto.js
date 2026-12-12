/* Öğün fotoğrafı (web): dosya seç ya da sürükle-bırak, önizle, değiştir, sil. Web'de canlı kamera yok.
   V2 (Görev 52, Akıllı Tabak "Fotoğraf" kipi): donör dadadiet-prototip assets/js/ogun-foto.js (`DD.ogunFoto.gomulu`). Akış, adımlar,
   işaretleme ve metinler birebir (her sapma yerinde "Canlı:" notuyla):
   - Canlı: "Telefonla ekle" (QR) taşınmadı. Prototipte telefon fotoğrafının yerine ÖRNEK GÖRSEL (`ornek-telefon.webp`) ekliyordu; canlıda
     gösterilen ve gönderilen tek görsel kullanıcının seçtiği dosyadır (mobil "salata → Fırında mantı" dersi; AkilliTabakFotoTest kilitli).
     Telefonda "Dosya yükle" kamerayı ya da galeriyi açar.
   - Canlı: tohum örnek fotoğrafı yok; depo üye demo durumu yerine bu tarayıcı (`localStorage` `dd-ogun-foto`, "tarih|öğün" anahtarı,
     yalnız bugün). Fotoğraf sunucuya yazılmaz.
   - Canlı: "Kaydet" önce seçenekteki `kaydet(taslak)`ı çağırır (Promise<bool>; Akıllı Tabak'ta tanıma); true dönerse fotoğraf yazılır.
     Taslak kullanıcının dosyasını da taşır (`taslak.dosya`), çağıran tanımaya onu gönderir. `ek(f)`: önizlemenin altına sonuç.
   - Modal kipi (Günlük Takibim, A5): prototipte olduğu gibi `[data-foto-ac]` düğmesi pencereyi açar; satıra işleme (`satir`) prototipte
     betiğin çizdiği HTML'deydi, canlıda satırlar sunucuda basılır: `satirlariIsle()` ikon kutusunu küçük görsele, kamera düğmesini
     "Fotoğrafı gör"e çevirir (atlanan öğünde düğme hiç basılmaz).
   - Metinler sayfanın sözlüğünden: Akıllı Tabak `DDM.T` (v2_tabak_js), üye sayfası `DDU.T` (v2_uye_js), yoksa kabuk `DD.T`. */
(function () {
  'use strict';
  const DD = window.DD;
  const T = (s, d) => {
    let t = window.DDM && window.DDM.T ? window.DDM.T(s) : window.DDU && window.DDU.T ? window.DDU.T(s) : DD.T ? DD.T(s) : s;
    if (d) Object.keys(d).sort((a, b) => b.length - a.length).forEach((k) => { t = t.split(':' + k).join(d[k]); });
    return t;
  };
  const kac = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const EN_BUYUK = 480, DOSYA_SINIRI = 10 * 1024 * 1024, ANAHTAR = 'dd-ogun-foto';
  const b = () => DD.bugun;
  const fotolar = () => { try { const v = JSON.parse(localStorage.getItem(ANAHTAR)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const anahtar = (ogun) => b() + '|' + ogun;
  const al = (ogun) => fotolar()[anahtar(ogun)] || null;
  const i = (ikon) => '<i class="fa-solid ' + ikon + '" aria-hidden="true"></i>';
  const dugme = (sinif, ek, metin) => '<button class="dugme ' + sinif + '" type="button" ' + ek + '>' + metin + '</button>';

  const METIN = { kaynakNotu: {}, kayitMesaj: T('Fotoğrafın eklendi.'), sonra: null };

  /* Dosya canvas'tan geçer: boyut küçülür, şeffaf zemin beyaza döner, bozuk dosya burada yakalanır.
     Canlı: `enBuyuk` ve çıktı türü seçilebilir (tanımaya giden kopya 1568 px JPEG Blob; önizleme/depo 480 px dataURL). */
  const kucult = (d, enBuyuk = EN_BUYUK, blob = false) => new Promise((tamam, hata) => {
    const url = URL.createObjectURL(d), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) { hata(); return; }
      const o = Math.min(1, enBuyuk / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * o));
      c.height = Math.max(1, Math.round(h * o));
      const x = c.getContext('2d');
      x.fillStyle = 'white';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      if (blob) c.toBlob((s) => (s ? tamam(s) : hata()), 'image/jpeg', 0.88); else tamam(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); hata(); };
    img.src = url;
  });

  /* Yazılamayan fotoğraf geri alınır, eski kayıt korunur. Canlı: yalnız bugünün kayıtları tutulur */
  function yaz(ogun, f) {
    const l = {}, a = anahtar(ogun);
    Object.entries(fotolar()).forEach(([k, v]) => { if (k.startsWith(b() + '|')) l[k] = v; });
    if (f) l[a] = { src: f.src, kaynak: f.kaynak }; else delete l[a];
    try { localStorage.setItem(ANAHTAR, JSON.stringify(l)); return true; } catch (e) { /* kota ya da gizli pencere */ }
    DD.toast(T('Tarayıcı depolaması dolu. Eski bir fotoğrafı silip yeniden dene.'), 'hata');
    return false;
  }

  /* Akışın tamamı: kok modal ya da sayfadaki bir alan, govde ve ayak onun içindeki çizim yerleri */
  function bilesen(kok, govde, ayak, dosyaId, secenek) {
    const m = { ...METIN, ...secenek }, modalMi = kok.classList.contains('modal-ortu');
    let secili = null; /* açık öğün: { ogun, ad } */
    let taslak = null; /* seçilmiş, henüz kaydedilmemiş fotoğraf */
    let degisiyor = false; /* kayıtlı fotoğrafın yerine yenisi seçiliyor */
    let mesgul = false; /* Canlı: "Kaydet" tanıma beklerken */
    let gomuluHazir = false; /* gömülü alan ilk çizimde odak çalmaz */
    const acik = () => (modalMi ? !kok.hidden : gomuluHazir && !kok.hidden);

    function ciz() {
      const kayitli = al(secili.ogun), f = taslak || (degisiyor ? null : kayitli);
      const baslik = kok.querySelector('#ogunFotoBaslik');
      if (baslik) baslik.textContent = T(':ad fotoğrafı', { ad: secili.ad });
      if (!f) {
        govde.innerHTML = '<div class="yigin sik"><label class="birak-alani" for="' + dosyaId + '"><input class="dosya-sec yalniz-okuyucu" id="' + dosyaId + '" type="file" accept="image/*"><span class="birak-ikon">' + i('fa-cloud-arrow-up') + '</span><b>' + kac(T('Fotoğrafı buraya sürükle ya da seç')) + '</b><span>' + kac(T('JPG, PNG veya WebP, en çok 10 MB. Fotoğrafın yalnız bu tarayıcıda durur.')) + '</span><span class="eylem-satiri"><span class="dugme hayalet kucuk">' + i('fa-upload') + ' ' + kac(T('Dosya yükle')) + '</span></span></label></div>';
        ayak.innerHTML = kayitli ? dugme('hayalet', 'data-foto-geri', kac(T('Vazgeç'))) : modalMi ? dugme('hayalet', 'data-kapat', kac(T('Vazgeç'))) : '';
      } else {
        const not = m.kaynakNotu[f.kaynak];
        const son = taslak ? dugme('birincil', 'data-foto-kaydet' + (mesgul ? ' disabled aria-busy="true"' : ''), mesgul ? i('fa-spinner fa-spin') + ' ' + kac(T('Tabağın inceleniyor…')) : kac(T('Kaydet')))
          : modalMi ? dugme('birincil', 'data-kapat', kac(T('Tamam'))) : m.sonra ? dugme('birincil', 'data-foto-sonra', i(m.sonra.ikon) + ' ' + kac(m.sonra.metin)) : '';
        govde.innerHTML = '<img class="foto-onizleme" data-foto-onizleme src="' + kac(f.src) + '" alt="' + kac(T(':ad fotoğrafı', { ad: secili.ad })) + '">' + (not ? '<p class="alan-yardim">' + i(not[0]) + ' <span>' + kac(not[1]) + '</span></p>' : '') + (!taslak && m.ek ? m.ek(f) : '');
        ayak.innerHTML = mesgul ? son : dugme('hayalet tehlike', 'data-foto-sil', i('fa-trash') + ' ' + kac(T('Sil'))) + dugme('hayalet', 'data-foto-degistir', kac(T('Değiştir'))) + son;
      }
      if (acik() && !mesgul) (govde.querySelector('input,button') || ayak.querySelector('.dugme:last-child') || kok).focus();
    }

    const haberVer = () => document.dispatchEvent(new CustomEvent('dd:ogun-foto', { detail: { ogun: secili.ogun } }));

    function bitir(mesaj, tip) {
      const ogun = secili.ogun;
      taslak = null; degisiyor = false;
      if (modalMi) DD.kapat(kok); else ciz();
      haberVer();
      const d = document.querySelector('[data-foto-ac="' + ogun + '"]');
      if (modalMi && d) d.focus();
      DD.toast(typeof mesaj === 'function' ? mesaj() : mesaj, tip);
    }

    function dosyaAl(d) {
      if (!d || mesgul) return;
      if (!d.type.startsWith('image/')) { DD.toast(T('Bu dosya bir görsel değil.'), 'hata'); return; }
      if (d.size > DOSYA_SINIRI) { DD.toast(T('Fotoğraf 10 MB’tan büyük olamaz.'), 'hata'); return; }
      kucult(d).then((src) => {
        /* Canlı: önizleme kullanıcının dosyasından; dosyanın kendisi tanımaya gider */
        taslak = { src, kaynak: 'yukleme', dosya: d };
        ciz();
      }, () => DD.toast(T('Bu fotoğraf açılamadı. JPG ya da PNG dene.'), 'hata'));
    }

    kok.addEventListener('change', (e) => {
      if (e.target.id !== dosyaId) return;
      const d = e.target.files && e.target.files[0];
      e.target.value = '';
      dosyaAl(d);
    });

    /* Sürükle-bırak: alan üstündeyken belirginleşir; alan dışına bırakılan dosya sayfayı terk ettirmez.
       Gömülü alanda bütün sayfa dinlenir, dosya olmayan sürüklemeye (metin, bağlantı) karışılmaz */
    const alan = () => govde.querySelector('.birak-alani');
    const alanda = (e) => { const a = alan(); return !!a && a.contains(e.target); };
    const surukle = modalMi ? kok : document;
    const ilgisiz = (e) => !modalMi && ![...e.dataTransfer.types].includes('Files');
    surukle.addEventListener('dragover', (e) => {
      if (ilgisiz(e)) return;
      e.preventDefault();
      const ic = alanda(e);
      e.dataTransfer.dropEffect = ic ? 'copy' : 'none';
      if (alan()) alan().classList.toggle('uzerinde', ic);
    });
    surukle.addEventListener('dragleave', (e) => { const a = alan(); if (a && !a.contains(e.relatedTarget)) a.classList.remove('uzerinde'); });
    surukle.addEventListener('drop', (e) => {
      if (ilgisiz(e)) return;
      e.preventDefault();
      const ic = alanda(e);
      if (alan()) alan().classList.remove('uzerinde');
      if (ic) dosyaAl(e.dataTransfer.files[0]);
    });

    document.addEventListener('click', (e) => {
      if (!kok.contains(e.target) || mesgul) return;
      if (e.target.closest('[data-foto-geri]')) { degisiyor = false; ciz(); return; }
      if (e.target.closest('[data-foto-degistir]')) { taslak = null; degisiyor = true; ciz(); return; }
      if (e.target.closest('[data-foto-kaydet]')) {
        /* Canlı: önce çağıranın işi (tanıma); başarılıysa fotoğraf bu tarayıcıda tabağa bağlanır */
        mesgul = true; ciz();
        Promise.resolve(m.kaydet ? m.kaydet(taslak) : true).then((ok) => ok, () => false).then((ok) => {
          mesgul = false;
          if (ok && yaz(secili.ogun, taslak)) bitir(m.kayitMesaj); else ciz();
        });
        return;
      }
      if (e.target.closest('[data-foto-sonra]')) { m.sonra.tikla(); return; }
      if (e.target.closest('[data-foto-sil]')) {
        if (taslak) { taslak = null; degisiyor = false; ciz(); return; }
        yaz(secili.ogun, null);
        if (m.silindi) m.silindi();
        bitir(T('Fotoğraf silindi.'), 'uyari');
      }
    });

    return {
      ac(o) { secili = o; taslak = null; degisiyor = false; mesgul = false; ciz(); gomuluHazir = !modalMi; },
      ciz: () => ciz(),
    };
  }

  /* Sunucunun bastığı öğün satırına fotoğrafı işler (prototipin `satir`ı): ikon yerine küçük görsel, kamera düğmesi "Fotoğrafı gör" */
  function satirlariIsle() {
    document.querySelectorAll('[data-foto-ac]:not(.ks-foto)').forEach((d) => {
      const f = al(d.dataset.fotoAc), satir = d.closest('.kalem-satiri');
      const etiket = f ? T('Fotoğrafı gör') : T('Fotoğraf ekle');
      d.setAttribute('aria-label', etiket); d.dataset.ipucu = etiket;
      d.innerHTML = i(f ? 'fa-image' : 'fa-camera');
      if (!satir) return;
      const ikon = satir.querySelector('.ks-ikon'), eski = satir.querySelector('.ks-foto');
      if (eski) eski.remove();
      if (ikon) ikon.hidden = Boolean(f);
      if (f) (ikon || satir.firstChild).insertAdjacentHTML('beforebegin', '<button class="ks-foto" type="button" data-foto-ac="' + kac(d.dataset.fotoAc) + '" data-foto-ad="' + kac(d.dataset.fotoAd) + '" aria-label="' + kac(T(':ad fotoğrafını aç', { ad: d.dataset.fotoAd })) + '"><img src="' + kac(f.src) + '" alt=""></button>');
    });
  }

  /* Üye sayfası (Günlük Takibim): akış modalda açılır */
  if (document.querySelector('[data-foto-ac]')) {
    document.body.insertAdjacentHTML('beforeend', '<div class="modal-ortu" id="ogunFotoModal" hidden><div class="modal-kutu" role="dialog" aria-modal="true" aria-labelledby="ogunFotoBaslik"><div class="modal-bas"><h2 id="ogunFotoBaslik">' + kac(T('Öğün Fotoğrafı')) + '</h2><button class="kapat-dugme" type="button" data-kapat aria-label="' + kac(T('Kapat')) + '">' + i('fa-xmark') + '</button></div><div class="modal-govde" data-foto-govde></div><div class="modal-ayak-cubuk" data-foto-ayak></div></div></div>');
    const modal = document.getElementById('ogunFotoModal');
    const akis = bilesen(modal, modal.querySelector('[data-foto-govde]'), modal.querySelector('[data-foto-ayak]'), 'ogunFotoDosya', {});
    document.addEventListener('click', (e) => {
      const ac = e.target.closest('[data-foto-ac]');
      if (!ac) return;
      akis.ac({ ogun: ac.dataset.fotoAc, ad: ac.dataset.fotoAd });
      DD.ac(modal);
    });
    document.addEventListener('dd:ogun-foto', satirlariIsle);
    satirlariIsle();
  }

  DD.ogunFoto = {
    al,
    kucult,
    /* Aynı akışı sayfadaki alana gömer. el içinde [data-foto-govde] ve [data-foto-ayak] bulunur; secenek METIN alanlarını ezer, ogun ve ad zorunlu */
    gomulu(el, secenek) {
      const b_ = bilesen(el, el.querySelector('[data-foto-govde]'), el.querySelector('[data-foto-ayak]'), el.id + 'Dosya', secenek);
      b_.ac({ ogun: secenek.ogun, ad: secenek.ad });
      return b_;
    },
  };
})();
