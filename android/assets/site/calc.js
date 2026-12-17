/* DealCheck maths. No DOM, so it can be tested in node. */
(function (global) {
  'use strict';

  var UNITS = {
    g:  { label: '100 g',  factor: 100 },
    ml: { label: '100 ml', factor: 100 },
    pc: { label: 'piece',  factor: 1 }
  };

  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function money(n) {
    return '\u20b9' + (Math.round(n * 100) / 100).toFixed(2);
  }

  function pct1(n) {
    return (Math.round(n * 10) / 10).toFixed(1);
  }

  function qtyOf(v) {
    var q = Math.max(1, Math.round(num(v) || 1));
    return q;
  }

  /* What you actually pay for `qty` packs under this offer. */
  function offerTotal(o) {
    var mrp = num(o.mrp);
    var qty = qtyOf(o.qty);
    var type = o.type || 'none';
    if (!mrp) return 0;

    if (type === 'pct') {
      return mrp * qty * (1 - Math.min(100, num(o.pct)) / 100);
    }
    if (type === 'flat') {
      return Math.max(0, mrp * qty - num(o.flat));
    }
    if (type === 'bxgy') {
      var bx = Math.max(1, Math.round(num(o.buyX) || 1));
      var gy = Math.max(0, Math.round(num(o.getY) || 0));
      if (!gy) return mrp * qty;
      var group = bx + gy;
      var free = Math.floor(qty / group) * gy;
      return mrp * (qty - free);
    }
    if (type === 'second') {
      var off = Math.min(100, num(o.secondPct));
      var pairs = Math.floor(qty / 2);
      var singles = qty % 2;
      return pairs * (mrp + mrp * (1 - off / 100)) + singles * mrp;
    }
    return mrp * qty;
  }

  /* The same offer written as a plain % off the sticker price. */
  /* The offer written the way the shelf writes it. */
  function offerLabel(o) {
    function trim(n) { return String(Math.round(n * 100) / 100); }
    var type = o.type || 'none';
    if (type === 'pct') return trim(num(o.pct)) + '% off';
    if (type === 'flat') return '₹' + trim(num(o.flat)) + ' off the bill';
    if (type === 'bxgy') {
      var gy = Math.round(num(o.getY));
      if (!gy) return 'full price';
      return 'buy ' + Math.round(num(o.buyX) || 1) + ' get ' + gy + ' free';
    }
    if (type === 'second') return trim(num(o.secondPct)) + '% off the 2nd item';
    return 'full price';
  }

  /* An offer can be selected but not yet in effect: "buy 2 get 1 free" needs
     three packs in the basket, "% off the 2nd item" needs two. Say it. */
  function offerHint(o) {
    var type = o.type || 'none';
    var qty = qtyOf(o.qty);
    if (type === 'bxgy') {
      var bx = Math.max(1, Math.round(num(o.buyX) || 1));
      var gy = Math.max(0, Math.round(num(o.getY) || 0));
      if (!gy) return '';
      var group = bx + gy;
      if (qty < group) {
        return 'needs ' + group + ' packs (' + bx + ' paid + ' + gy + ' free) before it applies';
      }
      if (qty % group !== 0) {
        var free = Math.floor(qty / group) * gy;
        return free === 1 ? 'only 1 free pack at this quantity' : 'only ' + free + ' free packs at this quantity';
      }
      return '';
    }
    if (type === 'second') {
      if (qty < 2) return 'needs 2 packs before it applies';
      if (qty % 2 !== 0) return 'the odd pack is full price';
      return '';
    }
    return '';
  }

  function equivalentDiscount(o) {
    var mrp = num(o.mrp), qty = qtyOf(o.qty);
    if (!mrp || !qty) return 0;
    var full = mrp * qty;
    var paid = offerTotal(o);
    return (full - paid) / full * 100;
  }

  /* Price of one standard measure (100 g / 100 ml / 1 piece). */
  function unitPrice(o) {
    var qty = qtyOf(o.qty);
    var size = num(o.size);
    var unit = UNITS[o.unit] ? o.unit : 'g';
    if (!size) return 0;
    var amount = qty * size;
    return offerTotal(o) / amount * UNITS[unit].factor;
  }

  function summarise(o) {
    var unit = UNITS[o.unit] ? o.unit : 'g';
    return {
      total: offerTotal(o),
      unitPrice: unitPrice(o),
      perLabel: UNITS[unit].label,
      discountPct: equivalentDiscount(o)
    };
  }

  /* Which of the two is better value per 100 g (or per piece). */
  function compare(a, b) {
    var A = summarise(a), B = summarise(b);
    var out = { a: A, b: B, winner: null, diffPct: 0, note: '' };

    if (!A.unitPrice || !B.unitPrice) {
      out.note = 'Fill in the price and pack size for both offers.';
      return out;
    }
    if (a.unit !== b.unit) {
      out.note = 'Those two are measured in different units, so they cannot be compared.';
      return out;
    }
    var cheaper = A.unitPrice <= B.unitPrice ? 'a' : 'b';
    var low = Math.min(A.unitPrice, B.unitPrice);
    var high = Math.max(A.unitPrice, B.unitPrice);
    out.winner = cheaper;
    /* share of the DEARER price you save, which is what "% cheaper" means */
    out.diffPct = (high - low) / high * 100;
    if (out.diffPct < 0.05) {
      out.winner = null;
      out.note = 'Both work out to the same price per ' + A.perLabel + '.';
    }
    return out;
  }

  /* An online pack: the price you see on screen plus delivery, paid once. */
  function onlineSummary(o) {
    var price = num(o.price);
    var size = num(o.size);
    var unit = UNITS[o.unit] ? o.unit : 'g';
    var fee = parseFloat(o.delivery);
    if (!isFinite(fee) || fee < 0) fee = 0;
    var out = { price: price, delivery: fee, total: 0, unitPrice: 0, perLabel: UNITS[unit].label, unit: unit };
    if (!price || !size) return out;
    out.total = price + fee;
    out.unitPrice = out.total / size * UNITS[unit].factor;
    return out;
  }

  /* How one online pack stacks up against one shop pack, per 100 g.
     diffPct is the share of the dearer price, same as compare(). */
  function onlineVsShop(online, shop) {
    var out = { note: '', cheaper: null, same: false, diffPct: 0 };
    if (!online || !online.unitPrice) return out;
    if (!shop || !shop.unitPrice) return out;
    if (online.unit !== shop.unit) {
      out.note = 'That is measured in different units, so it cannot be compared with the shop pack.';
      return out;
    }
    var low = Math.min(online.unitPrice, shop.unitPrice);
    var high = Math.max(online.unitPrice, shop.unitPrice);
    out.diffPct = (high - low) / high * 100;
    if (out.diffPct < 0.05) {
      out.same = true;
      out.note = 'Same price per ' + online.perLabel + ' as the shop pack.';
      return out;
    }
    out.cheaper = online.unitPrice < shop.unitPrice;
    return out;
  }

  var api = {
    offerTotal: offerTotal,
    equivalentDiscount: equivalentDiscount,
    offerLabel: offerLabel,
    unitPrice: unitPrice,
    summarise: summarise,
    compare: compare,
    offerHint: offerHint,
    onlineSummary: onlineSummary,
    onlineVsShop: onlineVsShop,
    money: money,
    pct1: pct1,
    UNITS: UNITS
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  global.Deal = api;
})(typeof window !== 'undefined' ? window : globalThis);
