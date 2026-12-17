import { h } from '../dom.js';
import { turnOf } from '../rules.js';
import { fromServer, applyMove } from '../sync.js';
import { remaining } from '../clock.js';
import { boardView } from './board.js';
import { clockView } from './clocks.js';

export function gameView({ root, api, go, listen, id }) {
  const me = api.session().user.id;
  const title = h('h2', { className: 'title' });
  const message = h('p', { className: 'status' });
  const back = h('button', { className: 'ghost' }, '← Inici');
  back.onclick = () => go('#/');
  const clocks = [null, clockView(1), clockView(2)];
  const board = boardView(entry => move(entry));
  root.className = 'game';
  root.append(h('header', { className: 'bar' }, back, title), message,
    h('div', { className: 'clocks' }, clocks[1].element, clocks[2].element), board.element);

  // sending: ja hem enviat una jugada i esperem la resposta (evita el doble clic)
  // since: moment (rellotge local) en què ha començat el torn actual
  let state, player = 0, sending = false, player1 = null, since = 0, claiming = false;

  function setState(next) {
    state = next;
    since = performance.now() - state.elapsed;
  }

  function render() {
    const myTurn = state.status === 'playing' && player && turnOf(state.seq) === player;
    const playing = myTurn && !sending;
    const winner = state.winner && (state.winner === player1 ? 1 : 2);
    board.render({ board: state.board, player, playing, winner });
    message.className = 'status' + (state.status === 'playing' ? ` turn${turnOf(state.seq)}` : '')
      + (state.status === 'finished' ? (state.winner === me ? ' win' : ' lose') : '');
    if (state.status === 'playing' && player) message.textContent = myTurn ? 'Et toca!' : 'Torn del contrincant...';
    else if (state.status === 'playing') message.textContent = `Torn del ${turnOf(state.seq) === 1 ? 'blau' : 'roig'}.`;
    else if (state.status === 'waiting') message.textContent = 'Esperant contrincant...';
    else if (state.status === 'finished') {
      const won = state.winner === me;
      message.textContent = !state.winner ? 'Empat.'
        : state.timeout ? (won ? 'Has guanyat per temps! ⏱' : 'Has perdut per temps ⏱')
          : won ? 'Has guanyat! 🎉' : 'Has perdut.';
    }
    tick();
  }

  // cada dècima: actualitza els rellotges i, si a qui li toca se li acaba el temps, ho diu al servidor
  function tick() {
    if (!state || state.clock1 == null) return;   // base de dades sense rellotge
    const running = state.status === 'playing';
    const turn = turnOf(state.seq);
    for (const p of [1, 2]) {
      const active = running && p === turn;
      const ms = active ? remaining(state[`clock${p}`], since, performance.now()) : state[`clock${p}`];
      clocks[p].render(ms, active);
      if (active && ms === 0 && !claiming) claim();
    }
  }
  const timer = setInterval(() => (root.isConnected ? tick() : clearInterval(timer)), 100);

  // el servidor comprova si de veritat s'ha acabat; si encara no (rellotges desajustats), es torna a provar
  function claim() {
    claiming = true;
    api.claimTimeout(id).then(receive).catch(() => {})
      .finally(() => setTimeout(() => { claiming = false; }, 1000));
  }

  async function load() {
    const [game, rows, elapsed] = await Promise.all([api.game(id), api.cells(id), api.elapsed(id).catch(() => 0)]);
    if (!game) throw new Error('Esta partida no existix.');
    player1 = game.player1;
    player = game.player1 === me ? 1 : game.player2 === me ? 2 : 0;
    const color = player === 1 ? 'blau (baix)' : player === 2 ? 'roig (dalt)' : 'espectador';
    title.textContent = `${game.p1.username} contra ${game.p2?.username ?? '?'} · Eres ${color}`;
    clocks[1].name(game.p1.username);
    clocks[2].name(game.p2?.username ?? '?');
    const loaded = fromServer(game, rows, elapsed);
    if (!state || loaded.seq >= state.seq) setState(loaded);
    render();
  }
  const reload = () => load().catch(error => { message.textContent = error.message; });

  function receive(data) {
    if (!state) return;
    const next = applyMove(state, data);
    if (!next) return reload();
    if (next !== state) setState(next);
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
