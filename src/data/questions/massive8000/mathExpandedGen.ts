import { Question } from '../../../types';
import { formatRupiah, gcd, lcm, makeQuestion, makeRng, numericDistractors } from '../massive5000/utils';

export function generateMathExpandedQuestions(): Question[] {
  const rng = makeRng(20260802);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m8_mt_${prefix}_${seq++}`;

  // 1) Two-step linear equations: a*x + b = c (~600 unique)
  for (let a = 2; a <= 11; a += 1) {
    for (let x = 2; x <= 16; x += 1) {
      const bValues = [a + x, 2 * a + 3, x + 7, 3 * a - 1];
      for (const b of bValues) {
        if (out.length > 620) break;
        const c = a * x + b;
        const q = makeQuestion(
          nextId('lin'),
          'matematika',
          a <= 5 ? 'mudah' : a <= 8 ? 'sedang' : 'sulit',
          `Jika ${a}x + ${b} = ${c}, berapakah nilai x?`,
          String(x),
          numericDistractors(x, [-2, -1, 1, 2, 3, -3]),
          `${a}x = ${c} − ${b} = ${c - b}, sehingga x = ${c - b} / ${a} = ${x}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 2) Quadratic / Power expression: p^2 + q^2 or p^2 - q^2 (~400 unique)
  for (let p = 6; p <= 25; p += 1) {
    for (let q = 2; q <= 11; q += 1) {
      if (p <= q) continue;
      if ((p + q) % 2 === 0) {
        const ans = p * p + q * q;
        const item = makeQuestion(
          nextId('sqp'),
          'matematika',
          p <= 12 ? 'sedang' : 'sulit',
          `Berapakah hasil dari ${p}² + ${q}²?`,
          String(ans),
          numericDistractors(ans, [-10, -4, 4, 10, 12, -12]),
          `${p}² = ${p * p} dan ${q}² = ${q * q}, jumlahnya ${ans}.`,
          rng
        );
        if (item) out.push(item);
      } else {
        const ans = p * p - q * q;
        const item = makeQuestion(
          nextId('sqd'),
          'matematika',
          p <= 12 ? 'sedang' : 'sulit',
          `Berapakah hasil dari ${p}² − ${q}²?`,
          String(ans),
          numericDistractors(ans, [-8, -2, 2, 8, 14, -14]),
          `${p}² − ${q}² = (${p} − ${q})(${p} + ${q}) = ${p - q} × ${p + q} = ${ans}.`,
          rng
        );
        if (item) out.push(item);
      }
    }
  }

  // 3) Mean / Average of 3 numbers (~350 unique)
  for (let m = 12; m <= 95; m += 1) {
    const offsets = [
      [-6, 0, 6],
      [-4, -2, 6],
      [-9, 3, 6],
      [-10, 2, 8],
    ];
    for (const [d1, d2, d3] of offsets) {
      const a = m + d1;
      const b = m + d2;
      const c = m + d3;
      if (a <= 0) continue;
      const item = makeQuestion(
        nextId('avg'),
        'matematika',
        m < 40 ? 'mudah' : 'sedang',
        `Berapakah nilai rata-rata dari ${a}, ${b}, dan ${c}?`,
        String(m),
        numericDistractors(m, [-3, -2, -1, 1, 2, 3]),
        `(${a} + ${b} + ${c}) / 3 = ${a + b + c} / 3 = ${m}.`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 4) Percentage of rounded amounts (~320 unique)
  const pcts = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75];
  const bases = [80, 120, 160, 200, 240, 300, 320, 360, 400, 440, 480, 500, 520, 600, 640, 720, 800, 840, 900, 960, 1000, 1200, 1400, 1600, 1800, 2000, 2400];
  for (const pct of pcts) {
    for (const base of bases) {
      const val = (pct * base) / 100;
      if (!Number.isInteger(val)) continue;
      const item = makeQuestion(
        nextId('pct'),
        'matematika',
        pct === 10 || pct === 25 || pct === 50 ? 'mudah' : 'sedang',
        `Berapakah ${pct}% dari ${base.toLocaleString('id-ID')}?`,
        String(val),
        numericDistractors(val, [-10, -5, 5, 10, 20, -20]),
        `${pct}% × ${base} = (${pct}/100) × ${base} = ${val}.`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 5) Discount price in Rupiah (~220 unique)
  const prices = [40000, 50000, 60000, 80000, 90000, 100000, 120000, 150000, 160000, 180000, 200000, 240000, 250000, 300000, 320000, 360000, 400000, 450000, 500000, 600000, 750000, 800000];
  const discs = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60];
  for (const p of prices) {
    for (const d of discs) {
      const finalP = p - (p * d) / 100;
      if (!Number.isInteger(finalP)) continue;
      const item = makeQuestion(
        nextId('dsc'),
        'matematika',
        d <= 20 || d === 50 ? 'mudah' : 'sedang',
        `Sebuah barang seharga ${formatRupiah(p)} mendapat diskon ${d}%. Berapa harga akhirnya?`,
        formatRupiah(finalP),
        numericDistractors(finalP, [-10000, -5000, 5000, 10000, 20000, -15000], formatRupiah),
        `Potongan = ${formatRupiah((p * d) / 100)}. Harga akhir = ${formatRupiah(p)} − ${formatRupiah((p * d) / 100)} = ${formatRupiah(finalP)}.`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 6) Geometry: Volume of Rectangular Prism (balok) (~260 unique)
  for (let p = 4; p <= 16; p += 1) {
    for (let l = 3; l <= 12; l += 2) {
      for (let t = 2; t <= 8; t += 2) {
        if (p <= l) continue;
        const vol = p * l * t;
        const item = makeQuestion(
          nextId('vol'),
          'matematika',
          vol <= 240 ? 'mudah' : 'sedang',
          `Berapakah volume balok berukuran panjang ${p} cm, lebar ${l} cm, dan tinggi ${t} cm?`,
          `${vol} cm³`,
          numericDistractors(vol, [-p * l, p * l, -12, 12, 24, -24], (n) => `${n} cm³`),
          `Volume balok = p × l × t = ${p} × ${l} × ${t} = ${vol} cm³.`,
          rng
        );
        if (item) out.push(item);
      }
    }
  }

  // 7) Geometry: Triangle area (~180 unique)
  for (let a = 6; a <= 34; a += 2) {
    for (let t = 4; t <= 22; t += 2) {
      if (a === t) continue;
      const area = (a * t) / 2;
      const item = makeQuestion(
        nextId('tri'),
        'matematika',
        area < 80 ? 'mudah' : 'sedang',
        `Hitung luas segitiga dengan alas ${a} cm dan tinggi ${t} cm.`,
        `${area} cm²`,
        numericDistractors(area, [area, -10, 10, -6, 6, 12], (n) => `${n} cm²`),
        `Luas segitiga = ½ × alas × tinggi = ½ × ${a} × ${t} = ${area} cm².`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 8) Speed / Distance / Time (~240 unique)
  const speeds = [20, 30, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 110, 120];
  const hours = [2, 3, 4, 5, 6, 7, 8, 9];
  for (const v of speeds) {
    for (const h of hours) {
      const dist = v * h;
      const item = makeQuestion(
        nextId('spd'),
        'matematika',
        h <= 4 ? 'mudah' : 'sedang',
        `Sebuah kendaraan melaju konstan ${v} km/jam selama ${h} jam. Berapa total jarak tempuhnya?`,
        `${dist} km`,
        numericDistractors(dist, [-v, v, -15, 15, 25, -25], (n) => `${n} km`),
        `Jarak = kecepatan × waktu = ${v} × ${h} = ${dist} km.`,
        rng
      );
      if (item) out.push(item);
    }
  }
  for (const v of [40, 50, 60, 75, 80, 90, 100, 120]) {
    for (const h of [2, 3, 4, 5, 6, 7, 8]) {
      const dist = v * h;
      const item = makeQuestion(
        nextId('tim'),
        'matematika',
        'sedang',
        `Jarak kota A ke B adalah ${dist} km. Jika ditempuh dengan kecepatan ${v} km/jam, butuh berapa jam?`,
        `${h} jam`,
        numericDistractors(h, [-1, 1, 2, 3, -2, 4], (n) => `${n} jam`),
        `Waktu = jarak / kecepatan = ${dist} / ${v} = ${h} jam.`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 9) GCD (FPB) & LCM (KPK) (~200 unique)
  const numsA = [8, 12, 14, 15, 16, 18, 20, 21, 24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 60];
  for (let i = 0; i < numsA.length; i += 1) {
    for (let j = i + 1; j < Math.min(numsA.length, i + 7); j += 1) {
      const a = numsA[i];
      const b = numsA[j];
      const g = gcd(a, b);
      const l = lcm(a, b);
      if (g > 1) {
        const qg = makeQuestion(
          nextId('fpb'),
          'matematika',
          'sedang',
          `Berapakah FPB (Faktor Persekutuan Terbesar) dari ${a} dan ${b}?`,
          String(g),
          numericDistractors(g, [1, 2, 3, 4, -1, 6]),
          `Faktor pembagi terbesar bersama dari ${a} dan ${b} adalah ${g}.`,
          rng
        );
        if (qg) out.push(qg);
      }
      if (l <= 720) {
        const ql = makeQuestion(
          nextId('kpk'),
          'matematika',
          'sulit',
          `Berapakah KPK (Kelipatan Persekutuan Terkecil) dari ${a} dan ${b}?`,
          String(l),
          numericDistractors(l, [g, -g, 12, 24, -12, a]),
          `KPK(${a}, ${b}) = (${a} × ${b}) / FPB(${a}, ${b}) = ${l}.`,
          rng
        );
        if (ql) out.push(ql);
      }
    }
  }

  // 10) Remainder / Modulo arithmetic (~180 unique)
  for (let mod = 4; mod <= 13; mod += 1) {
    for (let n = 31; n <= 190; n += 11) {
      const rem = n % mod;
      const item = makeQuestion(
        nextId('mod'),
        'matematika',
        mod <= 7 ? 'mudah' : 'sedang',
        `Berapakah sisa pembagian jika ${n} dibagi oleh ${mod}?`,
        String(rem),
        numericDistractors(rem, [1, 2, 3, 4, -1, -2]),
        `${n} = ${Math.floor(n / mod)} × ${mod} + ${rem}, jadi sisanya ${rem}.`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 11) Ratio sharing (~120 unique)
  const ratios: Array<[number, number]> = [[1, 2], [1, 3], [1, 4], [2, 3], [2, 5], [3, 4], [3, 5], [3, 7], [4, 5], [5, 7]];
  const units = [3, 4, 5, 6, 8, 9, 10, 12, 15, 20, 25, 30];
  for (const [r1, r2] of ratios) {
    for (const u of units) {
      const total = (r1 + r2) * u;
      const larger = Math.max(r1, r2) * u;
      const item = makeQuestion(
        nextId('rat'),
        'matematika',
        u <= 10 ? 'sedang' : 'sulit',
        `Jumlah dua bilangan adalah ${total} dengan perbandingan ${r1}:${r2}. Berapakah nilai bilangan yang lebih besar?`,
        String(larger),
        numericDistractors(larger, [-u, u, -Math.min(r1, r2) * u, 2, -2, 5]),
        `1 bagian = ${total} / (${r1} + ${r2}) = ${u}. Nilai lebih besar = ${Math.max(r1, r2)} × ${u} = ${larger}.`,
        rng
      );
      if (item) out.push(item);
    }
  }

  // 12) Cubes & Cube roots (~60 unique)
  for (let n = 4; n <= 25; n += 1) {
    const cube = n * n * n;
    const item1 = makeQuestion(
      nextId('cub'),
      'matematika',
      n <= 10 ? 'sedang' : 'sulit',
      `Berapakah hasil dari ${n}³ (${n} pangkat 3)?`,
      cube.toLocaleString('id-ID'),
      numericDistractors(cube, [-n * n, n * n, -10, 10, 100, -100], (v) => v.toLocaleString('id-ID')),
      `${n}³ = ${n} × ${n} × ${n} = ${cube.toLocaleString('id-ID')}.`,
      rng
    );
    if (item1) out.push(item1);

    const item2 = makeQuestion(
      nextId('cbr'),
      'matematika',
      'sulit',
      `Berapakah akar pangkat tiga dari ${cube.toLocaleString('id-ID')} (∛${cube.toLocaleString('id-ID')})?`,
      String(n),
      numericDistractors(n, [-2, -1, 1, 2, 3, -3]),
      `Karena ${n}³ = ${cube.toLocaleString('id-ID')}, maka akar pangkat tiganya adalah ${n}.`,
      rng
    );
    if (item2) out.push(item2);
  }

  // 13) Interior angle sum & diagonals of polygons (~40 unique)
  const polyNames: Record<number, string> = {
    3: 'segitiga', 4: 'segiempat', 5: 'segilima', 6: 'segienam', 7: 'segitujuh',
    8: 'segidelapan', 9: 'segisembilan', 10: 'segisepuluh', 11: 'segisebelas', 12: 'segiduabelas',
  };
  for (let n = 5; n <= 12; n += 1) {
    const sum = (n - 2) * 180;
    const qSum = makeQuestion(
      nextId('ply'),
      'matematika',
      'sedang',
      `Berapakah jumlah seluruh sudut dalam pada bangun datar ${polyNames[n]} (segi-${n})?`,
      `${sum}°`,
      numericDistractors(sum, [-180, 180, -90, 90, 360, -360], (v) => `${v}°`),
      `Rumus jumlah sudut dalam = (n − 2) × 180° = ${n - 2} × 180° = ${sum}°.`,
      rng
    );
    if (qSum) out.push(qSum);

    const diag = (n * (n - 3)) / 2;
    const qDiag = makeQuestion(
      nextId('dgn'),
      'matematika',
      'sulit',
      `Berapakah banyak diagonal yang dapat dibuat pada bangun ${polyNames[n]} (segi-${n})?`,
      String(diag),
      numericDistractors(diag, [-2, -1, 1, 2, 3, 4]),
      `Rumus diagonal = n(n − 3)/2 = ${n}(${n - 3})/2 = ${diag}.`,
      rng
    );
    if (qDiag) out.push(qDiag);
  }

  return out;
}
