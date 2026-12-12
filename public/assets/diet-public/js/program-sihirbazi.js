/* Program sihirbazları — `/programini-bul` ve `/sureye-gore` ORTAK betiği.
   Canlının sayfa betiği (seçim, adım yolu, geri, baştan başla) — iki bilinçli sapmayla
   (Beyar, 2026-09-14; docs/HANDOFF.md "Bilinçli sapmalar"):
   1) Seçenek tıklanınca adım tamamlanmışsa GECIKME ms sonra sonraki adıma geçilir; canlıda "İleri"ye
      basılıyor. Seçim o sürede seçili görünür; bu arada Geri'ye ya da adım yoluna basılırsa geçiş
      iptal. Son adımda geçiş yok, sonuç için "Programları Gör"e basılır — Gastro `bugun-ne-pisirsem`
      son adımı böyle (ölçüldü). "İleri" düğmesi DOM'da kalır; JS açıkken son adım dışında görünmez
      (`visibility`, yerleşim kaymasın), JS kapalıyken form düğmesi olarak çalışır (`SihirbazAkisi`).
   2) Eşleştirme sunucuda: son adım `#wzGonder` formunu tüm cevaplarla gönderir.
   Geri dönmek ileri adımların cevaplarını silmez; o adıma yeniden gelince seçim görünür.
   Sayfaya özgü ayar `<script type="application/json" id="wzAyar">`: `alanlar` (adım → alanlar, canlı
   `FIELD`) ve `etiketler` (ileri · sonuc · adim ":n / :max").
   Revize 25 Eki m.11 (yalnız Programını Bul; Süreye Göre'de ayar ve öğe yok, davranış aynı): `sureler` (hedef → sunulan
   süreler, sırasıyla) — süre kartları seçili hedefe göre gizlenir/sıralanır, hedefin sunmadığı seçili süre düşer, kısa planı
   olmayan hedefin gerekçe kutusu açılır; `#wzAlerjen` "Besin alerjim var" seçiliyken açılır, içindeki `data-coklu` kartlar
   onay kutusudur (çoklu seçim, otomatik geçiş yok). */
(function(){
  var GECIKME=300;
  var ayarEl=document.getElementById('wzAyar');
  if(!ayarEl)return;
  var ayar=JSON.parse(ayarEl.textContent);
  var FIELD=ayar.alanlar;
  var MAX=Object.keys(FIELD).length;
  var LBL_NEXT=ayar.etiketler.ileri, LBL_SEE=ayar.etiketler.sonuc, LBL_PROG=ayar.etiketler.adim;

  function bosDurum(){
    var s={};
    Object.keys(FIELD).forEach(function(n){ FIELD[n].forEach(function(f){ s[f]=null; }); });
    return s;
  }
  var state=bosDurum();

  var form=document.getElementById('wzForm');
  var result=document.getElementById('wzResult');
  var gonder=document.getElementById('wzGonder');
  var steps=Array.prototype.slice.call(document.querySelectorAll('.wz-step'));
  var panes=Array.prototype.slice.call(document.querySelectorAll('.wz-pane'));
  var backBtn=document.getElementById('wzBack');
  var nextBtn=document.getElementById('wzNext');
  var progTxt=document.getElementById('wzProg');
  var active=document.querySelector('.wz-pane.active');
  var cur=active?parseInt(active.getAttribute('data-pane'),10):1;
  var gecis=null;

  function input(name){ return gonder.querySelector('input[name="'+name+'"]'); }

  var SURELER=ayar.sureler||null;
  // Sunulan seçenekler: listede olmayan kart gizli, sıra listeninki; gizlenen seçili kart düşer.
  function sunulanlar(field,liste){
    var grp=document.querySelector('.wz-opts[data-field="'+field+'"]');
    if(grp)grp.querySelectorAll('.wz-opt').forEach(function(opt){
      var i=liste?liste.indexOf(opt.getAttribute('data-val')):0;
      opt.hidden=i<0;
      opt.style.order=liste?(i<0?99:i):'';
      if(i<0&&opt.classList.contains('selected')){opt.classList.remove('selected');opt.setAttribute('aria-checked','false');state[field]=null;input(field).value='';}
    });
  }
  function sureleriUygula(){
    if(!SURELER)return;
    sunulanlar('sure',state.hedef?(SURELER[state.hedef]||[]):null);
    document.querySelectorAll('[data-hedef-gerekce]').forEach(function(el){el.hidden=el.getAttribute('data-hedef-gerekce')!==state.hedef;});
  }
  function alerjenPaneli(){
    var p=document.getElementById('wzAlerjen');
    if(p)p.hidden=state.ozel!=='alerji';
  }
  document.querySelectorAll('.wz-opts[data-coklu] .wz-coklu-girdi').forEach(function(kutu){
    kutu.addEventListener('change',function(){ kutu.closest('.wz-opt').classList.toggle('selected',kutu.checked); });
  });

  document.querySelectorAll('.wz-opts:not([data-coklu])').forEach(function(grp){
    var field=grp.getAttribute('data-field');
    var sec=grp.querySelector('.wz-opt.selected');
    if(sec)state[field]=sec.getAttribute('data-val');
    grp.querySelectorAll('.wz-opt').forEach(function(opt){
      opt.addEventListener('click',function(e){
        e.preventDefault();
        grp.querySelectorAll('.wz-opt').forEach(function(o){o.classList.remove('selected');o.setAttribute('aria-checked','false');});
        opt.classList.add('selected');opt.setAttribute('aria-checked','true');
        state[field]=opt.getAttribute('data-val');
        input(field).value=state[field];
        if(field==='hedef')sureleriUygula();
        if(field==='ozel')alerjenPaneli();
        syncNav();
        if(cur<MAX&&ready(cur)){
          var adimda=cur;
          clearTimeout(gecis);
          gecis=setTimeout(function(){ gecis=null; if(cur===adimda&&ready(cur))goStep(cur+1); },GECIKME);
        }
      });
    });
  });

  steps.forEach(function(st){
    st.addEventListener('click',function(e){
      e.preventDefault();
      var n=parseInt(st.getAttribute('data-step'),10);
      if(n<cur){iptal();showForm();goStep(n);}
    });
  });

  function iptal(){ clearTimeout(gecis); gecis=null; }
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
    // `.wz-next{transition:.2s}` visibility'ye de uygulanır; görünme anında olsun diye geçişsiz.
    nextBtn.style.transition='none';
    nextBtn.style.visibility=cur===MAX?'':'hidden';
    void nextBtn.offsetWidth;
    nextBtn.style.transition='';
    nextBtn.innerHTML=(cur===MAX?LBL_SEE:LBL_NEXT)+' <i class="fa-solid fa-arrow-right"></i>';
    if(cur===1)backBtn.setAttribute('hidden',''); else backBtn.removeAttribute('hidden');
    progTxt.textContent=LBL_PROG.split(':n').join(cur).split(':max').join(MAX);
    input('adim').value=cur;
  }
  function showPane(n,focus){
    panes.forEach(function(p){p.classList.toggle('active',parseInt(p.getAttribute('data-pane'),10)===n);});
    if(focus){var h=document.getElementById('wzH'+n);if(h)h.focus();}
  }
  function goStep(n,focus){ cur=n;syncSteps();syncNav();showPane(n,focus!==false); }
  function showForm(){ result.classList.remove('active');form.style.display=''; }

  backBtn.addEventListener('click',function(e){e.preventDefault();iptal();if(cur>1)goStep(cur-1);});
  nextBtn.addEventListener('click',function(e){
    e.preventDefault();
    if(!ready(cur))return;
    iptal();
    if(cur<MAX)goStep(cur+1); else finish();
  });

  /* Eşleştirme sunucuda: cevaplar gizli forma yazılı, son adımdan gönderilir. */
  function finish(){
    Object.keys(state).forEach(function(f){ input(f).value=state[f]||''; });
    input('adim').value=MAX;
    // Düğmenin kendi `yon=ileri` değeri disabled iken forma girmez; gizli alanla taşınır.
    var y=input('yon');
    if(!y){y=document.createElement('input');y.type='hidden';y.name='yon';gonder.appendChild(y);}
    y.value='ileri';
    nextBtn.disabled=true;
    gonder.submit();
  }

  function restart(){
    iptal();
    state=bosDurum();
    Object.keys(state).forEach(function(f){ input(f).value=''; });
    document.querySelectorAll('.wz-opt.selected').forEach(function(o){o.classList.remove('selected');o.setAttribute('aria-checked','false');});
    document.querySelectorAll('.wz-coklu-girdi').forEach(function(k){k.checked=false;});
    sureleriUygula();alerjenPaneli();
    showForm();
    goStep(1,false);
    var c=document.querySelector('.wz-card');
    if(c&&c.scrollIntoView)c.scrollIntoView({behavior:'smooth',block:'start'});
  }
  document.getElementById('wzRestart').addEventListener('click',restart);

  sureleriUygula();alerjenPaneli();
  syncSteps();syncNav();
  if(result.classList.contains('active')){
    var rh=document.getElementById('wzResH');if(rh)rh.focus({preventScroll:true});
    var c=document.querySelector('.wz-card');
    if(c&&c.scrollIntoView)c.scrollIntoView({block:'start'});
  }
})();
