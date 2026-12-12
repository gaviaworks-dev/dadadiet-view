/* V2 Mesajlar (F4a panel-danisan). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-a-mesajlar.js + panel-a-sohbet.js.
   Prototipte konuşmalar ve sohbet demo durumundan çizilir. Canlıda liste ve sohbet sunucuda (`DiyetisyenKonusmaListesi`, `mesajlar.show`);
   burada istemci davranışı: arama (400 ms, `q`) ve Tümü/Okunmamış segmenti (`suz[okunmamis]=var`) adresle yeniden ister; dar ekranda
   "Konuşmalara dön"; akış sona kayar; Enter gönderir; "Bildir" çekmecesini doldurur; Dosyalar kutusunda "Dosya yükle" dosya seçilince gönderir.
   Taşınmayan: demo mesajları, IndexedDB belge kasası, mesaj içi dosya eki (K9d). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const git = (degistir) => {
    const u = new URL(location.href);
    degistir(u.searchParams);
    u.searchParams.delete('sayfa');
    location.assign(u.toString());
  };
  const kur = () => {
    const duzen = $('sohbetDuzen');
    if (!duzen) return;
    const ara = $('konusmaAra');
    if (ara) {
      const ilk = ara.value;
      let z = null;
      const gonder = () => git((p) => { if (ara.value.trim()) p.set('q', ara.value.trim()); else p.delete('q'); });
      ara.addEventListener('input', () => { clearTimeout(z); z = setTimeout(() => { if (ara.value.trim() !== ilk.trim()) gonder(); }, 400); });
      ara.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(z); gonder(); } });
    }
    const seg = $('konusmaSuzgec');
    if (seg) seg.addEventListener('dd:secim', (e) => git((p) => { if (e.detail.deger === 'okunmamis') p.set('suz[okunmamis]', 'var'); else p.delete('suz[okunmamis]'); }));

    /* d7 P-M1 (prototip `panel-a-mesajlar.js`: konuşma yalnız min-width:901px'te kendiliğinden açılır): dar ekranda kendiliğinden açılan
       konuşmanın satırı seçili görünmez; kullanıcı satıra dokununca açılır. */
    if (duzen.dataset.kendiliginden && !window.matchMedia('(min-width:901px)').matches) {
      document.querySelectorAll('#konusmaListe .sohbet-liste-kalem.secili').forEach((a) => a.classList.remove('secili'));
    }

    const akis = document.querySelector('#sohbetAlan .sohbet-akis');
    if (akis) akis.scrollTop = akis.scrollHeight;

    document.querySelectorAll('form[data-sohbet-yaz] textarea').forEach((t) => t.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const ek = t.form.querySelector('[data-sohbet-dosya]'); /* d7 P-M2: ekli dosya metinsiz de gider */ if (t.value.trim() || (ek && ek.files && ek.files.length)) t.form.requestSubmit ? t.form.requestSubmit() : t.form.submit(); }
    }));

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-sohbet="geri"]')) { duzen.dataset.gorunum = 'liste'; return; }
      const b = e.target.closest('[data-sohbet="bildir"]');
      if (b) {
        const m = $('mbMesaj'), a = $('mbAlinti');
        if (!m || !a) return;
        m.value = b.dataset.mesaj || '';
        a.textContent = '';
        const k = document.createElement('b'); k.textContent = b.dataset.alinti || '';
        a.appendChild(k); a.appendChild(document.createTextNode(b.dataset.metin || ''));
        const g = $('mbGerekce'); if (g) g.value = '';
        if (window.DD && DD.ac) DD.ac($('mesajBildir'));
        return;
      }
      if (e.target.closest('[data-sk="yukle"]') && $('skDosya')) $('skDosya').click();
    });
    const dosya = $('skDosya');
    if (dosya) dosya.addEventListener('change', () => { if (dosya.files && dosya.files[0]) $('skDosyaForm').submit(); });

    if (duzen.dataset.acikCekmece && window.DD && DD.ac) DD.ac($(duzen.dataset.acikCekmece));
    else if (new URL(location.href).searchParams.get('sekme') === 'yeni' && window.DD && DD.ac) DD.ac($('yeniMesaj'));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
