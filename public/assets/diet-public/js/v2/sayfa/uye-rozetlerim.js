/* V2 Rozetlerim (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-rozetlerim.js.
   Taşınan: aile süzgeci (#rzCips çipleri → .rozet-ailesi gizle/göster, #rzFiltre şeridi ve "Süzgeci temizle"), rozet kartının ipucu
   (dokununca .ipucu-acik; dışarı dokunmak ve Esc kapatır).
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): DD.demo'dan rozet/kademe/puan hesabı ve çizimi (canlıda sunucu basar: RozetServisi),
   örnek liderlik satırları, meydan okumaya sayfa içinden katılma (canlıda meydan okuma ekranı). */
(function () {
  'use strict';
  /* Y-26 (yön.): metin panelden (Menü & Navigasyon › Üye ekranı · Betik iletileri; `#ddUyeMetin`, `uye_ekran.betik`), yoksa bugünkü metin. */
  const UM = (k, v) => { try { const s = (window.DD = window.DD || {}).uyeMetin || (DD.uyeMetin = JSON.parse((document.getElementById('ddUyeMetin') || {}).textContent || '{}')); return (typeof s[k] === 'string' && s[k] !== '') ? s[k] : v; } catch (e) { return v; } };
  const filtre = document.getElementById('rzFiltre');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function suz(deger) {
    let secili = null;
    document.querySelectorAll('#rzGaleri .rozet-ailesi').forEach((a) => {
      const goster = deger === 'tumu' || a.dataset.aile === deger;
      a.hidden = !goster;
      if (goster && deger !== 'tumu') secili = a;
    });
    document.querySelectorAll('#rzCips .cip').forEach((c) => {
      const etkin = c.dataset.deger === deger;
      c.classList.toggle('aktif', etkin);
      c.setAttribute('aria-pressed', String(etkin));
    });
    if (!filtre) return;
    filtre.innerHTML = '<span class="suzgec-ikon"><i class="' + (secili ? esc(secili.dataset.aileIkon) : 'fa-solid fa-medal') + '" aria-hidden="true"></i></span><span class="suzgec-metin"><b>'
      + (secili ? esc(secili.dataset.aileAd) : UM('rozetlerim_tum_aileler', 'Tüm aileler')) + '</b><small>' + esc(secili ? secili.dataset.aileOzet : filtre.dataset.tum) + '</small></span>'
      + (secili ? '<button class="galeri-temizle" type="button" data-suzgec-temizle><i class="fa-solid fa-xmark" aria-hidden="true"></i> Süzgeci temizle</button>' : '');
  }
  document.addEventListener('click', (e) => {
    const c = e.target.closest('#rzCips .cip');
    if (c) { suz(c.dataset.deger); return; }
    if (e.target.closest('[data-suzgec-temizle]')) { suz('tumu'); return; }
    const r = e.target.closest('.rozet-karti');
    document.querySelectorAll('.rozet-karti.ipucu-acik').forEach((x) => { if (x !== r) x.classList.remove('ipucu-acik'); });
    if (r) r.classList.toggle('ipucu-acik');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.rozet-karti.ipucu-acik').forEach((x) => x.classList.remove('ipucu-acik'));
  });
})();
