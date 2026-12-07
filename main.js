import * as DB from './db.js';
import { evaluate, setSkill } from './engine.js';
import { drawBoard, drawGraph } from './board.js';
import { parse, analyze } from './review.js';

const $ = s => document.querySelector(s);
const G = { game: new Chess(), mode: 'idle', color: 'w', flip: false, sel: null, busy: false, user: null, gameId: null, hist: [], fens: [], idx: 0, ana: null, pgn: '' };

/* ---------- Render ---------- */
function render() {
  const rev = G.mode === 'review';
  const hist = rev ? G.hist : G.game.history({ verbose: true });
  const lm = rev ? G.hist[G.idx - 1] : hist[hist.length - 1];
  drawBoard($('#board'), rev ? new Chess(G.fens[G.idx]) : G.game, { flip: G.flip, last: lm ? [lm.from, lm.to] : [], sel: G.sel });
  drawGraph($('#graph'), G.ana?.ev, G.idx);
  $('#moves').innerHTML = hist.map((m, i) => {
    const c = G.ana?.cls[i]?.c || '', mark = { blun: '??', mist: '?', inac: '?!' }[c] || '';
    return (i % 2 ? '' : `<span class="n">${i / 2 + 1}.</span>`) + `<span class="mv ${c} ${rev && G.idx === i + 1 ? 'on' : ''}" data-i="${i + 1}">${m.san}${mark}</span>`;
  }).join('');
  $('#moves .on')?.scrollIntoView({ block: 'nearest' });
}
function status() {
  const g = G.game;
  if (G.mode === 'review') {
    const k = G.ana?.cls[G.idx - 1];
    $('#status').innerHTML = `Revisão — lance ${G.idx}/${G.hist.length}` + (k ? ` · ${G.hist[G.idx - 1].san}: <b class="${k.c}">${k.t}</b>${k.best ? ` (melhor: ${k.best})` : ''}` : '') + (G.ana ? ` · aval. ${(G.ana.ev[G.idx] / 100).toFixed(2)}` : '');
  } else if (g.game_over()) $('#status').textContent = g.in_checkmate() ? `Xeque-mate! ${g.turn() === 'w' ? 'Pretas' : 'Brancas'} vencem.` : 'Empate.';
  else if (G.mode === 'done') $('#status').textContent = 'Partida encerrada.';
  else $('#status').textContent = g.turn() === G.color ? 'Sua vez.' : 'Stockfish pensando…';
}
const showAcc = () => $('#rev').innerHTML = G.ana ? `Precisão (aprox.): Brancas <b>${G.ana.accW}%</b> · Pretas <b>${G.ana.accB}%</b>` : '';

/* ---------- Jogo ---------- */
function result() {
  if (G.resigned) return G.color === 'w' ? '0-1' : '1-0';
  if (G.game.in_checkmate()) return G.game.turn() === 'w' ? '0-1' : '1-0';
  return G.game.game_over() ? '1/2-1/2' : '*';
}
async function finish() {
  G.mode = 'done'; status();
  if (!G.user || !G.game.pgn()) return;
  const you = G.color === 'w', me = G.user.email.split('@')[0];
  const { data, error } = await DB.saveGame({ white: you ? me : 'Stockfish', black: you ? 'Stockfish' : me, result: result(), pgn: G.game.pgn() });
  if (error) return $('#rev').textContent = 'Erro ao salvar: ' + error.message;
  G.gameId = data.id; G.pgn = data.pgn; $('#rev').textContent = 'Partida salva. Clique em Revisar.'; loadGames();
}
async function afterMove() {
  render(); status();
  if (G.game.game_over()) return finish();
  if (G.game.turn() !== G.color) {
    G.busy = true; status();
    const r = await evaluate(G.game.fen(), 'go movetime 700');
    if (r.best) G.game.move({ from: r.best.slice(0, 2), to: r.best.slice(2, 4), promotion: r.best[4] || 'q' });
    G.busy = false; render(); status();
    if (G.game.game_over()) finish();
  }
}
$('#new').onclick = () => {
  if (G.busy) return;
  Object.assign(G, { game: new Chess(), mode: 'play', sel: null, ana: null, resigned: false, gameId: null, idx: 0, color: $('#color').value });
  G.flip = G.color === 'b'; setSkill($('#lvl').value); showAcc(); render(); status();
  if (G.color === 'b') afterMove();
};
$('#resign').onclick = () => { if (G.mode === 'play' && !G.busy) { G.resigned = true; finish(); } };
$('#board').onclick = e => {
  const s = e.target.closest('.sq'); if (!s || G.mode !== 'play' || G.busy || G.game.turn() !== G.color) return;
  const sq = s.dataset.s;
  if (G.sel && G.game.move({ from: G.sel, to: sq, promotion: 'q' })) { G.sel = null; return afterMove(); }
  const p = G.game.get(sq); G.sel = p && p.color === G.color ? sq : null; render();
};

/* ---------- Revisão ---------- */
async function openReview(pgn, id, cached) {
  if (G.busy) return;
  Object.assign(G, { ...parse(pgn), mode: 'review', idx: 0, sel: null, pgn, gameId: id, ana: cached || null });
  G.flip = false; render(); status(); showAcc();
  if (cached) return;
  G.busy = true;
  G.ana = await analyze(G, (i, n) => $('#rev').textContent = `Analisando ${i}/${n}…`);
  G.busy = false; if (id) DB.saveAnalysis(id, G.ana);
  render(); status(); showAcc();
}
$('#review').onclick = () => {
  const pgn = G.mode === 'review' ? G.pgn : G.game.pgn();
  if (!pgn) return alert('Jogue alguns lances primeiro.');
  openReview(pgn, G.gameId, G.mode === 'review' ? G.ana : null);
};
const go = i => { if (G.mode !== 'review') return; G.idx = Math.max(0, Math.min(G.hist.length, i)); render(); status(); };
$('#first').onclick = () => go(0); $('#prev').onclick = () => go(G.idx - 1);
$('#next').onclick = () => go(G.idx + 1); $('#last').onclick = () => go(1e9);
$('#flip').onclick = () => { G.flip = !G.flip; render(); };
$('#moves').onclick = e => { const m = e.target.closest('.mv'); if (m) go(+m.dataset.i); };
addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(G.idx - 1); if (e.key === 'ArrowRight') go(G.idx + 1); });

/* ---------- Conta e histórico ---------- */
async function loadGames() {
  if (!G.user) { $('#games').innerHTML = '<small>Entre na sua conta para ver o histórico.</small>'; return; }
  const { data, error } = await DB.listGames();
  if (error) return $('#games').innerHTML = `<small>${error.message}</small>`;
  G.list = data;
  $('#games').innerHTML = data.length ? data.map((g, i) => `<div class="g"><span>${new Date(g.created_at).toLocaleDateString('pt-BR')} · ${g.white} x ${g.black} <small>${g.result}</small></span><span><button data-r="${i}">Revisar</button> <button data-d="${i}">✕</button></span></div>`).join('') : '<small>Nenhuma partida salva ainda.</small>';
}
$('#games').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.r) { const g = G.list[b.dataset.r]; openReview(g.pgn, g.id, g.analysis); }
  if (b.dataset.d && confirm('Excluir esta partida?')) { await DB.deleteGame(G.list[b.dataset.d].id); loadGames(); }
};
function setUser(u) {
  G.user = u;
  $('#authCard').style.display = u ? 'none' : '';
  $('#userbar').innerHTML = u ? `${u.email} <button id="logout">Sair</button>` : '';
  if (u) $('#logout').onclick = () => DB.signOut();
  loadGames();
}
const creds = () => [$('#email').value.trim(), $('#pass').value];
const msg = t => $('#authMsg').textContent = t;
$('#login').onclick = async () => { const { error } = await DB.signIn(...creds()); if (error) msg(error.message); };
$('#signup').onclick = async () => {
  const { data, error } = await DB.signUp(...creds());
  msg(error ? error.message : data.session ? 'Conta criada!' : 'Confirme o email que enviamos e depois entre.');
};
DB.onAuth(setUser);
DB.currentUser().then(setUser);
render();
