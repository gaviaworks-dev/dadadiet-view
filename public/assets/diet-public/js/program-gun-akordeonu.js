/* ===== GÜN PLANI AKORDEONU =====
   Donör: https://gaviaworks-dev.github.io/DadaMentor/Diet/program__dengeli-beslenme.html
   (satır içi <script>, birebir kopya — yalnız dosyaya alındı, tek satırı değişmedi).

   Diet'in kendi akordeon JS'i, BİREBİR desen: `_p/faq-list.blade.php` ve
   `articles/pages/beslenme-ipuclari/detay.blade.php`. Aynı anda TEK gün açık,
   ilk gün açık, yükseklik maxHeight ile ölçülür, `resize`ta yeniden ölçülür.
   Kütüphane yok. Klavye erişimi başlığın gerçek <button> olmasından gelir.

   KANONA EK — `inert`: kapalı günün gövdesi `max-height:0` ile GÖRÜNMEZ ama
   DOM'da durur; içine sonradan bir bağlantı/düğme girerse görünmeyen öğeye
   tab atlar ve ekran okuyucu kapalı günü de okur. `inert` ikisini birden
   kapatır. Metin akışını ve `innerText`i etkilemez (ölçüldü). */
(function(){
  var kok=document.getElementById('progDays');
  if(!kok)return;
  var gunler=[].slice.call(kok.querySelectorAll('.dp'));
  if(!gunler.length)return;

  function govde(dp){return dp.querySelector('.dp-body');}
  function setH(dp){var b=govde(dp);b.style.maxHeight=b.scrollHeight+'px';}
  function ac(dp){
    dp.classList.add('open');
    dp.querySelector('.dp-head').setAttribute('aria-expanded','true');
    govde(dp).removeAttribute('inert');
    setH(dp);
  }
  function kapa(dp){
    dp.classList.remove('open');
    dp.querySelector('.dp-head').setAttribute('aria-expanded','false');
    var b=govde(dp);b.style.maxHeight='0px';b.setAttribute('inert','');
  }

  gunler.forEach(function(dp){
    dp.querySelector('.dp-head').addEventListener('click',function(){
      var acikti=dp.classList.contains('open');
      gunler.forEach(kapa);
      if(!acikti)ac(dp);
    });
  });

  requestAnimationFrame(function(){
    gunler.forEach(function(dp,i){if(i!==0)kapa(dp);});
    ac(gunler[0]);
  });

  var t;window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){
    gunler.forEach(function(dp){if(dp.classList.contains('open'))setH(dp);});},120);});
})();
