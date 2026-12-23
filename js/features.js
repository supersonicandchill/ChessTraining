// Objective board features, computed from the position itself.
import { Chess } from '../vendor/chess.js?v=86a4fd44';
const FILES = 'abcdefgh';
const sq = (f, r) => FILES[f] + (r + 1);
function pieces(chess) {
  const out = [];
  chess.board().forEach(row => row.forEach(c => c && out.push({ ...c, f: FILES.indexOf(c.square[0]), r: +c.square[1] - 1 })));
  return out;
}
export function features(fen) {
  const chess = new Chess(fen), all = pieces(chess), turn = chess.turn();
  const pawns = c => all.filter(p => p.type === 'p' && p.color === c);
  const res = { isolated: [], doubled: [], backward: [], passed: [], openFile: [], outpost: [], badBishop: [], loose: [] };
  for (const c of ['w', 'b']) {
    const d = c === 'w' ? 1 : -1, mine = pawns(c), theirs = pawns(c === 'w' ? 'b' : 'w');
    for (const p of mine) {
      const near = mine.filter(q => Math.abs(q.f - p.f) === 1);
      if (!near.length) res.isolated.push(p.square);
      if (mine.some(q => q !== p && q.f === p.f)) res.doubled.push(p.square);
      if (!theirs.some(q => Math.abs(q.f - p.f) <= 1 && (q.r - p.r) * d > 0) && !mine.some(q => q.f === p.f && (q.r - p.r) * d > 0))
        res.passed.push(p.square);
      // backward: has neighbours, all of them further advanced, and an enemy pawn guards the stop square
      if (near.length && near.every(q => (q.r - p.r) * d > 0) &&
          theirs.some(q => Math.abs(q.f - p.f) === 1 && q.r === p.r + 2 * d)) res.backward.push(p.square);
    }
  }
  for (let f = 0; f < 8; f++) if (!all.some(p => p.type === 'p' && p.f === f)) for (let r = 0; r < 8; r++) res.openFile.push(sq(f, r));
  // outposts and bad bishops are judged for the side to move
  const d = turn === 'w' ? 1 : -1, mine = pawns(turn), theirs = pawns(turn === 'w' ? 'b' : 'w');
  for (let f = 1; f < 7; f++) for (const rel of [3, 4, 5]) {
    const r = turn === 'w' ? rel : 7 - rel;
    const guarded = mine.some(q => Math.abs(q.f - f) === 1 && q.r === r - d);
    const attackable = theirs.some(q => Math.abs(q.f - f) === 1 && (q.r - r) * d > 0);
    const occ = chess.get(sq(f, r));
    if (guarded && !attackable && (!occ || (occ.color === turn && occ.type === 'n'))) res.outpost.push(sq(f, r));
  }
  for (const b of all.filter(p => p.type === 'b' && p.color === turn))
    if (mine.filter(q => (q.f + q.r) % 2 === (b.f + b.r) % 2).length >= 4 &&
        all.filter(p => p.type === 'b' && p.color === turn).length === 1) res.badBishop.push(b.square);
  for (const p of all) if (p.type !== 'k' && p.type !== 'p' && !chess.attackers(p.square, p.color).length) res.loose.push(p.square);
  return res;
}
export const QUESTIONS = {
  isolated: 'Tap an isolated pawn (either colour).', doubled: 'Tap a doubled pawn (either colour).',
  backward: 'Tap a backward pawn (either colour).', passed: 'Tap a passed pawn (either colour).',
  openFile: 'Tap any square on an open file.', outpost: 'Tap a knight outpost square for the side to move.',
  badBishop: 'Tap the bad bishop of the side to move.', loose: 'Tap an undefended piece (not a pawn, either colour).',
};
