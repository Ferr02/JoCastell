// La màquina: mira totes les jugades possibles i tria la millor amb unes regles senzilles.
import { SIZE, launch, winnerOf } from './rules.js';

const ENTRIES = Array.from({ length: 4 * SIZE }, (_, i) => i);

// Quantes boles li falten com a mínim a un jugador per a connectar baix i dalt.
// Les caselles pròpies costen 0, les buides 1 i les del rival no es poden travessar.
// Es fa amb un BFS 0-1: les de cost 0 van al principi de la cua i les de cost 1 al final.
export function distance(board, player) {
  const best = new Map();
  const deque = [];
  const add = (r, c, d) => {
    const owner = board[r]?.[c];
    if (owner === undefined || owner === 3 - player) return;
    const cost = d + (owner === player ? 0 : 1);
    if (best.has(r * SIZE + c) && best.get(r * SIZE + c) <= cost) return;
    best.set(r * SIZE + c, cost);
    if (cost === d) deque.unshift([r, c, cost]);
    else deque.push([r, c, cost]);
  };
  for (let c = 0; c < SIZE; c++) add(SIZE - 1, c, 0);
  while (deque.length) {
    const [r, c, d] = deque.shift();
    if (r === 0) return d;
    add(r - 1, c, d); add(r + 1, c, d); add(r, c - 1, d); add(r, c + 1, d);
  }
  return Infinity;
}

// Pot guanyar este jugador amb una sola jugada?
const canWin = (board, player) =>
  ENTRIES.some(entry => {
    const next = launch(board, entry, player);
    return next && winnerOf(next, player) === player;
  });

// Retorna l'entrada (0-35) que juga la màquina, o null si no pot moure.
// random permet als tests fer-la previsible; en el joc dona varietat entre jugades igual de bones.
export function chooseMove(board, player, random = Math.random) {
  const rival = 3 - player;
  let best = null, bestScore = -Infinity;
  for (const entry of ENTRIES) {
    const next = launch(board, entry, player);
    if (!next) continue;
    const winner = winnerOf(next, player);
    if (winner === player) return entry;                 // 1. si pot guanyar, guanya
    // 2. com més li falte al rival i menys a la màquina, millor
    let score = Math.min(distance(next, rival), 99) - Math.min(distance(next, player), 99) + random() * 0.5;
    if (winner === rival) score -= 2000;                 // 3. mai fer guanyar el rival
    else if (canWin(next, rival)) score -= 1000;         // 4. bloquejar si el rival guanyaria en la següent
    if (score > bestScore) { bestScore = score; best = entry; }
  }
  return best;
}
