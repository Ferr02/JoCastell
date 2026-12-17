import { h } from '../dom.js';
import { format } from '../clock.js';

// Un rellotge: nom del jugador i temps. player 1 = blau, 2 = roig.
export function clockView(player, label = '') {
  const who = h('span', { className: 'who' }, label);
  const time = h('span', { className: 'time' });
  const element = h('div', { className: `clock c${player}` }, who, time);
  return {
    element,
    name: text => { who.textContent = text; },
    // ms null: sense rellotge (la màquina)
    render(ms, active) {
      time.textContent = ms == null ? '∞' : format(ms);
      element.className = `clock c${player}` + (active ? ' running' : '') + (ms != null && ms < 10000 ? ' low' : '');
    },
  };
}
