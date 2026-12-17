// Rellotge com en escacs. En línia el temps el compta el servidor (supabase/schema.sql), que fa la mateixa regla;
// ací només es mostra. Contra la màquina sí que es compta ací.
export const START = 60000;   // 1 minut per jugador
export const BONUS = 1000;    // +1 s per jugada

// Després d'una jugada que ha tardat `elapsed` ms: et sumen 1 s, i si has tardat menys d'1 s,
// al rival se li resta la diferència (sense baixar de 0).
export function afterMove(mine, rival, elapsed) {
  return {
    mine: mine - elapsed + BONUS,
    rival: Math.max(0, rival - Math.max(0, BONUS - elapsed)),
  };
}

// Temps que queda ara a qui li toca, si en començar el torn en tenia `clock`
export const remaining = (clock, startedAt, now) => Math.max(0, clock - (now - startedAt));

// 1:00, 0:42... i amb dècimes quan en queden menys de 10: 0:09.4
export function format(ms) {
  const pad = n => String(n).padStart(2, '0');
  if (ms >= 10000) {
    const s = Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${pad(s % 60)}`;
  }
  const tenths = Math.ceil(ms / 100);
  return `0:${pad(Math.floor(tenths / 10))}.${tenths % 10}`;
}
