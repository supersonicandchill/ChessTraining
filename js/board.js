// Tap-to-move SVG board. Piece drawings: cburnett set via python-chess (see README).
import { Chess } from '../vendor/chess.js?v=86a4fd44';
let PIECES;
export async function loadPieces() { PIECES ||= await (await fetch(new URL('../vendor/pieces.json', import.meta.url))).json(); }
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export function Board(el, { onMove, onSquare, onOther } = {}) {
  let chess = new Chess(), flip = false, sel = null, marks = {}, enabled = false, promo = null;
  const files = 'abcdefgh';
  function draw() {
    el.innerHTML = '';
    const grid = document.createElement('div'); grid.className = 'board';
    const targets = sel ? chess.moves({ square: sel, verbose: true }).map(m => m.to) : [];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const f = flip ? 7 - col : col, r = flip ? row : 7 - row, s = files[f] + (r + 1), pc = chess.get(s);
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.sq = s;
      b.className = 'sq ' + ((f + r) % 2 ? 'light' : 'dark') + (s === sel ? ' sel' : '') + (targets.includes(s) ? ' target' : '') + (marks[s] ? ' ' + marks[s] : '');
      b.setAttribute('aria-label', s + (pc ? ` ${pc.color === 'w' ? 'white' : 'black'} ${NAMES[pc.type]}` : ''));
      if (pc) b.innerHTML = `<svg viewBox="0 0 45 45" aria-hidden="true">${PIECES[pc.color === 'w' ? pc.type.toUpperCase() : pc.type]}</svg>`;
      if (col === 0) b.insertAdjacentHTML('beforeend', `<i class="rank">${r + 1}</i>`);
      if (row === 7) b.insertAdjacentHTML('beforeend', `<i class="file">${files[f]}</i>`);
      b.onclick = () => tap(s);
      grid.appendChild(b);
    }
    el.appendChild(grid);
    if (promo) {
      const box = document.createElement('div'); box.className = 'promo';
      box.append('Promote to: ');
      for (const t of ['q', 'r', 'b', 'n']) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = NAMES[t];
        b.onclick = () => { const p = promo; promo = null; sel = null; draw(); onMove?.({ ...p, promotion: t }); };
        box.appendChild(b);
      }
      el.appendChild(box);
    }
  }
  function tap(s) {
    if (onSquare?.(s) === true) return;
    if (!enabled) return;
    const pc = chess.get(s);
    if (sel) {
      const m = chess.moves({ square: sel, verbose: true }).filter(x => x.to === s);
      if (m.length) {
        if (m[0].promotion) { promo = { from: sel, to: s }; return draw(); }
        const move = { from: sel, to: s }; sel = null; draw(); return onMove?.(move);
      }
    }
    if (pc && pc.color !== chess.turn()) onOther?.();
    sel = pc && pc.color === chess.turn() && sel !== s ? s : null;
    promo = null; draw();
  }
  return {
    set(fen, opts = {}) {
      chess = new Chess(fen); sel = null; promo = null; marks = opts.marks || {};
      if (opts.flip !== undefined) flip = opts.flip;
      enabled = !!opts.enabled; draw();
    },
    mark(m) { marks = m; draw(); },
    flip() { flip = !flip; draw(); },
    fen: () => chess.fen(),
  };
}
