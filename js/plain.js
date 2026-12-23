import { Chess } from '../vendor/chess.js?v=86a4fd44';
// Plain-words layer. Both wordings are put on the page and CSS shows one, so switching never loses your place.
// Each entry: [plain name, short picture story, rule to remember]
export const PLAIN = {
  hangingPiece: ['Free piece', 'A cookie is left on the table and nobody is watching it. A chess piece with too few bodyguards can be grabbed the same way.', 'Before you move, look for a piece nobody is guarding.'],
  fork: ['Two-at-once attack', 'A dinner fork can stab two peas. One chess piece can attack two pieces, and the other player can only save one.', 'Find one square that pokes two things.'],
  mate: ['Trapping the king', 'The king is in a room and every door gets locked. Then someone knocks and he cannot get out, block it, or chase the knocker off.', 'Check where the king can run before you attack him.'],
  backRankMate: ['King stuck in the back', 'The king hides behind his own pawns like a fence. A rook or queen slides in behind him, and the fence keeps him from stepping out.', 'Give your king a little door.'],
  pin: ['Stuck piece', 'A kid stands in front of a vase. If he ducks, the ball breaks the vase. A piece in front of a more important piece is stuck like that.', 'A stuck piece is easy to pick on.'],
  skewer: ['Move, then lose the one behind', 'Food on a stick: the big piece in front has to get out of the way, and the piece behind it gets taken.', 'Look for two enemy pieces in one straight line.'],
  discoveredAttack: ['Surprise from behind', 'One friend steps aside and the friend hiding behind throws a snowball. The one who moved can attack something too.', 'Look for your own piece that is blocking your other piece.'],
  deflection: ['Chase away the guard', 'A guard dog watches a bone. Make the dog run somewhere else, and the bone is yours.', 'Ask what each enemy piece is guarding.'],
  attraction: ['Lure into a trap', 'Put a snack on the trap. A piece, often the king, takes it and ends up on a bad square.', 'Pick the square you wish they stood on.'],
  capturingDefender: ['Take the guard', 'One helper is holding up the whole blanket fort. Take that helper away and it falls down.', 'Capture the guard first, then what it guarded.'],
  trappedPiece: ['Nowhere to go', 'A cat up a tree with no way down. A piece with no safe square can be attacked and won.', 'Count the safe squares.'],
  intermezzo: ['Sneaky extra move first', 'You were about to take back a toy, but first you ring the doorbell. They must answer it, and then you still take the toy.', 'Before taking back, look for a bigger threat.'],
  interference: ['Get in the way', 'Two friends are tossing a ball to help each other. Stand in the middle so it cannot get through.', 'Block the line between a guard and what it guards.'],
  clearance: ['Get out of my way', 'Your best player needs a chair that another of your pieces is sitting in. Move that piece, hopefully with a threat.', 'Make room for the piece that wins.'],
  defensiveMove: ['The saving move', 'A ball is flying at the window. Only one catch stops it.', 'First ask what they want to do next.'],
  quietMove: ['Calm but deadly move', 'No grabbing and no check. You just set the trap, and they cannot stop it.', 'Not every great move is loud.'],
  long: ['Thinking several moves ahead', 'Like walking across stepping stones: look at every stone before you jump on the first.', 'Always ask what they will answer.'],
  pawnEndgame: ['Endings with kings and pawns', 'The little pawn wants to reach the far side and grow into a queen. The king walks with it like a parent.', 'In the ending, the king is a worker. Bring him out.'],
  rookEndgame: ['Endings with rooks', 'Rooks are fire trucks that need open road. A rook behind a running pawn usually helps the most.', 'Keep your rook busy.'],
  queenEndgame: ['Endings with queens', 'The queen can bother a king from far away, again and again.', 'Look at every check, yours and theirs.'],
  bishopEndgame: ['Endings with bishops', 'A bishop only ever walks on one colour, like stepping only on the red floor tiles.', 'Notice which colour squares your pawns are on.'],
  knightEndgame: ['Endings with knights', 'A knight hops in an L shape and takes a long time to cross the board.', 'Count its hops.'],
  opening: ['Early-game traps', 'At the start of the game, someone runs out before getting dressed and gets caught.', 'Bring pieces out, keep the king safe, watch the middle.'],
  isolated: ['Lonely pawn', 'A pawn with no pawn friends in the lane to the left or the right. No pawn can ever protect it.', 'Lonely pawns are targets.'],
  doubled: ['Stacked pawns', 'Two of your pawns stuck one behind the other in the same lane, like two kids in one narrow slide.', 'They get in each other\'s way.'],
  backward: ['Left-behind pawn', 'Its pawn friends walked ahead. It cannot safely catch up because an enemy pawn is watching the next step.', 'The square in front of it is a good place for the other side.'],
  passed: ['Runner pawn', 'No enemy pawn is in front of it or beside its path. Only pieces can stop it from becoming a queen.', 'Runner pawns should run, with help.'],
  openFile: ['Empty lane', 'A lane from your side to theirs with no pawns in it, like an empty road.', 'Rooks love empty roads.'],
  outpost: ['Knight\'s treehouse', 'A square deep on the other side, protected by your pawn, where their pawns can never chase your knight.', 'A knight there is very annoying to them.'],
  badBishop: ['Boxed-in bishop', 'Your bishop walks on one colour, and your own pawns are standing all over that colour.', 'Trade it, or move pawns to the other colour.'],
  loose: ['Unguarded piece', 'A piece with no bodyguard at all. It may be safe now, but it is easy to attack later.', 'Count your unguarded pieces every turn.'],
};

export const GLOSSARY = {
  'check': 'The king is being attacked. You must fix it right away: move the king, block, or capture the attacker.',
  'checkmate': 'The king is being attacked and there is no way to fix it. The game is over.',
  'mate': 'Short for checkmate: the king is attacked and cannot escape. The game is over.',
  'stalemate': 'The player to move is not in check but has no legal move. The game is a draw (a tie).',
  'capture': 'Taking an enemy piece by moving onto its square.',
  'recapture': 'Taking back right after they took one of yours.',
  'threat': 'Something bad that will happen next turn if it is not stopped.',
  'file': 'A lane going up and down the board, named a to h.',
  'rank': 'A row going side to side, numbered 1 to 8.',
  'back rank': 'The row where the big pieces start: row 1 for White, row 8 for Black.',
  'diagonal': 'A slanted line of squares of one colour.',
  'center': 'The middle squares of the board.',
  'centre': 'The middle squares of the board.',
  'defender': 'A piece that is protecting something.',
  'undefended': 'Nothing is protecting it.',
  'attackers and defenders': 'Count who can capture on that square (attackers) and who can capture back (defenders).',
  'passed pawn': 'A pawn that no enemy pawn can stop from reaching the far side.',
  'isolated pawn': 'A pawn with no friendly pawn in either lane next to it.',
  'promote': 'A pawn that reaches the far side turns into a queen, rook, bishop or knight.',
  'castling': 'A special move: the king slides two squares toward a rook and the rook hops over him. Only if neither has moved, nothing is between them, and the king is not in, through or into check.',
  'en passant': 'A special pawn capture. If a pawn jumps two squares and lands beside your pawn, you may capture it as if it moved one. Only on your very next turn.',
  'development': 'Getting your knights and bishops off their starting squares so they can help.',
  'develop': 'Get your knights and bishops off their starting squares so they can help.',
  'opening': 'The first part of the game.',
  'endgame': 'The last part of the game, when few pieces are left.',
  'opposition': 'The two kings face each other with one square between. The side that does NOT have to move usually has the advantage.',
  'key squares': 'Squares that, if your king reaches them, help your pawn get through.',
  'tempo': 'One turn. Gaining a tempo means getting something done while they have to respond.',
  'tempos': 'Turns.',
  'candidate moves': 'The few moves you think are worth looking at closely.',
  'evaluation': 'The computer\'s guess of who is doing better, counted in pawns.',
  'engine': 'A computer chess player used to check moves. This app uses Stockfish.',
  'depth': 'How many half-moves ahead the computer looked.',
  'PGN': 'A text way of writing down a whole game, move by move.',
  'blockaded': 'Stopped by putting a piece right in front of it.',
};

const PIECE = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
// "Nxf7+" -> "knight takes on f7, check"
export function moveWords(san) {
  const end = san.includes('#') ? ', checkmate' : san.includes('+') ? ', check' : '';
  const s = san.replace(/[+#!?]/g, '');
  if (s.startsWith('O-O-O')) return 'castle on the queen\'s side' + end;
  if (s.startsWith('O-O')) return 'castle on the king\'s side' + end;
  const m = s.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBN]))?$/);
  if (!m) return san;
  const [, piece, file, rank, takes, to, promo] = m;
  const from = file && rank ? ` on ${file}${rank}` : file ? ` on the ${file}-file` : rank ? ` on row ${rank}` : '';
  return `${PIECE[piece] || 'pawn'}${from} ${takes ? 'takes on' : 'to'} ${to}${promo ? ` and becomes a ${PIECE[promo]}` : ''}${end}`;
}

// Moves told the way you would say them across the table. "me" is the player's colour, 'w' or 'b'.
export function story(fen, moves, me) {
  const game = new Chess(fen), name = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const them = me === 'w' ? 'Black' : 'White', out = [];
  for (const u of moves) {
    let m;
    try { m = game.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    const mine = m.color === me, piece = name[m.piece], owner = mine ? 'Your' : `${them}'s`;
    let text;
    if (/^O-O/.test(m.san)) text = `${mine ? 'You castle' : `${them} castles`} (the king slides two squares and the rook hops over)`;
    else if (m.captured) text = `${owner} ${piece} on ${m.from} takes ${mine ? 'their' : 'your'} ${name[m.captured]} on ${m.to}`;
    else text = `${mine ? 'You move your' : `${them} moves their`} ${piece} from ${m.from} to ${m.to}`;
    if (m.promotion) text += ` and it turns into a ${name[m.promotion]}`;
    text += '.';
    if (game.isCheckmate()) text += ` Checkmate. ${mine ? 'You win.' : 'You lose.'}`;
    else if (game.inCheck()) text += ` That is check on ${mine ? 'their' : 'your'} king.`;
    out.push(text);
  }
  return out;
}

// What the computer's score means, told from the player's side. score/mate are from the OPPONENT's side.
export function verdict({ score, mate }) {
  if (mate > 0) return 'So they can force checkmate on you.';
  if (score >= 500) return 'So they end up way ahead and should win.';
  if (score >= 200) return 'So they end up clearly ahead, about like having an extra knight or bishop.';
  if (score >= 80) return 'So they end up a little ahead, about like having an extra pawn.';
  if (score > -80) return 'So the game is about even, and you missed your chance to get ahead.';
  return 'You are still ahead, but there was a much stronger move.';
}
