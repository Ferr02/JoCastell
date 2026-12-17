import { h } from '../dom.js';
import { SIZE, launch, turnOf } from '../rules.js';
import { fromServer, applyMove } from '../sync.js';

export function gameView({ root, api, go, listen, id }) {
  const me = api.session().user.id;
  const title = h('h2', { className: 'title' });
  const message = h('p', { className: 'status' });
  const grid = h('div', { className: 'board' });
  const back = h('button', { className: 'ghost' }, '← Inici');
  back.onclick = () => go('#/');
  root.className = 'game';
  root.append(h('header', { className: 'bar' }, back, title), message, h('div', { className: 'frame' }, grid));

  // sending: ja hem enviat una jugada i esperem la resposta (evita el doble clic)
  let state, player = 0, sending = false;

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
    arrow.onclick = () => move(entry);
    arrows.push({ arrow, entry });
    grid.append(arrow);
  }

  function render() {
    for (const { cell, r, c } of cells) {
      const owner = state.board[r][c];
      cell.className = 'cell' + (r === SIZE - 1 ? ' home1' : '') + (r === 0 ? ' home2' : '');
      // només es redibuixen les caselles que canvien, perquè l'animació d'entrada no es repetisca
      if (cell.dataset.owner === String(owner)) continue;
      cell.dataset.owner = owner;
      cell.replaceChildren(...(owner ? [h('div', { className: `troop p${owner}` })] : []));
    }
    const myTurn = state.status === 'playing' && player && turnOf(state.seq) === player;
    const playing = myTurn && !sending;
    grid.className = `board me${player}` + (playing ? ' active' : '');
    message.className = 'status' + (state.status === 'playing' ? ` turn${turnOf(state.seq)}` : '')
      + (state.status === 'finished' ? (state.winner === me ? ' win' : ' lose') : '');
    for (const { arrow, entry } of arrows) arrow.disabled = !playing || !launch(state.board, entry, player);
    if (state.status === 'playing' && player) message.textContent = myTurn ? 'Et toca!' : 'Torn del contrincant...';
    else if (state.status === 'playing') message.textContent = `Torn del ${turnOf(state.seq) === 1 ? 'blau' : 'roig'}.`;
    else if (state.status === 'waiting') message.textContent = 'Esperant contrincant...';
    else if (state.status === 'finished') {
      message.textContent = !state.winner ? 'Empat.' : state.winner === me ? 'Has guanyat! 🎉' : 'Has perdut.';
    }
  }

  async function load() {
    const [game, rows] = await Promise.all([api.game(id), api.cells(id)]);
    if (!game) throw new Error('Esta partida no existix.');
    player = game.player1 === me ? 1 : game.player2 === me ? 2 : 0;
    const color = player === 1 ? 'blau (baix)' : player === 2 ? 'roig (dalt)' : 'espectador';
    title.textContent = `${game.p1.username} contra ${game.p2?.username ?? '?'} · Eres ${color}`;
    const loaded = fromServer(game, rows);
    if (!state || loaded.seq >= state.seq) state = loaded;
    render();
  }
  const reload = () => load().catch(error => { message.textContent = error.message; });

  function receive(data) {
    if (!state) return;
    const next = applyMove(state, data);
    if (!next) return reload();
    state = next;
    render();
  }

  async function move(entry) {
    if (sending) return;
    sending = true;
    render();
    try {
      const data = await api.makeMove(id, entry);
      sending = false;
      receive(data);
    } catch (error) {
      sending = false;
      render();
      message.textContent = error.message;
    }
  }

  listen(`game:${id}`, (event, data) => (event === 'move' ? receive(data) : reload()), reload);
  reload();
}
