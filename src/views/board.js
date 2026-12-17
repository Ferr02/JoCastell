import { h } from '../dom.js';
import { SIZE, launch, winningPath } from '../rules.js';

// Tauler compartit per la partida en línia i la de contra la màquina.
// onMove(entry) es crida quan es clica una fletxa.
export function boardView(onMove) {
  const grid = h('div', { className: 'board' });

  // graella d'11x11: el tauler i una vora de fletxes, numerades com en rules.js
  const cells = [], arrows = [];
  for (let y = 0; y < SIZE + 2; y++) for (let x = 0; x < SIZE + 2; x++) {
    const edgeY = y === 0 || y === SIZE + 1, edgeX = x === 0 || x === SIZE + 1;
    if (edgeY === edgeX) {
      const cell = h('div', { className: edgeY ? '' : 'cell' });
      if (!edgeY) cells.push({ cell, r: y - 1, c: x - 1 });
      grid.append(cell);
      continue;
    }
    const entry = edgeY ? (y === 0 ? 0 : SIZE) + x - 1 : (x === 0 ? 2 : 3) * SIZE + y - 1;
    const arrow = h('button', { className: 'arrow', disabled: true }, edgeY ? (y === 0 ? '▼' : '▲') : (x === 0 ? '▶' : '◀'));
    arrow.onclick = () => onMove(entry);
    arrows.push({ arrow, entry });
    grid.append(arrow);
  }

  // board: el tauler; player: el meu color (0 = espectador); playing: puc moure ara;
  // winner: 1 o 2 en acabar, per a marcar el camí guanyador
  function render({ board, player, playing, winner }) {
    // el camí del guanyador, en ordre de baix a dalt per a l'animació
    const path = (winner && winningPath(board, winner)) || [];
    for (const { cell, r, c } of cells) {
      const owner = board[r][c];
      const step = path.indexOf(r * SIZE + c);
      cell.className = 'cell' + (r === SIZE - 1 ? ' home1' : '') + (r === 0 ? ' home2' : '') + (step >= 0 ? ' path' : '');
      cell.style.setProperty('--step', step);
      // només es redibuixen les caselles que canvien, perquè l'animació d'entrada no es repetisca
      if (cell.dataset.owner === String(owner)) continue;
      cell.dataset.owner = owner;
      cell.replaceChildren(...(owner ? [h('div', { className: `troop p${owner}` })] : []));
    }
    grid.className = `board me${player}` + (playing ? ' active' : '') + (path.length ? ' finished' : '');
    for (const { arrow, entry } of arrows) arrow.disabled = !playing || !launch(board, entry, player);
  }

  return { element: h('div', { className: 'frame' }, grid), render };
}
