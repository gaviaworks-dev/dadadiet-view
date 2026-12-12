/* Program detayı (v2). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-araclar-program.js.
   Canlıya uyarlama: alışveriş listesi yazdırması (Faz 2) sunucunun bastığı listeyle; "Programı kaydet" prototipte misafir.js /
   demo durumuna yazıyordu, canlıda `#pdKaydet` formu `uye.kaydedilenler.degistir` ucuna gider. Betik formu JSON'la gönderip sayfada
   kalır: düğmenin aria-pressed / etiketini çevirir ve ucun mesajını toast'la verir; misafirde (401) uç niyeti oturuma yazar, betik
   girişe geçer. Betik yoksa form normal gönderilir (canlı akış). */
(function () {
  'use strict';
  /* Faz 2: programın alışveriş listesi (prototip SH-9-18) — "Listeyi yazdır" kabuğun yazdırma yardımcısıyla */
  document.addEventListener('click', (e) => {
    const d = e.target.closest('[data-liste-yazdir]');
    if (d && window.DD && DD.yazdir) DD.yazdir('#alisverisListe', 'Alışveriş Listesi', d.dataset.listeAlt || '');
  });
  const form = document.getElementById('pdKaydet');
  if (!form) return;
  const dugme = document.querySelector('button[form="pdKaydet"]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (dugme) dugme.disabled = true;
    /* D-B-402: sunucu yanıt verdiyse (kayıt değişmiş olabilir) yedek tam sayfa gönderim YAPILMAZ — uç aç/kapat olduğu için ikinci POST
       kaydı geri alırdı. Yedek gönderim yalnız ağ hatasında (yanıt hiç gelmediyse). */
    let yanitGeldi = false;
    fetch(form.action, { method: 'POST', body: new FormData(form), credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then((r) => { yanitGeldi = true; return r.json().then((v) => ({ durum: r.status, v }), () => ({ durum: r.status, v: {} })); })
      .then(({ durum, v }) => {
        if (durum === 401) { location.href = v.giris || form.dataset.giris; return; }
        if (!v.ok) throw new Error('kaydet');
        if (dugme) {
          dugme.setAttribute('aria-pressed', String(!!v.kayitli));
          dugme.setAttribute('aria-label', v.kayitli ? dugme.dataset.etiketTamam : dugme.dataset.etiket);
        }
        if (window.DD && DD.toast) DD.toast(v.mesaj);
      })
      .catch(() => { if (!yanitGeldi) { form.submit(); return; } if (window.DD && DD.toast) DD.toast((window.M && M.T) ? M.T('Kaydedilemedi, sayfayı yenileyip tekrar dene.') : 'Kaydedilemedi, sayfayı yenileyip tekrar dene.', 'hata'); })
      .finally(() => { if (dugme) dugme.disabled = false; });
  });
})();
