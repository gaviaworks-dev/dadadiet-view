/* Diyetisyen vitrini (canlı, F2 diyetisyen). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-uzman.js —
   süzgeç grubu aç/kapa, "Tüm alanları göster", dar ekranda alttan açılan süzgeç paneli, sıralama menüsü ve Escape birebir.
   Canlıya uyarlanan: liste SUNUCU sayfalıdır (`DiyetisyenKatalogu::liste`, 24'lük sayfa). Kutular gizli GET formuna
   (`#uzmanSuzgec`, `form=` niteliği) bağlıdır; geniş ekranda kutu değişince form gönderilir, dar ekranda panel açıkken seçimler
   birikir ve "N uzmanı göster" gönderir. Temizle düğmeleri kutuları boşaltıp gönderir; aktif süzgeç çipleri ve sıralama menüsü
   sunucuda bağ olarak basılır. Taşınmayan (prototipe özgü): istemci süzme/sıralama, kart sayacı, demo "en yakın uygunluk" uyarısı. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const kok = $('uzmanListe'), form = $('uzmanSuzgec');
  if (!kok || !form) return;
  const sutun = $('suzmeSutun');
  const kutular = () => [...document.querySelectorAll('[data-suz]')];

  /* 7e P3: alttan sayfanın aç/kapa, odak, kilit, Esc ve perdesi ortak denetleyicide (`js/v2/mobil/suzgec.js`, `DD.suzgec`). */
  const panel = (ac) => (ac ? DD.suzgec.ac(sutun) : DD.suzgec.kapat(sutun));
  const gonder = () => { if (form.requestSubmit) form.requestSubmit(); else form.submit(); };
  function siraMenu(ac) {
    $('siraKutu').classList.toggle('acik', ac);
    $('siraDugme').setAttribute('aria-expanded', String(ac));
  }

  kok.addEventListener('change', (e) => {
    if (!e.target.matches('[data-suz]')) return;
    const grup = e.target.closest('.suzme-grup');
    if (grup) { const n = grup.querySelectorAll('[data-suz]:checked').length; grup.classList.toggle('dolu', n > 0); grup.querySelector('.suzme-rozet').textContent = n; }
    if (!sutun.classList.contains('acik')) gonder();
  });
  kok.addEventListener('click', (e) => {
    if (e.target.closest('[data-temizle]')) { kutular().forEach((k) => { k.checked = false; }); gonder(); return; }
    const bas = e.target.closest('.suzme-grup-bas');
    if (bas) { bas.setAttribute('aria-expanded', String(bas.parentElement.classList.toggle('acik'))); return; }
    const daha = e.target.closest('.suzme-daha');
    if (daha) {
      const acik = daha.closest('.suzme-grup').classList.toggle('tumu-acik');
      daha.setAttribute('aria-expanded', String(acik));
      daha.querySelector('span').textContent = acik ? (daha.dataset.az || 'Daha az göster') : (daha.dataset.tumu || 'Tüm alanları göster');
    }
  });
  $('siraDugme').addEventListener('click', (e) => { e.stopPropagation(); siraMenu(!$('siraKutu').classList.contains('acik')); });
  document.addEventListener('click', (e) => { if (!e.target.closest('#siraKutu')) siraMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') siraMenu(false); });
  $('suzmeUygula').addEventListener('click', () => { panel(false); gonder(); });
})();
