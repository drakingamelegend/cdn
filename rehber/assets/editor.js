/* Rehber - blok editoru. Sayfa govdesi bir blok dizisidir: [{ tip, veri }]. Her blok tipinin formu asagidaki
   SEMA'dan cizilir; yeni tip = SEMA'ya bir kayit + App_Code/Bloklar.cs'e bir case.
   Durum tek yerde (bloklar dizisi) tutulur; form alanlari dogrudan o nesneleri gunceller. */
(function () {
  'use strict';
  var kok = document.getElementById('editor');
  if (!kok) return;
  var Y = window.Y, el = Y.el, api = kok.getAttribute('data-api'), sayfa = kok.getAttribute('data-sayfa');
  var surum = parseInt(kok.getAttribute('data-surum'), 10) || 0;
  var bloklar = JSON.parse(document.getElementById('editor-veri').textContent || '[]');
  var liste = kok.querySelector('[data-bloklar]'), durumEl = kok.querySelector('.editor__durum');
  var kirli = false, kilitli = false, acik = new Set(), adlar = { item: {}, canavar: {}, npc: {}, sayfa: {}, etkinlik: {}, ayar: {}, medya: {} };

  /* ------------------------------------------------------------------ Sema */
  function A(t, k, e, ek) { var a = { t: t, k: k, e: e }; if (ek) Object.keys(ek).forEach(function (x) { a[x] = ek[x]; }); return a; }
  var itemRef = function (k, e) { return A('ref', k, e, { ref: 'item' }); };
  var SEMA = {
    Baslik: { ad: 'Başlık', alanlar: [A('secim', 'seviye', 'Seviye', { s: [['2', 'Başlık (h2)'], ['3', 'Alt başlık (h3)']], v: '2' }), A('metin', 'metin', 'Başlık metni'), A('medya', 'medyaId', 'Bölüm afişi (isteğe bağlı; geniş görsel, yalnızca h2)')] },
    Metin: { ad: 'Metin', alanlar: [A('zengin', 'html', 'Metin')] },
    Callout: { ad: 'Bilgi kutusu', alanlar: [A('secim', 'tur', 'Tür', { s: [['Bilgi', 'Bilgi (mavi)'], ['Ipucu', 'İpucu (yeşil)'], ['Dikkat', 'Dikkat (turuncu)'], ['Onemli', 'Önemli (kırmızı)']], v: 'Bilgi' }), A('metin', 'baslik', 'Başlık (boşsa tür adı)'), A('zengin', 'html', 'Metin')] },
    Gorsel: { ad: 'Görsel', alanlar: [A('medya', 'medyaId', 'Görsel'), A('metin', 'altMetin', 'Alt metin (zorunlu: görseli göremeyen için ne anlatıyor?)'), A('metin', 'altyazi', 'Altyazı (isteğe bağlı)'), A('onay', 'buyutulebilir', 'Tıklayınca büyüsün', { v: true })] },
    Adimlar: { ad: 'Adım adım', alanlar: [A('liste', 'ogeler', 'Adımlar', { ekle: 'Adım ekle', alanlar: [A('metin', 'baslik', 'Başlık'), A('uzun', 'aciklama', 'Açıklama'), A('medya', 'medyaId', 'Görsel (isteğe bağlı)'), A('metin', 'altMetin', 'Görsel alt metni')] })] },
    Tablo: { ad: 'Tablo', alanlar: [A('tablo', 'satirlar', 'Tablo')] },
    Karsilastirma: { ad: 'Karşılaştırma', alanlar: [A('metin', 'solBaslik', 'Sol başlık (örn. Geçenler)'), A('satirlar', 'solMaddeler', 'Sol maddeler (her satır bir madde)'), A('metin', 'sagBaslik', 'Sağ başlık (örn. Geçmeyenler)'), A('satirlar', 'sagMaddeler', 'Sağ maddeler (her satır bir madde)')] },
    CraftFormul: { ad: 'Craft formülü', alanlar: [A('liste', 'formuller', 'Formüller (birden fazlası zincir oluşturur)', { ekle: 'Formül ekle', alanlar: [
      A('liste', 'malzemeler', 'Malzemeler', { ekle: 'Malzeme ekle', alanlar: [itemRef('itemId', 'Item'), A('sayi', 'adet', 'Adet', { v: 1 })] }),
      itemRef('sonucId', 'Sonuç itemi'), A('sayi', 'sonucAdet', 'Sonuç adedi', { v: 1 }), A('metin', 'oran', 'Oran rozeti (isteğe bağlı, örn. %50 ya da {{ayar:...}})'), A('metin', 'not', 'Not (isteğe bağlı)')] })] },
    CraftZinciri: { ad: 'Craft zinciri (seviye seviye)', alanlar: [A('liste', 'formuller', 'Adımlar (sırayla; her adım bir formül)', { ekle: 'Adım ekle', alanlar: [
      A('liste', 'malzemeler', 'Malzemeler', { ekle: 'Malzeme ekle', alanlar: [itemRef('itemId', 'Item'), A('sayi', 'adet', 'Adet', { v: 1 })] }),
      itemRef('sonucId', 'Sonuç itemi'), A('sayi', 'sonucAdet', 'Sonuç adedi', { v: 1 }), A('metin', 'oran', 'Oran rozeti (isteğe bağlı, örn. %50 ya da {{ayar:...}})'), A('metin', 'not', 'Not (isteğe bağlı)')] }),
      A('onay', 'ozellikler', 'Her adımda sonuç iteminin özelliklerini göster (oyundan okunur)', { v: true })] },
    StatTablosu: { ad: 'Özellik tablosu', alanlar: [A('metin', 'baslik', 'Başlık (boşsa “Kazandırdığı özellikler”)'), itemRef('itemId', 'Item (isteğe bağlı; özellikleri oyundan okunur)'),
      A('liste', 'seviyeler', 'Elle girilen seviyeler (isteğe bağlı)', { ekle: 'Seviye ekle', alanlar: [A('metin', 'seviye', 'Seviye (örn. +7 ya da REB 5)'), A('satirlar', 'statlar', 'Özellikler (her satır bir özellik)')] })] },
    ItemKarti: { ad: 'Item kartı', alanlar: [itemRef('itemId', 'Item')] },
    ItemListesi: { ad: 'Item listesi', alanlar: [A('refler', 'itemIdler', 'Itemler', { ref: 'item' })] },
    DropListesi: { ad: 'Drop listesi (canlı)', alanlar: [A('ref', 'canavarId', 'Canavar / boss / kutu', { ref: 'canavar' })] },
    KoordinatListesi: { ad: 'Koordinat listesi', alanlar: [A('refler', 'npcIdler', "NPC'ler (koordinat canlı veriden gelir)", { ref: 'npc' }), A('liste', 'satirlar', 'Elle girilen satırlar', { ekle: 'Satır ekle', alanlar: [A('metin', 'ad', 'Ad'), A('metin', 'harita', 'Harita'), A('metin', 'x', 'X'), A('metin', 'y', 'Y')] })] },
    EtkinlikProgrami: { ad: 'Etkinlik programı', alanlar: [A('ref', 'etkinlikId', 'Etkinlik', { ref: 'etkinlik' })] },
    Sekmeler: { ad: 'Sekmeler', alanlar: [A('secim', 'stil', 'Görünüm', { s: [['normal', 'Sekme'], ['sinif', 'Sınıf kartları'], ['kagit', 'Scroll kartları (ikonlu)']], v: 'normal' }), A('liste', 'ogeler', 'Sekmeler', { ekle: 'Sekme ekle', alanlar: [A('metin', 'baslik', 'Sekme başlığı'), itemRef('itemId', 'İkon (yalnızca scroll kartlarında)'), A('bloklar', 'bloklar', 'İçerik')] })] },
    Akordeon: { ad: 'Akordeon', alanlar: [A('liste', 'ogeler', 'Bölümler', { ekle: 'Bölüm ekle', alanlar: [A('metin', 'baslik', 'Başlık'), A('bloklar', 'bloklar', 'İçerik')] })] },
    SSS: { ad: 'Sık sorulan sorular', alanlar: [A('liste', 'sorular', 'Sorular', { ekle: 'Soru ekle', alanlar: [A('metin', 'soru', 'Soru'), A('zengin', 'cevapHtml', 'Cevap'), A('medya', 'medyaId', 'Görsel (isteğe bağlı)'), A('metin', 'altMetin', 'Görsel alt metni')] })] },
    AyarDegeri: { ad: 'Ayar değeri', alanlar: [A('ref', 'anahtar', 'Sunucu ayarı', { ref: 'ayar' }), A('metin', 'etiket', 'Etiket')] },
    Video: { ad: 'Video (YouTube)', alanlar: [A('metin', 'videoId', 'YouTube video kimliği (11 karakter; adresin v= kısmı)'), A('metin', 'baslik', 'Başlık')] },
    SayfaLinkleri: { ad: 'Sayfa bağlantıları', alanlar: [A('refler', 'sayfaIdler', 'Sayfalar', { ref: 'sayfa' })] },
    Arac: { ad: 'Etkileşimli araç', alanlar: [A('secim', 'aracKodu', 'Araç', { s: [['ExpHesaplayici', 'EXP hesaplayıcı'], ['UpgradeHesaplayici', 'Upgrade zincir hesaplayıcı'], ['CarkSimulatoru', 'Çark simülatörü']], v: 'ExpHesaplayici' }),
      A('liste', 'oduller', 'Çark ödülleri (yalnızca çark simülatörü için; şans = ağırlık / ağırlıkların toplamı)', { ekle: 'Ödül ekle', alanlar: [A('metin', 'ad', 'Ödül adı'), A('sayi', 'agirlik', 'Ağırlık', { v: 1 })] })] },
    EditorNotu: { ad: 'Editör notu (yayında görünmez)', alanlar: [A('uzun', 'metin', 'Not')] }
  };
  var IC_TIPLER = Object.keys(SEMA).filter(function (t) { return t !== 'Sekmeler' && t !== 'Akordeon'; });   // ic ice en fazla 1 seviye

  /* --------------------------------------------------------- Kayit durumu */
  function degisti() { if (kilitli) return; kirli = true; Y.kirli(true); durumEl.textContent = 'Kaydedilmemiş değişiklik var'; durumEl.className = 'editor__durum editor__durum--kirli'; }
  function kaydet(sonra) {
    if (!kirli || kilitli) { if (sonra) sonra(!kilitli); return; }
    durumEl.textContent = 'Kaydediliyor…';
    var gonderilen = JSON.stringify(bloklar);
    Y.post(api + '?i=taslak', { sayfa: sayfa, surum: surum, bloklar: gonderilen }, function (v) {
      if (v && v.ok) {
        surum = v.surum;
        if (JSON.stringify(bloklar) === gonderilen) { kirli = false; Y.kirli(false); }   // kayit surerken yazilanlar kirli kalir
        durumEl.textContent = 'Taslak kaydedildi (' + v.saat + ')'; durumEl.className = 'editor__durum';
      } else {
        // Cakisma ya da oturum sorunu: otomatik kayit durur, kullanici bilgilendirilir (ustune yazilmaz).
        kilitli = true;
        durumEl.textContent = (v && v.mesaj) || 'Kaydedilemedi.'; durumEl.className = 'editor__durum editor__durum--hata';
      }
      if (sonra) sonra(!!(v && v.ok));
    });
  }
  kok.querySelector('[data-kaydet]').addEventListener('click', function () { kaydet(); });
  setInterval(function () { kaydet(); }, 30000);   // otomatik kayit

  /* --------------------------------------------------------- Alan cizimi */
  function etiketli(a, girdi) { var l = el('label', 'e-alan'); l.appendChild(el('span', null, a.e)); l.appendChild(girdi); return l; }
  function ilkDeger(a) { return a.v !== undefined ? a.v : (a.t === 'liste' || a.t === 'refler' || a.t === 'satirlar' || a.t === 'bloklar' || a.t === 'tablo') ? [] : a.t === 'onay' ? false : ''; }
  function yeniVeri(alanlar) { var v = {}; alanlar.forEach(function (a) { v[a.k] = ilkDeger(a); if (a.t === 'tablo') v.kolonlar = [{ ad: 'Kolon 1', hizalama: 'sol' }, { ad: 'Kolon 2', hizalama: 'sol' }]; }); return v; }

  function refAra(tur, q, tamam) {
    Y.get(api + '?i=' + tur + '&q=' + encodeURIComponent(q), function (v) {
      var s = Array.isArray(v) ? v : [];
      if (tur === 'etkinlik' || tur === 'ayar' || tur === 'terim') { var k = q.toLocaleLowerCase('tr'); s = s.filter(function (x) { return String(x.ad).toLocaleLowerCase('tr').indexOf(k) >= 0; }); }
      tamam(s.slice(0, 15));
    });
  }
  /* Arama kutusu + sonuc listesi; secilince geri cagri. Id elle yazdirilmaz. */
  function araKutusu(tur, yerTutucu, secildi) {
    var kap = el('div', 'e-ara'), girdi = el('input'), sonuc = el('div', 'e-ara__sonuc'), z;
    girdi.type = 'search'; girdi.placeholder = yerTutucu; girdi.setAttribute('aria-label', yerTutucu); sonuc.hidden = true;
    function ara() {
      refAra(tur, girdi.value.trim(), function (s) {
        sonuc.textContent = '';
        s.forEach(function (x) { sonuc.appendChild(Y.buton(x.ad, 'e-ara__oge', function () { sonuc.hidden = true; girdi.value = ''; secildi(x); })); });
        if (!s.length) sonuc.appendChild(el('span', 'yardim', 'Sonuç yok'));
        sonuc.hidden = false;
      });
    }
    girdi.addEventListener('input', function () { clearTimeout(z); z = setTimeout(ara, 220); });
    girdi.addEventListener('focus', function () { if (tur === 'etkinlik' || tur === 'ayar') ara(); });
    girdi.addEventListener('keydown', function (e) { if (e.key === 'Escape') sonuc.hidden = true; if (e.key === 'Enter') e.preventDefault(); });
    kap.appendChild(girdi); kap.appendChild(sonuc);
    return kap;
  }
  function refAd(tur, id) { return adlar[tur][id] || '#' + id; }
  function cip(metin, kaldir) { var c = el('span', 'e-cip', metin); var b = Y.buton('✕', 'e-cip__sil', kaldir); b.setAttribute('aria-label', metin + ' kaldır'); c.appendChild(b); return c; }

  function alanCiz(a, veri, ic) {
    if (veri[a.k] === undefined || veri[a.k] === null) veri[a.k] = ilkDeger(a);
    var g, kap;
    switch (a.t) {
      case 'metin': case 'sayi':
        g = el('input'); g.type = a.t === 'sayi' ? 'number' : 'text'; g.value = veri[a.k];
        g.addEventListener('input', function () { veri[a.k] = a.t === 'sayi' ? (parseInt(g.value, 10) || 0) : g.value; degisti(); });
        return etiketli(a, g);
      case 'uzun':
        g = el('textarea'); g.rows = 3; g.value = veri[a.k];
        g.addEventListener('input', function () { veri[a.k] = g.value; degisti(); });
        return etiketli(a, g);
      case 'satirlar':
        g = el('textarea'); g.rows = 4; g.value = (veri[a.k] || []).join('\n');
        g.addEventListener('input', function () { veri[a.k] = g.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); degisti(); });
        return etiketli(a, g);
      case 'onay':
        kap = el('label', 'onay'); g = el('input'); g.type = 'checkbox'; g.checked = !!veri[a.k];
        g.addEventListener('change', function () { veri[a.k] = g.checked; degisti(); });
        kap.appendChild(g); kap.appendChild(document.createTextNode(' ' + a.e));
        return kap;
      case 'secim':
        g = el('select');
        a.s.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; g.appendChild(op); });
        g.value = String(veri[a.k] || a.v);
        g.addEventListener('change', function () { veri[a.k] = g.value; degisti(); });
        return etiketli(a, g);
      case 'zengin': return zenginCiz(a, veri);
      case 'medya': return medyaCiz(a, veri);
      case 'ref':
        kap = el('div', 'e-alan'); kap.appendChild(el('span', null, a.e));
        if (veri[a.k]) kap.appendChild(cip(refAd(a.ref, veri[a.k]), function () { veri[a.k] = a.ref === 'ayar' ? '' : 0; degisti(); ciz(); }));
        kap.appendChild(araKutusu(a.ref, veri[a.k] ? 'Değiştirmek için ara…' : 'Ara…', function (x) { veri[a.k] = x.id; adlar[a.ref][x.id] = x.ad; degisti(); ciz(); }));
        return kap;
      case 'refler':
        kap = el('div', 'e-alan'); kap.appendChild(el('span', null, a.e));
        var cipler = el('div', 'e-cipler');
        veri[a.k].forEach(function (id, i) { cipler.appendChild(cip(refAd(a.ref, id), function () { veri[a.k].splice(i, 1); degisti(); ciz(); })); });
        kap.appendChild(cipler);
        kap.appendChild(araKutusu(a.ref, 'Eklemek için ara…', function (x) { if (veri[a.k].indexOf(x.id) < 0) veri[a.k].push(x.id); adlar[a.ref][x.id] = x.ad; degisti(); ciz(); }));
        return kap;
      case 'liste': return listeCiz(a, veri, ic);
      case 'tablo': return tabloCiz(veri);
      case 'bloklar':
        kap = el('div', 'e-alan e-ic'); kap.appendChild(el('span', null, a.e));
        veri[a.k].forEach(function (b, i) { kap.appendChild(blokKart(veri[a.k], i, true)); });
        kap.appendChild(paletSecim(IC_TIPLER, function (tip) { var b = { tip: tip, veri: yeniVeri(SEMA[tip].alanlar) }; veri[a.k].push(b); acik.add(b); degisti(); ciz(); }));
        return kap;
    }
    return el('span');
  }

  function zenginCiz(a, veri) {
    var kap = el('div', 'e-alan'); kap.appendChild(el('span', null, a.e));
    var z = el('div', 'zengin'), arac = el('div', 'zengin__arac'), alan = el('div', 'zengin__alan');
    arac.setAttribute('role', 'toolbar'); arac.setAttribute('aria-label', 'Biçim');
    [['bold', 'Kalın'], ['italic', 'İtalik'], ['insertUnorderedList', '• Liste'], ['insertOrderedList', '1. Liste'], ['createLink', 'Bağlantı'], ['unlink', 'Bağlantıyı kaldır'], ['kod', 'Kod']].forEach(function (k) {
      var b = Y.buton(k[1], 'zengin__dugme'); b.setAttribute('data-komut', k[0]); arac.appendChild(b);
    });
    alan.contentEditable = 'true'; alan.setAttribute('role', 'textbox'); alan.setAttribute('aria-multiline', 'true'); alan.setAttribute('aria-label', a.e);
    alan.innerHTML = veri[a.k] || '';   // icerik sunucuda Temizleyici'den gecmis olarak saklanir
    z.appendChild(arac); z.appendChild(alan);
    var ctl = Y.zengin(z, function (html) { veri[a.k] = html; degisti(); });
    arac.appendChild(Y.buton('{{ }} Token ekle', 'zengin__dugme', function () { tokenSec(function (t) { ctl.ekle(t); }); }));
    kap.appendChild(z);
    return kap;
  }

  /* Token secici: {{ayar:ANAHTAR}} {{item:ID}} {{npc:ID}} {{sayfa:ID}} {{terim:KISALTMA}} */
  function tokenSec(tamam) {
    var d = el('dialog', 'dialog'), tur = el('select'), yer = el('div');
    [['ayar', 'Sunucu ayarı (değer tek yerden gelir)'], ['item', 'Item (ad + tooltip + bağlantı)'], ['sayfa', 'Rehber sayfası (güncel başlıkla bağlantı)'], ['npc', 'NPC (ad + koordinat)'], ['terim', 'Sözlük terimi (açıklama balonu)']]
      .forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; tur.appendChild(op); });
    function kur() { yer.textContent = ''; yer.appendChild(araKutusu(tur.value, 'Ara…', function (x) { d.close(); d.remove(); tamam('{{' + tur.value + ':' + x.id + '}}'); })); }
    tur.addEventListener('change', kur);
    d.appendChild(el('strong', null, 'Token ekle')); d.appendChild(tur); d.appendChild(yer);
    d.appendChild(Y.buton('Vazgeç', null, function () { d.close(); d.remove(); }));
    document.body.appendChild(d); kur(); d.showModal();
  }

  function medyaCiz(a, veri) {
    var kap = el('div', 'e-alan'); kap.appendChild(el('span', null, a.e));
    var satir = el('div', 'medya-sec');
    if (veri[a.k]) {
      var im = el('img'); im.alt = ''; im.src = adlar.medya[veri[a.k]] || ''; im.hidden = !adlar.medya[veri[a.k]];
      satir.appendChild(im); satir.appendChild(el('span', 'yardim', '#' + veri[a.k]));
      satir.appendChild(Y.buton('Kaldır', null, function () { veri[a.k] = 0; degisti(); ciz(); }));
    }
    satir.appendChild(Y.buton(veri[a.k] ? 'Değiştir' : 'Kütüphaneden seç / yükle', null, function () {
      Y.medyaSec(function (m) {
        veri[a.k] = m.id; adlar.medya[m.id] = m.kucuk;
        if (m.alt && veri.altMetin !== undefined && !veri.altMetin) veri.altMetin = m.alt;   // kutuphanedeki alt metin onerilir
        degisti(); ciz();
      }, api);
    }));
    kap.appendChild(satir);
    return kap;
  }

  function sirala(dizi, i, yon) { var j = i + yon; if (j < 0 || j >= dizi.length) return; var t = dizi[i]; dizi[i] = dizi[j]; dizi[j] = t; degisti(); ciz(); }

  function listeCiz(a, veri, ic) {
    var kap = el('fieldset', 'e-liste'); kap.appendChild(el('legend', null, a.e));
    veri[a.k].forEach(function (oge, i) {
      var kutu = el('div', 'e-liste__oge'), bas = el('div', 'e-liste__bas');
      bas.appendChild(el('strong', null, (i + 1) + '.'));
      bas.appendChild(Y.buton('↑', 'e-mini', function () { sirala(veri[a.k], i, -1); })).setAttribute('aria-label', 'Yukarı taşı');
      bas.appendChild(Y.buton('↓', 'e-mini', function () { sirala(veri[a.k], i, 1); })).setAttribute('aria-label', 'Aşağı taşı');
      bas.appendChild(Y.buton('✕', 'e-mini', function () { veri[a.k].splice(i, 1); degisti(); ciz(); })).setAttribute('aria-label', 'Kaldır');
      kutu.appendChild(bas);
      a.alanlar.forEach(function (alt) { if (alt.t === 'bloklar' && ic) return; kutu.appendChild(alanCiz(alt, oge, ic)); });
      kap.appendChild(kutu);
    });
    kap.appendChild(Y.buton('+ ' + (a.ekle || 'Ekle'), null, function () { veri[a.k].push(yeniVeri(a.alanlar)); degisti(); ciz(); }));
    return kap;
  }

  /* Tablo: kolon basliklari + hucreler birer girdi; Excel'den sekmeyle ayrilmis veri yapistirilabilir */
  function tabloCiz(veri) {
    if (!Array.isArray(veri.kolonlar) || !veri.kolonlar.length) veri.kolonlar = [{ ad: 'Kolon 1', hizalama: 'sol' }];
    if (!Array.isArray(veri.satirlar)) veri.satirlar = [];
    var kap = el('div', 'e-alan'), sar = el('div', 'tablo-kap'), t = el('table', 'e-tablo'), bas = el('tr');
    veri.kolonlar.forEach(function (k, i) {
      var th = el('th'), ad = el('input'), hiza = el('select');
      ad.value = k.ad || ''; ad.setAttribute('aria-label', (i + 1) + '. kolon başlığı');
      ad.addEventListener('input', function () { k.ad = ad.value; degisti(); });
      [['sol', 'Sola'], ['sag', 'Sağa (sayı)']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; hiza.appendChild(op); });
      hiza.value = k.hizalama === 'sag' ? 'sag' : 'sol'; hiza.setAttribute('aria-label', (i + 1) + '. kolon hizası');
      hiza.addEventListener('change', function () { k.hizalama = hiza.value; degisti(); });
      th.appendChild(ad); th.appendChild(hiza);
      th.appendChild(Y.buton('✕', 'e-mini', function () { if (veri.kolonlar.length < 2) return; veri.kolonlar.splice(i, 1); veri.satirlar.forEach(function (s) { s.splice(i, 1); }); degisti(); ciz(); })).setAttribute('aria-label', 'Kolonu sil');
      bas.appendChild(th);
    });
    bas.appendChild(el('th')); t.appendChild(bas);
    veri.satirlar.forEach(function (s, r) {
      var tr = el('tr');
      veri.kolonlar.forEach(function (k, c) {
        var td = el('td'), g = el('input');
        g.value = s[c] === undefined ? '' : s[c]; g.setAttribute('aria-label', (r + 1) + '. satır, ' + (k.ad || (c + 1) + '. kolon'));
        g.addEventListener('input', function () { while (s.length < veri.kolonlar.length) s.push(''); s[c] = g.value; degisti(); });
        td.appendChild(g); tr.appendChild(td);
      });
      var son = el('td');
      son.appendChild(Y.buton('↑', 'e-mini', function () { sirala(veri.satirlar, r, -1); })).setAttribute('aria-label', 'Satırı yukarı taşı');
      son.appendChild(Y.buton('✕', 'e-mini', function () { veri.satirlar.splice(r, 1); degisti(); ciz(); })).setAttribute('aria-label', 'Satırı sil');
      tr.appendChild(son); t.appendChild(tr);
    });
    sar.appendChild(t); kap.appendChild(sar);
    var dugmeler = el('div', 'e-dugmeler');
    dugmeler.appendChild(Y.buton('+ Satır', null, function () { veri.satirlar.push(veri.kolonlar.map(function () { return ''; })); degisti(); ciz(); }));
    dugmeler.appendChild(Y.buton('+ Kolon', null, function () { veri.kolonlar.push({ ad: 'Kolon ' + (veri.kolonlar.length + 1), hizalama: 'sol' }); veri.satirlar.forEach(function (s) { s.push(''); }); degisti(); ciz(); }));
    dugmeler.appendChild(Y.buton("Excel'den yapıştır", null, function () {
      var ham = window.prompt('Hücreleri Excel/E-Tablolar\'dan kopyalayıp buraya yapıştırın (ilk satır başlık sayılır):');
      if (!ham) return;
      var satirlar = ham.replace(/\r/g, '').split('\n').filter(function (x) { return x.trim().length; }).map(function (x) { return x.split('\t').map(function (h) { return h.trim(); }); });
      if (!satirlar.length) return;
      veri.kolonlar = satirlar[0].map(function (ad) { return { ad: ad, hizalama: 'sol' }; });
      veri.satirlar = satirlar.slice(1);
      degisti(); ciz();
    }));
    kap.appendChild(dugmeler);
    return kap;
  }

  /* ---------------------------------------------------------- Blok karti */
  function ozet(b) {
    var v = b.veri || {}, m = v.metin || v.baslik || v.solBaslik || v.html || v.altMetin || v.etiket || v.videoId || '';
    var d = document.createElement('textarea'); d.innerHTML = String(m).replace(/<[^>]*>/g, ' ');   // textarea: yalnizca varlik cozer, oge olusturmaz
    m = (d.value || '').replace(/\s+/g, ' ').trim();
    return m.length > 70 ? m.slice(0, 70) + '…' : m;
  }
  function blokKart(dizi, i, ic) {
    var b = dizi[i], sema = SEMA[b.tip], kart = el('div', 'blok' + (b.tip === 'EditorNotu' ? ' blok--not' : ''));
    if (!b.veri || typeof b.veri !== 'object') b.veri = {};
    if (!ic) kart.id = 'blok-' + i;
    var bas = el('div', 'blok__bas'), acikMi = acik.has(b);
    if (!ic) {
      var tut = el('span', 'blok__tut', '⠿'); tut.title = 'Sürükleyerek taşı'; tut.setAttribute('aria-hidden', 'true');
      tut.addEventListener('mousedown', function () { kart.draggable = true; });
      bas.appendChild(tut);
      kart.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; kart.classList.add('blok--suruklenen'); });
      kart.addEventListener('dragend', function () { kart.draggable = false; kart.classList.remove('blok--suruklenen'); });
      kart.addEventListener('dragover', function (e) { e.preventDefault(); kart.classList.add('blok--hedef'); });
      kart.addEventListener('dragleave', function () { kart.classList.remove('blok--hedef'); });
      kart.addEventListener('drop', function (e) {
        e.preventDefault(); kart.classList.remove('blok--hedef');
        var kaynak = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (isNaN(kaynak) || kaynak === i || kaynak < 0 || kaynak >= dizi.length) return;
        dizi.splice(i, 0, dizi.splice(kaynak, 1)[0]); degisti(); ciz();
      });
    }
    var baslik = Y.buton((ic ? '' : (i + 1) + '. ') + (sema ? sema.ad : b.tip), 'blok__ad', function () { if (acik.has(b)) acik.delete(b); else acik.add(b); ciz(); });
    baslik.setAttribute('aria-expanded', acikMi ? 'true' : 'false');
    bas.appendChild(baslik); bas.appendChild(el('span', 'blok__ozet', acikMi ? '' : ozet(b)));
    var islem = el('div', 'blok__islem');
    islem.appendChild(Y.buton('↑', 'e-mini', function () { sirala(dizi, i, -1); })).setAttribute('aria-label', 'Bloğu yukarı taşı');
    islem.appendChild(Y.buton('↓', 'e-mini', function () { sirala(dizi, i, 1); })).setAttribute('aria-label', 'Bloğu aşağı taşı');
    islem.appendChild(Y.buton('Kopyala', 'e-mini', function () { var k = JSON.parse(JSON.stringify(b)); dizi.splice(i + 1, 0, k); acik.add(k); degisti(); ciz(); }));
    islem.appendChild(Y.buton('Sil', 'e-mini e-mini--sil', function () { if (!window.confirm('Bu blok silinsin mi?')) return; dizi.splice(i, 1); degisti(); ciz(); }));
    bas.appendChild(islem); kart.appendChild(bas);
    if (acikMi && sema) {
      var govde = el('div', 'blok__govde');
      sema.alanlar.forEach(function (a) { govde.appendChild(alanCiz(a, b.veri, ic)); });
      kart.appendChild(govde);
    }
    return kart;
  }

  function paletSecim(tipler, ekle) {
    var kap = el('div', 'e-palet');
    tipler.forEach(function (t) { kap.appendChild(Y.buton('+ ' + SEMA[t].ad, 'e-palet__oge', function () { ekle(t); })); });
    return kap;
  }

  function ciz() {
    var y = window.scrollY;
    liste.textContent = '';
    bloklar = bloklar.filter(function (b) { return b && SEMA[b.tip]; });
    if (!bloklar.length) liste.appendChild(el('p', 'bos', 'Henüz blok yok. Soldaki listeden bir blok ekleyin (önerilen başlangıç: Metin).'));
    bloklar.forEach(function (b, i) { liste.appendChild(blokKart(bloklar, i, false)); });
    window.scrollTo(0, y);
  }

  kok.querySelector('[data-palet]').appendChild(paletSecim(Object.keys(SEMA), function (tip) {
    var b = { tip: tip, veri: yeniVeri(SEMA[tip].alanlar) };
    bloklar.push(b); acik.add(b); degisti(); ciz();
    var son = document.getElementById('blok-' + (bloklar.length - 1));
    if (son) { son.scrollIntoView({ block: 'center' }); var ilk = son.querySelector('.blok__govde input, .blok__govde textarea, .blok__govde [contenteditable]'); if (ilk) ilk.focus(); }
  }));

  /* -------------------------- Kayitli Id'lerin adlarini topluca coz (item, sayfa, medya...) */
  function refTopla(alanlar, veri, havuz) {
    alanlar.forEach(function (a) {
      var d = veri && veri[a.k];
      if (!d) return;
      if (a.t === 'ref') (havuz[a.ref] = havuz[a.ref] || {})[d] = 1;
      else if (a.t === 'refler') d.forEach(function (id) { (havuz[a.ref] = havuz[a.ref] || {})[id] = 1; });
      else if (a.t === 'medya') (havuz.medya = havuz.medya || {})[d] = 1;
      else if (a.t === 'liste') d.forEach(function (o) { refTopla(a.alanlar, o, havuz); });
      else if (a.t === 'bloklar') d.forEach(function (b) { if (SEMA[b.tip]) refTopla(SEMA[b.tip].alanlar, b.veri, havuz); });
    });
  }
  var havuz = {};
  bloklar.forEach(function (b) { if (b && SEMA[b.tip]) refTopla(SEMA[b.tip].alanlar, b.veri, havuz); });
  Object.keys(havuz).forEach(function (tur) {
    Y.get(api + '?i=ad&tur=' + tur + '&ids=' + encodeURIComponent(Object.keys(havuz[tur]).join(',')), function (v) {
      if (v && typeof v === 'object') { Object.keys(v).forEach(function (id) { adlar[tur][id] = v[id]; }); ciz(); }
    });
  });

  /* Linter'daki "N. bloga git" baglantisi: blogu acar ve gosterir */
  var hedef = /^#blok-(\d+)$/.exec(location.hash);
  if (hedef && bloklar[+hedef[1]]) acik.add(bloklar[+hedef[1]]);
  ciz();
  if (hedef) { var h = document.getElementById('blok-' + hedef[1]); if (h) h.scrollIntoView({ block: 'center' }); }

  /* ---- Yayinla / Onizle / Kontrol: once calisma kopyasi kaydedilir, sonra islem yapilir */
  var yayin = document.querySelector('form[data-yayinla]');
  if (yayin) yayin.addEventListener('submit', function (e) {
    if (!kirli) return;
    e.preventDefault();
    kaydet(function (ok) { if (ok) yayin.submit(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-onizle], [data-kaydet-sonra]'), function (a) {
    a.addEventListener('click', function (e) {
      if (!kirli) return;
      e.preventDefault();
      var pencere = a.hasAttribute('data-onizle') ? window.open('', '_blank') : null;   // acilir pencere engeline takilmamak icin tiklama aninda acilir
      kaydet(function (ok) {
        if (!ok) { if (pencere) pencere.close(); return; }
        if (pencere) pencere.location = a.href; else location.href = a.href;
      });
    });
  });
})();
