/* Rehber - etkilesimli araclar. Yalnizca arac iceren sayfalarda yuklenir (ortak pakete girmez). */
(function () {
  'use strict';
  function el(etiket, sinif, metin) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; }
  function alan(kap, etiket, tip, deger, ek) {
    var l = el('label', null, etiket), i = el('input');
    i.type = tip; i.value = deger; if (ek) Object.keys(ek).forEach(function (k) { i.setAttribute(k, ek[k]); });
    l.appendChild(i); kap.appendChild(l); return i;
  }
  var dil = document.documentElement.lang || 'tr', tr = new Intl.NumberFormat(dil, { maximumFractionDigits: 2 });
  var M = {};
  try { M = JSON.parse(document.body.getAttribute('data-m') || '{}'); } catch (e) { M = {}; }
  function m(s) { var t = M[s] || s; for (var i = 1; i < arguments.length; i++) t = t.replace('{' + (i - 1) + '}', arguments[i]); return t; }

  /* EXP hesaplayici: veri sunucudan (oyunun LEVEL_UP tablosu) data-exp ile gelir; koda sayi gomulmez. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-arac="exp"]'), function (kap) {
    var exp; try { exp = JSON.parse(kap.getAttribute('data-exp')) || {}; } catch (e) { exp = {}; }
    var seviyeler = Object.keys(exp).map(Number).sort(function (a, b) { return a - b; });
    if (!seviyeler.length) { kap.appendChild(el('p', 'muted', m('EXP verisi şu anda alınamıyor.'))); return; }
    var min = seviyeler[0], max = seviyeler[seviyeler.length - 1] + 1;
    var satir = el('div', 'arac__satir'), cikti = el('output');
    var a = alan(satir, m('Şu anki seviye'), 'number', min, { min: min, max: max - 1, inputmode: 'numeric' });
    var b = alan(satir, m('Hedef seviye'), 'number', max, { min: min + 1, max: max, inputmode: 'numeric' });
    kap.appendChild(satir); kap.appendChild(cikti);
    function hesapla() {
      var x = parseInt(a.value, 10), y = parseInt(b.value, 10), toplam = 0;
      cikti.textContent = '';
      if (!(x >= min && y <= max && x < y)) { cikti.textContent = m('Seviyeleri {0}–{1} aralığında ve hedef daha büyük olacak şekilde girin.', min, max); return; }
      for (var s = x; s < y; s++) toplam += exp[s] || 0;
      cikti.appendChild(document.createTextNode(m('{0} → {1} için gereken toplam EXP: ', x, y)));
      cikti.appendChild(el('strong', null, tr.format(toplam)));
    }
    a.addEventListener('input', hesapla); b.addEventListener('input', hesapla); hesapla();
  });

  /* Cark simulatoru: odul listesi ve agirliklar sunucudan data-oduller ile gelir. Rastgelelik tarayicinin kripto ureticisinden. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-arac="cark"]'), function (kap) {
    var oduller; try { oduller = JSON.parse(kap.getAttribute('data-oduller')) || []; } catch (e) { oduller = []; }
    if (oduller.length < 2) return;
    var toplamAgirlik = oduller.reduce(function (t, o) { return t + o.agirlik; }, 0), sayim = oduller.map(function () { return 0; }), cevirme = 0;
    var satir = el('div', 'arac__satir'), son = el('output'), ozet = el('p', 'muted'), sar = el('div', 'tablo-kap'), tablo = el('table', 'dtablo'), govde = el('tbody');
    var bas = el('tr'); [m('Ödül'), m('Şans'), m('Çıkan'), m('Gözlenen')].forEach(function (b, i) { var th = el('th', i ? 'num' : null, b); th.scope = 'col'; bas.appendChild(th); });
    var thead = el('thead'); thead.appendChild(bas); tablo.appendChild(thead); tablo.appendChild(govde); sar.appendChild(tablo);
    function rastgele() { var a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] / 4294967296; }
    function ciz() {
      govde.textContent = '';
      oduller.forEach(function (o, i) {
        var tr = el('tr'), th = el('th', null, o.ad); th.scope = 'row'; tr.appendChild(th);
        tr.appendChild(el('td', 'num', '%' + tr2.format(o.agirlik * 100 / toplamAgirlik))); tr.appendChild(el('td', 'num', String(sayim[i])));
        tr.appendChild(el('td', 'num', cevirme ? '%' + tr2.format(sayim[i] * 100 / cevirme) : '—')); govde.appendChild(tr);
      });
      ozet.textContent = m('Toplam çevirme: {0}', cevirme);
    }
    function cevir(kez) {
      var sonAd = '';
      for (var k = 0; k < kez; k++) {
        var r = rastgele() * toplamAgirlik, i = 0;
        while (i < oduller.length - 1 && r >= oduller[i].agirlik) { r -= oduller[i].agirlik; i++; }
        sayim[i]++; cevirme++; sonAd = oduller[i].ad;
      }
      son.textContent = ''; son.appendChild(document.createTextNode(m('Son çıkan: '))); son.appendChild(el('strong', null, sonAd)); ciz();
    }
    var tr2 = tr;
    [1, 10, 100].forEach(function (n) { var b = el('button', 'btn btn--' + (n === 1 ? 'primary' : 'ghost') + ' btn--sm', m('{0} kez çevir', n)); b.type = 'button'; b.addEventListener('click', function () { cevir(n); }); satir.appendChild(b); });
    var sifirla = el('button', 'btn btn--ghost btn--sm', m('Sıfırla')); sifirla.type = 'button'; sifirla.addEventListener('click', function () { sayim = oduller.map(function () { return 0; }); cevirme = 0; son.textContent = ''; ciz(); }); satir.appendChild(sifirla);
    kap.appendChild(satir); kap.appendChild(son); kap.appendChild(sar); kap.appendChild(ozet);
    kap.appendChild(el('p', 'muted', m('Bu bir simülasyondur; oyundaki çarkı etkilemez. Şanslar bu sayfada tanımlanan değerlerdir.')));
    ciz();
  });

  /* Upgrade zincir hesaplayici: adim oranlari (%) girilir. Basarisizlikta item yandigi varsayilir. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-arac="upgrade"]'), function (kap) {
    var satir = el('div', 'arac__satir'), cikti = el('output');
    var oranlar = alan(satir, m('Adım başarı oranları (%), virgülle'), 'text', '', { placeholder: m('örn. 90, 60, 40, 20'), inputmode: 'decimal' });
    kap.appendChild(satir); kap.appendChild(cikti);
    kap.appendChild(el('p', 'muted', m('Her başarısız denemede itemin yandığı varsayılır; sonuçlar ortalama (beklenen) değerlerdir.')));
    function hesapla() {
      var p = oranlar.value.split(/[,;\s]+/).filter(Boolean).map(function (x) { return parseFloat(x.replace(',', '.')) / 100; });
      cikti.textContent = '';
      if (!p.length) return;
      if (p.some(function (x) { return !(x > 0 && x <= 1); })) { cikti.textContent = m('Oranlar 0 ile 100 arasında olmalı.'); return; }
      var zincir = p.reduce(function (t, x) { return t * x; }, 1), scroll = 0;
      // i. adima ulasmak icin beklenen deneme sayisi = 1 / (i ve sonrasindaki oranlarin carpimi)
      for (var i = 0; i < p.length; i++) scroll += 1 / p.slice(i).reduce(function (t, x) { return t * x; }, 1);
      [[m('Zincirin tek seferde tutma şansı: '), '%' + tr.format(zincir * 100)], [m('Bir başarılı sonuç için ortalama başlangıç itemi: '), tr.format(1 / zincir)], [m('Ortalama harcanan scroll: '), tr.format(scroll)]]
        .forEach(function (s) { var d = el('div'); d.appendChild(document.createTextNode(s[0])); d.appendChild(el('strong', null, s[1])); cikti.appendChild(d); });
    }
    oranlar.addEventListener('input', hesapla);
    Array.prototype.forEach.call(document.querySelectorAll('[data-upgrade-doldur]'), function (b) {
      b.addEventListener('click', function () { oranlar.value = b.getAttribute('data-upgrade-doldur').replace(/,/g, ', '); hesapla(); kap.scrollIntoView({ block: 'center' }); oranlar.focus(); });
    });
  });
})();
