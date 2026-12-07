const U = { p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚' };

export function drawBoard(el, chess, { flip, last = [], sel }) {
  const b = chess.board();
  const targets = sel ? chess.moves({ square: sel, verbose: true }).map(m => m.to) : [];
  let h = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const rr = flip ? 7 - r : r, ff = flip ? 7 - f : f;
    const sq = 'abcdefgh'[ff] + (8 - rr), p = b[rr][ff];
    h += `<div class="sq ${(rr + ff) % 2 ? 'd' : 'l'} ${last.includes(sq) ? 'last' : ''} ${sel === sq ? 'sel' : ''} ${targets.includes(sq) ? 'tg' : ''}" data-s="${sq}">${p ? `<span class="${p.color}">${U[p.type]}</span>` : ''}</div>`;
  }
  el.innerHTML = h;
}

export function drawGraph(svg, ev, idx) {
  if (!ev) { svg.style.display = 'none'; return; }
  svg.style.display = 'block';
  const n = ev.length - 1 || 1;
  const pts = ev.map((v, i) => `${(i / n * 300).toFixed(1)},${(35 - Math.max(-600, Math.min(600, v)) / 600 * 33).toFixed(1)}`).join(' ');
  svg.innerHTML = `<line x1="0" x2="300" y1="35" y2="35" stroke="#555"/><polyline points="${pts}" fill="none" stroke="#81b64c" stroke-width="1.5"/><line x1="${idx / n * 300}" x2="${idx / n * 300}" y1="0" y2="70" stroke="#fff" opacity=".6"/>`;
}
