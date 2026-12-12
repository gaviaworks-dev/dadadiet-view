/* ===== MAKALE SSS AKORDEONU =====
   Gezi 2026-10-04: beslenme makale gövdelerindeki `.qa-list > .qa` (donör gövdesi, arındırıcıdan
   geçer) için işleyici yoktu. `.qa-body{max-height:0}` olduğundan dört cevabın dördü de 0 px
   yükseklikteydi; başlığa tıklamak hiçbir şey yapmıyordu.

   Desen `program-gun-akordeonu.js` ile aynı (Diet'in kendi akordeonu): aynı anda tek soru açık,
   gövdede `open` taşıyan (yoksa ilk) soru açık başlar, yükseklik maxHeight ile ölçülür,
   `resize`ta yeniden ölçülür, kapalı gövde `inert`. */
(function(){
  [].slice.call(document.querySelectorAll('.qa-list')).forEach(function(liste){
    var sorular=[].slice.call(liste.querySelectorAll(':scope > .qa'));
    if(!sorular.length)return;

    function govde(qa){return qa.querySelector('.qa-body');}
    function baslik(qa){return qa.querySelector('.qa-head');}
    function setH(qa){var b=govde(qa);if(b)b.style.maxHeight=b.scrollHeight+'px';}
    function ac(qa){
      qa.classList.add('open');
      if(baslik(qa))baslik(qa).setAttribute('aria-expanded','true');
      if(govde(qa))govde(qa).removeAttribute('inert');
      setH(qa);
    }
    function kapa(qa){
      qa.classList.remove('open');
      if(baslik(qa))baslik(qa).setAttribute('aria-expanded','false');
      var b=govde(qa);if(b){b.style.maxHeight='0px';b.setAttribute('inert','');}
    }

    sorular.forEach(function(qa){
      var h=baslik(qa);if(!h)return;
      h.addEventListener('click',function(){
        var acikti=qa.classList.contains('open');
        sorular.forEach(kapa);
        if(!acikti)ac(qa);
      });
    });

    var ilk=sorular.filter(function(qa){return qa.classList.contains('open');})[0]||sorular[0];
    requestAnimationFrame(function(){sorular.forEach(function(qa){if(qa!==ilk)kapa(qa);});ac(ilk);});

    var t;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){
      sorular.forEach(function(qa){if(qa.classList.contains('open'))setH(qa);});},120);});
  });
})();
