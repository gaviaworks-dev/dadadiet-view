/* 7f-kopuk K-40d: kendi iletini düzelt / sil — üye Diyetisyenim sohbeti ve diyetisyen paneli (Mesajlar + danışan kartı) ortak. Prototipte
   karşılığı yok; kitin balon künyesindeki `bag-dugme` kalıbı ("Bildir" ile aynı). Sunucu kuralı: dosyasız ileti, gönderildikten sonraki
   15 dakika ve karşı taraf okumadan (`Mesaj::duzeltilebilirMi`); düğmeler yalnız bu koşulda basılır, süre dolunca kendiliğinden kalkar.
   Düzenle: balonun metni yerinde düzenleme kutusuna döner (Kaydet / Vazgeç; Esc vazgeçer, Ctrl/Cmd+Enter kaydeder). Sil: balonda iki adımlı
   onay ("Silinsin mi?" Sil / Vazgeç). Başarıda balon güncellenir ("düzenlendi" ya da "Bu ileti silindi" izi; karşı taraf da yenilemede
   aynısını görür). Sunucu reddederse (süre doldu, okundu) neden tost olarak yazılır ve düğmeler kalkar. */
(function () {
  'use strict';
  const kac = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const csrf = () => (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
  const toast = (m, t) => { if (window.DD && DD.toast) DD.toast(m, t); };
  const AZAMI = 4000;
  const SILINDI = 'Bu ileti silindi';

  async function istek(url, yontem, govde) {
    const yanit = await fetch(url, { method: yontem, credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
      body: govde === undefined ? undefined : JSON.stringify(govde) });
    let j = {};
    try { j = await yanit.json(); } catch (_) { j = {}; }
    if (yanit.ok) return { ok: true, veri: j.message || {} };
    if (yanit.status === 401 || yanit.status === 419) return { ok: false, neden: 'Oturumun sona erdi; sayfayı yenileyip yeniden giriş yap.' };
    if (yanit.status === 429) return { ok: false, neden: 'Çok hızlı işlem yapıyorsun, birkaç saniye sonra tekrar dene.' };
    return { ok: false, neden: (j.errors && Object.values(j.errors).flat()[0]) || j.message || 'İşlem yapılamadı. Bağlantını kontrol edip tekrar dene.', kalici: yanit.status === 422 || yanit.status === 404 };
  }

  const kunye = (b) => b.querySelector('.sohbet-kunye');
  const govdeP = (b) => b.querySelector('[data-mesaj-govde]');
  function eylemleriKaldir(b) {
    b.querySelectorAll('[data-mesaj-eylem], [data-mesaj-onay]').forEach((x) => x.remove());
    delete b.dataset.mesajDuzelt;
  }
  function eylemleriGoster(b, goster) { b.querySelectorAll('[data-mesaj-eylem]').forEach((x) => { x.hidden = !goster; }); }

  function duzenle(b) {
    const p = govdeP(b);
    if (!p || b.querySelector('.sohbet-duzelt-alan')) return;
    const eski = p.innerText.replace(/\r\n/g, '\n');
    const alan = document.createElement('textarea');
    alan.className = 'sohbet-duzelt-alan';
    alan.value = eski;
    alan.setAttribute('aria-label', 'İletini düzenle');
    p.hidden = true;
    p.insertAdjacentElement('afterend', alan);
    eylemleriGoster(b, false);
    const kontrol = document.createElement('span');
    kontrol.dataset.mesajOnay = '';
    kontrol.innerHTML = '<button class="bag-dugme" type="button" data-duzelt="kaydet">Kaydet</button><button class="bag-dugme" type="button" data-duzelt="vazgec">Vazgeç</button>';
    kunye(b).appendChild(kontrol);
    alan.focus();
    alan.setSelectionRange(alan.value.length, alan.value.length);
    const kapat = () => { alan.remove(); kontrol.remove(); p.hidden = false; eylemleriGoster(b, true); };
    const kaydet = async () => {
      const metin = alan.value.trim();
      if (!metin) { toast('İleti boş olamaz; silmek için "Sil"i kullan.', 'uyari'); alan.focus(); return; }
      if (metin.length > AZAMI) { toast('Mesaj en fazla 4.000 karakter olabilir; ' + (metin.length - AZAMI) + ' karakter fazla.', 'hata'); alan.focus(); return; }
      if (metin === eski.trim()) { kapat(); return; }
      kontrol.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      let s;
      try { s = await istek(b.dataset.mesajDuzelt, 'PATCH', { govde: metin }); } catch (_) { s = { ok: false, neden: 'Bağlantı kurulamadı; iletin değişmedi.' }; }
      if (!s.ok) {
        toast(s.neden, 'hata');
        kontrol.querySelectorAll('button').forEach((x) => { x.disabled = false; });
        if (s.kalici) { kapat(); eylemleriKaldir(b); }
        return;
      }
      p.innerHTML = kac(s.veri.body != null ? s.veri.body : metin).replace(/\r?\n/g, '<br>');
      kapat();
      if (!b.querySelector('[data-duzenlendi]')) {
        const k = kunye(b);
        const ilk = k.firstChild;
        const isaret = document.createElement('span');
        isaret.dataset.duzenlendi = '';
        isaret.textContent = 'düzenlendi';
        const ayrac = document.createTextNode(' · ');
        if (ilk && ilk.nextSibling) { k.insertBefore(isaret, ilk.nextSibling); k.insertBefore(ayrac, isaret); } else { k.appendChild(ayrac); k.appendChild(isaret); }
      }
      toast('İletin düzeltildi.');
    };
    kontrol.addEventListener('click', (e) => {
      const d = e.target.closest('[data-duzelt]');
      if (!d) return;
      if (d.dataset.duzelt === 'vazgec') kapat(); else kaydet();
    });
    alan.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); kapat(); }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); kaydet(); }
    });
  }

  function sil(b) {
    if (b.querySelector('[data-mesaj-onay]')) return;
    eylemleriGoster(b, false);
    const kontrol = document.createElement('span');
    kontrol.dataset.mesajOnay = '';
    kontrol.setAttribute('role', 'group');
    kontrol.setAttribute('aria-label', 'Silme onayı');
    kontrol.innerHTML = '<b>Silinsin mi?</b> <button class="bag-dugme" type="button" data-sil="evet">Sil</button><button class="bag-dugme" type="button" data-sil="hayir">Vazgeç</button>';
    kunye(b).appendChild(kontrol);
    kontrol.querySelector('[data-sil="evet"]').focus();
    kontrol.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-sil]');
      if (!d) return;
      if (d.dataset.sil === 'hayir') { kontrol.remove(); eylemleriGoster(b, true); return; }
      kontrol.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      let s;
      try { s = await istek(b.dataset.mesajDuzelt, 'DELETE'); } catch (_) { s = { ok: false, neden: 'Bağlantı kurulamadı; iletin silinmedi.' }; }
      if (!s.ok) {
        toast(s.neden, 'hata');
        kontrol.remove();
        if (s.kalici) eylemleriKaldir(b); else eylemleriGoster(b, true);
        return;
      }
      kontrol.remove();
      eylemleriKaldir(b);
      b.classList.add('silindi');
      b.querySelectorAll('.sohbet-ek').forEach((x) => x.remove());
      let p = govdeP(b);
      if (!p) { p = document.createElement('p'); p.dataset.mesajGovde = ''; b.insertBefore(p, b.firstChild); }
      p.innerHTML = '<i class="fa-solid fa-ban" aria-hidden="true"></i> <em>' + SILINDI + '</em>';
      const dz = b.querySelector('[data-duzenlendi]');
      if (dz) { if (dz.previousSibling && dz.previousSibling.nodeType === 3) dz.previousSibling.remove(); dz.remove(); }
      toast('İletin silindi.');
    });
  }

  document.addEventListener('click', (e) => {
    const d = e.target.closest && e.target.closest('[data-mesaj-eylem]');
    if (!d) return;
    const b = d.closest('.sohbet-balon[data-mesaj-duzelt]');
    if (!b) return;
    if (d.dataset.mesajEylem === 'duzenle') duzenle(b); else sil(b);
  });

  // Süre dolunca düğmeler kendiliğinden kalkar (sunucu da aynı kuralla reddeder).
  const zamanla = () => document.querySelectorAll('.sohbet-balon[data-mesaj-sinir]').forEach((b) => {
    if (b.__sinir) return;
    b.__sinir = true;
    const kalan = Date.parse(b.dataset.mesajSinir) - Date.now();
    if (!(kalan > 0)) { eylemleriKaldir(b); return; }
    setTimeout(() => { if (!b.querySelector('.sohbet-duzelt-alan, [data-mesaj-onay]')) eylemleriKaldir(b); }, Math.min(kalan, 2147483000));
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zamanla); else zamanla();
})();
