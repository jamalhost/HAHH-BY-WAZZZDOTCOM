import { Question } from '../../../types';
import { formatRupiah, gcd, lcm, makeQuestion, makeRng, normalizePrompt, numericDistractors } from './utils';

export function generateMathQuestions(): Question[] {
  const rng = makeRng(20250101);
  const out: Question[] = [];
  const seen = new Set<string>();
  let idx = 1;

  const push = (q: Question | null) => {
    if (!q) return;
    const key = normalizePrompt(q.question);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(q);
    idx += 1;
  };

  // 1. Mental Multiplication (200)
  for (let i = 0; i < 200; i += 1) {
    const a = 6 + (i % 19);
    const b = 4 + Math.floor(i / 19) * 2 + (i % 7);
    const ans = a * b;
    const diff = ans <= 120 ? 'mudah' : ans <= 300 ? 'sedang' : 'sulit';
    push(
      makeQuestion(
        `m5k-math-mul-${idx}`,
        'matematika',
        diff,
        `Berapakah hasil dari ${a} × ${b}?`,
        String(ans),
        numericDistractors(ans, [a, -a, b, -b, 10, -10, 4, -4]),
        `${a} × ${b} = ${ans}.`,
        rng
      )
    );
  }

  // 2. Exact Division (120)
  for (let i = 0; i < 120; i += 1) {
    const divisor = 3 + (i % 12);
    const quotient = 4 + Math.floor(i / 4);
    const dividend = divisor * quotient;
    push(
      makeQuestion(
        `m5k-math-div-${idx}`,
        'matematika',
        quotient <= 15 ? 'mudah' : 'sedang',
        `Hitung hasil pembagian tepat: ${dividend} ÷ ${divisor} = ...`,
        String(quotient),
        numericDistractors(quotient, [1, -1, 2, -2, 3, -3, 4]),
        `Karena ${divisor} × ${quotient} = ${dividend}, maka ${dividend} ÷ ${divisor} = ${quotient}.`,
        rng
      )
    );
  }

  // 3. Addition & Subtraction chains (150)
  for (let i = 0; i < 150; i += 1) {
    const a = 15 + (i * 7) % 180;
    const b = 12 + (i * 11) % 95;
    const c = 5 + (i * 5) % 45;
    if (i % 2 === 0) {
      const ans = a + b - c;
      push(
        makeQuestion(
          `m5k-math-chain-${idx}`,
          'matematika',
          'mudah',
          `Berapa nilai dari ${a} + ${b} − ${c}?`,
          String(ans),
          numericDistractors(ans, [10, -10, 5, -5, 2, -2, c]),
          `${a} + ${b} = ${a + b}, lalu ${a + b} − ${c} = ${ans}.`,
          rng
        )
      );
    } else {
      const ans = a - c + b;
      push(
        makeQuestion(
          `m5k-math-chain-${idx}`,
          'matematika',
          'mudah',
          `Hitung cepat: (${a} − ${c}) + ${b} = ...`,
          String(ans),
          numericDistractors(ans, [10, -10, 6, -6, 3, -3, 12]),
          `${a} − ${c} = ${a - c}, kemudian ditambah ${b} menghasilkan ${ans}.`,
          rng
        )
      );
    }
  }

  // 4. Percentages & Shopping Discounts (140)
  const pctList = [10, 15, 20, 25, 30, 40, 50, 75];
  const basePrices = [40000, 60000, 80000, 100000, 120000, 150000, 160000, 200000, 240000, 250000, 300000, 400000, 500000, 600000, 800000, 900000, 1000000, 1200000];
  for (let p = 0; p < pctList.length; p += 1) {
    for (let b = 0; b < basePrices.length; b += 1) {
      if (out.filter((x) => x.id.startsWith('m5k-math-pct-')).length >= 140) break;
      const pct = pctList[p];
      const price = basePrices[b];
      const discount = (price * pct) / 100;
      const finalPrice = price - discount;
      if ((p + b) % 2 === 0) {
        push(
          makeQuestion(
            `m5k-math-pct-${idx}`,
            'matematika',
            pct <= 25 ? 'mudah' : 'sedang',
            `Berapakah ${pct}% dari ${formatRupiah(price)}?`,
            formatRupiah(discount),
            numericDistractors(discount, [5000, -5000, 10000, -10000, 20000, -20000, 15000], formatRupiah),
            `${pct}% × ${formatRupiah(price)} = ${formatRupiah(discount)}.`,
            rng
          )
        );
      } else {
        push(
          makeQuestion(
            `m5k-math-pct-${idx}`,
            'matematika',
            'sedang',
            `Harga barang ${formatRupiah(price)} mendapat diskon ${pct}%. Berapa harga yang harus dibayar?`,
            formatRupiah(finalPrice),
            numericDistractors(finalPrice, [10000, -10000, 20000, -20000, discount / 2, -discount / 2, 15000], formatRupiah),
            `Potongan = ${formatRupiah(discount)}, jadi harga akhir = ${formatRupiah(price)} − ${formatRupiah(discount)} = ${formatRupiah(finalPrice)}.`,
            rng
          )
        );
      }
    }
  }

  // 5. Squares & Square Roots (70)
  for (let n = 11; n <= 45; n += 1) {
    const sq = n * n;
    push(
      makeQuestion(
        `m5k-math-sq-${idx}`,
        'matematika',
        n <= 20 ? 'mudah' : 'sedang',
        `Berapakah nilai kuadrat dari ${n}²?`,
        String(sq),
        numericDistractors(sq, [10, -10, 20, -20, n, -n, 100]),
        `${n} × ${n} = ${sq}.`,
        rng
      )
    );
    push(
      makeQuestion(
        `m5k-math-sqrt-${idx}`,
        'matematika',
        n <= 20 ? 'mudah' : 'sedang',
        `Berapakah nilai akar kuadrat dari √${sq}?`,
        String(n),
        numericDistractors(n, [1, -1, 2, -2, 3, -3, 4]),
        `Karena ${n} × ${n} = ${sq}, maka √${sq} = ${n}.`,
        rng
      )
    );
  }

  // 6. Simple Linear Algebra ax + b = c (100)
  for (let i = 0; i < 100; i += 1) {
    const a = 2 + (i % 8);
    const x = 2 + Math.floor(i / 8);
    const b = 3 + ((i * 5) % 29);
    const c = a * x + b;
    push(
      makeQuestion(
        `m5k-math-alg-${idx}`,
        'matematika',
        a <= 4 ? 'sedang' : 'sulit',
        `Jika ${a}x + ${b} = ${c}, berapakah nilai x?`,
        String(x),
        numericDistractors(x, [1, -1, 2, -2, 3, -3, 4]),
        `${a}x = ${c} − ${b} = ${c - b}, sehingga x = ${c - b} ÷ ${a} = ${x}.`,
        rng
      )
    );
  }

  // 7. Geometry: Rectangle, Square & Triangle (120)
  for (let i = 0; i < 60; i += 1) {
    const p = 5 + (i % 15);
    const l = 3 + Math.floor(i / 5);
    const area = p * l;
    const perim = 2 * (p + l);
    if (i % 2 === 0) {
      push(
        makeQuestion(
          `m5k-math-geo-${idx}`,
          'matematika',
          'mudah',
          `Luas persegi panjang dengan panjang ${p} cm dan lebar ${l} cm adalah...`,
          `${area} cm²`,
          numericDistractors(area, [p, -p, l, -l, 6, -6, 10], (n) => `${n} cm²`),
          `Luas = panjang × lebar = ${p} × ${l} = ${area} cm².`,
          rng
        )
      );
    } else {
      push(
        makeQuestion(
          `m5k-math-geo-${idx}`,
          'matematika',
          'mudah',
          `Keliling persegi panjang berukuran ${p} cm × ${l} cm adalah...`,
          `${perim} cm`,
          numericDistractors(perim, [2, -2, 4, -4, p + l, -4, 6], (n) => `${n} cm`),
          `Keliling = 2 × (p + l) = 2 × (${p} + ${l}) = ${perim} cm.`,
          rng
        )
      );
    }
  }
  for (let i = 0; i < 60; i += 1) {
    const alas = (4 + (i % 15)) * 2;
    const tinggi = 3 + Math.floor(i / 6) * 2 + (i % 3);
    const area = (alas * tinggi) / 2;
    push(
      makeQuestion(
        `m5k-math-tri-${idx}`,
        'matematika',
        'sedang',
        `Berapakah luas segitiga dengan alas ${alas} cm dan tinggi ${tinggi} cm?`,
        `${area} cm²`,
        numericDistractors(area, [alas, tinggi, -tinggi, 10, -10, area], (n) => `${n} cm²`),
        `Luas segitiga = ½ × alas × tinggi = ½ × ${alas} × ${tinggi} = ${area} cm².`,
        rng
      )
    );
  }

  // 8. FPB (GCD) & KPK (LCM) (80)
  const pairs: Array<[number, number]> = [
    [6, 8], [6, 9], [6, 10], [8, 12], [9, 12], [10, 15], [12, 16], [12, 18], [12, 20], [14, 21],
    [15, 20], [15, 25], [16, 24], [18, 24], [18, 27], [18, 30], [20, 25], [20, 30], [24, 30], [24, 36],
    [24, 40], [28, 35], [28, 42], [30, 45], [32, 48], [36, 48], [36, 54], [40, 60], [42, 56], [45, 60],
    [8, 10], [9, 15], [10, 12], [10, 14], [12, 15], [14, 20], [16, 20], [18, 20], [21, 28], [22, 33],
  ];
  for (const [a, b] of pairs) {
    const fpb = gcd(a, b);
    const kpk = lcm(a, b);
    push(
      makeQuestion(
        `m5k-math-fpb-${idx}`,
        'matematika',
        'sedang',
        `Berapakah FPB (Faktor Persekutuan Terbesar) dari ${a} dan ${b}?`,
        String(fpb),
        numericDistractors(fpb, [1, 2, -1, 3, 4, -2, 6]),
        `Faktor terbesar yang membagi habis ${a} dan ${b} adalah ${fpb}.`,
        rng
      )
    );
    push(
      makeQuestion(
        `m5k-math-kpk-${idx}`,
        'matematika',
        'sulit',
        `Berapakah KPK (Kelipatan Persekutuan Terkecil) dari ${a} dan ${b}?`,
        String(kpk),
        numericDistractors(kpk, [a, b, -a, fpb, 12, -12, 24]),
        `KPK(${a}, ${b}) = (${a} × ${b}) ÷ FPB(${fpb}) = ${kpk}.`,
        rng
      )
    );
  }

  // 9. Unit conversions (70)
  for (let i = 1; i <= 25; i += 1) {
    const km = i * 0.5 + 1;
    if (Number.isInteger(km * 2)) {
      const m = Math.round(km * 1000);
      push(
        makeQuestion(
          `m5k-math-conv-${idx}`,
          'matematika',
          'mudah',
          `${km} kilometer sama dengan berapa meter?`,
          `${m.toLocaleString('id-ID')} meter`,
          numericDistractors(m, [100, -100, 500, -500, 1000, -1000], (n) => `${n.toLocaleString('id-ID')} meter`),
          `1 km = 1.000 meter, jadi ${km} km = ${m.toLocaleString('id-ID')} meter.`,
          rng
        )
      );
    }
  }
  for (let h = 2; h <= 24; h += 1) {
    const mins = h * 60;
    push(
      makeQuestion(
        `m5k-math-time-${idx}`,
        'matematika',
        'mudah',
        `${h} jam sama dengan berapa menit?`,
        `${mins} menit`,
        numericDistractors(mins, [30, -30, 60, -60, 10, -10], (n) => `${n} menit`),
        `1 jam = 60 menit, maka ${h} jam = ${h} × 60 = ${mins} menit.`,
        rng
      )
    );
  }
  for (let d = 2; d <= 22; d += 1) {
    const hrs = d * 24;
    push(
      makeQuestion(
        `m5k-math-days-${idx}`,
        'matematika',
        'sedang',
        `${d} hari penuh sama dengan berapa jam?`,
        `${hrs} jam`,
        numericDistractors(hrs, [12, -12, 24, -24, 6, -6], (n) => `${n} jam`),
        `1 hari = 24 jam, sehingga ${d} × 24 = ${hrs} jam.`,
        rng
      )
    );
  }

  // 10. Cubes & averages (120)
  for (let n = 2; n <= 20; n += 1) {
    const cube = n * n * n;
    push(
      makeQuestion(
        `m5k-math-cube-${idx}`,
        'matematika',
        n <= 10 ? 'sedang' : 'sulit',
        `Berapakah hasil pangkat tiga dari ${n}³?`,
        String(cube),
        numericDistractors(cube, [n * n, -(n * n), 10, -10, 20, -20]),
        `${n} × ${n} × ${n} = ${cube}.`,
        rng
      )
    );
  }
  for (let i = 0; i < 100; i += 1) {
    const base = 10 + (i % 40);
    const gap = 2 + (i % 9);
    const a = base;
    const b = base + gap;
    const c = base + gap * 2;
    const avg = b;
    push(
      makeQuestion(
        `m5k-math-avg-${idx}`,
        'matematika',
        'mudah',
        `Berapakah rata-rata dari tiga bilangan: ${a}, ${b}, dan ${c}?`,
        String(avg),
        numericDistractors(avg, [1, -1, 2, -2, gap, -gap]),
        `(${a} + ${b} + ${c}) ÷ 3 = ${a + b + c} ÷ 3 = ${avg}.`,
        rng
      )
    );
  }

  return out;
}
