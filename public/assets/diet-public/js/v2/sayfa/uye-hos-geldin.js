/* V2 Hoş geldin sihirbazı (F3a, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/moduller-sihirbaz.js (+ moduller-soru.js
   seçenek davranışı). Prototip bütün adımları istemcide çizer ve demo profiline yazar; canlıda adımlar sunucuda basılır ve her adım
   `uye.onboarding.adim` ucuna kaydedilir. Burada kalan: seçeneğin yerinde işaretlenmesi (JS kapalıyken düğme `secim=alan:değer`
   gönderir), gizli #obGonder girdilerinin yazılması, dışlayıcı değer ("Kısıtlamam yok") kuralı, sağlık nitelikli seçimde rıza
   kutusunun açılması, ilerleme ölçerinin oranı ve ilk odak. Taşınmayan: istemci hesabı, koşullu adımlar, ?adim= önizleme. */
(function () {
  'use strict';
  const form = document.getElementById('obGonder');
  const oran = document.getElementById('ilerleme');
  if (oran) oran.style.setProperty('--oran', oran.dataset.oran);
  if (!form) return;

  function girdileriYaz(grup) {
    const alan = grup.dataset.alan, coklu = grup.dataset.coklu === '1';
    const kap = form.querySelector('[data-alan-girdi="' + alan + '"]');
    if (!kap) return;
    const secili = [...grup.querySelectorAll('.secenek[aria-pressed="true"]')].map((d) => d.dataset.deger);
    kap.textContent = '';
    (coklu ? secili : [secili[0] || '']).forEach((v) => {
      const g = document.createElement('input');
      g.type = 'hidden'; g.name = 'alanlar[' + alan + ']' + (coklu ? '[]' : ''); g.value = v;
      kap.appendChild(g);
    });
    rizaKutusu();
  }
  function rizaKutusu() {
    const kutu = document.querySelector('[data-riza-kutusu="tarz"]');
    if (!kutu) return;
    kutu.hidden = ![...document.querySelectorAll('.secenek-izgara[data-saglik-degerleri]')].some((g) => {
      const l = g.dataset.saglikDegerleri.split(',');
      return [...g.querySelectorAll('.secenek[aria-pressed="true"]')].some((d) => l.includes(d.dataset.deger));
    });
  }
  document.querySelectorAll('.secenek-izgara[data-alan]').forEach((grup) => {
    grup.addEventListener('click', (e) => {
      const d = e.target.closest('.secenek');
      if (!d || !grup.contains(d)) return;
      e.preventDefault();
      const coklu = grup.dataset.coklu === '1', dislayici = grup.dataset.dislayici, hepsi = grup.querySelectorAll('.secenek');
      const isaretle = (b, v) => b.setAttribute('aria-pressed', String(v));
      if (!coklu) hepsi.forEach((b) => isaretle(b, b === d));
      else if (d.getAttribute('aria-pressed') === 'true') isaretle(d, false);
      else if (d.dataset.deger === dislayici) hepsi.forEach((b) => isaretle(b, b === d));
      else { hepsi.forEach((b) => { if (b.dataset.deger === dislayici) isaretle(b, false); }); isaretle(d, true); }
      girdileriYaz(grup);
      const h = document.getElementById('adimHata');
      if (h) h.classList.remove('goster');
    });
  });
  const baslik = document.getElementById('adimBaslik');
  if (baslik && new URLSearchParams(location.search).has('adim')) baslik.focus({ preventScroll: true });
})();
