/* Görev 58 · uzman sohbetinde FOTOĞRAF (v2 panel `_sohbet/yaz` + üye Mesajlarım). İki iş:
   (1) Kamera düğmesi (`[data-sohbet="gorsel"]`) gizli `input[data-sohbet-gorsel-sec]`i açar; seçilen fotoğraf künyede küçük resim + ad + boyut
       + kaldır olarak görünür. Ataç dosyasıyla aynı iletide gidemez: biri seçilince öbürü temizlenir. Sınırı (`data-azami-kb`, 10 MB) aşan
       fotoğraf seçilmez, ileti sunucuyla aynı. Gönderimi ortak sıralı kuyruk (`sohbet-kuyruk.js`) yapar (`gorsel` alanı).
   (2) Akıştaki fotoğraf kartı (`a[data-sohbet-gorsel]`) tıklanınca ekranda büyür (`<dialog>`; Esc / dışına tıkla / Kapat); JS yoksa bağ
       tam boyu yeni sekmede açar. Adresler sunucunun izleyene imzalı 30 dk adresleri. */
(function () {
  'use strict';
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const boyut = (b) => (b >= 1024 * 1024 ? (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const toast = (m, t) => { if (window.DD && DD.toast) DD.toast(m, t); };
  const parcalar = (f) => ({ girdi: f.querySelector('[data-sohbet-gorsel-sec]'), ek: f.querySelector('[data-sohbet-dosya]'), kunye: f.querySelector('[data-sohbet-kunye]') });
  const onizlemeler = new WeakMap();

  function ciz(f) {
    const { girdi, kunye } = parcalar(f);
    if (!girdi || !kunye) return;
    const eski = onizlemeler.get(girdi);
    if (eski) { URL.revokeObjectURL(eski); onizlemeler.delete(girdi); }
    const d = girdi.files && girdi.files[0];
    if (!d) { if (kunye.querySelector('[data-gorsel-kunye]')) { kunye.innerHTML = ''; kunye.hidden = true; } return; }
    let adres = '';
    try { adres = URL.createObjectURL(d); onizlemeler.set(girdi, adres); } catch (_) { adres = ''; }
    kunye.hidden = false;
    kunye.innerHTML = '<span class="rozet pasif" data-gorsel-kunye>' + (adres ? '<img src="' + kac(adres) + '" alt="" style="width:28px;height:28px;object-fit:cover;border-radius:4px;vertical-align:middle"> ' : '<i class="fa-solid fa-camera" aria-hidden="true"></i> ')
      + kac(d.name) + ' · ' + boyut(d.size) + '</span>'
      + '<button class="ikon-dugme" type="button" data-sohbet="gorsel-sil" aria-label="Fotoğrafı kaldır"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>'
      + '<span>Fotoğraf yalnız bu sohbette görünür; konum ve diğer üst bilgiler silinir.</span>';
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('form[data-sohbet-yaz] [data-sohbet="gorsel"], form[data-sohbet-yaz] [data-sohbet="gorsel-sil"]');
    if (!b) return;
    const f = b.closest('form'), { girdi } = parcalar(f);
    if (!girdi) return;
    if (b.dataset.sohbet === 'gorsel') { girdi.click(); return; }
    girdi.value = '';
    ciz(f);
    const yazi = f.querySelector('textarea');
    if (yazi) yazi.focus({ preventScroll: true });
  });

  document.addEventListener('change', (e) => {
    const g = e.target;
    if (!g.matches) return;
    if (g.matches('form[data-sohbet-yaz] [data-sohbet-gorsel-sec]')) {
      const f = g.closest('form'), { ek } = parcalar(f);
      const d = g.files && g.files[0];
      const kb = parseInt(g.dataset.azamiKb || '10240', 10) || 10240;
      if (d && d.size > kb * 1024) {
        g.value = '';
        toast('Fotoğraf en çok ' + Math.floor(kb / 1024) + ' MB olabilir.', 'hata');
      }
      // Ataç dosyası ile fotoğraf aynı iletide gitmez: fotoğraf seçilince ataç temizlenir (ataç betiği künyeyi boşaltır, sonra biz çizeriz).
      if (g.files && g.files.length && ek && ek.files && ek.files.length) { ek.value = ''; ek.dispatchEvent(new Event('change', { bubbles: true })); }
      ciz(f);
      return;
    }
    if (g.matches('form[data-sohbet-yaz] [data-sohbet-dosya]') && g.files && g.files.length) {
      const { girdi } = parcalar(g.closest('form'));
      if (girdi && girdi.files && girdi.files.length) girdi.value = '';
    }
  }, true);

  /* Büyütme: tek ortak <dialog>. */
  let pencere = null;
  function pencereAc(tam, etiket) {
    if (!pencere) {
      pencere = document.createElement('dialog');
      pencere.className = 'sohbet-gorsel-pencere';
      pencere.setAttribute('aria-label', etiket || 'Fotoğraf');
      pencere.innerHTML = '<button class="ikon-dugme" type="button" data-gorsel-kapat aria-label="Kapat"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button><img alt="">';
      pencere.addEventListener('click', (e) => { if (e.target === pencere || e.target.closest('[data-gorsel-kapat]')) pencere.close(); });
      document.body.appendChild(pencere);
    }
    const img = pencere.querySelector('img');
    img.src = tam;
    img.alt = etiket || '';
    if (typeof pencere.showModal === 'function') pencere.showModal(); else window.open(tam, '_blank', 'noopener');
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[data-sohbet-gorsel]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    pencereAc(a.href, (a.querySelector('img') || {}).alt || '');
  });
})();
