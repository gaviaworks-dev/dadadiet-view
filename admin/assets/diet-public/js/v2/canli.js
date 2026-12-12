/* V2 kabuk (F1, prototip birleştirmesi): prototipin `assets/js/demo.js` dosyasının canlıya taşınan parçası.
   Donör: dadadiet-prototip @820b0fb assets/js/demo.js. Taşınmayanlar (prototipe özgü, ORTAK-KURALLAR B5): localStorage demo durumu
   (`dd-demo-durum-v10`, DD.demo), `?bos=1` boş durum kipi ve şeridi, `dd-oturum` demo oturumu, örnek sayfaya yönlendirme (ORNEK),
   `[data-demo-sifirla]`. Yerlerine sunucu verisi: oturum `<html data-oturum="1">` (sunucu `@auth` ile basar), bugünün tarihi
   `<html data-bugun>`, kabuk adresleri `#ddKabuk` JSON'u (layouts/v2/_belge.blade.php). */
(function () {
  'use strict';
  const DD = (window.DD = window.DD || {});
  const kok = document.documentElement;
  DD.kok = kok.dataset.kok || '/';
  DD.bugun = kok.dataset.bugun || new Date().toISOString().slice(0, 10);
  DD.oturum = { acik: () => kok.dataset.oturum === '1' };
  try { DD.kabuk = JSON.parse((document.getElementById('ddKabuk') || {}).textContent || '{}'); } catch (e) { DD.kabuk = {}; }
  DD.csrf = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';

  /* Çıkış: prototipte demo oturumu kapatır (demo.js `[data-cikis]`); canlıda `kimlik.cikis` ucuna POST, sonra yönlendirme */
  document.addEventListener('click', function (e) {
    const a = e.target.closest && e.target.closest('[data-cikis]');
    if (!a || !a.dataset.cikisUrl) return;
    e.preventDefault();
    fetch(a.dataset.cikisUrl, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': DD.csrf(), 'X-Requested-With': 'XMLHttpRequest' } })
      .then((r) => { location.href = r.redirected ? r.url : a.href; }, () => { location.href = a.href; });
  });

  /* Kilitli Mesaj düğmesi (d7-mesaj, Beyar 11.11 #23; `components.v2.mesaj-dugmesi`): tıklama sayfayı değiştirmez, tek bilgi balonu
     açılır. Fareli ekranda üstüne gelince/odakta açılır, ayrılınca kapanır; dokunmatikte dokununca açılır, dışarı dokunuş ve Esc kapatır.
     Balon kanonun `.acilir-yuzey`i; aynı anda yalnız bir balon açık. */
  const fareli = matchMedia('(hover: hover) and (pointer: fine)');
  const kilitler = () => document.querySelectorAll('[data-mesaj-kilit]');
  const kilitAc = (k, acik) => {
    const b = k.querySelector('[aria-controls]'), y = b && document.getElementById(b.getAttribute('aria-controls'));
    if (!y) return;
    y.hidden = !acik; b.setAttribute('aria-expanded', String(acik));
  };
  const kilitKapat = (haric) => kilitler().forEach((k) => { if (k !== haric) kilitAc(k, false); });
  const kilitGoster = (k) => { kilitKapat(k); kilitAc(k, true); };
  document.addEventListener('mouseover', (e) => { const k = fareli.matches && e.target.closest && e.target.closest('[data-mesaj-kilit]'); if (k) kilitGoster(k); });
  document.addEventListener('mouseout', (e) => {
    const k = fareli.matches && e.target.closest && e.target.closest('[data-mesaj-kilit]');
    if (k && !k.contains(e.relatedTarget) && !k.contains(document.activeElement)) kilitAc(k, false);
  });
  document.addEventListener('focusin', (e) => { const k = e.target.closest && e.target.closest('[data-mesaj-kilit]'); if (k) kilitGoster(k); else kilitKapat(); });
  document.addEventListener('click', (e) => {
    const k = e.target.closest && e.target.closest('[data-mesaj-kilit]');
    if (!k) { kilitKapat(); return; }
    if (e.target.closest('[aria-disabled="true"]')) { e.preventDefault(); kilitGoster(k); return; }
    /* Balondaki bağ (ör. Randevu al): odak bırakılır, yoksa odak balonu yeniden açık tutar */
    const bag = e.target.closest('.acilir-yuzey a');
    if (bag) { bag.blur(); kilitKapat(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kilitKapat(); });

  /* Satır içi stil yasağı: arka plan görselleri ve oranlar nitelikten uygulanır (demo.js'in son bloğu, birebir) */
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-arkaplan]').forEach((e) => { e.style.backgroundImage = 'url("' + e.dataset.arkaplan + '")'; });
    document.querySelectorAll('[data-oran]').forEach((e) => { e.style.setProperty('--oran', e.dataset.oran); });
  });
})();
