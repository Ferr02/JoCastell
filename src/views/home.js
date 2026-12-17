import { h } from '../dom.js';

export function homeView({ root, api, go, listen }) {
  const me = api.session().user.id;
  const games = h('ul');
  const ranking = h('ol');
  const message = h('p');
  const fail = error => { message.textContent = error.message; };

  async function load() {
    const [waiting, top] = await Promise.all([api.waitingGames(), api.ranking()]);
    games.replaceChildren(...waiting.map(game => {
      const mine = game.player1 === me;
      const button = h('button', { className: mine ? 'ghost' : 'primary' }, mine ? 'Tornar-hi' : 'Jugar');
      button.onclick = async () => {
        try {
          if (!mine) await api.joinGame(game.id);
          go(`#/partida/${game.id}`);
        } catch (error) { fail(error); load().catch(fail); }
      };
      return h('li', {}, h('span', {}, game.profiles.username), button);
    }));
    if (!waiting.length) games.append(h('li', { className: 'empty' }, 'No hi ha ningú esperant.'));
    ranking.replaceChildren(...top.map(p => h('li', {}, h('span', {}, p.username), h('b', {}, p.wins))));
  }

  const create = h('button', { className: 'primary' }, '+ Crear partida');
  create.onclick = async () => {
    try { go(`#/partida/${await api.createGame()}`); }
    catch (error) { fail(error); }
  };
  const bot = h('button', {}, '🤖 Contra la màquina');
  bot.onclick = () => go('#/maquina');
  const out = h('button', { className: 'ghost' }, 'Eixir');
  out.onclick = () => { api.signOut(); go('#/login'); };

  root.append(
    h('header', { className: 'bar' }, h('h1', { className: 'logo' }, 'Connexió'), out),
    create, bot, message,
    h('div', { className: 'columns' },
      h('section', { className: 'card' }, h('h2', {}, 'Partides esperant'), games),
      h('section', { className: 'card' }, h('h2', {}, 'Rànquing'), ranking)));

  listen('lobby', () => load().catch(fail), () => load().catch(fail));
  load().catch(fail);
}
