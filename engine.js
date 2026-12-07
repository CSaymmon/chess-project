// Wrapper do Stockfish (Web Worker criado via Blob, pois o script vem de CDN)
const SF = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';
const worker = new Worker(URL.createObjectURL(new Blob([`importScripts('${SF}')`], { type: 'text/javascript' })));
let handler = null;
worker.onmessage = e => handler && handler(String(e.data));
worker.postMessage('uci');

export const setSkill = n => worker.postMessage('setoption name Skill Level value ' + n);

// Retorna { cp, best } com cp do ponto de vista de quem joga (limitado a ±1000)
export function evaluate(fen, go) {
  return new Promise(res => {
    const c = new Chess(fen);
    if (c.game_over()) return res({ cp: c.in_checkmate() ? -1000 : 0, best: null });
    let cp = 0;
    handler = l => {
      if (l.startsWith('info') && l.includes(' score ')) {
        const m = l.match(/score (cp|mate) (-?\d+)/);
        if (m) cp = m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 1000 : -1000);
      } else if (l.startsWith('bestmove')) {
        handler = null;
        res({ cp: Math.max(-1000, Math.min(1000, cp)), best: l.split(' ')[1] });
      }
    };
    worker.postMessage('position fen ' + fen);
    worker.postMessage(go);
  });
}
