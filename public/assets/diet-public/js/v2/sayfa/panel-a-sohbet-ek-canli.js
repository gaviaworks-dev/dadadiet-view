/* V2 panel sohbeti · ataç (d7 P-M2, Beyar K167 Q5). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-a-sohbet.js (`data-sohbet="ek"`,
   `ek-sil`, `ekCiz()`). Prototipte dosya tarayıcının IndexedDB kasasına yazılır; canlıda form dosyayı `mesajlar.gonder`e gönderir, sunucu dosyayı
   ilişkinin Dosyalar kutusuna yükler ve mesajı ona bağlar. Künyenin "bu tarayıcıda saklanır" cümlesi canlı karşılığıyla değişti.
   Mesajlar sayfası ve danışan kartının Mesajlar sekmesi aynı parçayı (`_sohbet/yaz`) kullanır; ikisinde de bu dosya yüklenir.
   Deploy-7d (A4 bulgu 2): üye Diyetisyenim sohbeti de aynı dosyayı kullanır (tek ortak bileşen); künye cümlesi `data-ek-metin`le. */
(function () {
  'use strict';
  // Deploy-7d (BULGU-06 f3): sınır girdinin `data-azami-kb`sinden (sunucu: uygulama sınırı ile PHP sınırının küçüğü, YuklemeHatasi::etkinKb);
  // ileti sunucuyla aynı: "Dosya çok büyük (en fazla N MB)."
  const SINIR_KB = 15 * 1024;
  const sinirKb = (g) => parseInt((g && g.dataset.azamiKb) || '', 10) || SINIR_KB;
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const boyut = (b) => (b >= 1024 * 1024 ? (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const parcalar = (f) => ({ girdi: f.querySelector('[data-sohbet-dosya]'), kunye: f.querySelector('[data-sohbet-kunye]'), yazi: f.querySelector('textarea') });
  function ciz(f) {
    const { girdi, kunye } = parcalar(f);
    if (!girdi || !kunye) return;
    const d = girdi.files && girdi.files[0];
    kunye.hidden = !d;
    kunye.innerHTML = d ? '<span class="rozet pasif"><i class="fa-solid fa-paperclip" aria-hidden="true"></i> ' + kac(d.name) + ' · ' + boyut(d.size) + '</span>'
      + '<button class="ikon-dugme" type="button" data-sohbet="ek-sil" aria-label="Eki kaldır"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>'
      + '<span>' + kac(kunye.dataset.ekMetin || 'Dosya danışanın Dosyalar bölümüne de kaydedilir, oradan indirilebilir.') + '</span>' : '';
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('form[data-sohbet-yaz] [data-sohbet="ek"], form[data-sohbet-yaz] [data-sohbet="ek-sil"]');
    if (!b) return;
    const f = b.closest('form'), { girdi, yazi } = parcalar(f);
    if (!girdi) return;
    if (b.dataset.sohbet === 'ek') { girdi.click(); return; }
    girdi.value = '';
    ciz(f);
    if (yazi) yazi.focus();
  });
  document.addEventListener('change', (e) => {
    const g = e.target;
    if (!g.matches || !g.matches('form[data-sohbet-yaz] [data-sohbet-dosya]')) return;
    const d = g.files && g.files[0];
    if (d && d.size > sinirKb(g) * 1024) {
      g.value = '';
      if (window.DD && DD.toast) DD.toast('Dosya çok büyük (en fazla ' + Math.floor(sinirKb(g) / 1024) + ' MB).', 'hata');
    }
    ciz(g.closest('form'));
  });
  /* Metinsiz gönderim: boş metin + ek yok → gönderme (prototip "Önce bir mesaj yaz.") */
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (!f.matches || !f.matches('form[data-sohbet-yaz]')) return;
    const { girdi, yazi } = parcalar(f);
    const foto = f.querySelector('[data-sohbet-gorsel-sec]');
    if (!girdi || (yazi && yazi.value.trim()) || (girdi.files && girdi.files.length) || (foto && foto.files && foto.files.length)) return;
    e.preventDefault();
    if (window.DD && DD.toast) DD.toast('Önce bir mesaj yaz.', 'uyari');
    if (yazi) yazi.focus();
  });
})();
