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

// Hi ha cadena (sense diagonals) de la fila de baix a la de dalt?
export function isConnected(board, player) {
  const queue = [];
  const seen = new Set();
  const visit = (r, c) => {
    if (board[r]?.[c] !== player || seen.has(r * SIZE + c)) return;
    seen.add(r * SIZE + c);
    queue.push([r, c]);
  };
  for (let c = 0; c < SIZE; c++) visit(SIZE - 1, c);
  for (const [r, c] of queue) {
    if (r === 0) return true;
    visit(r - 1, c); visit(r + 1, c); visit(r, c - 1); visit(r, c + 1);
  }
  return false;
}

// Torns alterns: el blau (1) fa les jugades parelles i el roig (2) les senars
export const turnOf = seq => (seq % 2) + 1;

// Si els dos queden connectats alhora, guanya qui ha mogut
export const winnerOf = (board, mover) =>
  [mover, 3 - mover].find(player => isConnected(board, player)) ?? null;
