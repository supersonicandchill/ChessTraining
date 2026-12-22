// Three players on one device, each with a separate database. Player 1 keeps the original name.
export const PLAYERS = ['1', '2', '3'];
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
export const current = () => { const p = read('player', '1'); return PLAYERS.includes(p) ? p : '1'; };
export const nameOf = id => read('player-name-' + id, 'Player ' + id);
export const dbName = id => id === '1' ? 'chess-training' : 'chess-training-' + id;
export function choose(id) { try { localStorage.setItem('player', id); } catch {} }
export function rename(id, name) { try { localStorage.setItem('player-name-' + id, name.trim().slice(0, 20)); } catch {} }
