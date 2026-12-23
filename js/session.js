// Builds the day's session: one focus pattern, due reviews, a board-reading drill, a deeper calculation.
import { PATTERNS, byId } from './patterns.js?v=86a4fd44';
import { features } from './features.js?v=86a4fd44';
import { priority, newState } from './srs.js?v=86a4fd44';

export const available = (pat, data) =>
  pat.area === 'positional' ? data.puzzles.length > 0 : data.puzzles.some(z => z.family === pat.id);

export function ranked(data, states, boosts, now = Date.now()) {
  return PATTERNS.filter(p => available(p, data))
    .map(p => ({ p, score: priority(p, states[p.id], boosts[p.id] || 0, now) }))
    .sort((a, b) => b.score - a.score);
}

// Nearest-difficulty puzzle this player has never seen; falls back to the least recently seen.
export function pick(data, family, rating, seen, used) {
  const pool = data.puzzles.filter(z => z.family === family && !used.has(z.id));
  const fresh = pool.filter(z => !seen.has(z.id));
  const list = (fresh.length ? fresh : pool).slice()
    .sort((a, b) => fresh.length ? Math.abs(a.rating - rating) - Math.abs(b.rating - rating) : seen.get(a.id) - seen.get(b.id));
  if (!list.length) return null;
  const z = list[Math.floor(Math.random() * Math.min(5, fresh.length ? list.length : 1))];
  used.add(z.id);
  return { ...z, repeat: !fresh.length };
}

export function pickPositional(data, feature, seen, used) {
  const start = Math.floor(Math.random() * data.puzzles.length);
  for (let i = 0; i < data.puzzles.length; i++) {
    const z = data.puzzles[(start + i) % data.puzzles.length], id = `${feature}:${z.id}`;
    if (seen.has(id) || used.has(id)) continue;
    const answers = features(z.fen)[feature];
    const enough = feature === 'openFile' ? answers.length > 0 && answers.length <= 16 : answers.length > 0 && answers.length <= 4;
    if (!enough) continue;
    used.add(id);
    return { id, family: feature, fen: z.fen, answers, positional: true, source: z.source, rating: z.rating };
  }
  return null;
}

export function buildSession(data, states, boosts, seen, personal = [], now = Date.now()) {
  const order = ranked(data, states, boosts, now), used = new Set(), items = [];
  const tactical = order.filter(o => o.p.area !== 'positional');
  const focus = tactical[0]?.p;
  const add = (family, role, extra = 0) => {
    const rating = (states[family] || newState(family)).rating + extra;
    const z = byId[family].area === 'positional' ? pickPositional(data, family, seen, used) : pick(data, family, rating, seen, used);
    if (z) items.push({ ...z, role });
    return !!z;
  };
  personal.filter(g => (g.due || 0) <= now).slice(0, 2).forEach(g => items.push({ ...g, role: 'From your game' }));
  order.filter(o => states[o.p.id]?.seen && states[o.p.id].due <= now && o.p.id !== focus?.id)
    .slice(0, 4).forEach(o => add(o.p.id, 'Review'));
  if (focus) for (let i = 0; i < 3; i++) add(focus.id, 'Focus');
  for (const o of tactical.slice(1)) { if (items.length >= 8) break; add(o.p.id, 'Recognition'); }
  const pos = order.find(o => o.p.area === 'positional');
  if (pos) add(pos.p.id, 'Board reading');
  const deep = tactical.find(o => ['long','quietMove','defensiveMove'].includes(o.p.id)) || tactical[0];
  if (deep) add(deep.p.id, 'Deep calculation', 150);
  return { focus, items };
}
