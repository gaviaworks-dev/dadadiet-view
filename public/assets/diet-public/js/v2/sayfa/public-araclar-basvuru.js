/* Diyetisyen Ol: doğrulama, tamamlanma, gönderim.
   Kaynak: dadadiet-prototip assets/js/sayfa/public-araclar-basvuru.js @e22f726. Canlı uyarlaması (F2 kurumsal):
   · Taslak (`DD.demo` taslakYaz/taslakOku) ve gönderim sonrası demo durumu (`durumGoster`, `#yeniBasvuru`) çıkarıldı: form sunucuya
     gider (`public.diyetisyen-ol.store`), durum kartını sunucu basar.
   · Alanlar kimlikle bulunur (donörün id'leri), adlar `DiyetisyenBasvuruIstegi`nin. Uzmanlık çipleri `specialties[]` gizli
     girdilerine, görüşme seçenekleri `meets_online` / `meets_in_person` gizli girdilerine yazılır; "Klinik / ofis adı" yok.
   · İstemci denetimi eksik varsa gönderimi durdurur (donörle aynı ileti), yoksa form normal gönderilir. Kural sunucuda. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const form = $('basvuruForm');
  if (!form) return;
  const ZORUNLU = ['ad', 'soyad', 'eposta', 'telefon', 'sehir', 'diploma', 'universite', 'mezuniyet', 'unvan', 'deneyim', 'bio'];
  const uzmanKap = $('uzmanlik'), enFazla = +(uzmanKap.dataset.enFazla || 5);
  const uzmanlar = () => [...uzmanKap.querySelectorAll('[aria-pressed="true"]')].map((b) => b.dataset.deger);
  const gorusme = () => [...$('gorusme').querySelectorAll('[aria-pressed="true"]')].map((b) => b.dataset.deger);
  const dosyaVar = (id) => !$(id + 'Liste').hidden;
  const epostaMi = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const gecerli = (id) => {
    const g = $(id); if (!g) return true;
    const v = g.value.trim();
    if (!v) return false;
    if (id === 'eposta') return epostaMi(v);
    if (g.type === 'number') return +v >= +g.min && +v <= +g.max;
    return true;
  };
  const BOLUM = {
    kisisel: () => ['ad', 'soyad', 'eposta', 'telefon', 'sehir'].every(gecerli),
    mesleki: () => ['diploma', 'universite', 'mezuniyet', 'unvan', 'deneyim'].every(gecerli) && uzmanlar().length > 0,
    belgeler: () => dosyaVar('diplomaDosya') && dosyaVar('foto'),
    profil: () => gecerli('bio') && gorusme().length > 0 && $('riza1').checked && $('riza2').checked,
  };

  function tamamlanma() {
    const parca = ZORUNLU.filter(gecerli).length + (uzmanlar().length ? 1 : 0) + (dosyaVar('diplomaDosya') ? 1 : 0) + (dosyaVar('foto') ? 1 : 0) + (gorusme().length ? 1 : 0) + ($('riza1').checked ? 1 : 0) + ($('riza2').checked ? 1 : 0);
    const oran = Math.round((parca / (ZORUNLU.length + 6)) * 100);
    $('tamamCubuk').style.setProperty('--oran', oran);
    $('tamamCubuk').parentElement.setAttribute('aria-valuenow', oran);
    $('tamamMetin').textContent = '%' + oran + ' tamamlandı';
    Object.keys(BOLUM).forEach((k) => { const a = document.querySelector('[data-bag="' + k + '"]'); if (a) a.classList.toggle('tamam', BOLUM[k]()); });
  }
  /* Seçimler gönderilebilir gizli girdilere */
  function degerleriYaz() {
    const kap = $('uzmanlikDegerleri');
    kap.textContent = '';
    uzmanlar().forEach((u) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'specialties[]'; i.value = u; kap.appendChild(i); });
    const g = gorusme();
    // 7f-kopuk K-48: gizli girdinin DEĞERİ seçimi taşır (1 seçili, 0 seçili değil); eskiden ikisi de hep `1` taşıyıp yalnız `disabled`
    // ile ayrılıyordu, değeri okuyan araç (ve devre dışı bırakmayı kaçıran yol) iki türü de seçili sanıyordu.
    form.querySelectorAll('[data-gorusme-deger]').forEach((i) => { i.disabled = false; i.value = g.includes(i.dataset.gorusmeDeger) ? '1' : '0'; });
  }
  function sayaclar() {
    $('uzmanSayac').textContent = uzmanlar().length + ' / ' + enFazla;
    $('bioSayac').textContent = $('bio').value.length + ' / 600';
    $('klinikAlani').hidden = !gorusme().includes('yuz') && !$('klinikAdres').value.trim();
  }

  form.addEventListener('input', () => { sayaclar(); tamamlanma(); });
  form.addEventListener('change', () => { tamamlanma(); });
  $('gorusme').addEventListener('dd:secim', () => { degerleriYaz(); sayaclar(); tamamlanma(); });
  uzmanKap.addEventListener('click', (e) => {
    const b = e.target.closest('.cip'); if (!b) return;
    const secili = b.getAttribute('aria-pressed') === 'true';
    if (!secili && uzmanlar().length >= enFazla) { if (window.DD && DD.toast) DD.toast('En fazla ' + enFazla + ' uzmanlık alanı seçebilirsin.', 'uyari'); return; }
    b.setAttribute('aria-pressed', String(!secili));
    degerleriYaz(); sayaclar(); tamamlanma();
  });
  form.querySelectorAll('input[type=file]').forEach((g) => g.addEventListener('change', () => {
    const l = $(g.id + 'Liste');
    l.hidden = !g.files.length;
    l.querySelector('span').textContent = [...g.files].map((f) => f.name).join(', ');
    tamamlanma();
  }));
  form.addEventListener('click', (e) => {
    const s = e.target.closest('[data-dosya-sil]'); if (!s) return;
    const g = $(s.dataset.dosyaSil); g.value = ''; $(g.id + 'Liste').hidden = true; tamamlanma();
  });

  form.addEventListener('submit', (e) => {
    degerleriYaz();
    const eksik = [];
    const isaretle = (id, hata, ad) => { const h = $(id + 'Hata'), g = $(id); if (h) h.classList.toggle('goster', hata); if (g && g.classList.contains('alan-girdi')) g.classList.toggle('hatali', hata); if (hata) eksik.push(ad); };
    ZORUNLU.forEach((id) => isaretle(id, !gecerli(id), $(id).dataset.baslik || ((document.querySelector('label[for="' + id + '"]') || {}).firstChild || {}).textContent?.trim() || id));
    isaretle('uzmanlik', !uzmanlar().length, 'Uzmanlık alanı');
    isaretle('diplomaDosya', !dosyaVar('diplomaDosya'), 'Diploma belgesi');
    isaretle('foto', !dosyaVar('foto'), 'Profil Fotoğrafı');
    isaretle('gorusme', !gorusme().length, 'Görüşme türü');
    isaretle('riza', !($('riza1').checked && $('riza2').checked), 'Onaylar');
    const ozet = $('hataOzet');
    ozet.classList.toggle('goster', eksik.length > 0);
    if (eksik.length) {
      e.preventDefault();
      ozet.querySelector('span').textContent = 'Eksik alanlar: ' + eksik.join(', ') + '.';
      ozet.focus(); ozet.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const d = form.querySelector('button[type=submit]'); if (d) d.disabled = true;
  });

  sayaclar(); tamamlanma();
  /* Sunucu hatasıyla dönüşte özet görünür: oraya odaklan */
  if ($('hataOzet').classList.contains('goster')) { $('hataOzet').focus(); $('hataOzet').scrollIntoView({ block: 'center' }); }
})();
