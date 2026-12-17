// Estat de la partida en el client: es construïx amb la BD i s'actualitza amb les jugades.
import { SIZE, createBoard } from './rules.js';

export function fromServer(game, cells) {
  const board = createBoard();
  for (const { idx, owner } of cells) board[Math.floor(idx / SIZE)][idx % SIZE] = owner;
  return { board, seq: game.seq, status: game.status, winner: game.winner };
}

// Retorna l'estat nou; el mateix si la jugada ja estava; null si ens n'hem perdut alguna.
export function applyMove(state, move) {
  if (move.seq <= state.seq) return state;
  if (move.seq > state.seq + 1) return null;
  const board = state.board.map(row => [...row]);
  for (const [idx, owner] of move.cells ?? []) board[Math.floor(idx / SIZE)][idx % SIZE] = owner;
  return { board, seq: move.seq, status: move.status, winner: move.winner };
}
