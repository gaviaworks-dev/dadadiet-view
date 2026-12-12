/* /arama sayfa betiği — donör https://gaviaworks-dev.github.io/DadaMentor/Diet/d-arama.html sayfa betiğinin
   davranış kısmı. Sonuçları, sayaçları, boş/sonuçsuz durumu ve başlangıç sekmesini SUNUCU basıyor
   (`AramaController`, `?q=&tab=`); donördeki havuz motoru ve durum makinesi bu yüzden yok.
   Burada kalanlar (donörle aynı):
     · sekme geçişi (`#fsTabbar .sekme[data-tab]`) — pano göster/gizle + `history.replaceState` ile `tab`
     · son aramalar — localStorage `dd_diet_recent` (en çok 6), `#fsRecentCol` boşsa gizli
     · `[data-q]` çip / son arama satırı → `?q=` ile arama
     · öneri kutusu (`#fsAc`, combobox) — klavye (↑ ↓ Enter Esc Home End), ARIA. Kutu boşken son + popüler
       aramalar; yazınca "… için ara" + içerik önerileri (donörün havuzu yerine `AramaController::oneri`,
       ≥2 harf, 300ms gecikme, sorgu başına önbellek, eski istek AbortController ile iptal). Hata ya da 429
       dönerse öneriler eşleşen son/popüler aramalara düşer.
   Sayfaya özgü ayar `<script type="application/json" id="fsAyar">`: `aramaUrl`, `oneriUrl`, `metin`. */
(function(){
  var ayarEl=document.getElementById('fsAyar');
  if(!ayarEl)return;
  var ayar=JSON.parse(ayarEl.textContent);
  var M=ayar.metin;

  var trMap={'ı':'i','İ':'i','I':'i','Ş':'s','ş':'s','Ğ':'g','ğ':'g','Ü':'u','ü':'u','Ö':'o','ö':'o','Ç':'c','ç':'c','â':'a','î':'i','û':'u'};
  function norm(s){return (s||'').replace(/[ıİIŞşĞğÜüÖöÇçâîû]/g,function(m){return trMap[m]||m;}).toLowerCase().replace(/\s+/g,' ').trim();}
  function esc(s){return (s||'').replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m];});}
  function hi(text,qn){
    if(!qn)return esc(text);
    var i=norm(text).indexOf(qn);
    if(i<0)return esc(text);
    return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+qn.length))+'</mark>'+esc(text.slice(i+qn.length));
  }
  function git(qq){location.href=ayar.aramaUrl+(qq?'?q='+encodeURIComponent(qq):'');}

  /* ---- sekmeler ---- */
  var tabEls=document.querySelectorAll('#fsTabbar .sekme');
  var panes=document.querySelectorAll('.sonuc-pano[data-pane]');
  function activate(name){
    tabEls.forEach(function(t){
      var on=t.getAttribute('data-tab')===name;
      t.classList.toggle('aktif',on);
      t.setAttribute('aria-selected',on?'true':'false');
    });
    panes.forEach(function(p){p.hidden=p.getAttribute('data-pane')!==name;});
  }
  tabEls.forEach(function(t){
    t.addEventListener('click',function(){
      var name=t.getAttribute('data-tab');
      activate(name);
      var uu=new URLSearchParams(location.search);
      if(name==='tumu')uu.delete('tab');else uu.set('tab',name);
      uu.delete('sayfa'); /* öteki sekmenin panosu 1. sayfasıyla basılı (sayfalama revizesi, 26 Eki) */
      history.replaceState(null,'',location.pathname+(uu.toString()?'?'+uu.toString():''));
    });
  });

  /* ---- son aramalar — gerçek localStorage geçmişi, uydurma yok ---- */
  var RKEY='dd_diet_recent';
  function readRecentLS(){try{var r=JSON.parse(localStorage.getItem(RKEY)||'[]');return Array.isArray(r)?r.filter(function(x){return x&&x.q;}):[];}catch(e){return [];}}
  function writeRecent(qq){
    qq=(qq||'').trim();if(!qq)return;
    try{
      var arr=readRecentLS().filter(function(x){return norm(x.q)!==norm(qq);});
      arr.unshift({q:qq,t:Date.now()});
      localStorage.setItem(RKEY,JSON.stringify(arr.slice(0,6)));
    }catch(e){}
  }
  function relTime(t){var d=Date.now()-(t||0),day=86400000;if(d<3600000)return M.azOnce;if(d<day)return M.bugun;if(d<2*day)return M.dun;return M.gunOnce.replace(':n',Math.floor(d/day));}
  function renderRecent(){
    var col=document.getElementById('fsRecentCol'),boxr=document.getElementById('fsRecent');
    if(!boxr)return;
    var arr=readRecentLS();
    if(!arr.length){if(col)col.style.display='none';boxr.innerHTML='';return;}
    if(col)col.style.display='';
    boxr.innerHTML=arr.map(function(r){
      return '<div class="son-arama-satir" data-q="'+esc(r.q)+'"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i><span class="terim">'+esc(r.q)+'</span><span class="ne-zaman">'+relTime(r.t)+'</span><i class="fa-solid fa-arrow-right ok" aria-hidden="true"></i></div>';
    }).join('');
  }
  renderRecent();

  /* ---- öneri kutusu (combobox) ---- */
  var input=document.getElementById('fsInput');
  var box=document.getElementById('fsForm');
  (function(){
    var ac=document.getElementById('fsAc');
    var list=document.getElementById('fsAcList');
    var status=document.getElementById('fsAcStatus');
    if(!box||!ac||!list||!input)return;

    function readPopular(){var out=[];document.querySelectorAll('#fsPopChips .cip[data-q]').forEach(function(c){out.push(c.getAttribute('data-q'));});return out.slice(0,8);}
    function readRecent(){return readRecentLS().map(function(r){return r.q;});}

    var items=[],active=-1;
    function render(groups){
      items=[];active=-1;
      var html='';
      groups.forEach(function(g){
        if(!g.rows.length)return;
        html+='<div class="oneri-grup" aria-hidden="true"><i class="fa-solid '+g.icon+'"></i>'+esc(g.label);
        if(g.clear)html+='<button type="button" class="oneri-temizle" data-clear="1">'+esc(M.temizle)+'</button>';
        html+='</div>';
        g.rows.forEach(function(r){
          var idx=items.length;items.push(r);
          var icoStyle=r.img?' style="background-image:url(\''+esc(r.img)+'\');border-color:transparent"':'';
          var icoInner=r.img?'':'<i class="fa-solid '+esc(r.icon)+'"></i>';
          var badge=r.rozet?'<span class="oneri-rozet"><i class="fa-solid '+esc(r.rozetIkon)+'"></i>'+esc(r.rozet)+'</span>':'';
          var sub=r.sub?'<span class="oneri-alt">'+esc(r.sub)+'</span>':'';
          var tg=r.href?'a':'div';
          var hrefAttr=r.href?' href="'+esc(r.href)+'" tabindex="-1"':'';
          html+='<'+tg+' class="oneri-kalem'+(r.cls||'')+'" role="option" id="fs-opt-'+idx+'" data-type="'+esc(r.type||'q')+'" data-idx="'+idx+'" aria-selected="false"'+hrefAttr+'>'
              +'<span class="oneri-ikon"'+icoStyle+'>'+icoInner+'</span>'
              +'<span class="oneri-govde"><span class="oneri-baslik">'+(r.html||esc(r.t))+'</span>'+sub+'</span>'+badge+'</'+tg+'>';
        });
      });
      if(!groups.some(function(g){return g.rows.length;})){
        html='<div class="oneri-bos">'+M.oneriYok+'</div>';
      }
      list.innerHTML=html;
    }
    /* yedek öneriler — uç yoksa / hata / 429: eşleşen son ve popüler aramalar */
    function yerelOneriler(qq){
      var qn=norm(qq);
      var seen={},rows=[];
      readRecent().map(function(x){return {q:x,icon:'fa-clock-rotate-left'};})
        .concat(readPopular().map(function(x){return {q:x,icon:'fa-fire'};}))
        .forEach(function(r){
          var k=norm(r.q);
          if(seen[k]||k.indexOf(qn)<0||k===qn)return;
          seen[k]=1;
          rows.push({icon:r.icon,t:r.q,html:hi(r.q,qn),q:r.q});
        });
      return rows.slice(0,7);
    }
    function icerikOnerileri(qq,liste){
      var qn=norm(qq);
      return liste.map(function(o){
        return {type:o.sekme||o.tur,t:o.baslik,html:hi(o.baslik,qn),sub:o.aciklama,img:o.gorsel,icon:o.ikon,rozet:o.rozet,rozetIkon:o.ikon,href:o.url,q:o.baslik};
      });
    }
    function buildQuery(qq,oneriRows){
      var head=[{cls:' sorgu',icon:'fa-magnifying-glass',t:qq,html:M.icinAra.replace(':q','<b>'+esc(qq)+'</b>'),sub:M.tumSonuclar,q:qq}];
      render([{label:M.arama,icon:'fa-magnifying-glass',rows:head},{label:M.oneriler,icon:'fa-wand-magic-sparkles',rows:oneriRows}]);
    }

    /* ---- sunucu önerileri: 300ms gecikme · önbellek · AbortController ---- */
    var onbellek={},zamanlayici=null,denetci=null;
    function oneriGetir(qq){
      clearTimeout(zamanlayici);
      if(denetci){denetci.abort();denetci=null;}
      if(!ayar.oneriUrl||qq.length<2||!window.fetch)return;
      zamanlayici=setTimeout(function(){
        var d=window.AbortController?new AbortController():null;
        denetci=d;
        fetch(ayar.oneriUrl+'?q='+encodeURIComponent(qq),{headers:{'Accept':'application/json'},signal:d?d.signal:undefined})
          .then(function(r){if(!r.ok)throw new Error(String(r.status));return r.json();})
          .then(function(veri){
            onbellek[qq]=icerikOnerileri(qq,veri.oneriler||[]);
            if(input.value.trim()===qq&&isOpen()){buildQuery(qq,onbellek[qq]);announce();}
          })
          .catch(function(e){
            if(e&&e.name==='AbortError')return;
            if(input.value.trim()===qq&&isOpen()){buildQuery(qq,yerelOneriler(qq));announce();}
          })
          .then(function(){if(denetci===d)denetci=null;});
      },300);
    }
    function buildDefault(){
      var recent=readRecent().map(function(qq){return {icon:'fa-clock-rotate-left',t:qq,q:qq};});
      var pop=readPopular().map(function(qq){return {icon:'fa-fire',t:qq,q:qq};});
      render([{label:M.sonAramalar,icon:'fa-clock-rotate-left',clear:recent.length>0,rows:recent},{label:M.populer,icon:'fa-fire',rows:pop}]);
    }
    function announce(){status.textContent=items.length?M.listelendi.replace(':n',items.length):M.yok;}
    var hero=document.getElementById('fsTop');
    function open(){box.classList.add('oneri-acik');if(hero)hero.classList.add('oneri-acik');input.setAttribute('aria-expanded','true');announce();}
    function close(){box.classList.remove('oneri-acik');if(hero)hero.classList.remove('oneri-acik');input.setAttribute('aria-expanded','false');setActive(-1);}
    function isOpen(){return box.classList.contains('oneri-acik');}
    function setActive(i){
      var opts=list.querySelectorAll('.oneri-kalem');
      if(active>=0&&opts[active]){opts[active].classList.remove('etkin');opts[active].setAttribute('aria-selected','false');}
      active=i;
      if(i>=0&&opts[i]){opts[i].classList.add('etkin');opts[i].setAttribute('aria-selected','true');input.setAttribute('aria-activedescendant',opts[i].id);opts[i].scrollIntoView({block:'nearest'});}
      else{input.removeAttribute('aria-activedescendant');}
    }
    function choose(i){var r=items[i];if(!r)return;writeRecent(r.q);if(r.href){location.href=r.href;return;}git(r.q);}
    function fill(){
      var v=input.value.trim();
      if(!v.length){oneriGetir('');buildDefault();open();return;}
      if(onbellek[v]){buildQuery(v,onbellek[v]);}
      else if(ayar.oneriUrl&&v.length>=2){buildQuery(v,[]);oneriGetir(v);}
      else{buildQuery(v,yerelOneriler(v));}
      open();
    }
    var deb;
    function onInput(){clearTimeout(deb);deb=setTimeout(fill,150);}
    input.addEventListener('input',onInput);
    input.addEventListener('focus',fill);
    input.addEventListener('keydown',function(e){
      var n=items.length;
      if(e.key==='ArrowDown'){e.preventDefault();if(!isOpen()){onInput();return;}if(n)setActive((active+1)%n);}
      else if(e.key==='ArrowUp'){e.preventDefault();if(n)setActive(active<=0?n-1:active-1);}
      else if(e.key==='Enter'){if(isOpen()&&active>=0){e.preventDefault();choose(active);}}
      else if(e.key==='Escape'){if(isOpen()){e.preventDefault();close();}}
      else if(e.key==='Home'){if(isOpen()&&n){e.preventDefault();setActive(0);}}
      else if(e.key==='End'){if(isOpen()&&n){e.preventDefault();setActive(n-1);}}
    });
    list.addEventListener('mousemove',function(e){var opt=e.target.closest('.oneri-kalem');if(!opt)return;var i=+opt.getAttribute('data-idx');if(i!==active)setActive(i);});
    list.addEventListener('mousedown',function(e){
      if(e.target.closest('[data-clear]')){e.preventDefault();try{localStorage.removeItem(RKEY);}catch(e2){}renderRecent();buildDefault();return;}
      var opt=e.target.closest('.oneri-kalem');if(!opt)return;e.preventDefault();choose(+opt.getAttribute('data-idx'));
    });
    document.addEventListener('mousedown',function(e){if(!box.contains(e.target))close();});
  })();

  /* ---- form gönderimi + çip / son arama köprüleri ---- */
  if(box)box.addEventListener('submit',function(){if(input)writeRecent(input.value);});
  document.addEventListener('click',function(e){
    var c=e.target.closest('[data-q]');
    if(c&&!c.closest('.oneri-kalem')){var dq=c.getAttribute('data-q');writeRecent(dq);git(dq);}
  });
})();
