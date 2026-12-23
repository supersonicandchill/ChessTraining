// The Plain words switch, tap-a-word definitions, and the Words page.
import { GLOSSARY, moveWords } from './plain.js?v=86a4fd44';
import { current } from './players.js?v=86a4fd44';

const key = () => `chess-plain-${current()}`;
const get = () => { try { return localStorage.getItem(key()) !== 'off'; } catch { return true; } };
const apply = on => document.body.classList.toggle('plain', on);
export function setupPlain(box) {
  box.checked = get(); apply(box.checked);
  box.onchange = () => { apply(box.checked); try { localStorage.setItem(key(), box.checked ? 'on' : 'off'); } catch {} };
}

// grown-up wording and plain wording side by side (both arguments are trusted HTML)
export const two = (grown, plain) => `<span class="g">${grown}</span><span class="p">${plain}</span>`;

const re = new RegExp(`\\b(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).join('|')})(s|es|d)?\\b`, 'gi');
const SKIP = 'button,select,textarea,a,h1,h2,.board,.promo,.term,.turn,.side,.nodefs';
export function linkTerms(root) {
  let tip;
  const close = () => { tip?.remove(); tip = null; };
  const scan = () => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()) if (!walker.currentNode.parentElement.closest(SKIP)) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.textContent; re.lastIndex = 0;
      if (!re.test(text)) continue;
      re.lastIndex = 0; // test() moves the marker; matchAll must start at the beginning
      const frag = document.createDocumentFragment(); let at = 0;
      for (const m of text.matchAll(re)) {
        const word = GLOSSARY[m[1]] ? m[1] : m[1].toLowerCase();
        if (!GLOSSARY[word]) continue;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'term'; b.textContent = m[0];
        b.onclick = () => {
          close();
          tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'status');
          const name = document.createElement('b'); name.textContent = word;
          const x = document.createElement('button'); x.type = 'button'; x.className = 'btn'; x.textContent = 'Got it'; x.onclick = close;
          const p = document.createElement('p'); p.textContent = GLOSSARY[word];
          tip.append(name, p, x); document.body.append(tip);
        };
        frag.append(text.slice(at, m.index), b); at = m.index + m[0].length;
      }
      frag.append(text.slice(at)); node.replaceWith(frag);
    }
  };
  const watcher = new MutationObserver(() => { watcher.disconnect(); scan(); watch(); });
  const watch = () => watcher.observe(root, { childList: true, subtree: true, characterData: true });
  scan(); watch();
  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', close));
}

export function wordsPage() {
  const rows = list => list.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('');
  return `<h1>Words and basics</h1><div class="nodefs">
  <h2>How the pieces move</h2><div class="card"><table>${rows([
    ['Pawn', 'Forward one square (two on its first move). Captures one square diagonally forward.'],
    ['Knight', 'An L shape: two squares one way, then one sideways. It can jump over pieces.'],
    ['Bishop', 'Slanted, as far as the path is clear. It stays on one colour.'],
    ['Rook', 'Straight up, down or sideways, as far as the path is clear.'],
    ['Queen', 'Like a rook and a bishop together.'],
    ['King', 'One square in any direction. It can never move into check.']])}</table></div>
  <h2>Reading chess shorthand</h2><div class="card"><p>Each square has a name: the lane letter, then the row number, like e4. K is king, Q queen, R rook, B bishop, N knight. No capital letter means a pawn.</p>
  <table>${rows(['e4', 'Nf3', 'Bxc6', 'exd5', 'Qh5+', 'Qxf7#', 'O-O', 'e8=Q'].map(s => [s, moveWords(s)]))}</table></div>
  <h2>Word list</h2><div class="card"><table>${rows(Object.entries(GLOSSARY).filter(([k]) => !['centre', 'tempos'].includes(k)).sort((a, b) => a[0].localeCompare(b[0])))}</table></div></div>`;
}
