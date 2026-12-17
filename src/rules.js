// Regles del joc, sense DOM ni xarxa. El servidor (supabase/schema.sql) fa les mateixes.
export const SIZE = 9;

export const createBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));

// entry: 0-8 des de dalt, 9-17 des de baix, 18-26 des de l'esquerra, 27-35 des de la dreta
export function entryToMove(entry) {
  const i = entry % SIZE;
  return [
    { r: 0, c: i, dr: 1, dc: 0 },
    { r: SIZE - 1, c: i, dr: -1, dc: 0 },
    { r: i, c: 0, dr: 0, dc: 1 },
    { r: i, c: SIZE - 1, dr: 0, dc: -1 },
  ][Math.floor(entry / SIZE)];
}

// Retorna un tauler nou, o null si la línia està plena
export function launch(board, entry, player) {
  let { r, c, dr, dc } = entryToMove(entry);
  const next = board.map(row => [...row]);
  if (next[r][c] === 0) {
    // llisca fins a la vora o fins a una altra tropa
    while (next[r + dr]?.[c + dc] === 0) { r += dr; c += dc; }
  } else {
    // espenta el bloc una casella
    let n = 1;
    while (n < SIZE && next[r + n * dr][c + n * dc] !== 0) n++;
    if (n === SIZE) return null;
    for (; n > 0; n--) next[r + n * dr][c + n * dc] = next[r + (n - 1) * dr][c + (n - 1) * dc];
  }
  next[r][c] = player;
  return next;
}

// Cadena més curta (sense diagonals) de la fila de baix a la de dalt, o null si no n'hi ha.
// Recorregut en amplada (BFS): es guarda de quina casella venim per a refer el camí.
// Retorna els índexs (fila*9+columna) des de baix fins a dalt.
export function winningPath(board, player) {
  const queue = [];
  const from = new Map();
  const visit = (r, c, prev) => {
    if (board[r]?.[c] !== player || from.has(r * SIZE + c)) return;
    from.set(r * SIZE + c, prev);
    queue.push([r, c]);
  };
  for (let c = 0; c < SIZE; c++) visit(SIZE - 1, c, null);
  for (const [r, c] of queue) {
    const k = r * SIZE + c;
    if (r === 0) {
      const path = [];
      for (let i = k; i !== null; i = from.get(i)) path.unshift(i);
      return path;
    }
    visit(r - 1, c, k); visit(r + 1, c, k); visit(r, c - 1, k); visit(r, c + 1, k);
  }
  return null;
}

export const isConnected = (board, player) => winningPath(board, player) !== null;

// Torns alterns: el blau (1) fa les jugades parelles i el roig (2) les senars
export const turnOf = seq => (seq % 2) + 1;

// Si els dos queden connectats alhora, guanya qui ha mogut
export const winnerOf = (board, mover) =>
  [mover, 3 - mover].find(player => isConnected(board, player)) ?? null;
