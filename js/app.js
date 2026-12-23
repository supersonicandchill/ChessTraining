import { Chess } from '../vendor/chess.js?v=86a4fd44';
import { PATTERNS, byId, AREAS } from './patterns.js?v=86a4fd44';
import { features, QUESTIONS } from './features.js?v=86a4fd44';
import { review, newState, mastered, INTERVALS, DAY } from './srs.js?v=86a4fd44';
import { buildSession, ranked } from './session.js?v=86a4fd44';
import * as db from './db.js?v=86a4fd44';
import { PLAYERS, current, nameOf, choose, rename } from './players.js?v=86a4fd44';
import * as engine from './engine.js?v=86a4fd44';
import { analyseGame, parseGame, describe, uci } from './analysis.js?v=86a4fd44';
import { Board, loadPieces } from './board.js?v=86a4fd44';
import { PLAIN, moveWords, story, verdict } from './plain.js?v=86a4fd44';
import { two, setupPlain, linkTerms, wordsPage } from './words.js?v=86a4fd44';

const app = document.getElementById('app');
let data = { puzzles: [], meta: {} }, states = {}, attempts = [], games = [], personal = [], sessions = [], session = null;

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const btn = (label, fn, cls = '') => { const b = h(`<button type="button" class="btn ${cls}">${esc(label)}</button>`); b.onclick = () => fn(b); return b; };
const seenMap = () => new Map(attempts.map(a => [a.puzzleId, a.at]));
const boosts = () => games.flatMap(g => g.mistakes || []).flatMap(m => m.tags).reduce((o, t) => (o[t] = Math.min(1, (o[t] || 0) + 0.2), o), {});
const sanOf = (fen, u) => { try { return new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san; } catch { return u; } };
const sanLine = (fen, moves) => { const c = new Chess(fen), out = []; for (const u of moves) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } } return out.join(' '); };

const name = x => two(esc(x.name), `${esc(PLAIN[x.id][0])} <span class="muted">(${esc(x.name)})</span>`);
const idea = x => two(esc(x.idea), esc(PLAIN[x.id][1]));
const cue = x => two(esc(x.cue), `<b>Remember:</b> ${esc(PLAIN[x.id][2])}`);
const mv = san => two(esc(san), `${esc(moveWords(san))} <span class="muted">(${esc(san)})</span>`);
const line = text => two(esc(text), text.split(' ').map((m, i) => `${i + 1}. ${esc(moveWords(m))}`).join('<br>'));
const ASK = { isolated: 'Tap a lonely pawn (no pawn friends in the lanes beside it).', doubled: 'Tap a stacked pawn (two of the same colour in one lane).',
  backward: 'Tap a left-behind pawn.', passed: 'Tap a runner pawn (no enemy pawn can stop it).', openFile: 'Tap any square in an empty lane (no pawns in it).',
  outpost: 'Tap a square that would be a safe treehouse for a knight of the side whose turn it is.', badBishop: 'Tap the boxed-in bishop of the side whose turn it is.',
  loose: 'Tap a piece nobody is guarding (not a pawn or king).' };
const PIECE_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const ROLE = { Review: 'Practising an old one', Focus: 'Today\'s lesson', Recognition: 'What do you see?', 'Board reading': 'Look at the board', 'Deep calculation': 'Think ahead', 'From your game': 'From your game', Practice: 'Practice' };

async function reload() {
  [attempts, games, personal, sessions] = await Promise.all([db.all('attempts'), db.all('games'), db.all('personal'), db.all('sessions')]);
  states = Object.fromEntries((await db.all('states')).map(s => [s.id, s]));
}

// ---------- Replay ----------
// Replays are practice only: they never change mastery, review dates or the progress numbers.
function itemFor(a) {
  if (a.area === 'game') return personal.find(p => p.id === a.puzzleId) || null;
  if (a.area === 'positional') {
    const z = data.puzzles.find(z => `${a.family}:${z.id}` === a.puzzleId);
    return z ? { id: a.puzzleId, family: a.family, fen: z.fen, answers: features(z.fen)[a.family], positional: true, source: z.source, rating: z.rating } : null;
  }
  return data.puzzles.find(z => z.id === a.puzzleId) || null;
}
function replaySession(s) { session = { focus: s.focus, items: s.items, i: 0, started: Date.now(), results: [], replay: true }; exercise(); }
const sessionLabel = s => `${new Date(s.at).toLocaleString()} · ${byId[s.focus]?.name || 'Training'} · ${s.items.length} positions`;

// ---------- Today ----------
function today() {
  const plan = data.puzzles.length ? buildSession(data, states, boosts(), seenMap(), personal) : null;
  const weak = Object.values(states).filter(s => s.seen >= 2 && s.ok < s.seen).sort((a, b) => a.ok / a.seen - b.ok / b.seen).slice(0, 3);
  const done = attempts.filter(a => new Date(a.at).toDateString() === new Date().toDateString()).length;
  app.innerHTML = '<h1>Today\'s training</h1>';
  if (!plan?.focus) {
    app.append(h('<div class="card">The verified puzzle set has not been built yet. Reload after the site finishes building.</div>'));
    return;
  }
  const f = plan.focus, card = h(`<div class="card"><p class="muted">Most valuable thing to learn today</p>
    <h1>${name(f)}</h1><p>${idea(f)}</p><p>${two(`<b>What to look for:</b> ${esc(f.cue)}`, `<b>Remember:</b> ${esc(PLAIN[f.id][2])}`)}</p>
    <div class="p"><b>How each puzzle works:</b><br>1. Read the dark box above the board. It says your colour and your job.<br>2. Tap your piece, then tap a dot.<br>3. Read why.<br><span class="muted">Tap any underlined word to see what it means. Try it: check.</span></div>
    <p class="muted">${plan.items.length} positions · about 15–20 minutes · ${done} answered today</p></div>`);
  card.append(btn('Start training', async b => {
    b.disabled = true;
    const started = Date.now();
    session = { ...plan, i: 0, started, results: [] };
    await db.put('sessions', { id: started, at: started, focus: f.id, items: plan.items });
    await reload();
    exercise();
  }, 'primary'));
  const last = sessions.at(-1);
  if (last) card.append(btn('Replay last session', () => replaySession(last)));
  app.append(card, h('<h2>Current weaknesses</h2>'), h(`<div class="card">${weak.length
    ? weak.map(s => `<div>${byId[s.id] ? name(byId[s.id]) : esc(s.id)}: ${s.ok}/${s.seen} correct</div>`).join('')
    : 'None measured yet. They appear after a few sessions.'}</div>`),
    h('<h2>Progress</h2>'), h(`<div class="card">${Object.values(states).filter(mastered).length} of ${PATTERNS.length} patterns mastered · ${attempts.length} positions answered</div>`));
}

// ---------- Training ----------
async function exercise(single) {
  const item = single || session.items[session.i];
  const replaying = !!(single?.replay || session?.replay);
  if (!item) return summary();
  setNav('today');
  app.innerHTML = '';
  const layout = h('<div class="layout"><div class="boardwrap"><div></div></div><div></div></div>');
  const [wrap, panel] = layout.children;
  app.append(layout);
  let onMove = () => {}, onSquare = null;
  const board = Board(wrap.firstChild, { onMove: m => onMove(m), onSquare: s => onSquare?.(s), onOther: () => tell('That is THEIR piece', `Tap a ${myName} piece.`) });
  const bar = h('<div class="turn" role="status"></div>'), foot = h('<p class="side muted"></p>');
  wrap.prepend(bar); wrap.append(foot);
  const easy = document.body.classList.contains('plain');
  const toMoveNow = item.fen.split(' ')[1], myName = toMoveNow === 'w' ? 'White' : 'Black', theirName = toMoveNow === 'w' ? 'Black' : 'White';
  const tell = (job, more = '') => { bar.innerHTML = `<div><span class="chip ${toMoveNow}"></span>You are <b>${myName}</b></div><div class="job">${esc(job)}</div>${more ? `<div>${esc(more)}</div>` : ''}`; };
  foot.textContent = `Your side (${myName}) is at the bottom. Theirs (${theirName}) is at the top.`;
  window.scrollTo(0, 0);
  const rec = { puzzleId: item.id, family: item.family, identified: null, move: null, calc: null, candidates: null, role: item.role };
  const t0 = Date.now();
  const pat = byId[item.family];
  const say = (...n) => { panel.innerHTML = ''; panel.append(h(`<p class="muted">${replaying ? 'Replay (not scored) · ' : ''}${item.role ? two(esc(item.role), esc(ROLE[item.role] || item.role)) : pat ? name(pat) : ''}${session ? ` · ${session.i + 1} of ${session.items.length}` : ''}</p>`), ...n); };

  const finish = async extra => {
    rec.ms = Date.now() - t0;
    const success = rec.move === true && rec.identified !== false && !rec.hint;
    const prev = states[item.family];
    rec.at = Date.now();
    rec.area = item.personal ? 'game' : pat.area;
    rec.review = !!prev && prev.seen > 0 && rec.at >= prev.due;
    rec.transfer = !item.personal && !item.repeat && !!prev?.seen;
    rec.success = success;
    if (!replaying) {
      await db.put('attempts', rec);
      if (item.personal) {
        const box = success ? Math.min((item.box || 0) + 1, INTERVALS.length - 1) : 1;
        const { role, ...stored } = item;
        await db.put('personal', { ...stored, box, due: Date.now() + INTERVALS[box] * DAY - DAY / 4 });
      } else await db.put('states', review(prev || newState(item.family), { success, puzzleId: item.id }));
    }
    await reload();
    session?.results.push(rec);
    panel.append(...extra, btn(session ? 'Next position' : 'Done', () => { if (!session) return single?.replay ? progress() : library(); session.i++; (Date.now() - session.started > 20 * 60000) ? summary() : exercise(); }, 'primary'));
  };

  // Positional drills: answer is computed from the position.
  if (item.positional) {
    const toMove = item.fen.split(' ')[1];
    board.set(item.fen, { flip: toMove === 'b' });
    say(h(`<h2>Read the board</h2>`), h(`<p>${toMove === 'w' ? 'White' : 'Black'} to move. <b>${two(esc(QUESTIONS[item.family]), esc(ASK[item.family]))}</b></p>`));
    let answered = false;
    tell('Do not move anything. Tap ONE square.', 'The question is next to or under the board.');
    say(h('<h2>Your question</h2>'), h(`<p><b>${two(esc(QUESTIONS[item.family]), esc(ASK[item.family].replace('of the side whose turn it is', 'that belongs to ' + myName)))}</b></p>`));
    onSquare = s => {
      if (answered) return true;
      answered = true;
      rec.move = item.answers.includes(s);
      tell(rec.move ? '✓ You got it' : '✗ Not that square', 'The right squares have a green outline. Read why, then press Next.');
      board.mark({ ...Object.fromEntries(item.answers.map(a => [a, 'answer'])), ...(rec.move ? {} : { [s]: 'wrong' }) });
      finish([h(`<div class="card"><p class="${rec.move ? 'ok' : 'no'}">${rec.move ? 'Correct.' : 'Not that square.'}</p>
        <p><b>${name(pat)}:</b> ${idea(pat)}</p><p>${cue(pat)}</p><p>All answers: ${esc(item.answers.join(', '))} (outlined).</p></div>`)]);
      return true;
    };
    return;
  }

  // Tactical / endgame / calculation: solution[0] is the player's move.
  const game = new Chess(item.fen);
  const me = game.turn(), side = me === 'w' ? 'White' : 'Black';
  const solution = item.solution;
  let ply = 0;
  const lastMarks = u => u ? { [u.slice(0, 2)]: 'last', [u.slice(2, 4)]: 'last' } : {};
  const show = enabled => board.set(game.fen(), { flip: me === 'b', enabled, marks: lastMarks(ply ? solution[ply - 1] : item.lastMove) });
  show(false);

  const recognize = () => {
    if (easy) return decide();
    if (item.personal) return candidates();
    const others = PATTERNS.filter(p => p.id !== item.family && p.area !== 'positional' && (p.area === 'endgame') === (pat.area === 'endgame'))
      .sort(() => Math.random() - .5).slice(0, 3);
    const opts = [pat, ...others].sort(() => Math.random() - .5);
    const list = h('<div></div>');
    opts.forEach(o => { const choice = btn('', b => {
      rec.identified = o.id === item.family;
      b.classList.add(rec.identified ? 'good' : 'bad');
      list.querySelectorAll('button').forEach(x => x.disabled = true);
      // The right answer is held back until after the move so it cannot give the move away.
      list.after(btn('Now find the move', candidates, 'primary'));
    }, 'choice'); choice.innerHTML = two(esc(o.name), `<b>${esc(PLAIN[o.id][0])}</b> (${esc(o.name)})<br><small>${esc(PLAIN[o.id][2])}</small>`); list.append(choice); });
    tell('Look first. Do not move yet.', 'Answer the question next to or under the board.');
    say(h(`<h2>1. What do you notice?</h2>`), h(`<p>${two(`${side} to move. Scan checks, captures and threats for both sides. Which idea is in this position?`, `It is ${side}\'s turn. Look for any check, capture or threat, for you and for them. Which trick do you see?`)}</p>`), list);
  };

  const candidates = () => {
    if (item.role !== 'Deep calculation') return decide();
    const picked = [], out = h('<p>None yet.</p>');
    tell('Try out ideas', `Tap ${myName} pieces. Nothing really moves yet.`);
    say(h(`<h2>${two('2. Candidate moves', '2. Moves you are thinking about')}</h2>`), h(`<p>${two('Enter up to three moves worth calculating. They are not played yet.', 'Try up to three moves you like, by tapping them on the board. Nothing really moves yet. Then press the button.')}</p>`), out);
    const go = () => { rec.candidates = picked.includes(solution[0]); decide(); };
    panel.append(btn('I have my candidates', () => picked.length && go(), 'primary'));
    onMove = m => {
      const u = uci(m);
      if (!picked.includes(u) && picked.length < 3) picked.push(u);
      out.innerHTML = picked.map(x => mv(sanOf(game.fen(), x))).join(', ');
      show(true);
    };
    show(true);
  };

  const decide = () => {
    say(h(`<h2>${two(ply ? 'Continue the line' : 'Decide', ply ? 'Your move again' : 'Your move')}</h2>`), h(`<p>${two(`${side} to move. Play your move on the board.`, `You are ${side}. Tap your piece, then tap where it should go.`)}</p>`));
    const last = ply ? solution[ply - 1] : item.lastMove;
    const moved = last && game.get(last.slice(2, 4));
    tell(`Your turn: find the best ${myName} move`, moved ? `${theirName} just moved a ${PIECE_NAME[moved.type]} from ${last.slice(0, 2)} to ${last.slice(2, 4)} (orange squares).` : '');
    if (easy) {
      panel.append(h('<p>Tap your piece. Dots show where it can go. Tap a dot.</p>'));
      if (!item.personal) panel.append(btn('Give me a hint', b => { rec.hint = true; b.replaceWith(h(`<p class="card"><b>${esc(PLAIN[pat.id][0])}.</b> ${esc(PLAIN[pat.id][2])}</p>`)); }));
    }
    show(true);
    onMove = async m => {
      const u = uci(m), probe = new Chess(game.fen());
      probe.move({ from: m.from, to: m.to, promotion: m.promotion });
      if (u !== solution[ply] && !probe.isCheckmate()) return wrong(u, probe.fen());
      game.move({ from: m.from, to: m.to, promotion: m.promotion });
      const exact = u === solution[ply];
      ply++;
      if (!exact || ply >= solution.length || game.isGameOver()) { rec.move = true; show(false); return explain(); }
      predict();
    };
  };

  const predict = () => {
    const reply = () => { const r = solution[ply]; game.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: r[4] }); ply++; ply >= solution.length ? (rec.move = true, show(false), explain()) : decide(); };
    if (easy || rec.calc !== null) { show(false); tell('Good move! Wait, they are answering…'); return void setTimeout(reply, 900); }
    tell(`Guess what ${theirName} does`, `This time move a ${theirName} piece, as if you were them.`);
    say(h(`<h2>${two('Calculate', 'Think like the other player')}</h2>`), h(`<p>${two('Good. Before the opponent moves: what is their best reply? Enter it on the board.', 'Good move! Now pretend you are them. Move THEIR piece the way you think they will answer.')}</p>`));
    show(true);
    onMove = m => {
      rec.calc = uci(m) === solution[ply];
      const note = h(`<p class="${rec.calc ? 'ok' : 'no'}">${rec.calc ? 'Yes, that is the reply.' : `The reply is ${mv(sanOf(game.fen(), solution[ply]))}.`}</p>`);
      reply();
      panel.append(note);
    };
  };

  const wrong = async (u, after) => {
    rec.move = false;
    tell('✗ Not the best move', 'The orange squares show what you played. Read why below or beside the board.');
    const before = game.fen(), played = sanOf(before, u);
    board.set(after, { flip: me === 'b', marks: lastMarks(u) });
    const box = h(`<div class="card"><p class="no">${two(`${esc(played)} is not the solution.`, `Not that one. Here is what you tried: ${esc(story(before, [u], me)[0])}`)}</p><p>Checking what happens next…</p></div>`);
    say(box);
    let why, next;
    try {
      const c = new Chess(after);
      if (c.isDraw()) why = next = 'That move ends the game in a tie.';
      else {
        const a = await engine.analyse(after, 12);
        const line = a.lines[0];
        next = `<b>Here is the problem. This can happen next:</b><ol>${story(after, line.pv.slice(0, 4), me).map(t => `<li>${esc(t)}</li>`).join('')}</ol>${esc(verdict(line))}`;
        why = `The engine's reply is ${sanLine(after, line.pv.slice(0, 4))}. ${line.mate > 0 ? 'That forces mate against you.' : `Evaluation for the opponent: ${(line.score / 100).toFixed(1)} pawns.`} (${engine.ENGINE_NAME}, depth ${line.depth})`;
      }
    } catch (e) { why = next = 'The computer could not check this move on this device: ' + esc(e.message); }
    box.lastElementChild.innerHTML = two(esc(why), next);
    explain([box]);
  };

  const explain = (lead = []) => {
    const good = rec.move;
    if (good) tell('✓ You got it', 'Read why, then press Next position.');
    const answer = sanLine(item.fen, solution);
    if (!lead.length) say();
    const card = h(`<div class="card">${good ? '<p class="ok">Correct move.</p>' : ''}
      ${rec.identified === false ? `<p class="no">The pattern here was ${name(pat)}.</p>` : ''}
      <div><b>${two('Solution', good ? 'What you just did, move by move' : 'The right way')}:</b> ${two(line(answer), `<ol>${story(item.fen, solution, me).map(t => `<li>${esc(t)}</li>`).join('')}</ol>`)}</div>
      <p><b>${item.personal ? 'From your game' : two(esc(pat.name), `The trick is called: ${esc(PLAIN[pat.id][0])}`)}.</b> ${item.personal ? esc(item.note) : two(esc(pat.idea), '')}</p>
      ${item.personal ? `<p>You played ${mv(item.played)}.</p>` : `<p>${two(esc(pat.cue), `<b>Next time:</b> ${esc(PLAIN[pat.id][2])}`)}</p>`}
      ${item.alt ? `<p class="g"><b>Why not ${mv(sanOf(item.fen, item.alt.move))}?</b> ${two(`It is the engine's second choice and clearly worse (${esc(item.alt.eval)} vs ${esc(item.best)}).`, 'The computer liked it second best, and it is much weaker.')}</p>` : ''}
      <p class="muted g">${esc(item.personal ? `Checked with ${engine.ENGINE_NAME}, depth ${item.depth}.` : `Solution checked with ${data.meta.engine}, ${data.meta.settings}.`)}
      ${item.source ? ` <a href="${esc(item.source)}" target="_blank" rel="noopener">Source game</a> · Lichess puzzle ${esc(item.id)}, rating ${esc(item.rating)}` : ''}</p></div>`);
    const replay = btn('Show me the answer on the board', () => {
      tell('Watch', `${myName} moves first, then ${theirName} answers.`);
      const c = new Chess(item.fen); let i = 0;
      board.set(c.fen(), { flip: me === 'b' });
      const step = () => { const u = solution[i++]; if (!u || !wrap.isConnected) return; c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); board.set(c.fen(), { flip: me === 'b', marks: lastMarks(u) }); setTimeout(step, 800); };
      setTimeout(step, 500);
    });
    onMove = () => {};
    finish([card, replay]);
  };

  recognize();
}

function summary() {
  const r = session?.results || [];
  const mins = session ? Math.round((Date.now() - session.started) / 60000) : 0;
  app.innerHTML = '<h1>Session complete</h1>';
  app.append(h(`<div class="card">${r.filter(x => x.success).length} of ${r.length} fully correct in ${mins} min. ${session?.replay ? 'This was a replay, so it was not scored.' : 'Missed patterns come back tomorrow in new positions.'}</div>`), btn('Back to Today', () => { session = null; today(); }, 'primary'));
  session = null;
}

// ---------- Library ----------
function library() {
  app.innerHTML = '<h1>Pattern library</h1>';
  for (const [area, label] of Object.entries(AREAS)) {
    app.append(h(`<h2>${esc(label)}</h2>`));
    for (const p of PATTERNS.filter(x => x.area === area)) {
      const s = states[p.id], n = p.area === 'positional' ? null : data.puzzles.filter(z => z.family === p.id).length;
      const card = h(`<div class="card"><b>${name(p)}</b> ${mastered(s) ? '<span class="ok">Mastered</span>' : ''}<p>${idea(p)}</p>
        <p class="muted">${cue(p)}<br>${s ? `${s.ok}/${s.seen} correct` : 'Not studied yet'}${n === null ? '' : ` · ${n} verified puzzles`}</p></div>`);
      if (n !== 0 && data.puzzles.length) card.append(btn('Practise one', async () => {
        const plan = buildSession({ ...data, puzzles: p.area === 'positional' ? data.puzzles : data.puzzles.filter(z => z.family === p.id) },
          states, p.area === 'positional' ? { [p.id]: 99 } : {}, seenMap(), []);
        const item = plan.items.find(i => i.family === p.id);
        if (item) { session = null; exercise({ ...item, role: 'Practice' }); }
      }));
      app.append(card);
    }
  }
}

// ---------- Progress and history ----------
function progress() {
  const rate = (list, key = 'success') => { const l = list.filter(a => a[key] !== null && a[key] !== undefined); return { n: l.length, ok: l.filter(a => a[key]).length }; };
  const row = (label, r, note) => `<tr><td>${label}<div class="muted">${note}</div></td><td style="width:34%">${r.n
    ? `${Math.round(100 * r.ok / r.n)}% <span class="muted">(${r.ok}/${r.n})</span><div class="bar"><b style="width:${100 * r.ok / r.n}%"></b></div>` : '<span class="muted">No data yet</span>'}</td></tr>`;
  const by = area => attempts.filter(a => a.area === area);
  const analysed = games.filter(g => g.moves);
  const moves = analysed.reduce((a, g) => a + g.moves, 0), errs = analysed.reduce((a, g) => a + g.total, 0);
  const ms = attempts.map(a => a.ms).sort((a, b) => a - b);
  app.innerHTML = `<h1>Progress</h1><div class="card"><table>
    ${row(two('Tactical recognition', 'Spotting tricks'), rate(by('tactics'), 'identified'), 'Named the pattern')}
    ${row(two('Tactical move selection', 'Making the trick work'), rate(by('tactics'), 'move'), 'Found the move')}
    ${row(two('Positional recognition', 'Reading the board'), rate(by('positional'), 'move'), 'Board features')}
    ${row(two('Calculation', 'Guessing their answer'), rate(attempts, 'calc'), 'Predicted the opponent\'s reply')}
    ${row(two('Candidate moves', 'Moves you thought about'), rate(attempts, 'candidates'), 'Solution was among your candidates')}
    ${row(two('Endgame understanding', 'Finishing the game'), rate(by('endgame'), 'move'), 'Found the move')}
    ${row(two('Pattern retention', 'Still remembering'), rate(attempts.filter(a => a.review)), 'Correct when a review came due')}
    ${row(two('Transfer', 'Using it on new puzzles'), rate(attempts.filter(a => a.transfer)), 'New positions, studied pattern')}
    <tr><td>Actual playing performance<div class="muted">From your analysed games</div></td><td>${moves ? `${(40 * errs / moves).toFixed(1)} serious mistakes per 40 moves <span class="muted">(${analysed.length} games)</span>` : '<span class="muted">No games analysed yet</span>'}</td></tr>
    </table><p class="muted">Median time per position: ${ms.length ? Math.round(ms[ms.length >> 1] / 1000) + ' s' : '—'}. These are separate measures. None of them is a rating.</p></div>
    <h2>Patterns</h2><div class="card"><table><tr><th>Pattern</th><th>Correct</th><th>Next review</th></tr>
    ${Object.values(states).map(s => `<tr><td>${byId[s.id] ? name(byId[s.id]) : ''}${mastered(s) ? ' ✓' : ''}</td><td>${s.ok}/${s.seen}${s.lapses ? ` · ${s.lapses} repeat misses` : ''}</td><td>${s.due <= Date.now() ? 'Due now' : esc(new Date(s.due).toLocaleDateString())}</td></tr>`).join('') || '<tr><td colspan="3">Nothing yet.</td></tr>'}</table></div>
    <h2>Past sessions</h2><div class="card" id="past"></div>
    <h2>Training history</h2><div class="card"><table>${attempts.slice(-50).reverse().map(a => `<tr><td>${esc(new Date(a.at).toLocaleString())}</td><td>${byId[a.family] ? name(byId[a.family]) : esc(a.family)}</td><td class="${a.success ? 'ok' : 'no'}">${a.success ? 'Correct' : 'Missed'}</td><td><button type="button" class="btn" data-replay="${esc(a.id)}">Replay</button></td></tr>`).join('') || '<tr><td>Nothing yet.</td></tr>'}</table></div>`;
  const past = app.querySelector('#past');
  for (const s of sessions.slice(-20).reverse()) past.append(h(`<div>${esc(sessionLabel(s))}</div>`), btn('Replay session', () => replaySession(s)));
  if (!sessions.length) past.textContent = 'No sessions yet.';
  app.querySelectorAll('[data-replay]').forEach(b => b.onclick = () => {
    const item = itemFor(attempts.find(a => String(a.id) === b.dataset.replay));
    if (!item) { b.textContent = 'Not available'; b.disabled = true; return; }
    session = null; exercise({ ...item, role: 'Practice', replay: true });
  });
}

// ---------- Games ----------
function gamesView() {
  app.innerHTML = `<h1>Your games</h1><div class="card"><p>${two('Paste a PGN, or tap out the moves of a game you played on a real board.', 'Played a real game? Press "Enter moves on a board", tap every move both players made, then press "Analyse game". The computer finds your biggest mistakes and turns them into puzzles.')}</p>
    <p><label>I played <select id="color"><option value="w">White</option><option value="b">Black</option></select></label></p>
    <textarea id="pgn" rows="6" placeholder="1. e4 e5 2. Nf3 …"></textarea><p id="status" class="muted"></p><div id="actions"></div></div>
    <div class="boardwrap" id="rec" hidden><div></div></div><div id="list"></div>`;
  const pgnBox = app.querySelector('#pgn'), status = app.querySelector('#status'), actions = app.querySelector('#actions');
  const wrap = app.querySelector('#rec');
  let rec = null;
  const board = Board(wrap.firstChild, { onMove: m => { rec.move(m); pgnBox.value = rec.pgn(); board.set(rec.fen(), { enabled: true }); } });
  actions.append(
    btn('Analyse game', async b => {
      const color = app.querySelector('#color').value;
      try {
        parseGame(pgnBox.value);
        b.disabled = true;
        const res = await analyseGame(pgnBox.value, color, engine.analyse, (i, n) => status.textContent = `Analysing your move ${i} of ${n}…`);
        const id = String(Date.now());
        await db.put('games', { id, at: Date.now(), pgn: pgnBox.value, color, white: res.headers.White, black: res.headers.Black, result: res.headers.Result, moves: res.moves, total: res.total, mistakes: res.mistakes });
        for (const m of res.mistakes.filter(m => m.clear))
          await db.put('personal', { id: `g${id}-${m.ply}`, personal: true, family: m.tags[0], fen: m.fen, solution: [m.best], played: m.played, note: describe(m.tags), depth: m.depth, due: 0, box: 0 });
        await reload(); if (status.isConnected) gamesView();
      } catch (e) { status.textContent = 'Could not analyse: ' + e.message; b.disabled = false; }
    }, 'primary'),
    btn('Enter moves on a board', () => {
      rec = new Chess();
      try { if (pgnBox.value.trim()) rec.loadPgn(pgnBox.value, { strict: false }); } catch { status.textContent = 'Those moves could not be read; starting fresh.'; rec = new Chess(); }
      wrap.hidden = false; board.set(rec.fen(), { enabled: true, flip: app.querySelector('#color').value === 'b' });
    }),
    btn('Undo move', () => { if (rec?.undo()) { pgnBox.value = rec.pgn(); board.set(rec.fen(), { enabled: true }); } }));
  const list = app.querySelector('#list');
  for (const g of games.slice().reverse()) {
    const card = h(`<div class="card"><b>${esc(new Date(g.at).toLocaleDateString())}</b> · you were ${g.color === 'w' ? 'White' : 'Black'} · ${g.total} serious mistake${g.total === 1 ? '' : 's'} in ${g.moves} moves
      ${g.mistakes.map(m => `<p>Move ${(m.ply >> 1) + 1}: you played <b>${mv(m.played)}</b>; better was <b>${mv(sanOf(m.fen, m.best))}</b>. ${esc(describe(m.tags))}${m.clear ? ' <span class="muted">Added to training.</span>' : ''}</p>`).join('')}
      <p class="muted">${esc(engine.ENGINE_NAME)}, depth 12. An engine judgment, not a certainty.</p></div>`);
    card.append(btn('Delete game', async () => {
      if (!confirm('Delete this game and its exercises?')) return;
      await db.del('games', g.id);
      for (const p of personal.filter(p => p.id.startsWith(`g${g.id}-`))) await db.del('personal', p.id);
      await reload(); gamesView();
    }));
    list.append(card);
  }
}

const views = { today, library, progress, games: gamesView, words: () => { app.innerHTML = wordsPage(); } };
setupPlain(document.getElementById('plain'));
linkTerms(app);
// Switching reloads the page so nothing still running can save into the other player's record.
const picker = document.getElementById('player');
picker.append(...PLAYERS.map(id => new Option(nameOf(id), id, false, id === current())));
picker.onchange = () => { choose(picker.value); location.reload(); };
document.getElementById('rename').onclick = () => {
  const name = prompt('Name for this player:', nameOf(current()));
  if (name?.trim()) { rename(current(), name); picker.selectedOptions[0].textContent = nameOf(current()); }
};
function setNav(v) { document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.view === v)); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { session = null; setNav(b.dataset.view); views[b.dataset.view](); });

(async () => {
  try {
    await loadPieces();
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear your progress
    const res = await fetch('data/puzzles.json', { cache: 'no-cache' });
    if (res.ok) data = await res.json();
    await reload();
    setNav('today'); today();
  } catch (e) {
    app.innerHTML = `<div class="card no">The app could not start: ${esc(e.message)}</div>`;
  }
})();
