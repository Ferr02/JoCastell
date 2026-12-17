// Comunicació amb Supabase només amb fetch. fetch i storage es passen des de fora per a poder testar.
export function createApi({ url, key, fetch, storage }) {
  const session = () => JSON.parse(storage.getItem('session') ?? 'null');
  const save = data => storage.setItem('session', JSON.stringify(data));

  async function request(path, { method = 'GET', body } = {}, retry = true) {
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    const token = session()?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(url + path, { method, headers, body: body && JSON.stringify(body) });
    // la sessió caduca al cap d'una hora: es renova i es torna a provar una vegada
    if (response.status === 401 && retry && session()?.refresh_token && !path.startsWith('/auth/')) {
      await refresh();
      return request(path, { method, body }, false);
    }
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) throw new Error(data?.msg ?? data?.message ?? data?.error_description ?? `Error ${response.status}`);
    return data;
  }

  // registre, login i renovació retornen una sessió
  async function auth(path, body) {
    storage.removeItem('session');
    const data = await request(path, { method: 'POST', body });
    save(data);
    return data;
  }

  const refresh = () => auth('/auth/v1/token?grant_type=refresh_token', { refresh_token: session()?.refresh_token });

  const rpc = (name, body = {}) => request(`/rest/v1/rpc/${name}`, { method: 'POST', body });

  return {
    session,
    signUp: (email, password, username) => auth('/auth/v1/signup', { email, password, data: { username } }),
    signIn: (email, password) => auth('/auth/v1/token?grant_type=password', { email, password }),
    refresh,
    signOut: () => storage.removeItem('session'),

    createGame: () => rpc('create_game'),
    joinGame: id => rpc('join_game', { p_game: id }),
    makeMove: (id, entry) => rpc('make_move', { p_game: id, p_entry: entry }),
    claimTimeout: id => rpc('claim_timeout', { p_game: id }),
    elapsed: id => rpc('clock_elapsed', { p_game: id }),

    waitingGames: () => request('/rest/v1/games?status=eq.waiting&select=id,player1,profiles!player1(username)&order=created_at'),
    ranking: () => request('/rest/v1/profiles?select=username,wins&order=wins.desc&limit=10'),
    game: async id => (await request(`/rest/v1/games?id=eq.${encodeURIComponent(id)}&select=*,p1:profiles!player1(username),p2:profiles!player2(username)`))[0] ?? null,
    cells: id => request(`/rest/v1/cells?game_id=eq.${encodeURIComponent(id)}&select=idx,owner&order=idx`),
  };
}
