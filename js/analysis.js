// Finds the few most instructive mistakes in one of your games.
import { Chess } from '../vendor/chess.js?v=86a4fd44';
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const winPct = cp => 100 / (1 + Math.exp(-0.00368208 * cp)); // Lichess's published centipawn-to-winning-chances curve
export const uci = m => m.from + m.to + (m.promotion || '');
export function parseGame(pgn) {
  const g = new Chess();
  g.loadPgn(pgn, { strict: false });
  const moves = g.history({ verbose: true });
  if (!moves.length) throw new Error('No moves found in that PGN.');
  return { headers: g.getHeaders(), moves };
}
const material = fen => fen.split(' ')[0].replace(/[^nbrqNBRQ]/g, '').split('').reduce((a, c) => a + VAL[c.toLowerCase()], 0);
export function classify({ fen, after, bestUci, replyUci, bestScore, afterScore, ply }) {
  const tags = [];
  if (afterScore < -9000) tags.push('mate');                       // allowed a forced mate
  if (bestScore > 9000) tags.push('mate');                         // missed one
  const reply = replyUci && new Chess(after).moves({ verbose: true }).find(m => uci(m) === replyUci);
  const best = new Chess(fen).moves({ verbose: true }).find(m => uci(m) === bestUci);
  if (reply?.captured && VAL[reply.captured] >= 3) tags.push('hangingPiece');
  if (best?.captured && VAL[best.captured] >= 3) tags.push('hangingPiece');
  if (!tags.length && best?.san.includes('+')) tags.push('fork');
  if (material(fen) <= 14) tags.push(/r/i.test(fen.split(' ')[0]) ? 'rookEndgame' : 'pawnEndgame');
  else if (ply < 20) tags.push('opening');
  if (!tags.length) tags.push('defensiveMove');
  return [...new Set(tags)];
}
export function describe(tags) {
  if (tags.includes('hangingPiece')) return 'Material was won or lost: a piece was left loose, or a free one was missed.';
  if (tags.includes('mate')) return 'A forced mate was missed or allowed.';
  if (tags.includes('opening')) return 'Costly decision in the opening.';
  if (tags.some(t => /Endgame/.test(t))) return 'Costly decision in the endgame.';
  return 'The engine sees a clearly stronger move here.';
}
export async function analyseGame(pgn, color, engine, onProgress = () => {}, depth = 12) {
  const { headers, moves } = parseGame(pgn);
  const mine = moves.map((m, ply) => ({ m, ply })).filter(x => x.m.color === color);
  const found = [];
  let done = 0;
  for (const { m, ply } of mine) {
    const before = await engine(m.before, depth), best = before.lines[0];
    onProgress(++done, mine.length);
    if (!best || uci(m) === before.best) continue;
    const post = new Chess(m.after);
    let afterScore, replyUci = null;
    if (post.isCheckmate()) continue;
    if (post.isDraw()) afterScore = 0;
    else { const a = await engine(m.after, depth); afterScore = -a.lines[0].score; replyUci = a.best; }
    const drop = winPct(best.score) - winPct(afterScore);
    if (drop < 18) continue;
    const second = before.lines[1];
    const clear = !second || winPct(best.score) - winPct(second.score) >= 12; // only clear-cut answers become exercises
    const tags = classify({ fen: m.before, after: m.after, bestUci: before.best, replyUci, bestScore: best.score, afterScore, ply });
    found.push({ ply, played: m.san, fen: m.before, best: before.best, pv: best.pv.slice(0, 5), drop: Math.round(drop), clear, tags, depth: before.depth });
  }
  found.sort((a, b) => b.drop - a.drop);
  return { headers, mistakes: found.slice(0, 3), total: found.length, moves: mine.length };
}
