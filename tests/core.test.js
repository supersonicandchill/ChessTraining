import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';
import { features } from '../js/features.js';
import { review, newState, mastered, DAY } from '../js/srs.js';
import { buildSession } from '../js/session.js';
import { parseGame, classify, analyseGame, winPct } from '../js/analysis.js';

test('checkmate and stalemate', () => {
  assert.ok(new Chess('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3').isCheckmate());
  assert.ok(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').isStalemate());
});
test('castling, en passant, promotion', () => {
  const c = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  c.move({ from: 'e1', to: 'g1' });
  assert.equal(c.get('f1').type, 'r');
  c.move({ from: 'e8', to: 'c8' });
  assert.equal(c.get('d8').type, 'r');
  const e = new Chess('4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1');
  e.move('d5'); e.move({ from: 'e5', to: 'd6' });
  assert.equal(e.get('d5'), undefined);
  const p = new Chess('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  p.move({ from: 'a7', to: 'a8', promotion: 'n' });
  assert.equal(p.get('a8').type, 'n');
  assert.throws(() => p.move({ from: 'a1', to: 'a3' }));
});
test('structure detection', () => {
  const f = features('4k3/1p6/8/2p5/P1P5/4P3/4P3/4K3 w - - 0 1');
  assert.deepEqual(f.doubled.sort(), ['e2', 'e3']);
  assert.ok(f.isolated.includes('e2') && f.isolated.includes('a4') === true);
  assert.ok(f.openFile.includes('d1') && !f.openFile.includes('e1'));
  const g = features('4k3/8/8/1P6/8/3p4/2P5/4K3 w - - 0 1');
  assert.ok(g.passed.includes('b5'));
  const b = features('4k3/8/4p3/3P4/2P5/8/1P6/4K3 w - - 0 1');
  assert.ok(!b.backward.includes('c4'));
  assert.ok(features('4k3/8/8/1p6/2P5/8/8/4K3 w - - 0 1').loose.length === 0);
  assert.deepEqual(features('4k3/8/8/3n4/8/8/8/4K3 w - - 0 1').loose, ['d5']);
  assert.ok(features('4k3/8/8/8/4P3/8/8/4K3 w - - 0 1').outpost.includes('d5'));
});
test('spaced repetition: cramming does not master, spaced success does', () => {
  let s = newState('fork'), now = 1e12;
  for (let i = 0; i < 10; i++) s = review(s, { success: true, puzzleId: 'p' + i }, now + i);
  assert.equal(s.box, 1);
  assert.ok(!mastered(s));
  for (let i = 0; i < 4; i++) { now = s.due + 1; s = review(s, { success: true, puzzleId: 'q' + i }, now); }
  assert.ok(mastered(s));
  s = review(s, { success: false, puzzleId: 'z' }, now + DAY);
  assert.equal(s.box, 1);
  assert.ok(!mastered(s));
});
test('session prefers unseen puzzles and never repeats within a session', () => {
  const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
  const puzzles = ['fork', 'pin', 'long'].flatMap(f => Array.from({ length: 6 }, (_, i) => ({ id: f + i, family: f, fen, solution: ['e2e4'], rating: 900 })));
  const seen = new Map([['fork0', 1], ['fork1', 2]]);
  const { items } = buildSession({ puzzles, meta: {} }, {}, {}, seen);
  const ids = items.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(items.length >= 6 && !ids.includes('fork0') && !ids.includes('fork1'));
});
test('PGN parsing and mistake finding', async () => {
  const pgn = '[White "Me"]\n[Black "Son"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
  assert.equal(parseGame(pgn).moves.length, 7);
  assert.throws(() => parseGame('hello there'));
  assert.ok(winPct(0) === 50 && winPct(900) > 90);
  // fake engine: says 3...Nf6 allows mate
  const fake = async fen => fen.includes(' b ') && fen.startsWith('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3')
    ? { best: 'g7g6', depth: 12, lines: [{ score: -20, pv: ['g7g6'] }, { score: -600, pv: ['d8e7'] }] }
    : fen.startsWith('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3') ? { best: 'h5f7', depth: 12, lines: [{ score: 9999, pv: ['h5f7'] }] }
    : { best: new Chess(fen).moves({ verbose: true }).map(m => m.from + m.to)[0], depth: 12, lines: [{ score: 0, pv: [] }] };
  const res = await analyseGame(pgn, 'b', fake);
  const m = res.mistakes.find(x => x.played === 'Nf6');
  assert.equal(m.best, 'g7g6');
  assert.ok(m.tags.includes('mate') && m.clear);
});
