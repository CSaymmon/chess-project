import { evaluate, setSkill } from './engine.js';

export function parse(pgn) {
  const c = new Chess();
  c.load_pgn(pgn);
  const hist = c.history({ verbose: true });
  const t = new Chess(), fens = [t.fen()];
  hist.forEach(m => { t.move(m); fens.push(t.fen()); });
  return { hist, fens };
}

const LEVELS = [[10, 'exc', 'Excelente'], [30, 'good', 'Bom'], [80, 'inac', 'Imprecisão'], [200, 'mist', 'Erro'], [1e9, 'blun', 'Erro grave']];
const acc = a => a.length ? Math.round(100 * Math.exp(-(a.reduce((x, y) => x + y, 0) / a.length) / 150)) : 0;

export async function analyze({ hist, fens }, onProgress, depth = 12) {
  setSkill(20);
  const ev = [], best = [];
  for (let i = 0; i < fens.length; i++) {
    onProgress(i + 1, fens.length);
    const r = await evaluate(fens[i], 'go depth ' + depth);
    ev.push(r.cp * (fens[i].split(' ')[1] === 'w' ? 1 : -1)); // sempre do ponto de vista das brancas
    best.push(r.best);
  }
  const loss = { w: [], b: [] };
  const cls = hist.map((m, i) => {
    const l = Math.max(0, m.color === 'w' ? ev[i] - ev[i + 1] : ev[i + 1] - ev[i]);
    loss[m.color].push(l);
    const [, c, t] = LEVELS.find(x => l < x[0] || x[0] === 1e9);
    let b = null;
    if (best[i] && l >= 30) {
      const mm = new Chess(fens[i]).move({ from: best[i].slice(0, 2), to: best[i].slice(2, 4), promotion: best[i][4] || 'q' });
      b = mm && mm.san;
    }
    return { c, t, best: b, l };
  });
  return { ev, cls, accW: acc(loss.w), accB: acc(loss.b) };
}
