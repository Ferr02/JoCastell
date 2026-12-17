import { describe, it, expect } from 'vitest';
import { createBoard } from '../src/rules.js';
import { distance, chooseMove } from '../src/ai.js';

const column = (player, c, rows) => {
  const board = createBoard();
  for (const r of rows) board[r][c] = player;
  return board;
};
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const fixed = () => 0;

describe('distància', () => {
  it('en un tauler buit falten 9 boles', () => expect(distance(createBoard(), 1)).toBe(9));
  it('les boles pròpies no compten', () => expect(distance(column(1, 3, range(1, 8)), 1)).toBe(1));
  it('les del rival no es poden travessar', () => {
    const board = createBoard();
    board[4].fill(2);
    expect(distance(board, 1)).toBe(Infinity);
  });
});

describe('màquina', () => {
  it('guanya si pot', () => {
    // al roig només li falta la casella de dalt de la columna 3
    expect(chooseMove(column(2, 3, range(1, 8)), 2)).toBe(3);
  });
  it('bloqueja i no fa guanyar el rival', () => {
    // al blau li falta la casella (8,3). Llançar des de l'esquerra en la fila 8 espentaria
    // les boles blaves (8,0)-(8,2) fins a (8,3) i el faria guanyar.
    const board = column(1, 3, range(0, 7));
    board[8][0] = board[8][1] = board[8][2] = 1;
    const move = chooseMove(board, 2, fixed);
    expect(move).not.toBe(26);
    expect([3, 12]).toContain(move);   // bloqueja per dalt o per baix
  });
  it('sense amenaces, s\'acosta a connectar', () => {
    const board = createBoard();
    const next = chooseMove(board, 1, fixed);
    expect(next).not.toBeNull();
  });
  it('no pot moure amb el tauler ple', () => {
    const board = createBoard().map((row, r) => row.map((_, c) => ((r + c) % 2) + 1));
    expect(chooseMove(board, 1, fixed)).toBeNull();
  });
});
