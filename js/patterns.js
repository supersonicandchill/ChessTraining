// Pattern families. weight = how often it decides games at beginner/club level (a coaching judgment, not a measurement).
const p = (id, area, name, weight, idea, cue) => ({ id, area, name, weight, idea, cue });
export const PATTERNS = [
  p('hangingPiece','tactics','Hanging piece',1.0,'A piece that is undefended, or not defended enough, can simply be taken.','Count attackers and defenders on every piece.'),
  p('fork','tactics','Fork',0.95,'One piece attacks two or more targets at once, so only one can be saved.','Look for squares that touch two loose or valuable pieces.'),
  p('mate','tactics','Mating net',0.9,'The king runs out of safe squares and the attack finishes it.','List the king\'s escape squares before looking at checks.'),
  p('backRankMate','tactics','Back-rank weakness',0.85,'A king boxed in by its own pawns can be mated along the back rank.','Does the king have an escape square? Who guards the back rank?'),
  p('pin','tactics','Pin',0.85,'A piece cannot or should not move because something more valuable stands behind it.','Look for two enemy pieces on one line with a long-range piece.'),
  p('skewer','tactics','Skewer',0.7,'The valuable piece in front must move and leaves the one behind it to be taken.','A king or queen lined up with another piece.'),
  p('discoveredAttack','tactics','Discovered attack',0.75,'Moving one piece opens a line for another, creating two threats in one move.','Which of your pieces is standing in the way of another?'),
  p('deflection','tactics','Deflection',0.7,'A defender is forced away from the job it was doing.','What is each enemy piece guarding, and can you chase it off?'),
  p('attraction','tactics','Decoy (attraction)',0.6,'A piece, often the king, is lured onto a square where it can be hit.','Which square would you love the king or queen to stand on?'),
  p('capturingDefender','tactics','Removing the defender',0.75,'Capture or trade the piece holding the position together.','Find the one piece that everything depends on.'),
  p('trappedPiece','tactics','Trapped piece',0.65,'A piece has no safe square and can be won by attacking it.','Count the safe squares of advanced enemy pieces.'),
  p('intermezzo','tactics','Zwischenzug (in-between move)',0.55,'Before the expected recapture, insert a stronger threat.','Before recapturing automatically, look for checks.'),
  p('interference','tactics','Interference',0.35,'A piece is placed between an enemy defender and what it defends.','Find the line a defender relies on.'),
  p('clearance','tactics','Clearance',0.35,'Move a piece out of the way so another can use its square or line.','Which of your pieces is occupying the square you want?'),
  p('defensiveMove','calculation','Defensive resource',0.85,'Only an accurate move meets the threat.','What would the opponent do if it were their turn again?'),
  p('quietMove','calculation','Quiet move',0.6,'The winning move is not a check or capture; it sets up a threat that cannot be met.','After checks and captures, look for threats.'),
  p('long','calculation','Long calculation',0.65,'The line runs several moves and must be seen to the end.','Calculate the opponent\'s best reply at every step.'),
  p('pawnEndgame','endgame','Pawn endings',0.8,'King activity, opposition and key squares decide whether a pawn promotes.','Bring the king forward; count tempos.'),
  p('rookEndgame','endgame','Rook endings',0.8,'Active rooks, cut-off kings and passed pawns matter most.','Is your rook active? Where do the rooks belong relative to the passed pawn?'),
  p('queenEndgame','endgame','Queen endings',0.35,'Checks and king safety rule; a passed pawn can decide.','Look at every check, yours and theirs.'),
  p('bishopEndgame','endgame','Bishop endings',0.4,'Pawn colour and the long diagonal decide what the bishop can hold.','Which pawns can the bishop reach?'),
  p('knightEndgame','endgame','Knight endings',0.4,'Knights are slow, so outside passed pawns and forks are powerful.','Count the knight\'s route square by square.'),
  p('opening','opening','Opening traps',0.7,'Early tactics punish slow development and a king left in the centre.','Develop, watch the centre, and check what the last move left loose.'),
  // Positional: answers are computed from the position by features.js
  p('isolated','positional','Isolated pawn',0.55,'A pawn with no friendly pawn on either neighbouring file cannot be defended by a pawn.','Attack it, and control the square in front of it.'),
  p('doubled','positional','Doubled pawns',0.4,'Two pawns of one colour on a file are slower to advance and harder to defend.','Scan each file for two pawns.'),
  p('backward','positional','Backward pawn',0.45,'A pawn that neighbours have passed, whose advance square an enemy pawn controls.','It and the square in front of it are targets.'),
  p('passed','positional','Passed pawn',0.7,'No enemy pawn can stop it on its file or the files beside it.','Passed pawns should be pushed, supported or blockaded.'),
  p('openFile','positional','Open file',0.6,'A file with no pawns is a highway for rooks and the queen.','Put a rook there first.'),
  p('outpost','positional','Knight outpost',0.45,'An advanced square, guarded by your pawn, that no enemy pawn can ever attack.','A knight there is very hard to remove.'),
  p('badBishop','positional','Bad bishop',0.35,'A bishop hemmed in by several of its own pawns on its colour.','Trade it, or move the pawns off its colour.'),
  p('loose','positional','Threat scan: loose pieces',0.95,'Undefended pieces are what most tactics pick up.','Before every move, find every undefended piece.'),
];
export const byId = Object.fromEntries(PATTERNS.map(x => [x.id, x]));
export const AREAS = { tactics:'Tactical recognition', positional:'Positional recognition', calculation:'Calculation', endgame:'Endgame understanding', opening:'Opening understanding' };
