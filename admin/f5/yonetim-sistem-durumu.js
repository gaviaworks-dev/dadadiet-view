/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız gezinme — `data-sd-git` (süzgeç çipi, Temizle, sayfa) ve `data-sd-ara` (arama Enter'la `?q=`) */
/**
 * Sistem Durumu — süzgeç ve sayfa düğmeleri adresle açılır; tıklama PENCEREDE yakalanır (panel.js yerinde çevirmesin).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-sd-git]');
    if (git && !git.disabled && git.getAttribute('data-sd-git')) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-sd-git'));
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    var t = e.target instanceof Element ? e.target.closest('[data-sd-ara]') : null;
    if (!t || e.key !== 'Enter') return;
    e.preventDefault();
    var u = new URL(t.getAttribute('data-sd-ara'), window.location.href);
    if (t.value.trim() !== '') u.searchParams.set('q', t.value.trim());
    window.location.assign(u.toString());
  });
}());
