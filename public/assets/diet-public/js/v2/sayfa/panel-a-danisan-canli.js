/* V2 danışan kartı (F4a panel-danisan). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-a-danisan.js (+ panel-a-sohbet.js bildirme).
   Prototipte kart demo durumundan çizilir ve formlar demo durumuna yazar. Canlıda kart ve formlar sunucuda (`DanisanKartiSunumu`); burada yalnız
   istemci davranışı kalır:
   · sekme: adres `?sekme=` taşır (prototip `history.replaceState`), `[data-sekme-git]` sekmeyi açar; Mesajlar sekmesi açılınca son mesaj okundu
     işaretlenir (`sohbet.read`, bir kez — prototip "sekme açılınca okunmuş sayılır");
   · çekmeceler: `[data-is]` (ölçüm ekle · rapor · hedef · klinik not · hassasiyet · protokol), ölçüm düzelt aynı formu PATCH ile doldurur;
     `?eylem=not-ekle` ve doğrulama hatası (`data-acik-cekmece`) çekmeceyi açar;
   · Gelişim grafiği gömülü JSON'dan ortak `DD.grafik.cizgi` ile (metrik segmenti), randevu kümesi segmenti;
   · sohbet: Enter gönderir (Shift+Enter satır), akış sona kayar, "Bildir" çekmecesini doldurur.
   Taşınmayan: demo durumu (`PA.*`, `pa:degisti`), belge kasası ve tarayıcıda PDF (rapor sunucuda), tahlil değer ekleme / yükleme. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ac = (id) => { const o = $(id); if (o && window.DD && DD.ac) DD.ac(o); };
  const bugun = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); };
  const kur = () => {
    const bas = $('danisanBas');
    if (!bas) return;

    /* Sekmeler */
    const sekmeAc = (s) => { const t = $('t-' + s); if (t) { t.click(); t.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
    let okundu = false;
    const mesajAcildi = () => {
      const alan = $('detaySohbet');
      if (!alan) return;
      const akis = alan.querySelector('.sohbet-akis');
      if (akis) akis.scrollTop = akis.scrollHeight;
      const uc = alan.dataset.okunduAdresi, csrf = (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
      if (okundu || !uc) return;
      okundu = true;
      fetch(uc, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF-TOKEN': csrf, 'X-Requested-With': 'XMLHttpRequest' } }).catch(() => { okundu = false; });
    };
    const sekmeRayi = $('detaySekme');
    if (sekmeRayi) sekmeRayi.addEventListener('click', (e) => {
      const t = e.target.closest('.sekme');
      if (!t) return;
      const s = t.id.slice(2), u = new URL(location.href);
      if (s === 'ozet') u.searchParams.delete('sekme'); else u.searchParams.set('sekme', s);
      u.searchParams.delete('eylem');
      history.replaceState(null, '', u);
      if (s === 'mesaj') mesajAcildi();
    });
    if (bas.dataset.ilkSekme === 'mesaj') mesajAcildi();

    /* Ölçüm çekmecesi: ekle / düzelt */
    const olcumAc = (v) => {
      const f = $('olcumPanelForm');
      if (!f) return;
      const p = $('olcumPanel');
      $('olcumPanelB').textContent = v ? 'Ölçümü düzelt' : 'Ölçüm Ekle';
      f.action = v ? v.adres : p.dataset.ekleAdresi;
      f.querySelector('[name="_method"]').value = v ? 'PATCH' : 'POST';
      f.querySelector('[name="_adres"]').value = v ? v.adres : '';
      $('oTarih').value = v ? v.tarih : bugun();
      $('oKilo').value = v && v.kilo != null ? v.kilo : '';
      $('oBel').value = v && v.bel != null ? v.bel : '';
      $('oKalca').value = v && v.kalca != null ? v.kalca : '';
      $('oYag').value = v && v.yag != null ? v.yag : '';
      $('oNot').value = v ? v.not || '' : '';
      ac('olcumPanel');
    };

    /* Bildir çekmecesi */
    const bildirAc = (b) => {
      const m = $('mbMesaj'), a = $('mbAlinti');
      if (!m || !a) return;
      m.value = b.dataset.mesaj || '';
      a.textContent = '';
      const k = document.createElement('b'); k.textContent = b.dataset.alinti || '';
      a.appendChild(k); a.appendChild(document.createTextNode(b.dataset.metin || ''));
      const g = $('mbGerekce'); if (g) g.value = '';
      ac('mesajBildir');
    };

    document.addEventListener('click', (e) => {
      const sg = e.target.closest('[data-sekme-git]');
      if (sg) { e.preventDefault(); sekmeAc(sg.dataset.sekmeGit); return; }
      const od = e.target.closest('[data-olcum-duzelt]');
      if (od) { try { olcumAc(JSON.parse(od.dataset.olcumDuzelt)); } catch (h) { /* bozuk veri: çekmece açılmaz */ } return; }
      const bl = e.target.closest('[data-sohbet="bildir"]');
      if (bl) { bildirAc(bl); return; }
      const b = e.target.closest('[data-is]');
      if (!b) return;
      const is = b.dataset.is;
      if (is === 'olcum-ekle') olcumAc(null);
      else if (is === 'rapor') ac('raporPanel');
      else if (is === 'hedef') ac('hedefPanel');
      else if (is === 'not-ekle') ac('notPanel');
      else if (is === 'hassasiyet') ac('hassasiyetPanel');
      else if (is === 'protokol') ac('protokolPanel');
    });

    /* Gelişim grafiği */
    const veriEl = $('olcumVeri'), grafik = $('olcumGrafik');
    if (veriEl && grafik && window.DD && DD.grafik) {
      let veri = {};
      try { veri = JSON.parse(veriEl.textContent || '{}'); } catch (h) { veri = {}; }
      const METRIK = { kilo: ['Kilo', 'kg'], bel: ['Bel', 'cm'], yag: ['Yağ oranı', '%'], uye: ['Danışanın kendi kilo kaydı', 'kg'] };
      /* Deploy-7d (A5 K5): danışanın kilo kaydı varsa Kilo grafiği iki kaynağı tek zaman ekseninde ayrı işaretle çizer
         (diyetisyen ölçümü daire, danışanın kaydı kare). Eksen günlerin birleşimi; kaynağın o gün kaydı yoksa nokta yok. */
      const ikiKaynak = (dyt, uye) => {
        const gunler = [...new Set(dyt.concat(uye).map((x) => x.t))].sort();
        const etiket = (t) => (dyt.concat(uye).find((x) => x.t === t) || {}).e || t;
        const deger = (l, t) => { const x = l.filter((y) => y.t === t).pop(); return x ? x.v : null; };
        DD.grafik.cizgi(grafik, { baslik: 'Kilo gelişimi, diyetisyen ölçümü ve danışanın kaydı', etiketler: gunler.map(etiket), basamak: 1,
          hedef: veri.hedef != null ? veri.hedef : undefined,
          seriler: [{ ad: 'Diyetisyen ölçümü', degerler: gunler.map((t) => deger(dyt, t)) }, { ad: 'Danışanın kaydı', degerler: gunler.map((t) => deger(uye, t)), isaret: 'kare' }] });
        $('olcumLejant').innerHTML = (dyt.length ? '<span class="lejant-kalem" style="--lejant-renk:var(--grafik-1)">Diyetisyen ölçümü (kg)</span>' : '')
          + '<span class="lejant-kalem" style="--lejant-renk:var(--grafik-2)">Danışanın kaydı (kg)</span>'
          + (veri.hedef != null ? '<span class="lejant-kalem kapali">Hedef ' + String(veri.hedef).replace('.', ',') + ' kg</span>' : '');
      };
      const ciz = (m) => {
        if (m === 'kilo' && ((veri.seriler || {}).uye || []).length) return ikiKaynak(veri.seriler.kilo || [], veri.seriler.uye);
        const l = (veri.seriler || {})[m] || [], [ad, birim] = METRIK[m];
        const hedef = (m === 'kilo' || m === 'uye') && veri.hedef != null ? veri.hedef : undefined;
        if (!l.length) { grafik.innerHTML = '<p class="bos-satir">' + ad + ' ölçümü yok.</p>'; $('olcumLejant').innerHTML = ''; return; }
        DD.grafik.cizgi(grafik, { baslik: ad + ' gelişimi', etiketler: l.map((x) => x.e), seriler: [{ ad, degerler: l.map((x) => x.v) }], hedef, basamak: 1 });
        $('olcumLejant').innerHTML = '<span class="lejant-kalem dolu">' + ad + ' (' + birim + ')</span>' + (hedef != null ? '<span class="lejant-kalem kapali">Hedef ' + String(hedef).replace('.', ',') + ' kg</span>' : '');
      };
      ciz('kilo');
      const seg = $('metrikSec');
      if (seg) seg.addEventListener('dd:secim', (e) => ciz(e.detail.deger));
    }

    /* Randevu kümesi */
    const kume = $('randevuKume');
    if (kume) kume.addEventListener('dd:secim', (e) => {
      document.querySelectorAll('#p-ozet [data-kume]').forEach((el) => { el.hidden = el.dataset.kume !== e.detail.deger; });
    });

    /* Sohbet yazma: Enter gönderir */
    document.querySelectorAll('form[data-sohbet-yaz] textarea').forEach((t) => t.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const ek = t.form.querySelector('[data-sohbet-dosya]'); /* d7 P-M2: ekli dosya metinsiz de gider */ if (t.value.trim() || (ek && ek.files && ek.files.length)) t.form.requestSubmit ? t.form.requestSubmit() : t.form.submit(); }
    }));

    /* Açılışta çekmece */
    if (bas.dataset.acikCekmece) ac(bas.dataset.acikCekmece);
    else if (bas.dataset.eylem === 'not-ekle') ac('notPanel');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
