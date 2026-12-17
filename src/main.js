import './style.css';
import { createApi } from './api.js';
import { subscribe } from './realtime.js';
import { parseRoute } from './router.js';
import { loginView } from './views/login.js';
import { homeView } from './views/home.js';
import { gameView } from './views/game.js';
import { botView } from './views/bot.js';

const config = { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_KEY };
const api = createApi({
  ...config,
  fetch: window.fetch.bind(window),
  storage: window.sessionStorage,      // una sessió per pestanya: pots provar dos jugadors
});
const views = { login: loginView, home: homeView, game: gameView, bot: botView };
let unsubscribe = null;

const listen = (topic, onEvent, onReady) => {
  unsubscribe = subscribe({ ...config, topic, onEvent, onReady, WebSocket: window.WebSocket });
};
const go = hash => {
  if (location.hash === hash) render();
  else location.hash = hash;
};

function render() {
  unsubscribe?.();
  unsubscribe = null;
  const { view, id } = parseRoute(location.hash, !!api.session());
  const root = document.createElement('main');   // cada pantalla en un contenidor nou
  document.getElementById('app').replaceChildren(root);
  views[view]({ root, api, go, listen, id });
}

window.addEventListener('hashchange', render);
render();
