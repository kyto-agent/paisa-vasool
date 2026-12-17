/* Paisa Vasool UI. All the maths lives in calc.js. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var money = Deal.money;
  var pct1 = Deal.pct1;
  var SIDES = ['a', 'b'];
  var KEYS = ['name', 'size', 'unit', 'mrp', 'qty', 'type', 'pct', 'flat', 'buyX', 'getY', 'secondPct'];
  var SHARE = ['name', 'size', 'unit', 'mrp', 'qty', 'type', 'pct', 'flat', 'buyX', 'getY', 'secondPct'];

  /* ---------- shelves to start from ---------- */
  var PRESETS = {
    rice: {
      a: { name: 'Basmati rice 1 kg', size: 1000, unit: 'g', mrp: 120, qty: 1, type: 'none' },
      b: { name: 'Basmati rice 5 kg', size: 5000, unit: 'g', mrp: 520, qty: 1, type: 'none' }
    },
    atta: {
      a: { name: 'Whole wheat atta 5 kg', size: 5000, unit: 'g', mrp: 235, qty: 1, type: 'none' },
      b: { name: 'Whole wheat atta 10 kg', size: 10000, unit: 'g', mrp: 430, qty: 1, type: 'none' }
    },
    milk: {
      a: { name: 'Toned milk 500 ml', size: 500, unit: 'ml', mrp: 30, qty: 1, type: 'none' },
      b: { name: 'Toned milk 1 L', size: 1000, unit: 'ml', mrp: 58, qty: 1, type: 'none' }
    },
    oil: {
      a: { name: 'Sunflower oil 1 L', size: 1000, unit: 'ml', mrp: 145, qty: 1, type: 'none' },
      b: { name: 'Sunflower oil 5 L', size: 5000, unit: 'ml', mrp: 690, qty: 1, type: 'none' }
    },
    detergent: {
      a: { name: 'Detergent 1 kg', size: 1000, unit: 'g', mrp: 210, qty: 3, type: 'bxgy', buyX: 2, getY: 1 },
      b: { name: 'Detergent 4 kg', size: 4000, unit: 'g', mrp: 640, qty: 1, type: 'none' }
    },
    biscuits: {
      a: { name: 'Biscuits 100 g', size: 100, unit: 'g', mrp: 30, qty: 1, type: 'none' },
      b: { name: 'Biscuits family pack 600 g', size: 600, unit: 'g', mrp: 160, qty: 1, type: 'none' }
    }
  };

  function panel(side) { return $('.offer[data-side="' + side + '"]'); }

  function field(side, k) {
    var el = panel(side);
    return el ? $('[data-k="' + k + '"]', el) : null;
  }

  function readOffer(side) {
    var o = {};
    KEYS.forEach(function (k) {
      var f = field(side, k);
      o[k] = f ? f.value : '';
    });
    o.name = String(o.name || '').trim();
    return o;
  }

  function setOffer(side, data) {
    KEYS.forEach(function (k) {
      var f = field(side, k);
      if (!f) return;
      if (Object.prototype.hasOwnProperty.call(data, k) && data[k] !== null && data[k] !== undefined) {
        f.value = data[k];
      }
    });
  }

  function clearOffer(side) {
    setOffer(side, { name: '', size: '', mrp: '', qty: 1, type: 'none' });
  }

  function syncExtras() {
    SIDES.forEach(function (side) {
      var el = panel(side);
      var type = $('[data-k="type"]', el).value;
      $$('.extra', el).forEach(function (box) {
        box.classList.toggle('on', box.getAttribute('data-for') === type);
      });
    });
  }

  /* ---------- per column ---------- */
  function renderOfferOut(side, o, res) {
    var out = $('[data-out="' + side + '"]', panel(side));
    if (!parseFloat(o.mrp) || !parseFloat(o.size)) {
      out.innerHTML = '<span class="small">Enter the price and the pack size.</span>';
      return;
    }
    var qty = Math.max(1, Math.round(parseFloat(o.qty) || 1));
    var packs = qty === 1 ? '1 pack' : qty + ' packs';
    var html = '<span class="big">' + money(res.total) + '</span>';
    html += '<span class="small">' + packs + ' at <b>' + money(res.unitPrice) + '</b> per ' + res.perLabel + '</span>';

    var label = Deal.offerLabel(o);
    if (res.discountPct > 0.05) {
      html += '<span class="deal">' + esc(label) + ' = ' + pct1(res.discountPct) + '% off</span>';
    } else {
      html += '<span class="deal muted">' + esc(label) + '</span>';
    }
    var hint = Deal.offerHint(o);
    if (hint) html += '<span class="hint">' + esc(hint) + '</span>';
    out.innerHTML = html;
  }

  /* ---------- the rail ---------- */
  function barHTML(name, value, max, best) {
    var w = max > 0 ? Math.max(3, Math.round(value / max * 100)) : 0;
    return '<div class="bar">' +
      '<div class="bar-top"><span>' + esc(name) + '</span><span>' + money(value) + '</span></div>' +
      '<div class="track"><i class="fill' + (best ? ' best' : '') + '" style="width:' + w + '%"></i></div>' +
      '</div>';
  }

  /* "13.3% cheaper": the share of the dearer price you do not pay */
  function gapLabel(p) {
    return pct1(p) + '% cheaper';
  }

  /* compact verdict bar, pinned to the top of the screen on phones */
  function renderStrip(win, w, res) {
    var strip = $('#verdictStrip');
    if (!strip) return;
    var name = $('#vsName');
    var fig = $('#vsFig');
    var pct = $('#vsPct');

    if (!win) {
      strip.classList.add('pending');
      var why = 'Fill in both packs';
      if (res && res.a && res.b && res.a.unitPrice && res.b.unitPrice) {
        why = res.a.perLabel === res.b.perLabel ? 'Same price either way' : 'Different units';
      }
      name.textContent = why;
      fig.textContent = '';
      pct.textContent = '';
      return;
    }
    strip.classList.remove('pending');
    name.textContent = win.name || 'The cheaper pack';
    fig.textContent = money(w.unitPrice) + ' / ' + w.perLabel;
    pct.textContent = gapLabel(res.diffPct);
  }

  function renderResult(A, B, res) {
    var box = $('#result');
    var cardA = panel('a');
    var cardB = panel('b');

    if (!res.winner) {
      if (cardA) cardA.classList.remove('loses');
      if (cardB) cardB.classList.remove('loses');
      renderStrip(null, null, res);
      box.className = 'result pending';
      box.innerHTML =
        '<h3 class="res-name">' + esc(res.note || 'Fill in both packs to compare.') + '</h3>' +
        '<p class="res-sub">Two packs, one sum. The cheaper one lands here.</p>';
      return;
    }

    var win = res.winner === 'a' ? A : B;
    var lose = res.winner === 'a' ? B : A;
    var w = res.winner === 'a' ? res.a : res.b;
    var l = res.winner === 'a' ? res.b : res.a;
    var max = Math.max(w.unitPrice, l.unitPrice);

    /* the losing pack gets the rubber stamp */
    var winCard = res.winner === 'a' ? cardA : cardB;
    var loseCard = res.winner === 'a' ? cardB : cardA;
    if (winCard) winCard.classList.remove('loses');
    if (loseCard) {
      loseCard.classList.add('loses');
      var stamp = loseCard.querySelector('.stamp');
      if (stamp) stamp.textContent = 'Mehenga';
    }

    renderStrip(win, w, res);

    box.className = 'result';
    box.innerHTML =
      '<h3 class="res-name">' + esc(win.name) + '</h3>' +
      '<p class="res-fig">' + money(w.unitPrice) + ' <em>per ' + esc(w.perLabel) + '</em></p>' +
      '<p class="res-kicker">' + esc(gapLabel(res.diffPct)) + '</p>' +
      '<p class="res-sub">' + esc(lose.name) + ' works out to ' + money(l.unitPrice) +
        ' per ' + esc(l.perLabel) + '. ' +
        (Math.round(parseFloat(A.qty) || 1) !== Math.round(parseFloat(B.qty) || 1)
          ? 'You are buying a different number of packs, so only the unit price is comparable.'
          : 'Same quantity of product either way.') +
      '</p>' +
      '<div class="bars">' +
        barHTML(win.name, w.unitPrice, max, true) +
        barHTML(lose.name, l.unitPrice, max, false) +
      '</div>';
  }

  /* ---------- check it online ---------- */
  var SHOPS = {
    blinkit: 'https://blinkit.com/s/?q=',
    zepto: 'https://www.zepto.com/search?query=',
    bigbasket: 'https://www.bigbasket.com/ps/?q=',
    instamart: 'https://www.swiggy.com/instamart/search?custom_back=true&query=',
    flipkart: 'https://www.flipkart.com/search?q=',
    amazon: 'https://www.amazon.in/s?k=',
    jiomart: 'https://www.jiomart.com/search/'
  };

  function readOnline() {
    var p = $('#onPrice'), s = $('#onSize'), u = $('#onUnit'), f = $('#onFee');
    return {
      price: p ? p.value : '',
      size: s ? s.value : '',
      unit: u ? u.value : 'g',
      delivery: f ? f.value : ''
    };
  }

  function packLabel(size, unit) {
    var n = parseFloat(size) || 0;
    if (unit === 'pc') return n + (n === 1 ? ' piece' : ' pieces');
    var big = unit === 'g' ? 'kg' : 'L';
    var small = unit === 'g' ? 'g' : 'ml';
    if (n >= 1000) return (Math.round(n / 1000 * 100) / 100) + ' ' + big;
    return n + ' ' + small;
  }

  function renderOnline() {
    var A = readOffer('a');
    var B = readOffer('b');
    var res = Deal.compare(A, B);
    var name = A.name || B.name || '';

    $$('#shopLinks .shop').forEach(function (a) {
      var base = SHOPS[a.getAttribute('data-shop')];
      if (!base) return;
      if (name) {
        a.href = base + encodeURIComponent(name);
        a.classList.remove('off');
        a.removeAttribute('aria-disabled');
      } else {
        a.removeAttribute('href');
        a.classList.add('off');
        a.setAttribute('aria-disabled', 'true');
      }
    });

    var hint = $('#shopHint');
    if (hint) {
      hint.textContent = name
        ? 'Each one opens the search for "' + name + '" on that shop\u2019s own site.'
        : 'Type a product name in a pack above and these open its search.';
    }

    var out = $('#onlineOut');
    if (!out) return;
    var on = readOnline();
    var o = Deal.onlineSummary(on);
    if (!o.unitPrice) {
      out.innerHTML = '<span class="small">Put the price, pack size and delivery to see its price per ' + esc(o.perLabel) + '.</span>';
      return;
    }

    var winOffer = null, w = null;
    if (res.winner) {
      winOffer = res.winner === 'a' ? A : B;
      w = res.winner === 'a' ? res.a : res.b;
    } else {
      var ra = Deal.summarise(A), rb = Deal.summarise(B);
      if (ra.unitPrice) { winOffer = A; w = ra; }
      else if (rb.unitPrice) { winOffer = B; w = rb; }
    }
    var shop = w ? { unitPrice: w.unitPrice, perLabel: w.perLabel, unit: winOffer.unit } : null;
    var vs = Deal.onlineVsShop(o, shop);
    var shopName = winOffer && winOffer.name ? winOffer.name : 'the shop pack';

    var html = '<span class="big">' + money(o.unitPrice) + ' <em>per ' + esc(o.perLabel) + '</em></span>';
    html += '<span class="small">' +
      (o.delivery > 0
        ? money(o.price) + ' + ' + money(o.delivery) + ' delivery = ' + money(o.total)
        : money(o.price) + ', no delivery') +
      ' for ' + esc(packLabel(on.size, on.unit)) + '</span>';

    if (vs.cheaper === true) {
      html += '<span class="deal">' + pct1(vs.diffPct) + '% cheaper than ' + esc(shopName) + '</span>';
    } else if (vs.cheaper === false) {
      html += '<span class="deal red">' + esc(shopName) + ' is ' + pct1(vs.diffPct) + '% cheaper</span>';
    } else if (vs.same) {
      html += '<span class="deal muted">Same as ' + esc(shopName) + '</span>';
    } else if (vs.note) {
      html += '<span class="hint">' + esc(vs.note) + '</span>';
    }
    out.innerHTML = html;
  }

  /* ---------- one render pass ---------- */
  function render() {
    syncExtras();

    SIDES.forEach(function (side) {
      var o = readOffer(side);
      renderOfferOut(side, o, Deal.summarise(o));
    });

    var A = readOffer('a');
    var B = readOffer('b');
    renderResult(A, B, Deal.compare(A, B));
    renderOnline();
  }

  /* ---------- state: save, restore, share ---------- */
  function compact() {
    var out = {};
    SIDES.forEach(function (side) {
      var o = readOffer(side);
      out[side] = SHARE.map(function (k) { return o[k]; });
    });
    return out;
  }

  function applyCompact(s) {
    if (!s || typeof s !== 'object') return false;
    SIDES.forEach(function (side) {
      var arr = s[side];
      if (!Array.isArray(arr)) return;
      var data = {};
      SHARE.forEach(function (k, i) { data[k] = arr[i]; });
      setOffer(side, data);
    });
    return true;
  }

  function b64enc(str) {
    return btoa(unescape(encodeURIComponent(str)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64dec(str) {
    var s = str.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(escape(atob(s)));
  }

  function save() {
    try { localStorage.setItem('dealcheck.v2', JSON.stringify(compact())); } catch (e) { /* private mode */ }
  }

  function fromHash() {
    var m = /[#&]s=([^&]+)/.exec(location.hash || '');
    if (!m) return false;
    try { return applyCompact(JSON.parse(b64dec(m[1]))); } catch (e) { return false; }
  }

  function restore() {
    if (fromHash()) return;
    try {
      var raw = localStorage.getItem('dealcheck.v2');
      if (raw) { if (applyCompact(JSON.parse(raw))) return; }
    } catch (e) { /* ignore */ }
    loadPreset('rice');
  }

  /* ---------- camera: read a packet on the phone ----------
     Tesseract.js is the whole OCR engine shipped as WebAssembly, so this needs
     no API key, no server, no account. The photo never leaves the browser; the
     only thing downloaded is the engine itself, once, and cached. */

  var OCR_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
  var ocrLoader = null;
  var ocrWorker = null;
  var ocrProgress = function () {};

  function loadOcr() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (ocrLoader) return ocrLoader;
    ocrLoader = new Promise(function (resolve, reject) {
      var tag = document.createElement('script');
      tag.src = OCR_CDN;
      tag.onload = function () {
        window.Tesseract ? resolve(window.Tesseract) : reject(new Error('engine'));
      };
      tag.onerror = function () { reject(new Error('offline')); };
      document.head.appendChild(tag);
    });
    return ocrLoader;
  }

  function getWorker() {
    if (ocrWorker) return ocrWorker;
    ocrWorker = loadOcr().then(function (T) {
      return T.createWorker('eng', 1, { logger: function (m) { ocrProgress(m); } });
    });
    return ocrWorker;
  }

  /* photos off a phone are big, posters off the web are tiny. Blow the small
     ones up (Tesseract hates 200px text) and drop the colour, which it likes. */
  function prepImage(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        var scale = Math.max(1, Math.min(8, Math.ceil(1600 / Math.max(w || 1, h || 1))));
        var cv = document.createElement('canvas');
        cv.width = Math.round(w * scale);
        cv.height = Math.round(h * scale);
        var ctx = cv.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        try {
          var im = ctx.getImageData(0, 0, cv.width, cv.height);
          var d = im.data;
          for (var i = 0; i < d.length; i += 4) {
            var g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            d[i] = d[i + 1] = d[i + 2] = g;
          }
          ctx.putImageData(im, 0, 0);
        } catch (e) { /* leave it in colour if the pixels will not read back */ }
        URL.revokeObjectURL(url);
        cv.toBlob(function (blob) { resolve(blob || file); }, 'image/png');
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  /* a slab of printed text reads best with the default layout, words scattered
     over a poster read best in sparse mode, so run the second pass only when
     the first came back empty. */
  function readPhoto(file) {
    return prepImage(file).then(function (blob) {
      return getWorker().then(function (w) {
        return w.setParameters({ tessedit_pageseg_mode: '6' })
          .then(function () { return w.recognize(blob); })
          .then(function (res) {
            var first = readPack(res && res.data && res.data.text);
            if (first.size || first.price || first.offer) return first;
            return w.setParameters({ tessedit_pageseg_mode: '11' })
              .then(function () { return w.recognize(blob); })
              .then(function (r2) { return readPack(r2 && r2.data && r2.data.text); });
          });
      });
    });
  }

  /* pull the two numbers that matter out of whatever the camera saw */
  function readPack(raw) {
    var t = ' ' + String(raw || '').toUpperCase().replace(/\|/g, ' ').replace(/\s+/g, ' ') + ' ';

    var price = null;
    var pm = /(?:MRP|M\.R\.P|RS\.?|INR|\u20B9)\s*[:.\-]?\s*(?:\u20B9|RS\.?|INR)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/.exec(t);
    if (pm) price = parseFloat(pm[1].replace(/,/g, ''));

    var size = null;
    var unit = null;
    var sm = /([0-9]+(?:[.,][0-9]+)?)\s*(KGS?|KILOS?|GMS?|GM|G|ML|LTRS?|LITRES?|LITRE|L|PCS|PIECES|N)\b/.exec(t);
    if (sm) {
      size = parseFloat(sm[1].replace(',', '.'));
      var u = sm[2];
      if (u === 'KG' || u === 'KGS' || u === 'KILO' || u === 'KILOS') { size = size * 1000; unit = 'g'; }
      else if (u === 'L' || u === 'LTR' || u === 'LTRS' || u === 'LITRE' || u === 'LITRES') { size = size * 1000; unit = 'ml'; }
      else if (u === 'ML') { unit = 'ml'; }
      else if (u === 'PCS' || u === 'PIECE' || u === 'PIECES' || u === 'N') { unit = 'pc'; }
      else { unit = 'g'; }
    }

    var offer = null;
    var sizeKnown = size !== null;
    var priceKnown = price !== null;
    var num = function (x) { return /^ONE$/i.test(x) ? 1 : parseInt(x, 10); };
    /* posters say BUY 1 GET 1, packets say BUY 2 GET 1 FREE, shops say 1+1 */
    var bx = /BUY\s*([0-9]|ONE)\s*(?:GET\s*)?([0-9]|ONE)\b/.exec(t) ||
             /\b([0-9])\s*\+\s*([0-9])\b\s*(?:FREE|OFFER|SCHEME|COMBO)/.exec(t);
    if (bx) {
      var bX = num(bx[1]);
      var gY = num(bx[2]);
      if (bX >= 1 && bX <= 9 && gY >= 1 && gY <= 9) offer = { type: 'bxgy', buyX: bX, getY: gY };
    }
    if (!offer) {
      /* OCR turns OFF into 0FF, OFE, (FF, FF... do not trust the word, trust
         that some offer word is on the board and take the % next to it */
      var words = /(0FF|OFF|OFE|0FE|DISCOUNT|SAVE|FLAT|MELA)/;
      var pc = /([0-9]{1,2})\s*%/.exec(t);
      if (pc) {
        var v = parseInt(pc[1], 10);
        if (v >= 1 && v <= 99 && (words.test(t) || (!sizeKnown && !priceKnown))) {
          offer = { type: 'pct', pct: v };
        }
      }
    }

    /* a pack prints "Net Wt.: 5000 g" and OCR reads the g as a random glyph
       often enough that the weight is worth finding without its unit */
    if (!size) {
      var sm2 = /(?:NET\s*W(?:T|EIGHT)|CONTENTS?|VOLUME)\s*[:.]*\s*([0-9]+(?:[.,][0-9]+)?)/.exec(t);
      if (sm2) {
        var v2 = parseFloat(sm2[1].replace(',', '.'));
        if (v2 >= 20 && v2 <= 1000000) { size = v2; unit = 'g'; }
        else if (v2 > 0 && v2 < 20) { size = v2 * 1000; unit = 'g'; }
      }
    }

    if (price !== null && !(price >= 1 && price <= 1000000)) price = null;
    if (size !== null && !(size > 0 && size <= 1000000)) size = null;
    if (!price && (size || /(?:PRICE|MRP|M\.R\.P|RATE|COST|RS\.|INR|\u20B9)/.test(t))) {
      var loose = /(?:^|[^0-9.])([0-9]{2,6}(?:\.[0-9]{1,2})?)(?![0-9%])/g;
      var hit;
      while ((hit = loose.exec(t)) && !price) {
        var v = parseFloat(hit[1]);
        if (v >= 1 && v <= 100000) price = v;
      }
    }
    return { price: price, size: size, unit: unit, offer: offer, firm: !!pm,
      words: (t.match(/[A-Z]{3,}/g) || []).length };
  }

  /* one pack can need two or three photos: the front, the MRP box, the offer
     board. Take what each one gave and keep the best of it. */
  function mergeReads(list) {
    var out = { price: null, size: null, unit: null, offer: null, firm: false, words: 0 };
    list.forEach(function (r) {
      if (!r) return;
      if (r.words > out.words) out.words = r.words;
      if (r.price && (!out.price || (r.firm && !out.firm))) {
        out.price = r.price;
        out.firm = r.firm;
      }
      if (r.size && !out.size) { out.size = r.size; out.unit = r.unit; }
      if (r.offer && !out.offer) out.offer = r.offer;
    });
    return out;
  }

  var photoCount = { a: 0, b: 0 };

  function wireScan() {
    $$('input[data-scan]').forEach(function (input) {
      input.addEventListener('change', function () {
        var files = Array.prototype.slice.call(input.files || []).slice(0, 4);
        if (!files.length) return;

        var side = input.getAttribute('data-scan');
        var wrap = input.closest('.scan');
        var txt = $('.scan-txt', wrap);
        var reads = [];

        wrap.classList.remove('done');
        wrap.classList.add('working');

        /* a pack often needs two photos: the front panel and the offer board */
        var chain = Promise.resolve();
        files.forEach(function (file, i) {
          chain = chain.then(function () {
            txt.textContent = files.length > 1
              ? 'Reading photo ' + (i + 1) + ' of ' + files.length + '...'
              : 'Reading the pack...';
            ocrProgress = function (m) {
              if (m && m.status === 'recognizing text') {
                txt.textContent = (files.length > 1 ? 'Photo ' + (i + 1) + '/' + files.length + ' · ' : '') +
                  Math.round((m.progress || 0) * 100) + '%';
              }
            };
            return readPhoto(file).then(function (r) { reads.push(r); });
          });
        });

        chain.then(function () {
          var m = mergeReads(reads);
          var filled = [];

          if (m.size) {
            field(side, 'size').value = m.size;
            if (m.unit) field(side, 'unit').value = m.unit;
            filled.push(m.size + ' ' + (m.unit || 'g'));
          }
          if (m.price) {
            field(side, 'mrp').value = m.price;
            filled.push(money(m.price));
          }
          if (m.offer) {
            field(side, 'type').value = m.offer.type;
            if (m.offer.type === 'bxgy') {
              field(side, 'buyX').value = m.offer.buyX;
              field(side, 'getY').value = m.offer.getY;
              filled.push('buy ' + m.offer.buyX + ' get ' + m.offer.getY);
            } else if (m.offer.type === 'pct') {
              field(side, 'pct').value = m.offer.pct;
              filled.push(m.offer.pct + '% off');
            }
          }

          render();
          save();
          wrap.classList.remove('working');

          if (filled.length) {
            photoCount[side] += files.length;
            var n = photoCount[side];
            var missing = [];
            if (!m.size) missing.push('size');
            if (!m.price) missing.push('price');
            wrap.classList.add('done');
            txt.textContent = filled.slice(0, 2).join(' · ') + ' · ' + n + (n === 1 ? ' photo' : ' photos') +
              (missing.length ? ' · no ' + missing.join(' or ') + ' on it' : '');
            wrap.setAttribute('title', 'Read from ' + n + ' photo' + (n === 1 ? '' : 's') +
              (missing.length ? '. This one had no ' + missing.join(' or ') + '.' : '.') + ' Tap to add more.');
          } else if (m.words >= 2) {
            txt.textContent = 'Read the words, no price or weight · try again';
            toast('No MRP and no pack size in this photo. Point at the small printed block.');
          } else {
            txt.textContent = 'Could not read it · tap to try again';
            toast('Nothing readable. Get closer to the printed MRP and the weight.');
          }
          input.value = '';
        }).catch(function (err) {
          wrap.classList.remove('working', 'done');
          txt.textContent = '\u25C9 Scan pack ' + side.toUpperCase();
          toast(err && err.message === 'offline'
            ? 'The scanner needs internet the first time it runs'
            : 'Scanner failed, type the numbers in');
          input.value = '';
        });
      });
    });
  }

  /* ---------- actions ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }

  function shareLink() {
    var url = location.origin + location.pathname + '#s=' + b64enc(JSON.stringify(compact()));
    try { history.replaceState(null, '', '#s=' + b64enc(JSON.stringify(compact()))); } catch (e) { /* ignore */ }
    copyText(url).then(function () {
      toast('Link copied');
    }, function () {
      toast('Copy failed, the link is in the address bar');
    });
  }

  function summaryText() {
    var A = readOffer('a'), B = readOffer('b');
    var ra = Deal.summarise(A), rb = Deal.summarise(B);
    var res = Deal.compare(A, B);
    var lines = ['Paisa Vasool'];

    SIDES.forEach(function (side) {
      var o = side === 'a' ? A : B;
      var r = side === 'a' ? ra : rb;
      var qty = Math.max(1, Math.round(parseFloat(o.qty) || 1));
      var name = o.name || ('Offer ' + side.toUpperCase());
      if (!parseFloat(o.mrp) || !parseFloat(o.size)) {
        lines.push((side === 'a' ? 'A' : 'B') + ' - ' + name + ': not filled in');
        return;
      }
      lines.push((side === 'a' ? 'A' : 'B') + ' - ' + name + ': ' +
        (qty === 1 ? '1 pack' : qty + ' packs') + ' for ' + money(r.total) +
        ', ' + money(r.unitPrice) + ' per ' + r.perLabel +
        ' (' + Deal.offerLabel(o) + ')');
    });

    if (res.winner) {
      var win = res.winner === 'a' ? A : B;
      var lose = res.winner === 'a' ? B : A;
      lines.push('Cheaper: ' + (win.name || 'offer ' + res.winner.toUpperCase()) +
        ', ' + gapLabel(res.diffPct) + ' per unit than ' + (lose.name || 'the other pack') + '.');
    } else if (res.note) {
      lines.push(res.note);
    }

    var on = readOnline();
    var o = Deal.onlineSummary(on);
    if (o.unitPrice) {
      lines.push('Online: ' + money(o.total) + ' for ' + packLabel(on.size, on.unit) +
        ', ' + money(o.unitPrice) + ' per ' + o.perLabel +
        (o.delivery > 0 ? ' (includes ' + money(o.delivery) + ' delivery)' : '') + '.');
    }

    return lines.join('\n');
  }

  function clearOnline() {
    ['#onPrice', '#onSize', '#onFee'].forEach(function (id) {
      var el = $(id);
      if (el) el.value = '';
    });
    var u = $('#onUnit');
    if (u) u.value = 'g';
  }

  function loadPreset(key) {
    var p = PRESETS[key];
    if (!p) return;
    setOffer('a', p.a);
    setOffer('b', p.b);
    clearOnline();
    render();
    save();
  }

  function clearAll() {
    SIDES.forEach(clearOffer);
    clearOnline();
    render();
    save();
    toast('Cleared');
  }

  /* ---------- typing a pack size ----------
     nobody thinks in grams: "1 kg", "1.5 kg", "2 L", "500 g", "₹520" all go in
     the same box, and what lands in the field is the number the maths wants. */

  var UNIT_WORDS = {
    kg: ['g', 1000], kgs: ['g', 1000], kilo: ['g', 1000], kilos: ['g', 1000],
    kilogram: ['g', 1000], kilograms: ['g', 1000],
    g: ['g', 1], gm: ['g', 1], gms: ['g', 1], gram: ['g', 1], grams: ['g', 1],
    l: ['ml', 1000], ltr: ['ml', 1000], ltrs: ['ml', 1000], litre: ['ml', 1000],
    litres: ['ml', 1000], liter: ['ml', 1000], liters: ['ml', 1000],
    ml: ['ml', 1], mls: ['ml', 1],
    pc: ['pc', 1], pcs: ['pc', 1], piece: ['pc', 1], pieces: ['pc', 1],
    nos: ['pc', 1], no: ['pc', 1], n: ['pc', 1]
  };

  function tidy(el, hard) {
    var k = el.getAttribute && el.getAttribute('data-k');
    if (k !== 'size' && k !== 'mrp') return;
    var raw = String(el.value || '').replace(/\s+/g, '').replace(/\u20B9/g, '');
    if (!raw) return;

    if (k === 'mrp') {
      var clean = raw.replace(/^rs\.?|^inr/i, '').replace(/\/-$|-+$/, '').replace(/,/g, '.');
      var keep = /^[0-9]*\.?[0-9]*/.exec(clean);
      var outP = keep ? keep[0] : '';
      if (outP !== el.value) el.value = outP;
      return;
    }

    var m = /^([0-9]+(?:[.,][0-9]+)?)([a-zA-Z]+)?$/.exec(raw);
    if (!m) {
      var digits = raw.replace(/[^0-9.,]/g, '').replace(/,/g, '.');
      if (digits && digits !== el.value) el.value = digits;
      return;
    }
    var n = parseFloat(m[1].replace(',', '.'));
    var u = m[2] ? m[2].toLowerCase() : '';
    if (!u) { if (el.value !== m[1]) el.value = m[1]; return; }

    var map = UNIT_WORDS[u];
    if (!map) {
      if (hard) el.value = m[1];
      return;
    }
    el.value = String(Math.round(n * map[1] * 1000) / 1000);
    var box = el.closest('.offer, .online-box');
    if (box) {
      var sel = $('[data-k="unit"]', box);
      if (sel) sel.value = map[0];
    }
  }

  /* ---------- wiring ---------- */
  document.addEventListener('input', function (e) {
    if (!e.target.closest('.shell')) return;
    tidy(e.target, false);
    render();
    save();
  });
  document.addEventListener('change', function (e) {
    if (!e.target.closest('.shell')) return;
    tidy(e.target, true);
    render();
    save();
  });

  $$('#presets .chip').forEach(function (btn) {
    btn.addEventListener('click', function () { loadPreset(btn.getAttribute('data-preset')); });
  });

  $('#share').addEventListener('click', shareLink);

  $('#copy').addEventListener('click', function () {
    copyText(summaryText()).then(function () {
      toast('Summary copied');
    }, function () {
      toast('Copy failed, select the text instead');
    });
  });

  $('#reset').addEventListener('click', clearAll);
  wireScan();

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  restore();
  render();

  /* Inside the Android app the page is already local, so the download link makes no sense. */
  if (location.protocol === 'file:') {
    var strip = document.getElementById('appStrip');
    if (strip && strip.parentNode) strip.parentNode.removeChild(strip);
  }

  /* Install it once and it opens with no signal at all. This is a no-op on a
     host that sandboxes every page (mine does), and works on a normal static
     host like Vercel. */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sandboxed host */ });
    });
  }
})();
