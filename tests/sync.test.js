import { describe, it, expect } from 'vitest';
import { fromServer, applyMove } from '../src/sync.js';
import { parseRoute } from '../src/router.js';

const state = fromServer({ seq: 2, status: 'playing', winner: null }, [{ idx: 10, owner: 1 }]);

describe('sincronització', () => {
  it('construïx el tauler', () => expect(state.board[1][1]).toBe(1));
  it('guarda els rellotges i el temps que porta el torn', () => {
    const loaded = fromServer({ seq: 0, clock1: 60000, clock2: 59000, timeout: false }, [], 1500);
    expect(loaded).toMatchObject({ clock1: 60000, clock2: 59000, timeout: false, elapsed: 1500 });
  });
  it('una jugada porta els rellotges nous i reinicia el torn', () => {
    const next = applyMove({ ...state, elapsed: 900 }, { seq: 3, cells: null, clock1: 1, clock2: 2, timeout: true });
    expect(next).toMatchObject({ clock1: 1, clock2: 2, timeout: true, elapsed: 0 });
  });
  it('aplica la jugada següent', () => {
    const next = applyMove(state, { seq: 3, cells: [[80, 2]], status: 'playing', winner: null });
    expect(next.board[8][8]).toBe(2);
    expect(state.board[8][8]).toBe(0);
  });
  it('accepta una jugada sense canvis', () => {
    expect(applyMove(state, { seq: 3, cells: null }).seq).toBe(3);
  });
  it('ignora les repetides i detecta les perdudes', () => {
    expect(applyMove(state, { seq: 2 })).toBe(state);
    expect(applyMove(state, { seq: 5 })).toBeNull();
  });
});

describe('rutes', () => {
  it('sense sessió va al login', () => expect(parseRoute('#/', false)).toEqual({ view: 'login' }));
  it('distingix inici i partida', () => {
    expect(parseRoute('', true)).toEqual({ view: 'home' });
    expect(parseRoute('#/partida/ab-12', true)).toEqual({ view: 'game', id: 'ab-12' });
    expect(parseRoute('#/maquina', true)).toEqual({ view: 'bot' });
  });
});
