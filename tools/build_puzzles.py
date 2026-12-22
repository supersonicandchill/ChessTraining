#!/usr/bin/env python3
"""Select puzzles from the official Lichess puzzle database (CC0) and re-verify every one with Stockfish.

Usage: build_puzzles.py lichess_db_puzzle.csv.zst data/puzzles.json
A puzzle is kept only if, at EVERY solver move, Stockfish's first choice is the listed move and
the second choice is clearly worse. Anything else is rejected.
"""
import csv, io, json, math, os, random, sys, datetime
import chess, chess.engine, zstandard

ENGINE_CMD = os.environ.get('ENGINE_CMD', 'node vendor/stockfish/stockfish-19-lite-single.js').split()
NODES = int(os.environ.get('NODES', '600000'))
PER_FAMILY = int(os.environ.get('PER_FAMILY', '30'))
BANDS = [(600, 1000), (1000, 1300), (1300, 1600), (1600, 1900)]
MOTIFS = ['backRankMate', 'fork', 'pin', 'skewer', 'discoveredAttack', 'deflection', 'attraction', 'capturingDefender',
          'trappedPiece', 'intermezzo', 'interference', 'clearance', 'hangingPiece']
CALC = ['defensiveMove', 'quietMove', 'long']
ENDINGS = ['pawnEndgame', 'rookEndgame', 'queenEndgame', 'bishopEndgame', 'knightEndgame']

def family_of(themes):
    """One unambiguous pattern per puzzle, so 'name the pattern' has one right answer."""
    t = set(themes)
    motifs = [m for m in MOTIFS if m in t]
    if len(motifs) == 1: return motifs[0]
    if motifs: return None
    if 'mate' in t: return 'mate'
    for c in CALC[:2]:
        if c in t: return c
    for e in ENDINGS:
        if e in t: return e
    if 'long' in t: return 'long'
    if 'opening' in t: return 'opening'
    return None

def win(cp): return 100 / (1 + math.exp(-0.00368208 * cp))

def verify(engine, fen, moves):
    board = chess.Board(fen)
    first = chess.Move.from_uci(moves[0])
    if first not in board.legal_moves: return None
    board.push(first)
    start, solution, alt, best_text = board.fen(), moves[1:], None, None
    if len(solution) % 2 == 0: return None
    for i, u in enumerate(solution):
        mv = chess.Move.from_uci(u)
        if mv not in board.legal_moves: return None
        if i % 2 == 0:
            infos = engine.analyse(board, chess.engine.Limit(nodes=NODES), multipv=2, game=object())
            if infos[0]['pv'][0] != mv:
                return None
            s1 = infos[0]['score'].pov(board.turn)
            if len(infos) > 1:
                s2 = infos[1]['score'].pov(board.turn)
                if s1.is_mate() and s1.mate() > 0:
                    after = board.copy(); after.push(mv)
                    # another mate of the same length makes the puzzle ambiguous (any mate on the spot is accepted by the app)
                    if s2.is_mate() and 0 < s2.mate() <= s1.mate() and not after.is_checkmate(): return None
                else:
                    c1, c2 = s1.score(mate_score=10000), s2.score(mate_score=10000)
                    if win(c1) - win(c2) < 20: return None
                if i == 0:
                    show = lambda s: f'mate in {s.mate()}' if s.is_mate() else f'{s.score()/100:+.1f}'
                    alt = {'move': infos[1]['pv'][0].uci(), 'eval': show(s2)}
                    best_text = show(s1)
        board.push(mv)
    return {'fen': start, 'solution': solution, 'alt': alt, 'best': best_text}

def candidates(path):
    with open(path, 'rb') as fh:
        text = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(fh), encoding='utf-8')
        pools, rng = {}, random.Random(7)
        counts = {}
        for row in csv.DictReader(text):
            try:
                rating, pop, plays, dev = int(row['Rating']), int(row['Popularity']), int(row['NbPlays']), int(row['RatingDeviation'])
            except ValueError:
                continue
            if pop < 90 or plays < 1000 or dev > 90: continue
            fam = family_of(row['Themes'].split())
            if not fam: continue
            band = next((i for i, (a, b) in enumerate(BANDS) if a <= rating < b), None)
            if band is None: continue
            key = (fam, band); counts[key] = counts.get(key, 0) + 1
            pool = pools.setdefault(key, [])
            if len(pool) < 40: pool.append(row)                 # reservoir sample
            else:
                j = rng.randrange(counts[key])
                if j < 40: pool[j] = row
    return pools

def main(src, out):
    pools = candidates(src)
    engine = chess.engine.SimpleEngine.popen_uci(ENGINE_CMD)
    name = engine.id.get('name', 'Stockfish')
    kept, rejected, per_band = [], 0, math.ceil(PER_FAMILY / len(BANDS))
    for (fam, band), rows in sorted(pools.items()):
        good = 0
        for row in rows:
            if good >= per_band: break
            moves = row['Moves'].split()
            v = verify(engine, row['FEN'], moves)
            if not v: rejected += 1; continue
            good += 1
            kept.append({'id': row['PuzzleId'], 'family': fam, 'rating': int(row['Rating']), 'themes': row['Themes'].split(),
                         'lastMove': moves[0], 'source': row['GameUrl'], **v})
        print(f'{fam:18} band {band}: {good} kept', flush=True)
    engine.quit()
    meta = {'source': 'Lichess puzzle database, https://database.lichess.org/#puzzles (CC0)', 'engine': name,
            'settings': f'{NODES:,} nodes per solver move, 2 lines', 'built': datetime.date.today().isoformat(),
            'kept': len(kept), 'rejected': rejected}
    with open(out, 'w') as f: json.dump({'meta': meta, 'puzzles': kept}, f, separators=(',', ':'))
    print(meta)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
