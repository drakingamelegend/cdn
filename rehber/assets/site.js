/* Rehber - herkese acik site betigi (bagimliliksiz). Sayfa JS olmadan da okunur; burasi yalnizca kolaylik katar.
   Kural: sunucudan gelen veri DOM'a her zaman textContent ile yazilir (innerHTML yok). */
(function () {
  'use strict';
  var kok = document.body.getAttribute('data-kok') || '/', dil = document.documentElement.lang || 'tr';
  /* Arayuz metinleri: Turkce disindaki dillerde karsiliklar sunucudan data-m ile gelir; m('metin {0}', deger) */
  var M = {};
  try { M = JSON.parse(document.body.getAttribute('data-m') || '{}'); } catch (e) { M = {}; }
  function m(s) { var t = M[s] || s; for (var i = 1; i < arguments.length; i++) t = t.replace('{' + (i - 1) + '}', arguments[i]); return t; }
  function $(s, k) { return (k || document).querySelector(s); }
  function $$(s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); }
  function el(etiket, sinif, metin) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; }
  function getir(adres, tamam) {
    fetch(adres, { credentials: 'same-origin', headers: { 'X-Requested-With': 'rehber' } })
      .then(function (r) { return r.ok ? r.json() : null; }).then(tamam).catch(function () { tamam(null); });
  }

  /* ---- CDN yedegi: jsDelivr'deki gorsel yuklenemezse ayni dosya bu sunucudan istenir (Icerik.Img / Cdn.U).
     Bir kez basarisiz olunca bu oturumdaki sonraki sayfalarda gorseller dogrudan yerelden gelir.
     shortcut: yanit vermeden asili kalan CDN'de hata olayi gec gelir (tarayici zaman asimi); gerekirse zaman siniri eklenir. */
  var CDN = /https:\/\/cdn\.jsdelivr\.net\/gh\/[^\/]+\/[^\/]+@[0-9a-f]+\/rehber\//g;
  function yerele(im) {
    var kume = im.parentNode && im.parentNode.tagName === 'PICTURE' ? $$('source', im.parentNode).concat([im]) : [im];
    kume.forEach(function (e) { ['srcset', 'src'].forEach(function (n) { var v = e.getAttribute(n); if (v && v.indexOf('cdn.jsdelivr.net') >= 0) e.setAttribute(n, v.replace(CDN, kok + 'uploads/')); }); });
  }
  function cdnHata(im) {
    if (!im || im.tagName !== 'IMG' || !/cdn\.jsdelivr\.net/.test(im.currentSrc || im.src)) return;
    yerele(im);
    try { sessionStorage.setItem('rehber_cdn', '0'); } catch (e) { /* depolama kapali */ }
  }
  document.addEventListener('error', function (e) { cdnHata(e.target); }, true);
  var cdnYok = false;
  try { cdnYok = sessionStorage.getItem('rehber_cdn') === '0'; } catch (e) { /* depolama kapali */ }
  $$('img').forEach(function (im) { if (cdnYok) yerele(im); else if (im.complete && !im.naturalWidth) cdnHata(im); });   // betikten once hata verenler

  /* ---- Gorseller indirme bitince bir kerede belirir (site.css img.yukle); o zamana kadar yerinde iskelet parlar */
  $$('img.yukle').forEach(function (im) {
    if (im.complete && im.naturalWidth) im.classList.add('yuklendi');
    else im.addEventListener('load', function () { im.classList.add('yuklendi'); }, { once: true });   // CDN yedegine gecince de gelir
  });

  /* ---- Sol menu cekmecesi (1024px alti) */
  var menu = $('#solmenu'), perde = $('.perde'), acan = $('[data-cekmece]');
  function cekmece(ac, odaksiz) {
    if (!menu || menu.classList.contains('acik') === ac) return;
    menu.classList.toggle('acik', ac);
    if (perde) perde.hidden = !ac;
    if (acan) acan.setAttribute('aria-expanded', ac ? 'true' : 'false');
    if (ac) { var ilk = $('a, summary, button', menu); if (ilk) ilk.focus(); } else if (acan && !odaksiz) acan.focus();
  }
  if (acan) acan.addEventListener('click', function () { cekmece(!menu.classList.contains('acik')); });
  $$('[data-cekmece-kapat]').forEach(function (b) { b.addEventListener('click', function () { cekmece(false); }); });

  /* ---- Slayt: kaydirma seridi (CSS scroll-snap) uzerine oklar, noktalar ve otomatik gecis.
     Otomatik gecis imlec ya da odak slayttayken bekler; ziyaretci elle gecince ve hareket azaltma tercihinde tamamen durur. */
  var azHareket = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('[data-slayt]').forEach(function (s) {
    var serit = $('.slayt__serit', s), adet = $$('.slayt__oge', serit).length, noktalar = $$('[data-slayt-no]', s), no = 0, bekle = false, sayac, iz;
    if (adet < 2) return;
    $$('[hidden]', s).forEach(function (e) { e.hidden = false; });
    function isaretle() { noktalar.forEach(function (n, k) { n.setAttribute('aria-current', k === no ? 'true' : 'false'); }); }
    function git(n) { no = (n + adet) % adet; serit.scrollTo({ left: no * serit.clientWidth, behavior: azHareket ? 'auto' : 'smooth' }); isaretle(); }
    function dur() { clearInterval(sayac); }
    serit.addEventListener('scroll', function () { clearTimeout(iz); iz = setTimeout(function () { no = Math.round(serit.scrollLeft / serit.clientWidth); isaretle(); }, 90); });
    $$('[data-slayt-git]', s).forEach(function (b) { b.addEventListener('click', function () { dur(); git(no + Number(b.getAttribute('data-slayt-git'))); }); });
    noktalar.forEach(function (n, k) { n.addEventListener('click', function () { dur(); git(k); }); });
    ['pointerdown', 'wheel', 'keydown'].forEach(function (olay) { serit.addEventListener(olay, dur, { passive: true }); });
    s.addEventListener('mouseenter', function () { bekle = true; }); s.addEventListener('mouseleave', function () { bekle = false; });
    s.addEventListener('focusin', function () { bekle = true; }); s.addEventListener('focusout', function () { bekle = false; });
    isaretle();
    if (!azHareket) sayac = setInterval(function () { if (!bekle && !document.hidden) git(no + 1); }, 6000);
  });

  /* ---- Baslangic esyalari: oyun penceresi (601 px) dar alana olceklenir; Magic Bag 1 / 2 sekmeleri */
  $$('[data-envanter]').forEach(function (kap) {
    var env = kap.firstElementChild;
    function olcek() { var o = Math.min(1, kap.clientWidth / 601); env.style.transform = o < 1 ? 'scale(' + o + ')' : ''; kap.style.height = Math.round(617 * o) + 'px'; }
    olcek(); window.addEventListener('resize', olcek);
    $$('[data-env-canta]', env).forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        env.setAttribute('data-canta', b.getAttribute('data-env-canta'));
        $$('[data-env-canta]', env).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
  });

  /* Sol menu sayfa degisince kaldigi yerden devam eder (uygulama gibi); secili sayfa gorunmuyorsa ortaya kaydirilir */
  var secili_ = menu && $('details a[aria-current], .solmenu__tek[aria-current]', menu), kayan = menu && $('nav', menu);
  function menuYerlestir() {
    if (!kayan) return;
    try { var k = sessionStorage.getItem('rehber_menu'); if (k !== null) kayan.scrollTop = +k; } catch (e) { /* depolama kapali */ }
    if (!secili_) return;
    var u = secili_.getBoundingClientRect().top - kayan.getBoundingClientRect().top;
    if (u < 0 || u > kayan.clientHeight - 40) kayan.scrollTop += u - kayan.clientHeight / 2;
  }
  requestAnimationFrame(menuYerlestir);   // konum okumasi karenin kendi yerlesim hesabiyla birlikte: kurulum sirasinda ayrica olcturmez
  if (document.prerendering) document.addEventListener('prerenderingchange', menuYerlestir, { once: true });   // onceden hazirlandiysa acilinca guncel konum
  if (kayan) kayan.addEventListener('scroll', function () { try { sessionStorage.setItem('rehber_menu', kayan.scrollTop); } catch (e) { /* depolama kapali */ } }, { passive: true });

  /* Onceden hazirlanan sayfa sunucuda okunma sayilmadi (Sayfa.aspx); ziyaretci gercekten acinca ayni adrese HEAD ile sayilir */
  function okunmaSay() {
    var n = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (n && (n.activationStart > 0 || n.deliveryType === 'navigational-prefetch')) fetch(location.href, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' }).catch(function () { });
  }
  if ($('.makale__govde')) { if (document.prerendering) document.addEventListener('prerenderingchange', okunmaSay, { once: true }); else okunmaSay(); }

  /* ---- Duyuru seridi: kapatilan duyuru cereze yazilir, sunucu bir daha cizmez (daha yeni duyuru yine gorunur) */
  var duyuru = $('[data-duyuru]');
  if (duyuru) $('[data-duyuru-kapat]', duyuru).addEventListener('click', function () {
    document.cookie = 'rehber_duyuru=' + duyuru.getAttribute('data-duyuru') + '; path=' + kok + '; max-age=31536000; samesite=lax';
    duyuru.remove();
  });

  /* ---- Aninda arama: 2 karakterden sonra 200 ms gecikmeli; ok tuslari + Enter. Pencere Ctrl K, "/" ya da arama dugmesiyle acilir */
  var form = $('form[data-arama]'), kutu = form && $('input', form), liste = form && $('.arama__sonuc', form), zamanlayici, secili = -1, sonSorgu = '';
  function listeKapat() { if (!liste) return; liste.hidden = true; kutu.setAttribute('aria-expanded', 'false'); secili = -1; }
  function sec(i) {
    var a = $$('a', liste);
    if (!a.length) return;
    secili = (i + a.length) % a.length;
    a.forEach(function (x, n) { x.classList.toggle('on', n === secili); x.setAttribute('aria-selected', n === secili ? 'true' : 'false'); });
    a[secili].scrollIntoView({ block: 'nearest' });
  }
  function sonucCiz(v, q) {
    if (q !== kutu.value.trim()) return;   // eski yanit: kullanici yazmaya devam etmis
    liste.textContent = '';
    var s = (v && v.sonuclar) || [], tur = '';
    s.forEach(function (x) {
      if (x.tur !== tur) { tur = x.tur; liste.appendChild(el('div', 'arama__tur', tur)); }
      var a = el('a'); a.href = x.adres; a.setAttribute('role', 'option');
      if (x.ikon) { var im = el('img'); im.src = x.ikon; im.alt = ''; im.width = 28; im.height = 28; a.appendChild(im); }
      var sp = el('span'); sp.appendChild(el('strong', null, x.baslik)); if (x.ek) sp.appendChild(el('small', null, x.ek));
      a.appendChild(sp); liste.appendChild(a);
    });
    if (!s.length) liste.appendChild(el('div', 'arama__tur', m('“{0}” için sonuç yok', q)));
    var tum = el('a', null, m('Tüm sonuçlar ›')); tum.href = form.action + '?q=' + encodeURIComponent(q); tum.setAttribute('role', 'option'); liste.appendChild(tum);
    liste.hidden = false; kutu.setAttribute('aria-expanded', 'true'); secili = -1;
  }
  if (form) {
    kutu.addEventListener('input', function () {
      clearTimeout(zamanlayici); secili = -1;
      var q = kutu.value.trim();
      if (q.length < 2) { listeKapat(); return; }
      zamanlayici = setTimeout(function () { sonSorgu = q; getir(form.getAttribute('data-arama') + '?dil=' + dil + '&q=' + encodeURIComponent(q), function (v) { sonucCiz(v, q); }); }, 200);
    });
    kutu.addEventListener('keydown', function (e) {
      if (liste.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); sec(secili + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sec(secili - 1); }
      else if (e.key === 'Enter' && secili >= 0) { e.preventDefault(); $$('a', liste)[secili].click(); }
    });
  }
  var araPencere = $('#ara');
  function araAc(e) { e.preventDefault(); cekmece(false, true); if (!araPencere.open) araPencere.showModal(); kutu.select(); }
  if (araPencere) {
    $$('[data-ara-ac]').forEach(function (a) { a.addEventListener('click', function (e) { if (!e.ctrlKey && !e.metaKey && !e.shiftKey) araAc(e); }); });
    $('[data-ara-kapat]', araPencere).addEventListener('click', function () { araPencere.close(); });
    araPencere.addEventListener('click', function (e) { if (e.target === araPencere) araPencere.close(); });
    araPencere.addEventListener('close', function () { clearTimeout(zamanlayici); kutu.value = ''; listeKapat(); });
  }

  /* ---- Lightbox */
  /* Resmin dort ceyreginin baskin rengi: gri pikseller az, canli pikseller cok sayilir, koyu renkler parlatilir */
  var haleGozlemci = 'IntersectionObserver' in window && new IntersectionObserver(function (k) { k.forEach(function (x) { x.target.classList.toggle('hale--canli', x.isIntersecting); }); });
  /* Yuzlerce resmi acilista tek seferde cozup olcmek uzun gorev yaratir (PSI: 340 ms): her resim tarayici bosta kalinca,
     kucultme mumkunse ana is parcaciginin disinda (createImageBitmap) yapilir */
  var bosta = window.requestIdleCallback || function (f) { return setTimeout(f, 30); };
  function haleVer(im) {
    bosta(function () {
      var p = window.createImageBitmap ? createImageBitmap(im, { resizeWidth: 12, resizeHeight: 12, resizeQuality: 'high' }) : Promise.reject();
      p.then(function (bm) { haleHesapla(im, bm); if (bm.close) bm.close(); }, function () { haleHesapla(im, im); });
    }, { timeout: 4000 });
  }
  function haleHesapla(im, kaynak) {
    var a = im.closest('a');   // <picture> arada olabilir
    var c = document.createElement('canvas'), n = 12, x, d; c.width = c.height = n;
    try { x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(kaynak, 0, 0, n, n); d = x.getImageData(0, 0, n, n).data; } catch (e) { return; }
    var t = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (var i = 0; i < n * n; i++) {
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], q = t[(i % n < n / 2 ? 0 : 1) + (i < n * n / 2 ? 0 : 2)], w = 4 + Math.max(r, g, b) - Math.min(r, g, b);
      q[0] += r * w; q[1] += g * w; q[2] += b * w; q[3] += w;
    }
    t.forEach(function (q, i) {
      var k = 215 / Math.max(q[0] / q[3], q[1] / q[3], q[2] / q[3], 50);
      a.style.setProperty('--g' + i, 'rgb(' + [0, 1, 2].map(function (j) { return Math.min(255, Math.round(q[j] / q[3] * k)); }).join(' ') + ')');
    });
    a.classList.add('hale');
    if (haleGozlemci) haleGozlemci.observe(a);
  }
  $$('.makale__govde a.lightbox img').forEach(function (im) {
    if (im.complete && im.naturalWidth) haleVer(im); else im.addEventListener('load', function () { haleVer(im); }, { once: true });
  });

  var isik, oncekiOdak;
  /* Buyuk resim kucugun durdugu yerden acilir, kapanirken oraya doner */
  function isikOynat(kutu, kucuk, kapaniyor) {
    var im = $('.isik__resim', kutu), r = kucuk.getBoundingClientRect(), s = im.getBoundingClientRect();
    var yer = { transform: 'translate(' + (r.left - s.left) + 'px,' + (r.top - s.top) + 'px) scale(' + r.width / s.width + ',' + r.height / s.height + ')' }, tam = { transform: 'none' };
    var ayar = { duration: azHareket ? 0 : kapaniyor ? 360 : 520, easing: 'cubic-bezier(.3,.1,.15,1)', fill: 'both' };
    kutu.animate(kapaniyor ? [{}, { backgroundColor: 'transparent' }] : [{ backgroundColor: 'transparent' }, {}], ayar);
    $('button', kutu).animate(kapaniyor ? [{}, { opacity: 0 }] : [{ opacity: 0 }, {}], ayar);
    return im.animate(kapaniyor ? [tam, yer] : [yer, tam], ayar);
  }
  function isikKapat() {
    if (!isik) return;
    var kutu = isik, kucuk = $('img', oncekiOdak); isik = null; kutu.style.pointerEvents = 'none';
    isikOynat(kutu, kucuk, true).onfinish = function () { kucuk.style.visibility = ''; kutu.remove(); };
    oncekiOdak.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.lightbox');
    if (!a || isik || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    oncekiOdak = a;
    isik = el('div', 'isik'); isik.setAttribute('role', 'dialog'); isik.setAttribute('aria-modal', 'true'); isik.setAttribute('aria-label', m('Görsel'));
    var kucuk = $('img', a), im = kucuk.cloneNode(), w = +im.getAttribute('width'), h = +im.getAttribute('height');   // klon: alt metni de gelir
    ['srcset', 'sizes', 'loading'].forEach(function (n) { im.removeAttribute(n); });
    im.style.backgroundImage = 'url("' + (kucuk.currentSrc || kucuk.src) + '")'; im.src = /\.webp$/.test(kucuk.currentSrc) ? a.href.replace(/\.(jpe?g|png)$/i, '.webp') : a.href;   // buyugu inene kadar kucugu gorunur; webp varsa buyugu de webp
    im.style.width = w * Math.min(1, (window.innerWidth - 32) / w, window.innerHeight * .9 / h) + 'px';
    var kapat = el('button', null, '✕'); kapat.type = 'button'; kapat.setAttribute('aria-label', m('Kapat'));
    var resim = el('div', 'isik__resim hale hale--canli'); resim.style.cssText = a.style.cssText; resim.appendChild(im);   // isik renkleri kucuk resimden
    isik.appendChild(resim); isik.appendChild(kapat); document.body.appendChild(isik); kapat.focus();
    isikOynat(isik, kucuk); kucuk.style.visibility = 'hidden';
    isik.addEventListener('click', function (ev) { if (ev.target !== im) isikKapat(); });
    isik.addEventListener('keydown', function (ev) { if (ev.key === 'Tab') { ev.preventDefault(); kapat.focus(); } });   // odak icerde kalir
  });

  /* ---- Dis baglantilar: metin yeni sekmede acilir; yanindaki iki dugmeden goz sayfadan ayrilmadan pencerede, ok yeni sekmede acar.
     Yalnizca bu alan adindaki sayfalar (forum, Discord yardimi) pencerede gorunebilir: digerleri X-Frame-Options ile
     kendini baska sitede actirmaz, onlar icin baglanti karti gosterilir. */
  var ikonKok = ($('svg.ikon use') || { getAttribute: function () { return ''; } }).getAttribute('href').split('#')[0];
  function ikon(ad) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    s.setAttribute('class', 'ikon'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', ikonKok + '#' + ad); s.appendChild(u); return s;
  }
  var SITELER = {
    'discord.gg': ['Discord', 'DrakinGame Discord sunucusuna davet bağlantısı', 'discord'],
    'youtube.com': ['YouTube', 'DrakinGame YouTube kanalı: yayınlar ve tekrarları', 'youtube'],
    'kick.com': ['Kick', 'DrakinGame canlı yayın kanalı', 'oynat'],
    'whatsapp.com': ['WhatsApp', 'DrakinGame WhatsApp duyuru kanalı', 'megafon'],
    'klasgame.com': ['KlasGame', 'AB (ESN kodu) satın alma sayfası', 'elmas'],
    'forms.gle': ['Google Formlar', 'Başvuru formu', 'kalem']
  };
  /* Forum sayfasinda yalnizca konu kalir; bu sitenin baglantilari pencerenin icinde, digerleri yeni sekmede acilir */
  function forumSadelestir(f) {
    try {
      var d = f.contentDocument, st = d.createElement('style');
      st.textContent = '.p-header,.p-navSticky,.p-nav,.p-sectionLinks,.p-staffBar,.p-footer,.p-breadcrumbs,.p-body-sidebar,.p-body-sideNav,.u-bottomFixer,.notices{display:none!important}.p-body-main{display:block!important}.p-body-inner{padding-top:12px!important}';
      d.head.appendChild(st);
      d.addEventListener('click', function (e) {
        var l = e.target.closest && e.target.closest('a[href]');
        if (l && /^http/.test(l.protocol)) l.target = l.hostname === location.hostname ? '' : '_blank';
      }, true);
      var sohbet = f.contentWindow.Tawk_API;   // canli destek balonu pencerede yarim kalir
      if (sohbet) { sohbet.onLoad = function () { sohbet.hideWidget(); }; if (sohbet.hideWidget) sohbet.hideWidget(); }
    } catch (e) { /* baska alan adina yonlendiyse oldugu gibi kalir */ }
  }
  function pencereAc(a) {
    var ad = a.hostname.replace(/^www\./, ''), site = SITELER[ad] || [ad, '', 'dunya'], icerde = a.hostname === location.hostname;
    var d = el('dialog', 'pencere'), ust = el('div', 'pencere__ust'), baslik = el('div', 'pencere__baslik'), govde = el('div', 'pencere__govde'), alt = el('div', 'pencere__alt');
    var h = el('strong', null, a.textContent.trim()); h.id = 'pencere-baslik'; d.setAttribute('aria-labelledby', h.id);
    baslik.appendChild(h); baslik.appendChild(el('span', null, icerde ? (a.pathname.indexOf('/x/') === 0 ? 'DrakinGame' : 'DrakinGame Forum') : site[0]));
    var carpi = el('button', 'pencere__carpi'); carpi.type = 'button'; carpi.setAttribute('aria-label', m('Pencereyi kapat')); carpi.appendChild(ikon('carpi'));
    ust.appendChild(ikon(icerde ? 'kitap' : site[2])); ust.appendChild(baslik); ust.appendChild(carpi);
    if (icerde) {
      var f = el('iframe'); f.title = h.textContent; f.src = a.href;
      govde.classList.add('pencere__govde--yukleniyor');
      var gezindi = false;
      f.addEventListener('load', function () {
        forumSadelestir(f); govde.classList.remove('pencere__govde--yukleniyor');
        // Pencerenin icinde baska sayfaya gecildiyse baslik ve "Linke git" onu izler
        try { if (gezindi) { git.href = f.contentWindow.location.href; h.textContent = f.contentDocument.title.split(' | ')[0]; } } catch (e) { /* baska alan adi */ }
        gezindi = true;
      });
      govde.appendChild(f);
    } else {
      d.classList.add('pencere--kart');
      var kart = el('div', 'baglanti'), simge = el('span', 'baglanti__simge'); simge.appendChild(ikon(site[2])); kart.appendChild(simge);
      kart.appendChild(el('strong', null, site[0]));
      if (site[1]) kart.appendChild(el('p', null, m(site[1])));
      kart.appendChild(el('code', null, a.href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')));
      govde.appendChild(kart);
    }
    var kapat = el('button', 'btn btn--ghost', m('Pencereyi kapat')); kapat.type = 'button';
    var git = el('a', 'btn btn--primary', m('Linke git')); git.href = a.href; git.target = '_blank'; git.rel = 'noopener'; git.appendChild(ikon('dis'));
    alt.appendChild(kapat); alt.appendChild(git);
    [ust, govde, alt].forEach(function (x) { d.appendChild(x); });
    function kapan() { d.classList.add('pencere--kapaniyor'); setTimeout(function () { d.close(); }, azHareket ? 0 : 170); }
    carpi.addEventListener('click', kapan); kapat.addEventListener('click', kapan);
    d.addEventListener('click', function (e) { if (e.target === d) kapan(); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); kapan(); });
    d.addEventListener('close', function () { d.remove(); document.documentElement.classList.remove('pencere-acik'); });
    document.body.appendChild(d); document.documentElement.classList.add('pencere-acik'); d.showModal(); kapat.focus();
  }
  $$('.makale__govde .prose a[href^="http"]').forEach(function (a) {
    var s = el('span', 'dislink'), bak = el('button'), yeni = el('a'), ad = a.textContent.trim();
    bak.type = 'button'; bak.title = m('Burada aç'); bak.setAttribute('aria-label', m('{0}: burada aç', ad)); bak.appendChild(ikon('goz'));
    yeni.href = a.href; yeni.target = '_blank'; yeni.rel = 'noopener'; yeni.title = m('Yeni sekmede aç'); yeni.setAttribute('aria-label', m('{0}: yeni sekmede aç', ad)); yeni.appendChild(ikon('dis'));
    bak.addEventListener('click', function () { pencereAc(a); });
    if (!/(^|\.)drakingame\.com$/.test(a.hostname)) s.appendChild(bak);   // resmi site kendini pencerede actirmaz, yalnizca "git" kalir
    s.appendChild(yeni); a.after(s);
  });

  /* ---- Klavye kisayollari */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { isikKapat(); ipucuKapat(); if (menu && menu.classList.contains('acik')) cekmece(false); return; }
    var t = e.target.tagName;
    if (!araPencere || $('dialog[open], .isik')) return;   // baska pencere aciksa ustune acilmaz
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') araAc(e);
    else if (e.key === '/' && t !== 'INPUT' && t !== 'TEXTAREA' && t !== 'SELECT' && !e.target.isContentEditable) araAc(e);
  });

  /* ---- Sekmeler (ok tuslariyla gezilir) */
  $$('[data-sekmeler]').forEach(function (kap) {
    var sekmeler = $$('[role=tab]', kap).filter(function (t) { return t.closest('[data-sekmeler]') === kap; });
    function ac(i) {
      sekmeler.forEach(function (t, n) {
        var on = n === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: azHareket ? 'auto' : 'smooth' });
      });
    }
    sekmeler.forEach(function (t, i) {
      t.addEventListener('click', function () { ac(i); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? sekmeler.length - 1 : -2;
        if (j === -2) return;
        e.preventDefault(); j = (j + sekmeler.length) % sekmeler.length; ac(j); sekmeler[j].focus();
      });
    });
  });

  /* ---- "Bu sayfada": okunan bolum vurgulanir */
  var tocLinkleri = $$('.toc a[href^="#"]');
  if (tocLinkleri.length && 'IntersectionObserver' in window) {
    var harita = {};
    tocLinkleri.forEach(function (a) { harita[a.getAttribute('href').slice(1)] = a; });
    var gozlemci = new IntersectionObserver(function (kayitlar) {
      kayitlar.forEach(function (k) {
        if (!k.isIntersecting) return;
        tocLinkleri.forEach(function (a) { a.classList.remove('on'); });
        if (harita[k.target.id]) harita[k.target.id].classList.add('on');
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    $$('.makale__govde h2[id], .makale__govde h3[id]').forEach(function (h) { gozlemci.observe(h); });
  }

  /* ---- Soru sayfasi: her bolum sirayla bir renk alir (renkler site.css'te, oyundaki item renkleri) */
  var sssGovde = $('.makale__govde > .sss, .gorsel--kapak') && $('.makale__govde'), bolumNo = -1;
  if (sssGovde) $$(':scope > *', sssGovde).forEach(function (e) {
    if (e.tagName === 'H2') bolumNo++;
    if (bolumNo >= 0) e.setAttribute('data-renk', bolumNo % 5);
  });

  /* ---- Upgrade orani hucreleri (%85): cubuk uzunlugu ve rengi orandan gelir */
  $$('.sekmeler--kagit td').forEach(function (td) {
    var o = /^%(\d+(?:,\d+)?)$/.exec(td.textContent.trim());
    if (!o) return;
    var n = parseFloat(o[1].replace(',', '.'));
    td.className = 'oran oran--' + (n >= 75 ? 'iyi' : n >= 40 ? 'orta' : n >= 20 ? 'az' : 'dusuk');
    td.style.setProperty('--oran', n / 100);
  });

  /* ---- Kutular, basliklar ve tablolar ekrana girdikce belirir, soru isareti yanar. Baslangicta ekranda olanlar beklemez;
     script calismazsa ya da hareket azaltma aciksa hepsi dogrudan gorunur. */
  if (sssGovde && !azHareket && 'IntersectionObserver' in window) {
    // Konum getBoundingClientRect ile okunmaz (betik sirasinda tum sayfayi olcturur: zorunlu reflow, PSI ~500 ms);
    // gozlemcinin ilk bildirimindeki hazir konum kullanilir: ekranda olan hic beklemez, asagidakiler gizlenip gelince belirir.
    var kutuGozlemci = new IntersectionObserver(function (kayitlar) {
      kayitlar.forEach(function (k) {
        var t = k.target;
        if (!t.hasAttribute('data-gozlendi')) {
          t.setAttribute('data-gozlendi', '');
          if (k.boundingClientRect.top < window.innerHeight) kutuGozlemci.unobserve(t); else t.classList.add('bekler');
        } else if (k.isIntersecting) { t.classList.remove('bekler'); kutuGozlemci.unobserve(t); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('.sss__kart, :scope > h2, :scope > .tablo-kap, :scope > .gorsel, :scope > .sekmeler, .adimlar > .adim', sssGovde).forEach(function (k) { kutuGozlemci.observe(k); });
  }

  /* ---- Item tooltip: hover ve klavye odaginda acilir, aria-describedby ile baglanir */
  var ipucu = $('#ipucu'), ipucuOnbellek = {}, ipucuHedef = null, ipucuZaman;
  function ipucuKapat() { if (ipucu) ipucu.hidden = true; if (ipucuHedef) ipucuHedef.removeAttribute('aria-describedby'); ipucuHedef = null; }
  function ipucuCiz(hedef, v) {
    if (!v || ipucuHedef !== hedef) return;
    ipucu.textContent = '';
    var kart = el('div', 'itemkart'), bas = el('div', 'itemkart__bas'), im = el('img');
    im.src = v.ikon; im.alt = ''; im.width = 45; im.height = 45;
    bas.appendChild(im); bas.appendChild(el('span', 'item--' + v.renk, v.ad)); kart.appendChild(bas);
    var ul = el('ul'); (v.satirlar || []).forEach(function (s) { ul.appendChild(el('li', s.c || '', s.t)); }); kart.appendChild(ul);
    ipucu.appendChild(kart); ipucu.hidden = false;
    var r = hedef.getBoundingClientRect(), w = ipucu.offsetWidth, h = ipucu.offsetHeight;
    var x = Math.max(8, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - w - 8));
    var y = r.bottom + window.scrollY + 6;
    if (r.bottom + h + 12 > window.innerHeight && r.top > h + 12) y = r.top + window.scrollY - h - 6;
    ipucu.style.left = x + 'px'; ipucu.style.top = y + 'px';
    hedef.setAttribute('aria-describedby', 'ipucu');
  }
  function ipucuAc(hedef) {
    var id = hedef.getAttribute('data-item');
    ipucuHedef = hedef;
    clearTimeout(ipucuZaman);
    ipucuZaman = setTimeout(function () {
      if (ipucuOnbellek[id]) { ipucuCiz(hedef, ipucuOnbellek[id]); return; }
      getir(kok + 'api/ItemBilgi.ashx?id=' + encodeURIComponent(id), function (v) { if (v) ipucuOnbellek[id] = v; ipucuCiz(hedef, v); });
    }, 180);
  }
  if (ipucu && window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('mouseover', function (e) { var h = e.target.closest && e.target.closest('[data-item]'); if (h && h !== ipucuHedef) ipucuAc(h); else if (!h && ipucuHedef) { clearTimeout(ipucuZaman); ipucuKapat(); } });
  }
  if (ipucu) {
    document.addEventListener('focusin', function (e) { var h = e.target.closest && e.target.closest('[data-item]'); if (h) ipucuAc(h); });
    document.addEventListener('focusout', function () { clearTimeout(ipucuZaman); ipucuKapat(); });
  }

  /* ---- Zaman: etkinlik durumu ve geri sayim. Suresi biten oge kendiliginden "Bitti" olur / kaybolur */
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function sure(ms) {
    var s = Math.floor(ms / 1000), g = Math.floor(s / 86400), sa = Math.floor(s % 86400 / 3600), d = Math.floor(s % 3600 / 60);
    return (g > 0 ? g + ' ' + m('gün') + ' ' : '') + iki(sa) + ':' + iki(d) + ':' + iki(s % 60);
  }
  function zamanGuncelle() {
    var simdi = Date.now();
    $$('[data-seans]').forEach(function (li) {
      var bas = Date.parse(li.getAttribute('data-seans')), bit = bas + parseInt(li.getAttribute('data-sure'), 10) * 60000, r = $('[data-seans-durum]', li);
      var d = simdi >= bit ? 'bitti' : simdi >= bas ? 'canli' : 'yakinda';
      li.className = 'etkinlik etkinlik--' + d;
      r.className = 'rozet rozet--' + d;
      r.textContent = d === 'bitti' ? m('Bitti') : d === 'canli' ? m('Şimdi · {0} dk kaldı', Math.ceil((bit - simdi) / 60000)) : m('Yaklaşıyor · {0}', sure(bas - simdi));
    });
    $$('[data-geri-sayim]').forEach(function (s) {
      var kalan = Date.parse(s.getAttribute('data-geri-sayim')) - simdi;
      if (kalan <= 0) { var kart = s.closest('.kart'); if (kart) kart.remove(); return; }
      s.textContent = m('Kalan süre: {0}', sure(kalan));
    });
  }
  if ($('[data-seans], [data-geri-sayim]')) { zamanGuncelle(); setInterval(zamanGuncelle, 1000); }

  /* ---- Liste filtresi (sozluk) */
  $$('[data-filtre]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var q = inp.value.toLocaleLowerCase(dil);
      $$(inp.getAttribute('data-filtre')).forEach(function (o) { o.hidden = q.length > 0 && o.textContent.toLocaleLowerCase(dil).indexOf(q) < 0; });
    });
  });

  /* ---- Analitik (GTM / GA4): yalnizca ziyaretci onay verirse yuklenir; tercih bu tarayicida saklanir */
  (function () {
    var kimlik = document.body.getAttribute('data-analitik'), serit = document.getElementById('cerez');
    if (!kimlik || !serit) return;
    function oku() { try { return window.localStorage.getItem('analitik-onay'); } catch (e) { return null; } }
    function yaz(v) { try { window.localStorage.setItem('analitik-onay', v); } catch (e) { /* gizli sekme: tercih saklanamaz */ } }
    var yuklendi = false;
    function yukle() {
      if (yuklendi) return;
      yuklendi = true;
      window.dataLayer = window.dataLayer || [];
      var s = el('script'); s.async = true;
      if (kimlik.indexOf('GTM-') === 0) {
        window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
        s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(kimlik);
      } else {
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date()); window.gtag('config', kimlik);
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(kimlik);
      }
      document.head.appendChild(s);
    }
    var tercih = oku();
    if (tercih === '1') yukle(); else if (tercih !== '0') serit.hidden = false;
    $$('[data-cerez]', serit).forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-cerez'); yaz(v); serit.hidden = true;
        if (v === '1') yukle(); else if (yuklendi) window.location.reload();   // reddedildiyse yuklenmis betik sayfa yenilenerek birakilir
      });
    });
    $$('[data-cerez-ac]').forEach(function (b) { b.addEventListener('click', function () { serit.hidden = false; serit.querySelector('button').focus(); }); });
  })();

  /* ---- Hafif video: oynatici yalnizca tiklaninca yuklenir */
  $$('button[data-yt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = el('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.getAttribute('data-yt')) + '?autoplay=1';
      f.title = b.textContent.trim(); f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      var kap = el('div', 'video'); kap.appendChild(f); b.replaceWith(kap);
    });
  });

  /* Kurulum bitti: renkler yerlestikten bir kare sonra makaledeki gecisler acilir (site.css html:not(.hazir)) */
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.documentElement.classList.add('hazir'); }); });
})();
