import { h } from '../dom.js';
import { createBoard, launch, winnerOf, turnOf } from '../rules.js';
import { chooseMove } from '../ai.js';
import { boardView } from './board.js';

const THINK = 600;   // pausa de la màquina, perquè es veja la jugada

// Partida contra la màquina: tot passa en el navegador, sense Supabase. No compta per al rànquing.
// Tu eres el blau (1) i comences; la màquina és el roig (2).
export function botView({ root, go }) {
  const message = h('p', { className: 'status' });
  const back = h('button', { className: 'ghost' }, '← Inici');
  back.onclick = () => go('#/');
  const again = h('button', { className: 'primary' }, 'Tornar a jugar');
  again.onclick = () => start();
  const board = boardView(entry => play(entry, 1));
  root.className = 'game';
  root.append(h('header', { className: 'bar' }, back, h('h2', { className: 'title' }, 'Tu contra la màquina · Eres blau (baix)')),
    message, board.element, h('div', {}, again));

  let state, timer;

  function render() {
    const myTurn = !state.winner && !state.draw && turnOf(state.seq) === 1;
    board.render({ board: state.board, player: 1, playing: myTurn, winner: state.winner });
    again.hidden = !state.winner && !state.draw;
    message.className = 'status' + (state.winner === 1 ? ' win' : state.winner === 2 ? ' lose' : ` turn${turnOf(state.seq)}`);
    message.textContent = state.winner === 1 ? 'Has guanyat! 🎉' : state.winner === 2 ? 'Ha guanyat la màquina.'
      : state.draw ? 'Empat.' : myTurn ? 'Et toca!' : 'La màquina està pensant...';
  }

  function play(entry, player) {
    const next = launch(state.board, entry, player);
    if (!next || state.winner || turnOf(state.seq) !== player) return;
    state = { board: next, seq: state.seq + 1, winner: winnerOf(next, player), draw: next.every(row => row.every(Boolean)) };
    render();
    // si no s'ha acabat, li toca a la màquina
    if (player === 1 && !state.winner && !state.draw) {
      timer = setTimeout(() => {
        if (!root.isConnected) return;   // ja hem eixit de la pantalla
        play(chooseMove(state.board, 2), 2);
      }, THINK);
    }
  }

  function start() {
    clearTimeout(timer);
    state = { board: createBoard(), seq: 0, winner: null, draw: false };
    render();
  }

  start();
}
