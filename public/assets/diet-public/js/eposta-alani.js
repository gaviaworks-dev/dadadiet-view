/* kaynak: DadaGastro@f38af276fe:public/reklam/satis-vitrini.js (`epostaDuzelt`/`epostaGecerli`/`epostaDenetle`, teklif formu) ·
 * uyarlama: sayfadan bağımsız sürücü — kök her `input[data-eposta-alani]`, metinler betik etiketinin `data-mesajlar`ından
 * (arayüz dili), hata satırı sayfanın kendi satırı (`x-public.telefon-alani` sürücüsüyle aynı sözleşme). Alan adı önerisi
 * ("gmail.com mu demek istediniz?") yalnız teklif formunda kalır; burada yok.
 *
 * E-posta alanı (madde 12, Beyar 28 Eki): "biçim doğrulamalı olsun — anlık uyarı, boşluk kırpma, küçük harfe çevirme".
 *   · yazarken: ortada boşluk, ikinci `@` ya da ASCII dışı harf anında uyarılır; açık uyarı adres geçerli olunca kalkar;
 *   · alandan çıkınca: baştaki/sondaki boşluk kırpılır, adres küçük harfe çevrilir; biçimsizse uyarı;
 *   · gönderimde: aynı düzeltme ve denetim; biçimsiz adres formu göndermez, odak alana döner (boş alan formun kendi
 *     zorunluluk denetimine kalır). Uyarı `setCustomValidity` ile tarayıcıya da yazılır (`reportValidity` kullanan formlar).
 * Kural sunucudaki `App\Kimlik\EpostaAlani` (→ `EpostaAdresi::gecerliMi`) ile aynı; kesin karar sunucuda.
 *
 * Nitelikler: `data-hata-satiri` (hata satırının id'si: `.alan-hata` · `.giris-hata` · `.fk-error` · `#fbError`),
 * `data-hata-acik` (satırı görünür yapan sınıf: `goster` · `acik`; `.fk-error` kabın `.has-error`ıyla açılır).
 */
(function () {
  'use strict';
  var d = document;
  /* Sayfa bileşeni (`x-public.eposta-alani-betigi`) ve Görüş Bildir penceresi (`public.js`) aynı sürücüyü yükleyebilir; bir kez kurulur. */
  if (window.dietEpostaAlani) return;
  window.dietEpostaAlani = true;
  var betik = d.currentScript;
  var VARSAYILAN = {
    BICIM: 'Geçerli bir e-posta adresi gir (ör. ad@ornek.com).',
    BOSLUK: 'E-posta adresinde boşluk olamaz.'
  };
  var M = {};
  try { M = JSON.parse((betik && betik.getAttribute('data-mesajlar')) || '{}') || {}; } catch (e) { M = {}; }
  function metin(anahtar) { return M[anahtar] || VARSAYILAN[anahtar]; }

  function duzelt(v) { return String(v || '').trim().toLowerCase(); }
  function gecerli(v) {
    return v.length <= 190 && /^[\x21-\x7e]+$/.test(v) && /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v) && !/\.\.|^\.|\.@|@\./.test(v);
  }
  /* Yazarken anında görülebilen, daha fazla yazmakla düzelmeyecek hatalar. */
  function anlikHata(v) {
    var t = String(v || '').trim();
    if (!t) return '';
    if (/\s/.test(t)) return metin('BOSLUK');
    if (t.split('@').length > 2 || /[^\x21-\x7e]/.test(t)) return metin('BICIM');
    return '';
  }

  function hataYaz(g, yazi) {
    var acik = g.getAttribute('data-hata-acik') || '';
    var satir = d.getElementById(g.getAttribute('data-hata-satiri') || '');
    var kap = g.closest('.fk-field, .alan');
    if (satir) {
      var span = satir.querySelector('span');
      if (span) {
        span.textContent = yazi;
      } else if (yazi) {
        [].slice.call(satir.childNodes).forEach(function (n) { if (n.nodeType === 3) satir.removeChild(n); });
        satir.appendChild(d.createTextNode(' ' + yazi));
      }
      if (acik) satir.classList.toggle(acik, !!yazi);
      if (satir.hasAttribute('hidden') || !yazi) satir.hidden = !yazi;
    }
    if (kap) kap.classList.toggle('has-error', !!yazi);
    g.classList.toggle('hatali', !!yazi && g.classList.contains('alan-girdi'));
    if (yazi) g.setAttribute('aria-invalid', 'true'); else g.removeAttribute('aria-invalid');
    g.setCustomValidity(yazi);
    g._epostaHata = yazi;
  }

  /* Alandan çıkınca ve gönderimde: düzeltilmiş değer alana yazılır; boşsa sessiz, biçimsizse uyarı. Dönüş: hata metni. */
  function denetle(g) {
    var v = duzelt(g.value);
    if (g.value !== v) g.value = v;
    var yazi = !v ? '' : (gecerli(v) ? '' : (anlikHata(v) || metin('BICIM')));
    hataYaz(g, yazi);
    return yazi;
  }

  function alanMi(el) { return el && el.matches && el.matches('input[data-eposta-alani]'); }

  d.addEventListener('input', function (e) {
    var g = e.target;
    if (!alanMi(g)) return;
    var anlik = anlikHata(g.value);
    if (anlik) { hataYaz(g, anlik); return; }
    if (g._epostaHata && (!g.value.trim() || gecerli(duzelt(g.value)))) hataYaz(g, '');
    else if (g._epostaHata) hataYaz(g, metin('BICIM'));
  });
  d.addEventListener('focusout', function (e) { if (alanMi(e.target)) denetle(e.target); });
  /* Otomatik doldurma `change` verir. */
  d.addEventListener('change', function (e) { if (alanMi(e.target)) denetle(e.target); });
  /* Yakalama evresinde: formun kendi gönderim betiğinden (fetch, istemci doğrulaması) önce düzeltilmiş değer yerinde olur. */
  d.addEventListener('submit', function (e) {
    var ilk = null;
    [].slice.call(e.target.querySelectorAll('input[data-eposta-alani]')).forEach(function (g) {
      if (g.disabled) return;
      if (denetle(g) && !ilk) ilk = g;
    });
    if (ilk) { e.preventDefault(); try { ilk.focus(); } catch (x) { /* odak alınamadı */ } }
  }, true);
  /* `form.reset()` (ör. Görüş Bildir penceresi kapanınca) değeri siler ama `setCustomValidity` kalır; uyarı da silinir. */
  d.addEventListener('reset', function (e) {
    [].slice.call(e.target.querySelectorAll('input[data-eposta-alani]')).forEach(function (g) { if (g._epostaHata) hataYaz(g, ''); });
  }, true);

  function baslat() {
    /* Sunucudan dönen (old) değer de aynı biçime çekilir; hata satırına sunucu karar verdiği için dokunulmaz. */
    [].slice.call(d.querySelectorAll('input[data-eposta-alani]')).forEach(function (g) { if (g.value) g.value = duzelt(g.value); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', baslat); else baslat();
})();
