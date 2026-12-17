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
      const button = h('button', {}, mine ? 'Tornar-hi' : 'Jugar');
      button.onclick = async () => {
        try {
          if (!mine) await api.joinGame(game.id);
          go(`#/partida/${game.id}`);
        } catch (error) { fail(error); load().catch(fail); }
      };
      return h('li', {}, `${game.profiles.username} `, button);
    }));
    if (!waiting.length) games.append(h('li', {}, 'No hi ha ningú esperant.'));
    ranking.replaceChildren(...top.map(p => h('li', {}, `${p.username}: ${p.wins}`)));
  }

  const create = h('button', {}, 'Crear partida');
  create.onclick = async () => {
    try { go(`#/partida/${await api.createGame()}`); }
    catch (error) { fail(error); }
  };
  const out = h('button', {}, 'Eixir');
  out.onclick = () => { api.signOut(); go('#/login'); };

  root.append(h('h1', {}, 'Connexió'), create, out, message,
    h('h2', {}, 'Partides esperant'), games, h('h2', {}, 'Rànquing'), ranking);

  listen('lobby', () => load().catch(fail), () => load().catch(fail));
  load().catch(fail);
}
