/* V2 Danışanlarım (F4a panel-danisan). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-a-danisanlar.js.
   Prototipte liste demo durumundan çizilir; sekme, arama, Paket/Takip süzgeci ve sayfalama istemcide süzer. Canlıda liste sunucuda
   (`DanisanListesi`); burada yalnız prototipin istemci davranışının canlı karşılığı kalır:
   · arama: yazmayı 400 ms bekleyip `q` ile sayfayı yeniden ister (kitin anlık satır süzmesi bu arada çalışır);
   · Paket / Takip çipi: `suz[paket]` / `suz[takip]` ile yeniden ister ("Tümü" süzgeci kaldırır); Temizle bütün süzgeçleri ve aramayı kaldırır;
   · Kolonlar: "Hedef ve ilerleme" ya da "Paket" kolonu (tek seçim; prototip: dört veri kolonuna en çok biri eklenir);
   · görünüm (tablo / kart) istemcide değişir, adres `gorunum=kart` taşır (sayfalama ve sekme bağları korur).
   Deploy-8 P1 (bayraklar açıkken; kapalıyken öğeler basılmaz, aşağıdaki bağlar boşa düşer):
   · Danışan Ekle çekmecesi (`#danisanEkle`) doğrulama hatasında yeniden açılır (`data-acik`);
   · toplu işlem: seçim kitin (`panel.js` `secimiTazele`); "Mesaj gönder" seçili ilişkilerden etkin olanların adını Toplu Mesaj çekmecesine
     yazar, `secili[]` + tek `istemci_uuid` ile gönderir; "Kontrol hatırlat" aynı alanlarla onaylı `#tpHatirlat`; "Seçilenleri aktar"
     sunucu CSV'si (`secili[]`, `davet[]`). Etkin danışan seçili değilse prototipin uyarı tostu. Kart görünümünde seçim temizlenir (prototip).
   Taşınmayan: demo durumu (`PA.*`, `pa:degisti`), istemci CSV'si (Dışa aktar sunucu CSV'sine bağ). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const git = (degistir) => {
    const u = new URL(location.href);
    degistir(u.searchParams);
    u.searchParams.delete('sayfa');
    location.assign(u.toString());
  };
  const kur = () => {
    const liste = $('liste');
    if (!liste) return;

    /* Arama */
    const ara = $('ara');
    if (ara) {
      const ilk = ara.value;
      let zaman = null;
      ara.addEventListener('input', () => {
        clearTimeout(zaman);
        zaman = setTimeout(() => { if (ara.value.trim() !== ilk.trim()) git((p) => { if (ara.value.trim()) p.set('q', ara.value.trim()); else p.delete('q'); }); }, 400);
      });
      ara.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(zaman); git((p) => { if (ara.value.trim()) p.set('q', ara.value.trim()); else p.delete('q'); }); } });
      if (ilk) { ara.focus(); ara.setSelectionRange(ilk.length, ilk.length); }
    }

    /* Paket / Takip süzgeci ve Temizle (kit tetiği ve çipi önce günceller, sonra sunucuya gidilir) */
    document.addEventListener('click', (e) => {
      const cip = e.target.closest('.suzgec-cubuk .acilir-yuzey [data-deger]');
      if (cip) {
        const tetik = document.querySelector('[aria-controls="' + cip.closest('.acilir-yuzey').id + '"]');
        const ad = tetik && tetik.dataset.suz;
        if (!ad) return;
        const deger = cip.dataset.deger;
        setTimeout(() => git((p) => { if (deger && deger !== 'hepsi') p.set('suz[' + ad + ']', deger); else p.delete('suz[' + ad + ']'); }), 0);
        return;
      }
      if (e.target.closest('.suzgec-cubuk [data-eylem="suzgec-temizle"]')) {
        setTimeout(() => git((p) => { p.delete('q'); p.delete('suz[paket]'); p.delete('suz[takip]'); }), 0);
      }
    });

    /* Sayfada (R18, prototip `#sayfaBoyut`): boyut değişince ilk sayfadan yeniden ister */
    const boyut = $('sayfaBoyut');
    if (boyut) boyut.addEventListener('change', () => git((p) => p.set('sayfada', boyut.value)));

    /* Kolonlar: tek seçim */
    const kolonlar = [].slice.call(document.querySelectorAll('[data-kolon-sec]'));
    kolonlar.forEach((k) => k.addEventListener('click', () => {
      const ac = k.getAttribute('aria-pressed') !== 'true';
      kolonlar.forEach((x) => {
        const acik = x === k && ac, ad = x.dataset.kolonSec;
        x.setAttribute('aria-pressed', String(acik));
        const i = x.querySelector('i');
        if (i) i.className = acik ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
        document.querySelectorAll('[data-kolon-opsiyon="' + ad + '"], [data-kolon-hucre="' + ad + '"]').forEach((h) => { h.hidden = !acik; h.classList.toggle('gizli', !acik); });
      });
      if (window.DD && DD.oranlar) DD.oranlar(liste);
      else liste.querySelectorAll('[data-oran]').forEach((el) => el.style.setProperty('--oran', el.dataset.oran));
    }));

    /* Tablo / kart görünümü */
    const seg = $('listeGorunum');
    if (seg) seg.addEventListener('dd:secim', (e) => {
      const kart = e.detail && e.detail.deger === 'kart';
      if (kart) secimiTemizle();
      if ($('tabloKap')) $('tabloKap').hidden = kart;
      if ($('danisanKartlar')) $('danisanKartlar').hidden = !kart;
      const u = new URL(location.href);
      if (kart) u.searchParams.set('gorunum', 'kart'); else u.searchParams.delete('gorunum');
      history.replaceState(null, '', u);
      document.querySelectorAll('#danisanSekme a.sekme, .sayfalama a.sayfa-dugme').forEach((a) => {
        const h = new URL(a.href);
        if (kart) h.searchParams.set('gorunum', 'kart'); else h.searchParams.delete('gorunum');
        a.href = h.toString();
      });
    });

    /* Deploy-8 P1: Danışan Ekle çekmecesi doğrulama hatasında açık gelir */
    const ekle = $('danisanEkle');
    if (ekle && ekle.dataset.acik && window.DD && DD.ac) DD.ac(ekle);

    topluKur();
  };

  /* ── Toplu işlem (Deploy-8 P1, `danisan_toplu_islem`) ─────────────────── */
  const anahtar = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const seciliSatirlar = () => [].slice.call(document.querySelectorAll('#danisanTablo tr')).filter((tr) => tr.querySelector('.sec input:checked'));
  const tost = (metin, ton) => { if (window.DD && DD.toast) DD.toast(metin, ton); };
  function secimiTemizle() {
    document.querySelectorAll('#tabloKap .sec input[type=checkbox]').forEach((k) => { k.checked = false; k.indeterminate = false; });
    const tablo = document.querySelector('#tabloKap table');
    if (tablo && window.DM_SECIM_TAZELE) window.DM_SECIM_TAZELE(tablo);
  }
  /* Formun `secili[]` alanlarını ve gönderim anahtarını yazar (anahtar formun her açılışında bir kez) */
  function alanlariYaz(form, uuidler) {
    const kap = form.querySelector('[data-rol="secili"]');
    kap.innerHTML = '';
    uuidler.forEach((u) => { const g = document.createElement('input'); g.type = 'hidden'; g.name = 'secili[]'; g.value = u; kap.appendChild(g); });
    form.querySelector('input[name="istemci_uuid"]').value = anahtar();
  }
  function topluKur() {
    const cubuk = $('toplu');
    if (!cubuk) return;
    const iliskiler = () => seciliSatirlar().filter((tr) => tr.dataset.tur === 'iliski');
    const etkinler = () => iliskiler().filter((tr) => tr.dataset.mesaj === '1');
    $('topluMesaj').addEventListener('click', () => {
      const l = etkinler();
      if (!l.length) { tost(cubuk.dataset.mesajYok, 'uyari'); return; }
      const form = $('topluMesajForm');
      $('tmKime').textContent = l.map((tr) => tr.dataset.ad).join(', ');
      $('tmMetin').value = '';
      alanlariYaz(form, iliskiler().map((tr) => tr.dataset.id));
      if (window.DD && DD.ac) DD.ac('#topluMesajPanel');
    });
    $('topluHatirlat').addEventListener('click', () => {
      if (!etkinler().length) { tost(cubuk.dataset.hatirlatYok, 'uyari'); return; }
      const form = $('tpHatirlat');
      alanlariYaz(form, iliskiler().map((tr) => tr.dataset.id));
      if (form.requestSubmit) form.requestSubmit(); else form.submit();
    });
    $('topluAktar').addEventListener('click', () => {
      const l = seciliSatirlar();
      if (!l.length) return;
      const u = new URL(cubuk.dataset.aktarAdresi, location.href);
      l.forEach((tr) => u.searchParams.append(tr.dataset.tur === 'davet' ? 'davet[]' : 'secili[]', tr.dataset.id));
      location.assign(u.toString());
      tost(String(cubuk.dataset.aktarildi || '').replace(':sayi', String(l.length)));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
