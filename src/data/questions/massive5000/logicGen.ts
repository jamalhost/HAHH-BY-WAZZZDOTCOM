import { Question } from '../../../types';
import { makeQuestion, makeRng, normalizePrompt, numericDistractors } from './utils';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function generateLogicQuestions(): Question[] {
  const rng = makeRng(20250303);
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

  // 1. Arithmetic sequences (150)
  for (let i = 0; i < 150; i += 1) {
    const start = 1 + (i * 3) % 45;
    const step = 2 + (i % 13);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const ans = start + step * 4;
    push(
      makeQuestion(
        `m5k-log-ar-${idx}`,
        'logika',
        step <= 6 ? 'mudah' : 'sedang',
        `Lanjutkan deret angka berikut: ${seq.join(', ')}, ...`,
        String(ans),
        numericDistractors(ans, [1, -1, 2, -2, step, -step, 3]),
        `Setiap suku bertambah +${step}, sehingga setelah ${seq[3]} adalah ${ans}.`,
        rng
      )
    );
  }

  // 2. Decreasing arithmetic sequences (80)
  for (let i = 0; i < 80; i += 1) {
    const step = 3 + (i % 9);
    const start = 60 + step * 5 + (i % 25);
    const seq = [start, start - step, start - step * 2, start - step * 3];
    const ans = start - step * 4;
    push(
      makeQuestion(
        `m5k-log-dec-${idx}`,
        'logika',
        'mudah',
        `Angka berikutnya pada pola ${seq.join(', ')}, ... adalah?`,
        String(ans),
        numericDistractors(ans, [1, -1, step, -step, 2, -2, 5]),
        `Pola berkurang konstan sebesar ${step}, jadi angka berikutnya ${ans}.`,
        rng
      )
    );
  }

  // 3. Geometric / multiplying sequences (45)
  for (let start = 1; start <= 15; start += 1) {
    for (const ratio of [2, 3, 4]) {
      const seq = [start, start * ratio, start * ratio * ratio, start * ratio * ratio * ratio];
      const ans = start * Math.pow(ratio, 4);
      if (ans > 5000) continue;
      push(
        makeQuestion(
          `m5k-log-geo-${idx}`,
          'logika',
          ratio === 2 ? 'sedang' : 'sulit',
          `Tentukan suku selanjutnya: ${seq.join(', ')}, ...`,
          String(ans),
          numericDistractors(ans, [seq[3], -seq[3] / 2, ratio, -ratio, 10, -10]),
          `Setiap bilangan dikalikan ${ratio}, jadi ${seq[3]} × ${ratio} = ${ans}.`,
          rng
        )
      );
    }
  }

  // 4. Growing difference sequences (90)
  for (let i = 0; i < 90; i += 1) {
    const start = 1 + (i % 30);
    const baseStep = 1 + Math.floor(i / 30);
    const inc = 1 + (i % 3);
    const s0 = start;
    const s1 = s0 + baseStep;
    const s2 = s1 + baseStep + inc;
    const s3 = s2 + baseStep + inc * 2;
    const ans = s3 + baseStep + inc * 3;
    push(
      makeQuestion(
        `m5k-log-diff-${idx}`,
        'logika',
        'sulit',
        `Pola loncatan meningkat: ${s0}, ${s1}, ${s2}, ${s3}, ...`,
        String(ans),
        numericDistractors(ans, [1, -1, inc, -inc, 2, -2, 3]),
        `Selisihnya berturut-turut +${baseStep}, +${baseStep + inc}, +${baseStep + inc * 2}, lalu +${baseStep + inc * 3} = ${ans}.`,
        rng
      )
    );
  }

  // 5. Day-of-week modular puzzles (105)
  for (let d = 0; d < DAYS.length; d += 1) {
    for (let k = 0; k < 15; k += 1) {
      const ahead = 5 + k * 4 + d;
      const ans = DAYS[(d + ahead) % 7];
      const others = DAYS.filter((x) => x !== ans);
      push(
        makeQuestion(
          `m5k-log-day-${idx}`,
          'logika',
          ahead <= 14 ? 'mudah' : 'sedang',
          `Jika hari ini ${DAYS[d]}, hari apakah ${ahead} hari lagi?`,
          ans,
          others,
          `${ahead} mod 7 = ${ahead % 7}. Geser ${ahead % 7} hari dari ${DAYS[d]} → ${ans}.`,
          rng
        )
      );
    }
  }

  // 6. Clock hour puzzles (96)
  for (let h = 1; h <= 12; h += 1) {
    for (const add of [5, 7, 9, 11, 14, 17, 20, 25]) {
      const raw = (h + add) % 24;
      const startStr = `${String(h).padStart(2, '0')}.00`;
      const ansStr = `${String(raw).padStart(2, '0')}.00`;
      push(
        makeQuestion(
          `m5k-log-clk-${idx}`,
          'logika',
          'sedang',
          `Sekarang pukul ${startStr} (format 24 jam). Pukul berapakah ${add} jam kemudian?`,
          ansStr,
          numericDistractors(raw, [1, -1, 2, -2, 3, -3], (n) => `${String(((n % 24) + 24) % 24).padStart(2, '0')}.00`, true),
          `(${h} + ${add}) mod 24 = ${raw}, sehingga pukul ${ansStr}.`,
          rng
        )
      );
    }
  }

  // 7. Queue / ranking puzzles (70)
  for (let i = 0; i < 70; i += 1) {
    const front = 3 + (i % 14);
    const back = 4 + Math.floor(i / 7) + (i % 5);
    const total = front + back - 1;
    push(
      makeQuestion(
        `m5k-log-rank-${idx}`,
        'logika',
        'sedang',
        `Dalam satu antrean, posisi Dina urutan ke-${front} dari depan dan ke-${back} dari belakang. Ada berapa orang seluruhnya?`,
        `${total} orang`,
        numericDistractors(total, [1, -1, 2, -2, 3, -3], (n) => `${n} orang`),
        `Karena Dina terhitung dua kali: ${front} + ${back} − 1 = ${total} orang.`,
        rng,
        { isTrap: true }
      )
    );
  }

  // 8. Speed / distance / time puzzles (60)
  const speeds = [40, 50, 60, 70, 80, 90, 100];
  const hours = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (const s of speeds) {
    for (const t of hours) {
      if (out.filter((q) => q.id.startsWith('m5k-log-spd-')).length >= 60) break;
      const dist = s * t;
      push(
        makeQuestion(
          `m5k-log-spd-${idx}`,
          'logika',
          'mudah',
          `Kereta melaju konstan ${s} km/jam selama ${t} jam. Berapa jarak yang ditempuh?`,
          `${dist} km`,
          numericDistractors(dist, [s, -s, 20, -20, 50, -50], (n) => `${n} km`),
          `Jarak = kecepatan × waktu = ${s} × ${t} = ${dist} km.`,
          rng
        )
      );
    }
  }

  return out;
}
