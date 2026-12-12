/* V2 Çözüm Merkezi — girişli üye (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-gastro-cozum.js (+ uye-gastro-talep.js).
   Prototipte talepler, öneriler ve SSS demo deposundan (DDG, U.yerel) istemcide çizilir, formlar tarayıcıya yazar. Canlıda listeyi,
   süzgeci (`?durum=`), sayfalamayı ve yazışmayı sunucu basar; formlar canlı uçlara gider (`uye.support.store`,
   `public.geri-bildirim.store`, `uye.cozum-merkezi.talep.*`). Bu betikte kalan istemci davranışları:
     · sunucunun seçtiği sekmeyi açmak (`[data-aktif-sekme]`: form hatası ya da öneri sonucu; adres çapası varsa çapa kazanır,
       eski `#cozum` çapası SSS sekmesine);
     · yeni talepte konu seçimi bağlam alanını açar (`option[data-alan]` randevu | odeme), mesaj sayaçları;
     · SSS: konu rayı ve arama (prototipteki `faq()`), boş durum;
     · "Hızlı öneri ya da şikâyet" kutusu Görüş Bildir penceresini açar (`#fbTab`).
   Taşınmayan (prototipe özgü): demo talepleri, istemci listesi/süzgeci/sayfalaması, istemci form kaydı ve toast'ları, dosya eki seçimi
   (canlıda ek yok), randevu/ödeme seçeneklerinin demo listeleri, yeme duyarlılığı soru süzgeci (canlıda hassasiyet kipi yok). */
(function () {
  'use strict';
  const U = window.DDU || {};
  const $ = (s) => document.querySelector(s);

  /* Başlangıç sekmesi */
  const kok = document.querySelector('[data-aktif-sekme]');
  const capa = location.hash.slice(1);
  if (capa === 'cozum' && U.sekmeAc) U.sekmeAc('sss');
  else if (!capa && kok && kok.dataset.aktifSekme !== 'taleplerim' && U.sekmeAc) U.sekmeAc(kok.dataset.aktifSekme);

  /* Yeni talep: konu → bağlam alanı; sayaçlar */
  const konu = $('#tkKonu');
  const baglam = () => {
    if (!konu) return;
    const o = konu.selectedOptions[0], alan = o ? o.dataset.alan : '';
    $('#tkRandevuAlan').hidden = alan !== 'randevu';
    $('#tkOdemeAlan').hidden = alan !== 'odeme';
    $('#tkBaglam').hidden = !alan;
  };
  if (konu) { konu.addEventListener('change', baglam); baglam(); }
  [['#tkMesaj', '#tkMesajSay', 5000], ['#conMesaj', '#conSay', 1000]].forEach(([alan, sayac, ust]) => {
    const a = $(alan), s = $(sayac);
    if (a && s) a.addEventListener('input', () => { s.textContent = a.value.length + '/' + ust; });
  });

  /* Sık sorulanlar */
  const ara = $('#faqAra');
  if (ara) {
    const ilk = document.querySelector('#faqSekme .sekme.aktif');
    let kat = ilk ? Number(ilk.dataset.kat) : 0;
    const kume = () => [...document.querySelectorAll('[data-kat-liste]')];
    const nt = (s) => s.toLocaleLowerCase('tr');
    const kac = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const faq = () => {
      const a = nt(ara.value.trim());
      $('#faqTemizle').hidden = !a;
      let toplam = 0;
      kume().forEach((k) => {
        const n = Number(k.dataset.katListe), kalem = [...k.querySelectorAll('[data-soru]')];
        if (a) { let v = 0; kalem.forEach((x) => { const u = nt(x.textContent).includes(a); x.hidden = !u; if (u) v++; }); k.hidden = !v; toplam += v; }
        else { kalem.forEach((x) => { x.hidden = false; }); k.hidden = n !== kat; if (n === kat) toplam = kalem.length; }
      });
      document.querySelectorAll('#faqSekme .sekme').forEach((b) => b.classList.toggle('aktif', !a && Number(b.dataset.kat) === kat));
      const not = $('#faqNot'), secili = kume().find((k) => Number(k.dataset.katListe) === kat);
      if (not) not.innerHTML = a ? '<b>“' + kac(ara.value.trim()) + '”</b> için ' + toplam + ' soru' : '<b>' + kac(secili ? secili.dataset.ad : '') + '</b>: ' + toplam + ' soru';
      $('#faqBos').hidden = !!toplam;
    };
    ara.addEventListener('input', faq);
    $('#sssArama').addEventListener('submit', (e) => e.preventDefault());
    $('#faqTemizle').addEventListener('click', () => { ara.value = ''; faq(); });
    document.addEventListener('click', (e) => { const b = e.target.closest('#faqSekme .sekme'); if (b) { kat = Number(b.dataset.kat); ara.value = ''; faq(); } });
  }

  /* Görüş Bildir penceresi */
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-gorus-ac]')) return;
    const t = document.getElementById('fbTab');
    if (t) t.click();
  });
})();
