// Estat de la partida en el client: es construïx amb la BD i s'actualitza amb les jugades.
import { SIZE, createBoard } from './rules.js';

// elapsed: ms que porta el torn actual, segons el servidor
export function fromServer(game, cells, elapsed = 0) {
  const board = createBoard();
  for (const { idx, owner } of cells) board[Math.floor(idx / SIZE)][idx % SIZE] = owner;
  return { board, seq: game.seq, status: game.status, winner: game.winner,
    clock1: game.clock1, clock2: game.clock2, timeout: game.timeout, elapsed };
}

// Retorna l'estat nou; el mateix si la jugada ja estava; null si ens n'hem perdut alguna.
export function applyMove(state, move) {
  if (move.seq <= state.seq) return state;
  if (move.seq > state.seq + 1) return null;
  const board = state.board.map(row => [...row]);
  for (const [idx, owner] of move.cells ?? []) board[Math.floor(idx / SIZE)][idx % SIZE] = owner;
  // el torn nou acaba de començar: elapsed 0
  return { board, seq: move.seq, status: move.status, winner: move.winner,
    clock1: move.clock1, clock2: move.clock2, timeout: move.timeout, elapsed: 0 };
}
