import { TournamentFormat, TournamentMatch, TournamentParticipant } from '../types/social';

export function sortTournamentStandings(participants: TournamentParticipant[]): TournamentParticipant[] {
  return [...participants].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.score !== a.score) return b.score - a.score;
    if (a.losses !== b.losses) return a.losses - b.losses;
    return a.seed - b.seed;
  });
}

export function generateTournamentMatches(
  participants: TournamentParticipant[],
  format: TournamentFormat,
  baseStartMs: number
): TournamentMatch[] {
  const seeded = [...participants].sort((a, b) => a.seed - b.seed);
  if (seeded.length < 2) return [];

  const matches: TournamentMatch[] = [];
  const stepMs = 15 * 60 * 1000;

  if (format === 'single_elimination') {
    const size = Math.pow(2, Math.ceil(Math.log2(seeded.length)));
    const slots: Array<TournamentParticipant | null> = [...seeded];
    while (slots.length < size) slots.push(null);

    let round = 1;
    let countInRound = size / 2;
    let offset = 0;

    while (countInRound >= 1) {
      for (let i = 0; i < countInRound; i++) {
        const isFirstRound = round === 1;
        const pA = isFirstRound ? slots[i * 2] : null;
        const pB = isFirstRound ? slots[i * 2 + 1] : null;

        let status: TournamentMatch['status'] = 'pending';
        let winnerUid = '';
        if (isFirstRound && pA && !pB) {
          status = 'completed';
          winnerUid = pA.uid;
        } else if (isFirstRound && !pA && pB) {
          status = 'completed';
          winnerUid = pB.uid;
        }

        matches.push({
          id: `r${round}-m${i + 1}`,
          round,
          matchNumber: i + 1,
          playerAUid: pA?.uid || '',
          playerAName: pA?.displayName || (isFirstRound ? 'BYE' : 'TBD'),
          playerBUid: pB?.uid || '',
          playerBName: pB?.displayName || (isFirstRound ? 'BYE' : 'TBD'),
          scoreA: 0,
          scoreB: 0,
          winnerUid,
          roomCode: '',
          status,
          scheduledAtMs: baseStartMs + offset * stepMs,
        });
        offset++;
      }
      countInRound = countInRound / 2;
      round++;
    }
    return matches;
  }

  if (format === 'round_robin') {
    let idx = 1;
    for (let i = 0; i < seeded.length; i++) {
      for (let j = i + 1; j < seeded.length; j++) {
        matches.push({
          id: `rr-m${idx}`,
          round: Math.ceil(idx / Math.max(1, Math.floor(seeded.length / 2))),
          matchNumber: idx,
          playerAUid: seeded[i].uid,
          playerAName: seeded[i].displayName,
          playerBUid: seeded[j].uid,
          playerBName: seeded[j].displayName,
          scoreA: 0,
          scoreB: 0,
          winnerUid: '',
          roomCode: '',
          status: 'pending',
          scheduledAtMs: baseStartMs + (idx - 1) * stepMs,
        });
        idx++;
      }
    }
    return matches;
  }

  // points_based: create heat matches grouped in pairs (leaderboard drives final ranking)
  let heat = 1;
  for (let i = 0; i < seeded.length; i += 2) {
    const pA = seeded[i];
    const pB = seeded[i + 1] || null;
    matches.push({
      id: `pt-m${heat}`,
      round: 1,
      matchNumber: heat,
      playerAUid: pA.uid,
      playerAName: pA.displayName,
      playerBUid: pB?.uid || '',
      playerBName: pB?.displayName || 'Solo Heat',
      scoreA: pA.score,
      scoreB: pB?.score || 0,
      winnerUid: '',
      roomCode: '',
      status: 'pending',
      scheduledAtMs: baseStartMs + (heat - 1) * stepMs,
    });
    heat++;
  }
  return matches;
}

export function advanceSingleEliminationWinner(
  matches: TournamentMatch[],
  completedMatch: TournamentMatch,
  winnerName: string
): TournamentMatch[] {
  const nextRound = completedMatch.round + 1;
  const nextMatchNumber = Math.ceil(completedMatch.matchNumber / 2);
  const slotIsA = completedMatch.matchNumber % 2 === 1;

  return matches.map((m) => {
    if (m.round === nextRound && m.matchNumber === nextMatchNumber) {
      return slotIsA
        ? { ...m, playerAUid: completedMatch.winnerUid, playerAName: winnerName }
        : { ...m, playerBUid: completedMatch.winnerUid, playerBName: winnerName };
    }
    return m;
  });
}
