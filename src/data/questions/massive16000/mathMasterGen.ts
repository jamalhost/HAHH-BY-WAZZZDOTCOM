import { Question } from '../../../types';
import {
  formatRupiah,
  gcd,
  lcm,
  makeQuestion,
  makeRng,
  numericDistractors,
} from '../massive5000/utils';

export function generateMathMasterQuestions(): Question[] {
  const rng = makeRng(20261601);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m16_mt_${prefix}_${seq++}`;

  // 1) Mixed priority operations: (a × b) + c and (a × b) − c (~900)
  for (let a = 6; a <= 23; a += 1) {
    for (let b = 4; b <= 13; b += 1) {
      if ((a + b) % 2 === 0) {
        for (let k = 0; k < 5; k += 1) {
          const c = 7 + k * 6 + (a % 5);
          const ans = a * b + c;
          const q = makeQuestion(
            nextId('mixp'),
            'matematika',
            a <= 12 ? 'mudah' : a <= 18 ? 'sedang' : 'sulit',
            `Hitung nilai operasi berikut: ${a} × ${b} + ${c} = ?`,
            String(ans),
            numericDistractors(ans, [-12, -6, -1, 1, 6, 12]),
            `Kerjakan perkalian dulu: ${a} × ${b} = ${a * b}, lalu ditambah ${c} menjadi ${ans}.`,
            rng
          );
          if (q) out.push(q);
        }
      } else {
        for (let k = 0; k < 5; k += 1) {
          const c = 5 + k * 4 + (b % 4);
          if (a * b <= c) continue;
          const ans = a * b - c;
          const q = makeQuestion(
            nextId('mixm'),
            'matematika',
            a <= 12 ? 'mudah' : a <= 18 ? 'sedang' : 'sulit',
            `Hitung nilai operasi berikut: ${a} × ${b} − ${c} = ?`,
            String(ans),
            numericDistractors(ans, [-10, -4, -1, 1, 4, 10]),
            `Kerjakan perkalian dulu: ${a} × ${b} = ${a * b}, lalu dikurangi ${c} menjadi ${ans}.`,
            rng
          );
          if (q) out.push(q);
        }
      }
    }
  }

  // 2) Two-step equations with subtraction: ax − b = c (~500)
  for (let a = 3; a <= 12; a += 1) {
    for (let x = 4; x <= 20; x += 1) {
      const bChoices = [a + 2, x + 3, 2 * a - 1];
      for (const b of bChoices) {
        const c = a * x - b;
        if (c <= 0) continue;
        const q = makeQuestion(
          nextId('subeq'),
          'matematika',
          a <= 5 ? 'mudah' : a <= 9 ? 'sedang' : 'sulit',
          `Tentukan nilai x apabila ${a}x − ${b} = ${c}.`,
          String(x),
          numericDistractors(x, [-3, -2, -1, 1, 2, 3]),
          `Pindahkan ${b}: ${a}x = ${c} + ${b} = ${c + b}, sehingga x = ${c + b} ÷ ${a} = ${x}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 3) Arithmetic progression: suku ke-n (~480)
  for (let u1 = 3; u1 <= 26; u1 += 1) {
    for (const d of [3, 4, 5, 6, 7, 8]) {
      for (const n of [6, 8, 10]) {
        const un = u1 + (n - 1) * d;
        const u2 = u1 + d;
        const u3 = u1 + 2 * d;
        const q = makeQuestion(
          nextId('ap'),
          'matematika',
          n === 6 ? 'mudah' : n === 8 ? 'sedang' : 'sulit',
          `Pada barisan aritmatika ${u1}, ${u2}, ${u3}, ..., berapa nilai suku ke-${n}?`,
          String(un),
          numericDistractors(un, [-d, -2, -1, 1, 2, d]),
          `Beda barisan d = ${d}, maka U${n} = ${u1} + (${n} − 1) × ${d} = ${un}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 4) Sum of first n arithmetic terms (~300)
  for (let u1 = 2; u1 <= 21; u1 += 1) {
    for (const d of [2, 3, 4, 5, 6]) {
      for (const n of [5, 7, 9]) {
        const un = u1 + (n - 1) * d;
        const sum = (n * (u1 + un)) / 2;
        const q = makeQuestion(
          nextId('apsum'),
          'matematika',
          n === 5 ? 'sedang' : 'sulit',
          `Berapa jumlah ${n} suku pertama deret aritmatika dengan suku awal ${u1} dan beda ${d}?`,
          String(sum),
          numericDistractors(sum, [-n, -d, -2, 2, d, n]),
          `S${n} = ${n}/2 × (${u1} + ${un}) = ${sum}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 5) Geometric progression: suku ke-n (~120)
  for (let a = 1; a <= 10; a += 1) {
    for (const r of [2, 3, 4]) {
      for (const n of [4, 5, 6]) {
        const un = a * Math.pow(r, n - 1);
        if (un > 10000) continue;
        const q = makeQuestion(
          nextId('gp'),
          'matematika',
          n <= 4 ? 'sedang' : 'sulit',
          `Diketahui barisan geometri ${a}, ${a * r}, ${a * r * r}, ... Berapakah suku ke-${n}?`,
          String(un),
          numericDistractors(un, [-r * a, -a, -2, 2, a, r * a]),
          `Rasio r = ${r}, jadi U${n} = ${a} × ${r}^${n - 1} = ${un}.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 6) Shopping discount & markup in Rupiah (~480)
  const basePrices = [40000, 50000, 60000, 80000, 100000, 120000, 150000, 160000, 180000, 200000, 240000, 250000, 300000, 320000, 360000, 400000, 450000, 500000, 600000, 750000];
  const pcts = [10, 15, 20, 25, 30, 35, 40, 50];
  for (const price of basePrices) {
    for (const pct of pcts) {
      const discount = (price * pct) / 100;
      const finalPrice = price - discount;
      const qDisc = makeQuestion(
        nextId('disc'),
        'matematika',
        pct % 10 === 0 ? 'mudah' : 'sedang',
        `Sebuah barang seharga ${formatRupiah(price)} didiskon ${pct}%. Berapa harga yang harus dibayar?`,
        formatRupiah(finalPrice),
        numericDistractors(finalPrice, [-10000, -5000, 5000, 10000, 15000, -15000], formatRupiah),
        `Potongan ${pct}% = ${formatRupiah(discount)}, jadi harga akhir = ${formatRupiah(price)} − ${formatRupiah(discount)} = ${formatRupiah(finalPrice)}.`,
        rng
      );
      if (qDisc) out.push(qDisc);

      if (pct <= 35 && pct !== 15) {
        const profit = (price * pct) / 100;
        const sellPrice = price + profit;
        const qProf = makeQuestion(
          nextId('prof'),
          'matematika',
          'sedang',
          `Modal sebuah produk adalah ${formatRupiah(price)}. Jika ingin untung ${pct}%, berapa harga jualnya?`,
          formatRupiah(sellPrice),
          numericDistractors(sellPrice, [-10000, -5000, 5000, 10000, 20000, -20000], formatRupiah),
          `Keuntungan ${pct}% = ${formatRupiah(profit)}, sehingga harga jual = ${formatRupiah(sellPrice)}.`,
          rng
        );
        if (qProf) out.push(qProf);
      }
    }
  }

  // 7) LCM & GCD pairs (~500)
  for (let a = 12; a <= 36; a += 1) {
    for (let b = a + 3; b <= 42; b += 2) {
      const g = gcd(a, b);
      const l = lcm(a, b);
      if (g > 1 && b % 3 === 0) {
        const qGcd = makeQuestion(
          nextId('fpb'),
          'matematika',
          'sedang',
          `Berapakah FPB (Faktor Persekutuan Terbesar) dari bilangan ${a} dan ${b}?`,
          String(g),
          numericDistractors(g, [-2, -1, 1, 2, 3, 4]),
          `Faktor pembagi terbesar yang membagi habis ${a} dan ${b} adalah ${g}.`,
          rng
        );
        if (qGcd) out.push(qGcd);
      }
      if (l <= 600 && (a + b) % 4 === 0) {
        const qLcm = makeQuestion(
          nextId('kpk'),
          'matematika',
          'sedang',
          `Berapakah KPK (Kelipatan Persekutuan Terkecil) dari bilangan ${a} dan ${b}?`,
          String(l),
          numericDistractors(l, [-a, -b, g, a, b, 2 * g]),
          `KPK(${a}, ${b}) = (${a} × ${b}) ÷ FPB(${g}) = ${l}.`,
          rng
        );
        if (qLcm) out.push(qLcm);
      }
    }
  }

  // 8) Geometry: rectangle area/perimeter, triangle area, cube/box volume (~620)
  for (let p = 6; p <= 22; p += 1) {
    for (let l = 4; l <= 15; l += 1) {
      if (p <= l) continue;
      if ((p + l) % 2 === 0) {
        const area = p * l;
        const q = makeQuestion(
          nextId('rect'),
          'matematika',
          'mudah',
          `Persegi panjang berukuran panjang ${p} cm dan lebar ${l} cm memiliki luas berapa cm²?`,
          `${area} cm²`,
          numericDistractors(area, [-p, -l, -4, 4, l, p], (n) => `${n} cm²`),
          `Luas persegi panjang = p × l = ${p} × ${l} = ${area} cm².`,
          rng
        );
        if (q) out.push(q);
      } else {
        const perim = 2 * (p + l);
        const q = makeQuestion(
          nextId('perim'),
          'matematika',
          'mudah',
          `Berapakah keliling persegi panjang dengan panjang ${p} cm dan lebar ${l} cm?`,
          `${perim} cm`,
          numericDistractors(perim, [-4, -2, 2, 4, 6, -6], (n) => `${n} cm`),
          `Keliling = 2 × (${p} + ${l}) = ${perim} cm.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  for (let a = 6; a <= 26; a += 2) {
    for (let t = 5; t <= 19; t += 2) {
      const area = (a * t) / 2;
      const q = makeQuestion(
        nextId('tri'),
        'matematika',
        'mudah',
        `Segitiga dengan alas ${a} cm dan tinggi ${t} cm mempunyai luas berapa cm²?`,
        `${area} cm²`,
        numericDistractors(area, [-6, -3, 3, 6, a, -a / 2], (n) => `${n} cm²`),
        `Luas segitiga = ½ × alas × tinggi = ½ × ${a} × ${t} = ${area} cm².`,
        rng
      );
      if (q) out.push(q);
    }
  }

  for (let p = 3; p <= 10; p += 1) {
    for (let l = 2; l <= 7; l += 1) {
      for (let t = 3; t <= 8; t += 2) {
        if (p === l && l === t) continue;
        const vol = p * l * t;
        const q = makeQuestion(
          nextId('vol'),
          'matematika',
          'sedang',
          `Volume sebuah balok berukuran ${p} cm × ${l} cm × ${t} cm adalah ...`,
          `${vol} cm³`,
          numericDistractors(vol, [-p * l, -6, 6, l * t, p * t, 12], (n) => `${n} cm³`),
          `Volume balok = p × l × t = ${p} × ${l} × ${t} = ${vol} cm³.`,
          rng
        );
        if (q) out.push(q);
      }
    }
  }

  // 9) Modulo & remainders (~280)
  for (let n = 45; n <= 165; n += 3) {
    for (const m of [4, 6, 7, 8, 9, 11, 13]) {
      const rem = n % m;
      const q = makeQuestion(
        nextId('mod'),
        'matematika',
        'sedang',
        `Berapakah sisa pembagian (modulo) jika ${n} dibagi ${m}?`,
        String(rem),
        numericDistractors(rem, [1, 2, 3, -1, 4, 5].map((x) => ((rem + x + m) % m) - rem).filter((v) => v !== 0)),
        `${n} = ${Math.floor(n / m)} × ${m} + ${rem}, jadi sisanya adalah ${rem}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 10) Temperature conversions °C ↔ °F and °C ↔ K (~180)
  for (let c = -20; c <= 115; c += 5) {
    const f = Math.round((c * 9) / 5 + 32);
    const k = c + 273;
    const qF = makeQuestion(
      nextId('ctof'),
      'matematika',
      'sedang',
      `Konversikan suhu ${c}°C ke dalam skala Fahrenheit (°F)!`,
      `${f}°F`,
      numericDistractors(f, [-10, -5, 5, 9, 10, -9], (n) => `${n}°F`, true),
      `°F = (9/5 × ${c}) + 32 = ${f}°F.`,
      rng
    );
    if (qF) out.push(qF);

    const qK = makeQuestion(
      nextId('ctok'),
      'matematika',
      'mudah',
      `Berapa nilai suhu ${c}°C jika dinyatakan dalam Kelvin (K)?`,
      `${k} K`,
      numericDistractors(k, [-10, -5, 5, 10, 20, -20], (n) => `${n} K`),
      `K = °C + 273 = ${c} + 273 = ${k} K.`,
      rng
    );
    if (qK) out.push(qK);
  }

  // 11) Averages of 3 numbers (~350)
  for (let x = 12; x <= 60; x += 2) {
    for (let gap = 3; gap <= 19; gap += 2) {
      const a = x - gap;
      const b = x;
      const c = x + gap;
      if (a <= 0) continue;
      const q = makeQuestion(
        nextId('avg'),
        'matematika',
        'mudah',
        `Hitung rata-rata dari tiga bilangan berikut: ${a}, ${b}, dan ${c}.`,
        String(x),
        numericDistractors(x, [-gap, -2, -1, 1, 2, gap]),
        `(${a} + ${b} + ${c}) ÷ 3 = ${3 * x} ÷ 3 = ${x}.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  return out;
}
