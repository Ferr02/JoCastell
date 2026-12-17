import { h } from '../dom.js';
import { createBoard, launch, winnerOf, turnOf } from '../rules.js';
import { chooseMove } from '../ai.js';
import { START, afterMove, remaining } from '../clock.js';
import { boardView } from './board.js';
import { clockView } from './clocks.js';

const THINK = 600;   // pausa de la màquina, perquè es veja la jugada

// Partida contra la màquina: tot passa en el navegador, sense Supabase. No compta per al rànquing.
// Tu eres el blau (1) i comences; la màquina és el roig (2). Només corre el teu rellotge.
export function botView({ root, go }) {
  const message = h('p', { className: 'status' });
  const back = h('button', { className: 'ghost' }, '← Inici');
  back.onclick = () => go('#/');
  const again = h('button', { className: 'primary' }, 'Tornar a jugar');
  again.onclick = () => start();
  const mine = clockView(1, 'Tu');
  const bot = clockView(2, 'Màquina');
  const board = boardView(entry => play(entry, 1));
  root.className = 'game';
  root.append(h('header', { className: 'bar' }, back, h('h2', { className: 'title' }, 'Tu contra la màquina · Eres blau (baix)')),
    message, h('div', { className: 'clocks' }, mine.element, bot.element), board.element, h('div', {}, again));

  // clock: el teu temps en començar el torn; since: quan ha començat el teu torn
  let state, timer, since = 0;
  const over = () => state.winner || state.draw;
  const myTurn = () => !over() && turnOf(state.seq) === 1;

  function render() {
    board.render({ board: state.board, player: 1, playing: myTurn(), winner: state.timeout ? null : state.winner });
    again.hidden = !over();
    message.className = 'status' + (state.winner === 1 ? ' win' : state.winner === 2 ? ' lose' : ` turn${turnOf(state.seq)}`);
    message.textContent = state.timeout ? 'Has perdut per temps ⏱'
      : state.winner === 1 ? 'Has guanyat! 🎉' : state.winner === 2 ? 'Ha guanyat la màquina.'
        : state.draw ? 'Empat.' : myTurn() ? 'Et toca!' : 'La màquina està pensant...';
    tick();
  }

  function tick() {
    const ms = myTurn() ? remaining(state.clock, since, performance.now()) : state.clock;
    mine.render(ms, myTurn());
    bot.render(null, !over() && !myTurn());
    if (myTurn() && ms === 0) {           // se t'ha acabat el temps
      state = { ...state, clock: 0, winner: 2, timeout: true };
      render();
    }
  }
  const ticker = setInterval(() => (root.isConnected ? tick() : clearInterval(ticker)), 100);

  function play(entry, player) {
    const next = launch(state.board, entry, player);
    if (!next || over() || turnOf(state.seq) !== player) return;
    if (player === 1 && remaining(state.clock, since, performance.now()) === 0) return tick();   // massa tard
    // la teua jugada: +1 s (la màquina no té rellotge, així que no hi ha res a restar-li)
    const clock = player === 1 ? afterMove(state.clock, 0, performance.now() - since).mine : state.clock;
    state = { ...state, board: next, seq: state.seq + 1, clock,
      winner: winnerOf(next, player), draw: next.every(row => row.every(Boolean)) };
    if (player === 2) since = performance.now();   // torna a començar el teu torn
    render();
    // si no s'ha acabat, li toca a la màquina
    if (player === 1 && !over()) {
      timer = setTimeout(() => {
        if (!root.isConnected) return;   // ja hem eixit de la pantalla
        play(chooseMove(state.board, 2), 2);
      }, THINK);
    }
  }

  function start() {
    clearTimeout(timer);
    state = { board: createBoard(), seq: 0, winner: null, draw: false, clock: START, timeout: false };
    since = performance.now();
    render();
  }

  start();
}
