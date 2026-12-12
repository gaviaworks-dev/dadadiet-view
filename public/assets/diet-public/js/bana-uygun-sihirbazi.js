/* Kaynak: https://gaviaworks-dev.github.io/DadaMentor/Diet/bana-uygun-olani-bul.html sayfa betiği — akış, yönlendirme
   kuralı ve kart kalıbı BİREBİR. Değişiklikler: kartlar (`REC`), etiketler ve metinler sayfadaki `#buAyar` JSON'undan
   gelir (TR/EN, hedefler gerçek rotalar — `BanaUygunController`); o dilde yayında olmayan kart ayarda yoktur ve
   atlanır; "Sonucu Kaydet" (hedefi yok) ile ekran görüntüsü parametreleri (`?result=1`, `?ozel=1`, `?step=N`) taşınmadı. */
(function(){
  var ayarEl=document.getElementById('buAyar');
  if(!ayarEl)return;
  var AYAR=JSON.parse(ayarEl.textContent);
  var FIELD={1:['amac'],2:['hedef'],3:['duzen'],4:['tercih','ozel']};
  var MAX=4;
  var state={amac:null,hedef:null,duzen:null,tercih:null,ozel:null};
  var cur=1;

  var form=document.getElementById('wzForm');
  var result=document.getElementById('wzResult');
  var steps=Array.prototype.slice.call(document.querySelectorAll('.wz-step'));
  var panes=Array.prototype.slice.call(document.querySelectorAll('.wz-pane'));
  var backBtn=document.getElementById('wzBack');
  var nextBtn=document.getElementById('wzNext');
  var progTxt=document.getElementById('wzProg');

  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}

  /* ---- sitede GERÇEKTEN var olan hedefler; yeni sayfa uydurulmaz ---- */
  var REC=AYAR.oneriler;
  var M=AYAR.metinler;

  var AMAC_LBL=AYAR.etiketler.amac;
  var AMAC_ICO={bilgi:'fa-book-open',hesap:'fa-calculator',program:'fa-clipboard-list',uzman:'fa-user-doctor'};
  var HEDEF_LBL=AYAR.etiketler.hedef;
  var HEDEF_ICO={dengeli:'fa-scale-balanced',kilo:'fa-weight-scale',sporcu:'fa-person-running',bitkisel:'fa-leaf',kesif:'fa-compass'};
  var DUZEN_LBL=AYAR.etiketler.duzen;
  var TERCIH_LBL=AYAR.etiketler.tercih;
  var OZEL_LBL=AYAR.etiketler.ozel;

  /* ---- seçenek tıklama ---- */
  document.querySelectorAll('.wz-opts').forEach(function(grp){
    var field=grp.getAttribute('data-field');
    grp.querySelectorAll('.wz-opt').forEach(function(opt){
      opt.addEventListener('click',function(){
        grp.querySelectorAll('.wz-opt').forEach(function(o){o.classList.remove('selected');o.setAttribute('aria-checked','false');});
        opt.classList.add('selected');opt.setAttribute('aria-checked','true');
        state[field]=opt.getAttribute('data-val');
        syncNav();
      });
    });
  });

  steps.forEach(function(st){
    st.addEventListener('click',function(){
      var n=parseInt(st.getAttribute('data-step'),10);
      if(n<cur)goStep(n);
    });
  });

  function ready(n){ return FIELD[n].every(function(f){return !!state[f];}); }
  function syncSteps(){
    steps.forEach(function(st){
      var n=parseInt(st.getAttribute('data-step'),10);
      st.classList.toggle('done',n<cur);
      st.classList.toggle('current',n===cur);
      st.disabled=!(n<cur);
      if(n===cur)st.setAttribute('aria-current','step'); else st.removeAttribute('aria-current');
    });
  }
  function syncNav(){
    nextBtn.disabled=!ready(cur);
    nextBtn.innerHTML=esc(cur===MAX?M.sonuc:M.ileri)+' <i class="fa-solid fa-arrow-right"></i>';
    if(cur===1)backBtn.setAttribute('hidden',''); else backBtn.removeAttribute('hidden');
    progTxt.textContent=M.adim.split(':n').join(cur).split(':max').join(MAX);
  }
  function showPane(n,focus){
    panes.forEach(function(p){p.classList.toggle('active',parseInt(p.getAttribute('data-pane'),10)===n);});
    if(focus){var h=document.getElementById('wzH'+n);if(h)h.focus();}
  }
  function goStep(n,focus){ cur=n;syncSteps();syncNav();showPane(n,focus!==false); }

  backBtn.addEventListener('click',function(){if(cur>1)goStep(cur-1);});
  nextBtn.addEventListener('click',function(){
    if(!ready(cur))return;
    if(cur<MAX)goStep(cur+1); else finish();
  });

  /* ---- yönlendirme kuralı ---- */
  /* Kapsama K5: panelde değişmiş kural varsa (`AYAR.kurallar`) sırayla denenir, koşulu tutan ilk kural kartları ve
     gerekçeyi seçer (koşul boşsa herhangi; `ozel` true = alerji/sağlık işaretli). Yoksa aşağıdaki dallar — kuralların
     tohumu bunların birebir kopyası. */
  var NEDEN={ozel:'nedenOzel',bilgi:'nedenBilgi',hesap:'nedenHesap',program:'nedenProgram',uzman:'nedenUzman'};
  function kuralTutar(k,s,ozel){
    return (k.amac==null||k.amac===s.amac)&&(k.hedef==null||k.hedef===s.hedef)&&(k.duzen==null||k.duzen===s.duzen)&&(k.ozel==null||k.ozel===ozel);
  }
  function planla(){
    var s=state, ozel=(s.ozel&&s.ozel!=='yok');
    var primary, why, others=[];
    var kural=null;
    if(AYAR.kurallar){
      for(var n=0;n<AYAR.kurallar.length;n++){ if(kuralTutar(AYAR.kurallar[n],s,!!ozel)){ kural=AYAR.kurallar[n]; break; } }
    }

    if(kural){
      primary=kural.b;
      why=M[NEDEN[kural.g]]||'';
      others=kural.i.slice();
      if(kural.ek==='kisa')why+=' '+M.nedenKisa;
    }else if(ozel){
      // Alerji / sağlık durumu → kişisel tıbbi öneri ÜRETİLMEZ, profesyonele yönlendirilir.
      primary='dytBul';
      why=M.nedenOzel;
      others=['dytDizin','rehber','araclar'];
    }else if(s.amac==='bilgi'){
      primary = s.hedef==='bitkisel' ? 'protein' : 'rehber';
      why=M.nedenBilgi;
      others=['beslenme','kutuphane','test'];
    }else if(s.amac==='hesap'){
      primary = s.hedef==='kilo' ? 'kalori'
              : s.hedef==='sporcu' ? 'makro'
              : s.hedef==='bitkisel' ? 'protein'
              : s.hedef==='dengeli' ? 'bki' : 'araclar';
      why=M.nedenHesap;
      others=['araclar','su','test'];
    }else if(s.amac==='program'){
      primary='programBul';
      why=M.nedenProgram;
      others=[ s.hedef==='bitkisel'?'vegan':(s.duzen==='kisa'?'ogrenci':'programlar'), 'programlar', 'kalori'];
    }else{
      primary='dytBul';
      why=M.nedenUzman;
      others=['dytDizin','programBul','araclar'];
    }

    if(!kural&&!ozel&&s.duzen==='kisa'&&s.amac==='program'){
      why+=' '+M.nedenKisa;
    }
    // o dilde yayında olmayan birincil kart → ailesinin dizini
    if(!REC[primary])primary = s.amac==='hesap' ? 'araclar' : 'rehber';
    // birincil öneriyi ikincillerden çıkar, üçe tamamla
    var pool=['araclar','rehber','beslenme','kutuphane','programlar','programBul','dytDizin','test','kalori'];
    others=others.filter(function(k,i,a){return REC[k]&&k!==primary&&a.indexOf(k)===i;});
    pool.forEach(function(k){ if(REC[k]&&others.length<3&&k!==primary&&others.indexOf(k)<0)others.push(k); });
    return {primary:primary,why:why,others:others.slice(0,3)};
  }

  function card(k){
    var r=REC[k];
    return '<a class="calc-card" href="'+esc(r.h).replace(/"/g,'&quot;')+'">'
      +'<span class="calc-ico"><i class="fa-solid '+r.ico+'"></i></span>'
      +'<div><h4>'+esc(r.t)+'</h4><p>'+esc(r.d)+'</p></div>'
      +'<span class="go"><i class="fa-solid fa-arrow-right"></i></span></a>';
  }
  function pill(ico,txt){return '<span class="wz-pill"><i class="fa-solid '+ico+'"></i> '+esc(txt)+'</span>';}

  function finish(){
    var p=planla();
    var pills='';
    if(state.amac)pills+=pill(AMAC_ICO[state.amac],AMAC_LBL[state.amac]);
    if(state.hedef)pills+=pill(HEDEF_ICO[state.hedef],HEDEF_LBL[state.hedef]);
    if(state.duzen)pills+=pill('fa-clock',DUZEN_LBL[state.duzen]);
    if(state.tercih)pills+=pill('fa-utensils',TERCIH_LBL[state.tercih]);
    if(state.ozel&&state.ozel!=='yok')pills+=pill('fa-triangle-exclamation',OZEL_LBL[state.ozel]);
    document.getElementById('wzSumPills').innerHTML=pills;

    document.getElementById('wzResWhy').textContent=p.why;
    document.getElementById('wzPrimary').innerHTML=card(p.primary);
    document.getElementById('wzSecondary').innerHTML=p.others.map(card).join('');

    var relax=document.getElementById('wzRelax');
    if(state.ozel&&state.ozel!=='yok'){
      document.getElementById('wzRelaxTxt').innerHTML=M.ozelUyari;
      relax.removeAttribute('hidden');
    }else{
      relax.setAttribute('hidden','');
    }

    form.style.display='none';
    result.classList.add('active');
    var rh=document.getElementById('wzResH');if(rh)rh.focus();
    var card0=document.querySelector('.wz-card');
    if(card0&&card0.scrollIntoView)card0.scrollIntoView({behavior:'smooth',block:'start'});
  }

  function restart(){
    state={amac:null,hedef:null,duzen:null,tercih:null,ozel:null};
    document.querySelectorAll('.wz-opt.selected').forEach(function(o){o.classList.remove('selected');o.setAttribute('aria-checked','false');});
    result.classList.remove('active');
    form.style.display='';
    goStep(1,false);
    var c=document.querySelector('.wz-card');
    if(c&&c.scrollIntoView)c.scrollIntoView({behavior:'smooth',block:'start'});
  }
  document.getElementById('wzRestart').addEventListener('click',restart);

  syncSteps();syncNav();
})();
