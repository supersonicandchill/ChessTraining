# Chess Training

A small, private chess trainer: recognise the pattern, calculate, decide, then meet the same idea later in a new position.

Live: https://supersonicandchill.github.io/ChessTraining/

## Use it
1. Open the link. On iPhone or iPad use Share → **Add to Home Screen** so the browser is less likely to clear your progress.
2. **Today** shows the one thing most worth learning. Press **Start training** (15–20 minutes).
3. For each position: name the idea, (on deep ones) list candidate moves, play your move, predict the reply, read the explanation.
4. **Games**: after a game with a real opponent, paste the PGN or tap the moves in. The three costliest mistakes are listed; clear-cut ones become exercises.
5. **Patterns** is the library. **Progress** shows each skill separately, plus history.
6. **Players**: pick one of three at the top before training; **Rename** sets the name. Each has separate progress on this device. These are not password protected.
7. **Replay**: replay the last session from Today, or any past session or position from Progress. Replays are not scored.

Progress lives only in this browser on this device. There is no account and no sync.

## Where the positions come from
The [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0). `tools/build_puzzles.py` keeps only well-rated, popular puzzles and re-checks
every solver move with Stockfish: the listed move must be the engine's first choice and the second choice clearly worse.
Engine name and settings are stored in `data/puzzles.json` and shown after each exercise.
Positional drills (isolated, doubled, backward and passed pawns, open files, outposts, bad bishop, loose pieces) are computed from the position by `js/features.js`.

## Install and test locally
    git clone https://github.com/supersonicandchill/ChessTraining.git
    cd ChessTraining
    node --test tests/*.test.js
    python3 -m http.server 8000     # then open http://localhost:8000

## Layout
    index.html, css/        screens
    js/app.js               screens and training flow
    js/session.js, srs.js   what to practise next, spaced repetition, mastery
    js/features.js          positional detectors
    js/analysis.js          game analysis
    js/engine.js            Stockfish in a background worker
    js/db.js                IndexedDB storage
    vendor/                 chess.js, Stockfish, piece drawings
    tools/                  puzzle builder

## Deploy
Every push to `main` runs `.github/workflows/deploy.yml`: tests, builds the puzzle set if `data/puzzles.json` is missing (delete it to rebuild), and publishes to the `gh-pages` branch.

## Limitations
- No Lucena or Philidor lessons, and no drills for overloading, double attack, weak squares, pawn majorities, pawn breaks, knight vs bishop, space, king safety, prophylaxis or piece improvement. I had no verified source or reliable automatic check for these.
- Opening work is limited to early tactical traps.
- Game mistake labels are simple rules applied to engine output; treat them as hints.
- Positional drills test recognition of a feature, not the plan that follows.
- Pattern weights in `js/patterns.js` are a coaching judgement, not measured data.
- Nothing here measures or predicts a rating.

## Licences
GPL-3.0 (see `LICENSE`). [chess.js](https://github.com/jhlywa/chess.js) BSD-2-Clause. [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19.0.2 GPL-3.0 (source at that link).
Piece drawings by Colin M.L. Burnett (GPL/BSD/GFDL), taken from [python-chess](https://github.com/niklasf/python-chess).

## Easy mode
The **Easy mode** box in the header (on by default, saved per player) uses kid-level wording and asks only for your move, with an optional hint. A box above the board always says your colour and what to do. Turn it off for the full three-step training. Underlined words open a definition; the **Words** tab has how pieces move and a word list.
