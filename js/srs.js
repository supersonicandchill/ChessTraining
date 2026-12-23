// Spaced repetition and mastery, tracked per pattern family (not per puzzle).
export const INTERVALS = [0, 1, 3, 7, 14, 30, 60]; // days
export const DAY = 86400000;
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
export const newState = id => ({ id, box: 0, due: 0, seen: 0, ok: 0, streak: 0, days: [], okPuzzles: [], rating: 900, lapses: 0 });
export function review(state, { success, puzzleId }, now = Date.now()) {
  const s = { ...state, days: [...state.days], okPuzzles: [...state.okPuzzles] };
  s.seen++;
  const today = dayKey(now);
  if (success) {
    s.ok++; s.streak++;
    // Only a review that was actually due moves the box up, so cramming cannot fake retention.
    if (now >= s.due) { s.box = Math.min(s.box + 1, INTERVALS.length - 1); s.due = now + INTERVALS[s.box] * DAY - DAY / 4; }
    if (!s.days.includes(today)) s.days.push(today);
    if (!s.okPuzzles.includes(puzzleId)) s.okPuzzles.push(puzzleId);
    s.rating = Math.min(2200, s.rating + 40);
  } else {
    if (s.seen > 1) s.lapses++;
    s.streak = 0; s.box = 1; s.due = now + DAY - DAY / 4;
    s.rating = Math.max(600, s.rating - 60);
  }
  return s;
}
export const mastered = s => !!s && s.box >= 4 && s.okPuzzles.length >= 5 && s.days.length >= 3 && s.streak >= 3;
export function priority(pattern, s, boost = 0, now = Date.now()) {
  const st = s || newState(pattern.id);
  const weakness = (st.seen - st.ok + 1) / (st.seen + 2);   // smoothed miss rate
  let score = pattern.weight * (0.4 + weakness) * (1 + boost);
  if (!st.seen) score *= 0.9;
  else if (now < st.due) score *= 0.25;                      // not due yet
  if (mastered(st) && now < st.due) score *= 0.2;
  return score;
}
