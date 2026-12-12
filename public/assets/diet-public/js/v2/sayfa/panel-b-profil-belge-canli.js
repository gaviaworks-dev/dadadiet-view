/* d7b P-F3 · Profilim › Belgeler: "Yeni belge yüklemek için tıkla" (prototip `panel-b-profil.js` `belgeDosya` değişimi).
   Canlıda dosya seçilince ayrı `#belgeForm` gönderilir (ana profil formunun dışında). Girdinin `input`/`change` olayı profil
   formunun "kaydedilmemiş değişiklik" izine karışmaz; profil formunda gerçekten kaydedilmemiş değişiklik varsa tarayıcının
   "ayrıl" uyarısı aynen çıkar. 10 MB ve tür denetimi sunucuda da var; burada yalnız erken uyarı. */
(function () {
  'use strict';
  const AZAMI = 10 * 1024 * 1024;
  const TURLER = ['application/pdf', 'image/jpeg', 'image/png'];
  function kur() {
    const girdi = document.querySelector('[data-belge-yukle]');
    const form = document.getElementById('belgeForm');
    if (!girdi || !form) return;
    const hata = (metin) => {
      if (window.DD && typeof window.DD.toast === 'function') window.DD.toast(metin, 'hata'); else window.alert(metin);
    };
    girdi.addEventListener('input', (e) => e.stopPropagation());
    girdi.addEventListener('change', (e) => {
      e.stopPropagation();
      const f = girdi.files && girdi.files[0];
      if (!f) return;
      if (f.size > AZAMI) { hata('Belge en çok 10 MB olabilir.'); girdi.value = ''; return; }
      if (f.type && TURLER.indexOf(f.type) === -1) { hata('Belge PDF, JPG ya da PNG olmalı.'); girdi.value = ''; return; }
      form.submit();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
