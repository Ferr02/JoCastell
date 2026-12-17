import { h } from '../dom.js';
import { turnOf } from '../rules.js';
import { fromServer, applyMove } from '../sync.js';
import { boardView } from './board.js';

export function gameView({ root, api, go, listen, id }) {
  const me = api.session().user.id;
  const title = h('h2', { className: 'title' });
  const message = h('p', { className: 'status' });
  const back = h('button', { className: 'ghost' }, '← Inici');
  back.onclick = () => go('#/');
  root.className = 'game';
  const board = boardView(entry => move(entry));
  root.append(h('header', { className: 'bar' }, back, title), message, board.element);

  // sending: ja hem enviat una jugada i esperem la resposta (evita el doble clic)
  let state, player = 0, sending = false, player1 = null;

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
      message.textContent = !state.winner ? 'Empat.' : state.winner === me ? 'Has guanyat! 🎉' : 'Has perdut.';
    }
  }

  async function load() {
    const [game, rows] = await Promise.all([api.game(id), api.cells(id)]);
    if (!game) throw new Error('Esta partida no existix.');
    player1 = game.player1;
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
