/* kaynak: DadaGastro@9c7ce22275:public/varliklar/reference/pro/pro.js (ilk IIFE: "SSS akordeon", ref pro-v1.html) · uyarlama:
   yalnız akordeon taşındı. G'nin PRO-GATE bloğu (`#proGate` penceresi, `[data-pro-gate]`) Diet sayfasında açacağı gerçek bir
   kilit olmadığı için bağlanmaz (demo kartı karşılaştırmaya bağlantı); "Tüm özellikler" (`.pro-expand-btn`) G canlısında da
   basılmıyor. Davranış DEĞİŞMEDİ. */
(function(){
  document.querySelectorAll('.faq-q').forEach(function(q){
    q.addEventListener('click',function(){
      var item=q.closest('.faq-item');
      var open=item.classList.toggle('open');
      var a=item.querySelector('.faq-a');
      a.style.maxHeight=open ? a.scrollHeight+'px' : '';
    });
  });
})();
