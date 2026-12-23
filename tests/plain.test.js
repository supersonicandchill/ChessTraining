import test from 'node:test';
import assert from 'node:assert';
import { PATTERNS } from '../js/patterns.js';
import { PLAIN, moveWords } from '../js/plain.js';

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
