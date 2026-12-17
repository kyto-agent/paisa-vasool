const D = require('../calc.js');

let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = Math.abs(got - want) < 0.005;
  if (ok) { pass++; console.log('  ok   ' + name + ' = ' + got); }
  else { fail++; console.log('  FAIL ' + name + ' got ' + got + ' want ' + want); }
}

console.log('offer totals');
eq('20% off one pack of 120', D.offerTotal({ mrp: 120, qty: 1, type: 'pct', pct: 20 }), 96);
eq('20% off three packs', D.offerTotal({ mrp: 120, qty: 3, type: 'pct', pct: 20 }), 288);
eq('buy 2 get 1 free, 3 packs', D.offerTotal({ mrp: 120, qty: 3, type: 'bxgy', buyX: 2, getY: 1 }), 240);
eq('buy 2 get 1 free, 6 packs', D.offerTotal({ mrp: 120, qty: 6, type: 'bxgy', buyX: 2, getY: 1 }), 480);
eq('buy 2 get 1 free, 4 packs (1 free only)', D.offerTotal({ mrp: 120, qty: 4, type: 'bxgy', buyX: 2, getY: 1 }), 360);
eq('50% off 2nd item, 2 packs', D.offerTotal({ mrp: 100, qty: 2, type: 'second', secondPct: 50 }), 150);
eq('50% off 2nd item, 3 packs', D.offerTotal({ mrp: 100, qty: 3, type: 'second', secondPct: 50 }), 250);
eq('flat 50 off', D.offerTotal({ mrp: 520, qty: 1, type: 'flat', flat: 50 }), 470);
eq('no offer', D.offerTotal({ mrp: 520, qty: 1, type: 'none' }), 520);

console.log('deals written as a plain discount');
eq('buy 2 get 1 free = 33.3% off', D.equivalentDiscount({ mrp: 120, qty: 3, type: 'bxgy', buyX: 2, getY: 1 }), 33.333);
eq('buy 1 get 1 free = 50% off', D.equivalentDiscount({ mrp: 200, qty: 2, type: 'bxgy', buyX: 1, getY: 1 }), 50);
eq('50% off 2nd = 25% off the pair', D.equivalentDiscount({ mrp: 100, qty: 2, type: 'second', secondPct: 50 }), 25);

console.log('price per 100 g');
eq('rice 1 kg at 120', D.unitPrice({ mrp: 120, qty: 1, size: 1000, unit: 'g', type: 'none' }), 12);
eq('rice 5 kg at 520', D.unitPrice({ mrp: 520, qty: 1, size: 5000, unit: 'g', type: 'none' }), 10.4);
eq('5 kg pack, 10% off', D.unitPrice({ mrp: 520, qty: 1, size: 5000, unit: 'g', type: 'pct', pct: 10 }), 9.36);
eq('milk 500 ml at 30', D.unitPrice({ mrp: 30, qty: 1, size: 500, unit: 'ml', type: 'none' }), 6);
eq('soap per piece', D.unitPrice({ mrp: 45, qty: 1, size: 1, unit: 'pc', type: 'none' }), 45);

console.log('comparing two offers');
let c = D.compare(
  { mrp: 120, qty: 1, size: 1000, unit: 'g', type: 'none' },
  { mrp: 520, qty: 1, size: 5000, unit: 'g', type: 'none' }
);
eq('big pack wins', c.winner === 'b' ? 1 : 0, 1);
eq('it is 13.3% cheaper, the share of the dearer price', c.diffPct, 13.33);

c = D.compare(
  { mrp: 120, qty: 1, size: 1000, unit: 'g', type: 'pct', pct: 30 },
  { mrp: 520, qty: 1, size: 5000, unit: 'g', type: 'none' }
);
eq('a discount flips the winner', c.winner === 'a' ? 1 : 0, 1);

c = D.compare(
  { mrp: 120, qty: 1, size: 1000, unit: 'g', type: 'none' },
  { mrp: 110, qty: 1, size: 1000, unit: 'ml', type: 'none' }
);
eq('different units are refused', c.note.indexOf('different units') >= 0 ? 1 : 0, 1);

console.log('offers that are waiting for more packs');
let hint = D.offerHint({ type: 'bxgy', buyX: 2, getY: 1, qty: 1 });
eq('bxgy at qty 1 says how many packs it needs', hint.indexOf('3 packs') >= 0 ? 1 : 0, 1);
eq('bxgy at qty 3 applies', D.offerHint({ type: 'bxgy', buyX: 2, getY: 1, qty: 3 }), '');
eq('bxgy at qty 4 says only one is free', D.offerHint({ type: 'bxgy', buyX: 2, getY: 1, qty: 4 }).indexOf('only 1 free') >= 0 ? 1 : 0, 1);
eq('second item at qty 1 needs two', D.offerHint({ type: 'second', secondPct: 50, qty: 1 }).indexOf('2 packs') >= 0 ? 1 : 0, 1);
eq('second item at qty 2 applies', D.offerHint({ type: 'second', secondPct: 50, qty: 2 }), '');
eq('a plain discount always applies', D.offerHint({ type: 'pct', pct: 30, qty: 1 }), '');

c = D.compare(
  { mrp: 100, qty: 1, size: 1000, unit: 'g', type: 'none' },
  { mrp: 100, qty: 1, size: 1000, unit: 'g', type: 'none' }
);
eq('same price is a draw', c.winner, null);

console.log('online price with delivery');
let on = D.onlineSummary({ price: 240, delivery: 30, size: 1000, unit: 'g' });
eq('240 + 30 delivery for 1 kg totals 270', on.total, 270);
eq('...which is 27 per 100 g', on.unitPrice, 27);
eq('no delivery fee', D.onlineSummary({ price: 60, delivery: '', size: 500, unit: 'ml' }).unitPrice, 12);
eq('half a kg at 100', D.onlineSummary({ price: 100, delivery: 0, size: 500, unit: 'g' }).unitPrice, 20);
eq('per piece', D.onlineSummary({ price: 90, delivery: 0, size: 2, unit: 'pc' }).unitPrice, 45);
eq('missing price gives nothing', D.onlineSummary({ price: '', delivery: 30, size: 1000, unit: 'g' }).unitPrice, 0);

let v = D.onlineVsShop(
  D.onlineSummary({ price: 240, delivery: 30, size: 1000, unit: 'g' }),
  { unitPrice: 10.4, perLabel: '100 g', unit: 'g' }
);
eq('online at 27 vs shop at 10.4 is not cheaper', v.cheaper === false ? 1 : 0, 1);
eq('...the shop pack is 61.5% cheaper, share of the dearer price', v.diffPct, 61.48);

v = D.onlineVsShop(
  D.onlineSummary({ price: 85, delivery: 0, size: 1000, unit: 'g' }),
  { unitPrice: 10.4, perLabel: '100 g', unit: 'g' }
);
eq('online at 8.5 vs shop at 10.4 is cheaper', v.cheaper === true ? 1 : 0, 1);
eq('...it is 18.3% cheaper', v.diffPct, 18.27);

v = D.onlineVsShop(
  D.onlineSummary({ price: 104, delivery: 0, size: 1000, unit: 'g' }),
  { unitPrice: 10.4, perLabel: '100 g', unit: 'g' }
);
eq('same price is a draw', v.same === true && v.cheaper === null ? 1 : 0, 1);

v = D.onlineVsShop(
  D.onlineSummary({ price: 104, delivery: 0, size: 1000, unit: 'g' }),
  { unitPrice: 10.4, perLabel: '100 ml', unit: 'ml' }
);
eq('different units are refused', v.note.indexOf('different units') >= 0 ? 1 : 0, 1);

console.log('');
console.log(pass + ' checks passed' + (fail ? ', ' + fail + ' FAILED' : ''));
process.exit(fail ? 1 : 0);
