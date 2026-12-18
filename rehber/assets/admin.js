/* Rehber yonetim paneli - ortak betik (bagimliliksiz). Blok editoru (editor.js) buradaki Y yardimcilarini kullanir.
   Kural: sunucudan gelen veri DOM'a textContent ile yazilir. Zengin metin alani haric innerHTML kullanilmaz;
   o alanin icerigi de sunucuda Temizleyici'den gecer. */
(function () {
  'use strict';
  var Y = window.Y = {};
  Y.csrf = document.body.getAttribute('data-csrf') || '';
  Y.el = function (etiket, sinif, metin) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; };
  Y.buton = function (metin, sinif, tikla) { var b = Y.el('button', sinif || 'btn btn--ghost btn--sm', metin); b.type = 'button'; if (tikla) b.addEventListener('click', tikla); return b; };
  Y.get = function (adres, tamam) {
    fetch(adres, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(tamam).catch(function () { tamam(null); });
  };
  Y.post = function (adres, veri, tamam) {
    var fd = veri instanceof FormData ? veri : new FormData();
    if (!(veri instanceof FormData)) Object.keys(veri).forEach(function (k) { fd.append(k, veri[k]); });
    fetch(adres, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF': Y.csrf }, body: fd })
      .then(function (r) { return r.json(); }).then(tamam).catch(function () { tamam({ ok: false, mesaj: 'Sunucuya ulaşılamadı.' }); });
  };

  /* ---- Onay penceresi: data-onay tasiyan her dugme once onay ister (silme, arsiv, yayin...) */
  var dialog = document.getElementById('onay-dialog'), bekleyen = null;
  if (dialog && dialog.showModal) {
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-onay]');
      if (!b || b.getAttribute('data-onaylandi')) return;
      e.preventDefault();
      bekleyen = b;
      document.getElementById('onay-metin').textContent = b.getAttribute('data-onay');
      dialog.showModal();
    });
    dialog.addEventListener('close', function () {
      var b = bekleyen; bekleyen = null;
      if (!b || dialog.returnValue !== 'tamam') return;
      b.setAttribute('data-onaylandi', '1'); b.click(); b.removeAttribute('data-onaylandi');
    });
  }

  /* ---- Satir dugmeleri: tek kayit islemi gizli "id" alanini doldurur, toplu islemde 0'a doner */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[type=submit]');
    if (!b || !b.form) return;
    var gizli = b.form.querySelector('input[type=hidden][name=id]');
    // Yalnizca liste formlarinda (secim kutulu); kendi sabit id'sini tasiyan tekil formlara dokunulmaz.
    if (gizli && b.form.querySelector('input[name=ids]')) gizli.value = b.getAttribute('data-tek') || '0';
  }, true);

  Array.prototype.forEach.call(document.querySelectorAll('[data-tumunu-sec]'), function (kutu) {
    kutu.addEventListener('change', function () {
      Array.prototype.forEach.call(kutu.closest('table').querySelectorAll('input[name=ids]'), function (c) { c.checked = kutu.checked; });
    });
  });

  /* ---- Surukle-birak siralama (tbody[data-sirala]): birakinca yeni Id sirasi sunucuya gonderilir */
  Array.prototype.forEach.call(document.querySelectorAll('tbody[data-sirala]'), function (govde) {
    var tasinan = null;
    govde.addEventListener('dragstart', function (e) { var t = e.target.closest && e.target.closest('.tut'); if (!t) return; tasinan = t.closest('tr'); tasinan.classList.add('suruklenen'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', tasinan.getAttribute('data-id')); });
    govde.addEventListener('dragover', function (e) {
      if (!tasinan) return;
      e.preventDefault();
      var hedef = e.target.closest && e.target.closest('tr');
      if (!hedef || hedef === tasinan || hedef.parentNode !== govde) return;
      var r = hedef.getBoundingClientRect();
      govde.insertBefore(tasinan, e.clientY < r.top + r.height / 2 ? hedef : hedef.nextSibling);
    });
    govde.addEventListener('dragend', function () {
      if (!tasinan) return;
      tasinan.classList.remove('suruklenen'); tasinan = null;
      var f = Y.el('form'); f.method = 'post'; f.action = location.href; f.hidden = true;
      [['csrf', Y.csrf], ['cmd', 'sirala'], ['sira', Array.prototype.map.call(govde.querySelectorAll('tr[data-id]'), function (tr) { return tr.getAttribute('data-id'); }).join(',')]]
        .forEach(function (a) { var i = Y.el('input'); i.type = 'hidden'; i.name = a[0]; i.value = a[1]; f.appendChild(i); });
      document.body.appendChild(f); f.submit();
    });
  });

  /* ---- Dosya birakma alani (form[data-birak]): birakilan dosyalar dosya girdisine konur ve form gonderilir */
  Array.prototype.forEach.call(document.querySelectorAll('form[data-birak]'), function (f) {
    var girdi = f.querySelector('input[type=file]'), sayac = 0;
    function dosyaMi(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
    f.addEventListener('dragenter', function (e) { if (!dosyaMi(e)) return; e.preventDefault(); sayac++; f.classList.add('birakilabilir'); });
    f.addEventListener('dragover', function (e) { if (dosyaMi(e)) e.preventDefault(); });
    f.addEventListener('dragleave', function (e) { if (dosyaMi(e) && --sayac <= 0) { sayac = 0; f.classList.remove('birakilabilir'); } });
    f.addEventListener('drop', function (e) {
      if (!dosyaMi(e)) return;
      e.preventDefault(); sayac = 0; f.classList.remove('birakilabilir');
      if (!e.dataTransfer.files.length) return;
      girdi.files = e.dataTransfer.files; f.submit();
    });
  });

  /* ---- Kaydedilmemis degisiklik uyarisi */
  var kirli = false;
  Y.kirli = function (v) { kirli = v; };
  Array.prototype.forEach.call(document.querySelectorAll('form[data-kirli]'), function (f) {
    f.addEventListener('input', function () { kirli = true; });
    f.addEventListener('submit', function () { kirli = false; });
  });
  window.addEventListener('beforeunload', function (e) { if (kirli) { e.preventDefault(); e.returnValue = ''; } });

  /* ---- Karakter sayaci */
  Array.prototype.forEach.call(document.querySelectorAll('[data-sayac]'), function (alan) {
    var s = Y.el('span', 'sayac'); alan.parentNode.appendChild(s);
    function yaz() { s.textContent = alan.value.length + ' / ' + alan.maxLength; }
    alan.addEventListener('input', yaz); yaz();
  });

  /* ---- Adres (slug) alani bossa kaynak alandan uretilir */
  Y.slug = function (s) {
    var harf = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'İ': 'i', 'I': 'i', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };
    return s.replace(/[çğıöşüİIÇĞÖŞÜ]/g, function (c) { return harf[c]; }).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-slug-kaynak]'), function (slug) {
    var kaynak = document.getElementById(slug.getAttribute('data-slug-kaynak')), elle = slug.value.length > 0;
    if (!kaynak) return;
    slug.addEventListener('input', function () { elle = slug.value.length > 0; });
    kaynak.addEventListener('input', function () { if (!elle) slug.value = Y.slug(kaynak.value); });
  });

  /* ---- Zengin metin: contenteditable + arac cubugu. Yapistirma duz metin olarak alinir. */
  Y.zengin = function (kok, degisti) {
    var alan = kok.querySelector('.zengin__alan'), gizli = kok.querySelector('textarea');
    function esitle() { if (gizli) gizli.value = alan.innerHTML; if (degisti) degisti(alan.innerHTML); }
    alan.addEventListener('input', esitle);
    alan.addEventListener('paste', function (e) {
      e.preventDefault();
      document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
    });
    Array.prototype.forEach.call(kok.querySelectorAll('[data-komut]'), function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // secim kaybolmasin
      b.addEventListener('click', function () {
        var komut = b.getAttribute('data-komut'), deger = b.getAttribute('data-deger') || null;
        alan.focus();
        if (komut === 'createLink') {
          deger = window.prompt('Bağlantı adresi (https://… ya da /site-ici-yol):', 'https://');
          if (!deger) return;
        }
        if (komut === 'kod') { document.execCommand('insertHTML', false, '<code>' + String(window.getSelection()).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</code>'); }
        else document.execCommand(komut, false, komut === 'formatBlock' ? '<' + deger + '>' : deger);
        esitle();
      });
    });
    return { ekle: function (metin) { alan.focus(); document.execCommand('insertText', false, metin); esitle(); } };
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-zengin]'), function (z) { Y.zengin(z); });

  /* ---- Medya secici: kutuphane izgara + yukleme. Secilen medya geri cagriya verilir. */
  var medyaDialog;
  Y.medyaSec = function (secildi, api) {
    api = api || 'Api.ashx';
    if (medyaDialog) medyaDialog.remove();
    var d = medyaDialog = Y.el('dialog', 'dialog dialog--genis'), izgara = Y.el('div', 'medya-izgara'), durum = Y.el('p', 'yardim');
    var ara = Y.el('input'); ara.type = 'search'; ara.placeholder = 'Dosya adı ya da alt metin…'; ara.setAttribute('aria-label', 'Medyada ara');
    var dosya = Y.el('input'); dosya.type = 'file'; dosya.accept = 'image/jpeg,image/png,image/gif'; dosya.multiple = true; dosya.setAttribute('aria-label', 'Görsel yükle');
    var ust = Y.el('div', 'dialog__ust'); ust.appendChild(Y.el('strong', null, 'Medya kütüphanesi')); ust.appendChild(ara); ust.appendChild(dosya);
    ust.appendChild(Y.buton('Kapat', null, function () { d.close(); }));
    d.appendChild(ust); d.appendChild(durum); d.appendChild(izgara); document.body.appendChild(d);
    function kutu(m) {
      var b = Y.el('button', 'medya-kutu'); b.type = 'button';
      var im = Y.el('img'); im.src = m.kucuk; im.alt = m.alt || ''; im.loading = 'lazy';
      b.appendChild(im); b.appendChild(Y.el('span', null, '#' + m.id + ' · ' + m.w + '×' + m.h + (m.alt ? '' : ' · alt metin yok')));
      b.addEventListener('click', function () { d.close(); secildi(m); });
      return b;
    }
    function yukle() {
      durum.textContent = 'Yükleniyor…';
      Y.get(api + '?i=medya&q=' + encodeURIComponent(ara.value.trim()), function (liste) {
        izgara.textContent = '';
        (liste || []).filter(Boolean).forEach(function (m) { izgara.appendChild(kutu(m)); });
        durum.textContent = (liste || []).length ? '' : 'Görsel bulunamadı. Yukarıdan yeni görsel yükleyebilirsiniz.';
      });
    }
    var z; ara.addEventListener('input', function () { clearTimeout(z); z = setTimeout(yukle, 250); });
    dosya.addEventListener('change', function () {
      var sira = Array.prototype.slice.call(dosya.files);
      (function sonraki() {
        var f = sira.shift();
        if (!f) { dosya.value = ''; yukle(); return; }
        durum.textContent = f.name + ' yükleniyor…';
        var fd = new FormData(); fd.append('dosya', f);
        Y.post(api + '?i=yukle', fd, function (v) { if (!v || !v.ok) window.alert(f.name + ': ' + ((v && v.mesaj) || 'yüklenemedi')); sonraki(); });
      })();
    });
    d.showModal(); yukle();
  };
  Array.prototype.forEach.call(document.querySelectorAll('[data-medya-sec]'), function (kap) {
    var girdi = kap.querySelector('input'), onizleme = kap.querySelector('img');
    kap.querySelector('[data-medya-ac]').addEventListener('click', function () {
      Y.medyaSec(function (m) { girdi.value = m.id; onizleme.src = m.kucuk; onizleme.hidden = false; girdi.dispatchEvent(new Event('input', { bubbles: true })); });
    });
  });
})();
