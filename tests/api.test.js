import { describe, it, expect, vi } from 'vitest';
import { createApi } from '../src/api.js';

const reply = (body, status = 200) => ({
  ok: status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)),
});

function setup(...replies) {
  const data = new Map();
  const storage = {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: k => data.delete(k),
  };
  const fetch = vi.fn();
  replies.forEach(r => fetch.mockResolvedValueOnce(r));
  return { api: createApi({ url: 'https://x.test', key: 'clau', fetch, storage }), fetch };
}
const token = { access_token: 'abc', refresh_token: 'def' };

describe('autenticació', () => {
  it('registra i guarda la sessió', async () => {
    const { api, fetch } = setup(reply(token));
    await api.signUp('a@b.c', 'secret', 'Anna');
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('https://x.test/auth/v1/signup');
    expect(JSON.parse(options.body).data).toEqual({ username: 'Anna' });
    expect(options.headers.Authorization).toBeUndefined();
    expect(api.session()).toEqual(token);
  });
  it('entra, renova i ix', async () => {
    const { api, fetch } = setup(reply(token), reply(token));
    await api.signIn('a@b.c', 'secret');
    await api.refresh();
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ refresh_token: 'def' });
    api.signOut();
    expect(api.session()).toBeNull();
  });
  it('renovar sense sessió falla amb el missatge del servidor', async () => {
    const { api } = setup(reply({ msg: 'no hi ha token' }, 400));
    await expect(api.refresh()).rejects.toThrow('no hi ha token');
  });
});

describe('partides', () => {
  it('envia la sessió i els paràmetres', async () => {
    const { api, fetch } = setup(reply(token), reply('id1'), reply(undefined, 204), reply({ seq: 1 }));
    await api.signIn('a@b.c', 'secret');
    expect(await api.createGame()).toBe('id1');
    expect(await api.joinGame('id1')).toBeNull();
    await api.makeMove('id1', 4);
    const [url, options] = fetch.mock.calls[3];
    expect(url).toContain('/rpc/make_move');
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(JSON.parse(options.body)).toEqual({ p_game: 'id1', p_entry: 4 });
  });
  it('rellotge: reclama el temps i demana el que porta el torn', async () => {
    const { api, fetch } = setup(reply({ timeout: true }), reply(1500));
    expect(await api.claimTimeout('id1')).toEqual({ timeout: true });
    expect(await api.elapsed('id1')).toBe(1500);
    expect(fetch.mock.calls[0][0]).toContain('/rpc/claim_timeout');
    expect(fetch.mock.calls[1][0]).toContain('/rpc/clock_elapsed');
  });
  it('llig llistes, partida i caselles', async () => {
    const { api } = setup(reply([1]), reply([2]), reply([{ id: 'a' }]), reply([]), reply([3]));
    expect(await api.waitingGames()).toEqual([1]);
    expect(await api.ranking()).toEqual([2]);
    expect(await api.game('a')).toEqual({ id: 'a' });
    expect(await api.game('b')).toBeNull();
    expect(await api.cells('a')).toEqual([3]);
  });
  it.each([
    [{ message: 'línia plena' }, 'línia plena'],
    [{ error_description: 'credencials' }, 'credencials'],
    [{}, 'Error 500'],
    [undefined, 'Error 500'],
  ])('converteix l\'error %j', async (body, message) => {
    const { api } = setup(reply(body, 500));
    await expect(api.ranking()).rejects.toThrow(message);
  });
});

describe('sessió caducada', () => {
  it('es renova i repetix la petició', async () => {
    const { api, fetch } = setup(reply(token), reply({ msg: 'caducat' }, 401), reply(token), reply([1]));
    await api.signIn('a@b.c', 'secret');
    expect(await api.ranking()).toEqual([1]);
    expect(fetch.mock.calls[2][0]).toContain('grant_type=refresh_token');
  });
  it('només ho intenta una vegada', async () => {
    const { api } = setup(reply(token), reply({}, 401), reply(token), reply({ msg: 'no' }, 401));
    await api.signIn('a@b.c', 'secret');
    await expect(api.ranking()).rejects.toThrow('no');
  });
});
