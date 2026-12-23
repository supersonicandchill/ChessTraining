import test from 'node:test';
import assert from 'node:assert';
import { PATTERNS } from '../js/patterns.js';
import { PLAIN, moveWords, story, verdict } from '../js/plain.js';

test('every pattern has plain wording', () => {
  for (const p of PATTERNS) assert.equal(PLAIN[p.id]?.length, 3, p.id);
});
test('shorthand is turned into words', () => {
  assert.equal(moveWords('Nxf7+'), 'knight takes on f7, check');
  assert.equal(moveWords('exd5'), 'pawn on the e-file takes on d5');
  assert.equal(moveWords('Nbd2'), 'knight on the b-file to d2');
  assert.equal(moveWords('O-O-O'), 'castle on the queen\'s side');
  assert.equal(moveWords('bxa8=Q#'), 'pawn on the b-file takes on a8 and becomes a queen, checkmate');
});
test('moves are told in plain sentences from the player side', () => {
  const fen = '5r1k/2RQ2p1/1p5p/3P4/8/q6P/5rP1/5RK1 w - - 0 1';
  assert.deepEqual(story(fen, ['d7g7'], 'w'), ["Your queen on d7 takes their pawn on g7. Checkmate. You win."]);
  assert.deepEqual(story(fen, ['f1f2'], 'b'), ["White's rook on f1 takes your rook on f2."]);
  assert.match(verdict({ score: 360, mate: 0 }), /clearly ahead/);
  assert.match(verdict({ score: 0, mate: 3 }), /checkmate on you/);
});
