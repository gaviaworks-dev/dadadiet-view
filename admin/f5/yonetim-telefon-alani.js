/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-telefon-alani.js · uyarlama: birebir */
/**
 * Ortak ülke kodlu telefon alanı (KARARLAR Ek 3 G3) · `x-yonetim.telefon-alani`ın sürücüsü.
 *
 * Seçici davranışı üye formununkiyle aynı (`f5/yonetim-uye-form.js`, kanonun FIT_ULKE sözleşmesi): düğme listeyi açar,
 * yazmak süzer, ↑ ↓ gezinir, Enter seçer, Esc kapatır ve odak düğmeye döner, dışarı tıklamak kapatır; seçim kökün gizli
 * ülke alanına yazılır. Fark: sayfada birden çok alan olabilir ve alan sonradan basılabilir (tekrarlı grup), bu yüzden
 * dinleyiciler belgededir ve durum her kökün kendi düğümlerindedir.
 *
 * Maske ve anlık denetim seçili ülkeye göre (sunucu kuralı `UlkeliTelefon` ile aynı; kesin karar sunucuda):
 *   TR · 5xx xxx xx xx (`TelefonBicimi`) · DE · cep 15x/16x/17x önek + abone (10–11 hane), sabit hat 2–9 ile başlar,
 *   6–11 hane, bitişik · başka ülke · yalnız hane (başta + ile uluslararası yazım serbest), ülke koduyla en çok 15.
 */
(function () {
  'use strict';
  var d = document;
  var MESAJ = {
    TR: 'Geçerli bir telefon numarası gir (5 ile başlayan 10 hane).',
    TR_EKSIK: 'Telefon numarası 10 hane olmalı.',
    DE: 'Geçerli bir Almanya numarası gir: cep 015x, 016x ya da 017x ile 10–11 hane, sabit hat alan koduyla 6–11 hane.',
    DIS: 'Geçerli bir telefon numarası gir (ülke koduyla birlikte en çok 15 hane).'
  };
  var YER_TUTUCU = { TR: '5__ ___ __ __', DE: '151 23456789' };

  function kucuk(x) { return String(x).toLocaleLowerCase('tr'); }

  function parca(kok) {
    return {
      kok: kok,
      dugme: kok.querySelector('.alan-ulke'),
      katman: kok.querySelector('.alan-ulke-katman'),
      ara: kok.querySelector('.alan-ulke-arama input'),
      liste: kok.querySelector('.alan-ulke-liste'),
      bos: kok.querySelector('.alan-ulke-bos'),
      gizli: kok.querySelector('input[data-telefon-ulke]'),
      tel: kok.querySelector('input[type="tel"]'),
      hata: d.getElementById(kok.getAttribute('data-hata-satiri') || '')
    };
  }
  function satirlar(p) { return [].slice.call(p.liste.querySelectorAll('li[data-iso]')); }
  function seciliSatir(p) {
    var hepsi = satirlar(p);
    return hepsi.filter(function (li) { return li.dataset.iso === p.gizli.value; })[0] || hepsi[0];
  }
  function ulke(p) { return seciliSatir(p).dataset.iso; }
  function kod(p) { return seciliSatir(p).dataset.kod.replace('+', ''); }

  /* ---- BİÇİM ------------------------------------------------------------ */

  function trHaneler(ham) {
    var h = String(ham || '').replace(/\D+/g, '');
    while (h.charAt(0) === '0') h = h.slice(1);
    if (h.slice(0, 2) === '90' && h.length > 10) h = h.slice(2);
    return h.slice(0, 10);
  }
  function deHaneler(ham) {
    var s = String(ham || '').trim(), h = s.replace(/\D+/g, '');
    if (/^(\+|00)/.test(s)) {
      if (s.indexOf('00') === 0) h = h.slice(2);
      if (h.indexOf('49') === 0) h = h.slice(2);
    }
    if (h.charAt(0) === '0') h = h.slice(1);
    return h.slice(0, 11);
  }
  function bicimle(p, ham) {
    var u = ulke(p), h;
    if (u === 'TR') {
      h = trHaneler(ham);
      var o = h.slice(0, 3);
      if (h.length > 3) o += ' ' + h.slice(3, 6);
      if (h.length > 6) o += ' ' + h.slice(6, 8);
      if (h.length > 8) o += ' ' + h.slice(8, 10);
      return o;
    }
    if (u === 'DE') {
      h = deHaneler(ham);
      return /^1[5-7]/.test(h) && h.length > 3 ? h.slice(0, 3) + ' ' + h.slice(3) : h;
    }
    var arti = /^\s*(\+|00)/.test(ham);
    h = String(ham || '').replace(/\D+/g, '');
    var sinir = arti ? 15 + (String(ham).trim().indexOf('00') === 0 ? 2 : 0) : 15 - kod(p).length;
    return (arti && String(ham).trim().charAt(0) === '+' ? '+' : '') + h.slice(0, sinir);
  }

  /* Maske: değeri ülkenin biçimine çeker; imleç, önündeki hane sayısıyla yerinde kalır. */
  function uygula(p, imleciKoru) {
    var tel = p.tel, eski = tel.value;
    var konum = imleciKoru ? (tel.selectionStart || 0) : eski.length;
    var kacinci = eski.slice(0, konum).replace(/\D+/g, '').length;
    var yeni = bicimle(p, eski);
    if (yeni === eski) return;
    tel.value = yeni;
    if (!imleciKoru || d.activeElement !== tel) return;
    var y = kacinci === 0 ? 0 : yeni.length, n = 0;
    for (var i = 0; i < yeni.length && kacinci > 0; i++) {
      if (/\d/.test(yeni.charAt(i)) && ++n === kacinci) { y = i + 1; break; }
    }
    try { tel.setSelectionRange(y, y); } catch (e) { /* type=tel seçim taşımayabilir */ }
  }

  function hataYaz(p, metin) {
    if (p.hata) {
      var yazi = p.hata.querySelector('span') || p.hata;
      yazi.textContent = metin || '';
      p.hata.classList.toggle('goster', !!metin);
      p.hata.hidden = !metin;
    }
    p.tel.classList.toggle('hatali', !!metin);
    if (metin) p.tel.setAttribute('aria-invalid', 'true'); else p.tel.removeAttribute('aria-invalid');
  }

  function denetle(p, odakGitti) {
    var ham = p.tel.value.trim(), u = ulke(p), metin = '', h;
    if (ham) {
      if (u === 'TR') {
        h = trHaneler(ham);
        if (h.charAt(0) !== '5') metin = MESAJ.TR;
        else if (odakGitti && h.length < 10) metin = MESAJ.TR_EKSIK;
      } else if (u === 'DE') {
        h = deHaneler(ham);
        if (!h || h.charAt(0) === '0' || (h.length > 1 && h.charAt(0) === '1' && !/^1[5-7]/.test(h))) metin = MESAJ.DE;
        else if (odakGitti && !/^(15\d{9}|1[67]\d{8,9}|[2-9]\d{5,10})$/.test(h)) metin = MESAJ.DE;
      } else {
        h = ham.replace(/\D+/g, '');
        var uluslararasi = /^(\+|00)/.test(ham);
        if (uluslararasi) h = ham.indexOf('00') === 0 ? h.slice(2) : h;
        else h = kod(p) + h.replace(/^0/, '');
        if (uluslararasi && h.indexOf(kod(p)) !== 0) metin = MESAJ.DIS;
        else if (h.length > 15) metin = MESAJ.DIS;
        else if (odakGitti && h.length < 7) metin = MESAJ.DIS;
      }
    }
    hataYaz(p, metin);
  }

  /* ---- SEÇİCİ ----------------------------------------------------------- */

  function sus(p, q) {
    q = kucuk((q || '').trim()).replace(/^\+/, '');
    var gorunen = satirlar(p).filter(function (li) {
      var uyar = !q || kucuk(li.querySelector('.ad').textContent).indexOf(q) > -1
        || li.dataset.kod.replace('+', '').indexOf(q) === 0 || kucuk(li.dataset.iso) === q;
      li.hidden = !uyar;
      return uyar;
    });
    if (p.bos) p.bos.hidden = gorunen.length > 0;
    p.liste.hidden = gorunen.length === 0;
    return gorunen;
  }
  function gorunenler(p) { return satirlar(p).filter(function (li) { return !li.hidden; }); }
  function imleciTasi(p, n) {
    var gorunen = gorunenler(p);
    if (!gorunen.length) return;
    var i = Math.max(0, Math.min(gorunen.length - 1, n));
    p.kok.setAttribute('data-imlec', String(i));
    satirlar(p).forEach(function (li) { li.classList.remove('on'); });
    var li = gorunen[i];
    li.classList.add('on');
    if (p.ara) p.ara.setAttribute('aria-activedescendant', li.id);
    li.scrollIntoView({ block: 'nearest' });
  }
  function imlec(p) { return parseInt(p.kok.getAttribute('data-imlec') || '0', 10) || 0; }

  function hazirla(p) {
    if (p.liste.id) return;
    var on = (p.tel.id || 'telefon') + '-ulke';
    p.liste.id = on + '-liste';
    satirlar(p).forEach(function (li) { li.id = on + '-' + li.dataset.iso; });
    if (p.ara) {
      p.ara.setAttribute('role', 'combobox');
      p.ara.setAttribute('aria-controls', p.liste.id);
      p.ara.setAttribute('aria-expanded', 'true');
    }
  }
  function ac(p) {
    hazirla(p);
    p.katman.hidden = false;
    p.dugme.setAttribute('aria-expanded', 'true');
    if (p.ara) p.ara.value = '';
    var gorunen = sus(p, '');
    imleciTasi(p, gorunen.indexOf(seciliSatir(p)));
    if (p.ara) p.ara.focus();
  }
  function kapat(p, odak) {
    p.katman.hidden = true;
    p.dugme.setAttribute('aria-expanded', 'false');
    if (odak) p.dugme.focus();
  }
  function sec(p, li) {
    satirlar(p).forEach(function (x) {
      var bu = x === li;
      x.classList.toggle('secili', bu);
      x.setAttribute('aria-selected', bu ? 'true' : 'false');
    });
    p.gizli.value = li.dataset.iso;
    p.dugme.querySelector('.alan-ulke-bayrak').textContent = li.querySelector('.bayrak').textContent;
    p.dugme.querySelector('.alan-ulke-kod').textContent = li.dataset.kod;
    p.dugme.setAttribute('aria-label', 'Ülke kodu — şu an ' + li.querySelector('.ad').textContent + ' ' + li.dataset.kod);
    p.tel.placeholder = YER_TUTUCU[li.dataset.iso] || 'Telefon numarası';
    kapat(p, false);
    uygula(p, false);
    denetle(p, false);
    p.tel.focus();
  }

  function kokunden(el) {
    var kok = el && el.closest ? el.closest('[data-telefon-alani]') : null;
    return kok ? parca(kok) : null;
  }

  d.addEventListener('click', function (e) {
    var p = kokunden(e.target);
    d.querySelectorAll('[data-telefon-alani]').forEach(function (kok) {
      if (p && kok === p.kok) return;
      var q = parca(kok);
      if (q.katman && !q.katman.hidden) kapat(q, false);
    });
    if (!p) return;
    if (e.target.closest('.alan-ulke') === p.dugme) {
      if (p.katman.hidden) ac(p); else kapat(p, true);
      return;
    }
    var li = e.target.closest('li[data-iso]');
    if (li && p.liste.contains(li)) sec(p, li);
  });
  d.addEventListener('keydown', function (e) {
    var p = kokunden(e.target);
    if (!p || !p.katman.contains(e.target)) return;
    var gorunen = gorunenler(p);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(p, true); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); imleciTasi(p, imlec(p) + 1); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); imleciTasi(p, imlec(p) - 1); return; }
    /* Enter formu göndermesin: listeden seçer. */
    if (e.key === 'Enter') { e.preventDefault(); if (gorunen[imlec(p)]) sec(p, gorunen[imlec(p)]); }
  });
  d.addEventListener('input', function (e) {
    var p = kokunden(e.target);
    if (!p) return;
    if (p.ara && e.target === p.ara) { sus(p, p.ara.value); imleciTasi(p, 0); return; }
    if (e.target === p.tel) { uygula(p, true); denetle(p, false); }
  });
  d.addEventListener('focusout', function (e) {
    var p = kokunden(e.target);
    if (p && e.target === p.tel) { uygula(p, false); denetle(p, true); }
  });
})();
