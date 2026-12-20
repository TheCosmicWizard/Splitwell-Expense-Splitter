const { simplifyDebts, buildNet } = require('../src/utils/settlement');
const { computeSplits, allocate } = require('../src/utils/money');

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

describe('allocate / computeSplits', () => {
  test('equal split distributes remainder paise and always sums to total', () => {
    const parts = allocate(10000, [1, 1, 1]); // Rs 100 / 3
    expect(sum(parts)).toBe(10000);
    expect(parts.sort()).toEqual([3333, 3333, 3334]);
  });

  test('percent split sums to total with no float drift', () => {
    const s = computeSplits('percent', 9999, [
      { user: 'a', value: 33.33 }, { user: 'b', value: 33.33 }, { user: 'c', value: 33.34 },
    ]);
    expect(sum(s.map((x) => x.amount))).toBe(9999);
  });

  test('exact split rejects mismatched totals', () => {
    expect(() => computeSplits('exact', 1000, [{ user: 'a', value: 400 }, { user: 'b', value: 500 }])).toThrow(/add up/);
  });

  test('percent split rejects totals other than 100', () => {
    expect(() => computeSplits('percent', 1000, [{ user: 'a', value: 60 }, { user: 'b', value: 30 }])).toThrow();
  });

  test('duplicate participants rejected', () => {
    expect(() => computeSplits('equal', 1000, [{ user: 'a' }, { user: 'a' }])).toThrow(/Duplicate/);
  });
});

describe('simplifyDebts', () => {
  const apply = (net, payments) => {
    const out = { ...net };
    for (const p of payments) { out[p.from] += p.amount; out[p.to] -= p.amount; }
    return out;
  };

  test('classic chain A->B->C collapses to one payment', () => {
    // A owes B 100, B owes C 100  =>  net: A -100, B 0, C +100
    expect(simplifyDebts({ A: -100, B: 0, C: 100 })).toEqual([{ from: 'A', to: 'C', amount: 100 }]);
  });

  test('everyone ends at zero and payments <= n-1', () => {
    const net = { A: -700, B: -300, C: 500, D: 400, E: 100 };
    const payments = simplifyDebts(net);
    expect(Object.values(apply(net, payments)).every((v) => v === 0)).toBe(true);
    expect(payments.length).toBeLessThanOrEqual(Object.keys(net).length - 1);
  });

  test('randomised: always settles fully within n-1 payments', () => {
    for (let t = 0; t < 200; t++) {
      const n = 2 + Math.floor(Math.random() * 8);
      const vals = Array.from({ length: n - 1 }, () => Math.floor(Math.random() * 20001) - 10000);
      vals.push(-sum(vals)); // forces zero-sum
      const net = Object.fromEntries(vals.map((v, i) => [`u${i}`, v]));
      const payments = simplifyDebts(net);
      expect(Object.values(apply(net, payments)).every((v) => v === 0)).toBe(true);
      expect(payments.length).toBeLessThanOrEqual(n - 1);
      expect(payments.every((p) => p.amount > 0)).toBe(true);
    }
  });

  test('already settled group yields no payments', () => {
    expect(simplifyDebts({ A: 0, B: 0 })).toEqual([]);
  });
});

describe('buildNet', () => {
  test('net = paid - owed, members with no activity are 0', () => {
    const net = buildNet(['a', 'b', 'c'], [{ _id: 'a', total: 300 }], [{ _id: 'a', total: 100 }, { _id: 'b', total: 100 }, { _id: 'c', total: 100 }]);
    expect(net).toEqual({ a: 200, b: -100, c: -100 });
  });
});
