/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız gezinme — `data-en-git` (süzgeç çipi, Temizle, sayfa) ve `data-en-ara` (arama Enter'la `?q=`) */
/**
 * Entegrasyonlar — sekme, süzgeç ve sayfa düğmeleri adresle açılır; tıklama PENCEREDE yakalanır (panel.js yerinde çevirmesin).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-en-git]');
    if (git && !git.disabled && git.getAttribute('data-en-git')) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-en-git'));
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    var t = e.target instanceof Element ? e.target.closest('[data-en-ara]') : null;
    if (!t || e.key !== 'Enter') return;
    e.preventDefault();
    var u = new URL(t.getAttribute('data-en-ara'), window.location.href);
    if (t.value.trim() !== '') u.searchParams.set('q', t.value.trim());
    window.location.assign(u.toString());
  });
}());
