import { describe, it, expect } from 'vitest';
import { START, afterMove, remaining, format } from '../src/clock.js';

describe('rellotge', () => {
  it('comença amb 1 minut', () => expect(START).toBe(60000));
  it('suma 1 s per jugada', () => {
    expect(afterMove(60000, 60000, 5000)).toEqual({ mine: 56000, rival: 60000 });
  });
  it('si tardes menys d\'1 s, resta la diferència al rival', () => {
    expect(afterMove(60000, 60000, 400)).toEqual({ mine: 60600, rival: 59400 });
  });
  it('el rival no baixa de 0', () => {
    expect(afterMove(60000, 300, 0).rival).toBe(0);
  });
  it('calcula el que queda', () => {
    expect(remaining(60000, 1000, 11000)).toBe(50000);
    expect(remaining(5000, 0, 9000)).toBe(0);
  });
  it('formata minuts, segons i dècimes', () => {
    expect(format(60000)).toBe('1:00');
    expect(format(42001)).toBe('0:43');
    expect(format(10000)).toBe('0:10');
    expect(format(9400)).toBe('0:09.4');
    expect(format(0)).toBe('0:00.0');
  });
});
