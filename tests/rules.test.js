import { describe, it, expect } from 'vitest';
import { createBoard, entryToMove, launch, isConnected, winningPath, winnerOf, turnOf } from '../src/rules.js';

describe('llançaments', () => {
  it('té les quatre vores', () => {
    expect(entryToMove(0)).toEqual({ r: 0, c: 0, dr: 1, dc: 0 });
    expect(entryToMove(10)).toEqual({ r: 8, c: 1, dr: -1, dc: 0 });
    expect(entryToMove(20)).toEqual({ r: 2, c: 0, dr: 0, dc: 1 });
    expect(entryToMove(35)).toEqual({ r: 8, c: 8, dr: 0, dc: -1 });
  });
  it('llisca fins al final sense modificar l\'original', () => {
    const board = createBoard();
    expect(launch(board, 0, 1)[8][0]).toBe(1);
    expect(board[8][0]).toBe(0);
  });
  it('para davant d\'una altra tropa', () => {
    const board = createBoard();
    board[5][0] = 2;
    expect(launch(board, 0, 1)[4][0]).toBe(1);
  });
  it('espenta el bloc', () => {
    const board = createBoard();
    board[0][0] = 1; board[1][0] = 2;
    expect(launch(board, 0, 2).slice(0, 4).map(row => row[0])).toEqual([2, 1, 2, 0]);
  });
  it('no permet espentar una línia plena', () => {
    const board = createBoard();
    board.forEach(row => { row[0] = 1; });
    expect(launch(board, 0, 2)).toBeNull();
  });
});

describe('victòria', () => {
  const column = (player, c) => {
    const board = createBoard();
    board.forEach(row => { row[c] = player; });
    return board;
  };
  it('connecta baix amb dalt', () => {
    expect(isConnected(column(1, 3), 1)).toBe(true);
    expect(isConnected(column(1, 3), 2)).toBe(false);
  });
  it('la diagonal no val', () => {
    const board = createBoard();
    board.forEach((row, i) => { row[i] = 1; });
    expect(isConnected(board, 1)).toBe(false);
  });
  it('si connecten els dos, guanya qui mou', () => {
    const board = column(1, 0);
    board.forEach(row => { row[5] = 2; });
    expect(winnerOf(board, 1)).toBe(1);
    expect(winnerOf(board, 2)).toBe(2);
    expect(winnerOf(column(1, 0), 2)).toBe(1);
    expect(winnerOf(createBoard(), 1)).toBeNull();
  });
});

describe('torns', () => {
  it('comença el blau i van alternant', () => {
    expect([0, 1, 2, 3].map(turnOf)).toEqual([1, 2, 1, 2]);
  });
});

describe('camí guanyador', () => {
  it('va de baix a dalt per la cadena més curta, sense branques', () => {
    const board = createBoard();
    // columna 2 de baix fins a la fila 4, gira a la columna 3 i puja fins a dalt
    for (let r = 4; r < 9; r++) board[r][2] = 1;
    for (let r = 0; r <= 4; r++) board[r][3] = 1;
    board[6][1] = 1;   // branca que no forma part del camí
    expect(winningPath(board, 1)).toEqual([74, 65, 56, 47, 38, 39, 30, 21, 12, 3]);
  });
  it('no n\'hi ha si no connecta', () => {
    expect(winningPath(createBoard(), 2)).toBeNull();
  });
});
