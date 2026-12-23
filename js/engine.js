// Stockfish 19 (lite, single thread) running in a Web Worker.
export const ENGINE_NAME = 'Stockfish 19 lite (single-threaded)';
let worker, ready, queue = Promise.resolve();
const listeners = new Set();
function start() {
  return ready ||= new Promise((res, rej) => {
    worker = new Worker(new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url));
    const timer = setTimeout(() => { ready = null; worker.terminate(); rej(new Error('Engine did not start')); }, 30000);
    worker.onerror = e => { ready = null; clearTimeout(timer); rej(new Error('Engine failed: ' + e.message)); };
    worker.onmessage = e => listeners.forEach(f => f(String(e.data)));
    const ok = line => { if (line === 'readyok') { listeners.delete(ok); clearTimeout(timer); res(); } };
    listeners.add(ok);
    worker.postMessage('uci'); worker.postMessage('setoption name MultiPV value 2'); worker.postMessage('isready');
  });
}
// Scores are centipawns from the side to move; mate is mapped to +/-10000.
export function analyse(fen, depth = 12) {
  const job = queue.then(async () => {
    await start();
    return new Promise((res, rej) => {
      const lines = {};
      const timer = setTimeout(() => worker.postMessage('stop'), 20000);
      const on = line => {
        let m = line.match(/^info .*?depth (\d+).*?multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)$/);
        if (m && !/bound/.test(line)) lines[m[2]] = { depth: +m[1], score: m[3] === 'cp' ? +m[4] : Math.sign(+m[4] || -1) * (10000 - Math.abs(+m[4])), mate: m[3] === 'mate' ? +m[4] : null, pv: m[5].split(' ') };
        if (line.startsWith('bestmove')) {
          clearTimeout(timer); listeners.delete(on);
          res({ best: line.split(' ')[1], lines: [lines[1], lines[2]].filter(Boolean), depth: lines[1]?.depth || 0 });
        }
      };
      listeners.add(on);
      worker.postMessage('position fen ' + fen);
      worker.postMessage('go depth ' + depth);
    });
  });
  queue = job.catch(() => {});
  return job;
}
