// Rutes: #/login, #/ (inici) i #/partida/<id>
export function parseRoute(hash, loggedIn) {
  if (!loggedIn) return { view: 'login' };
  const match = /^#\/partida\/([0-9a-f-]+)$/i.exec(hash);
  return match ? { view: 'game', id: match[1] } : { view: 'home' };
}
