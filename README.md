# Connexió

Joc per a dos jugadors en temps real. Frontend en JavaScript pur, backend en Supabase.

## Posada en marxa
1. `npm install`
2. Copia `.env.example` com `.env.local` i posa-hi l'URL i la clau publishable.
3. `npm run dev` i obri l'adreça que t'indica.
4. `npm test` executa els tests amb cobertura.

## Regles
- Tauler de 9x9. El blau connecta des de baix i el roig des de dalt: tots dos unixen les mateixes vores.
- Es juga per torns: comença el blau i després van alternant. Cada torn es llança una bola per qualsevol vora.
- Si l'entrada està lliure, la bola llisca fins a la vora o una altra bola. Si està ocupada, espenta el bloc.
- Guanya qui connecta la fila de baix amb la de dalt, sense diagonals. Si connecten els dos alhora, guanya qui ha mogut.

## Base de dades (`supabase/schema.sql`)
- `profiles`: nom i victòries.
- `games`: jugadors, estat, guanyador i número de jugada (`seq`). El torn és `seq % 2 + 1`.
- `cells`: una fila per casella (`game_id`, `idx` = fila*9+columna, `owner`). Cada jugada només modifica les que canvien.

Els clients només poden llegir. Les jugades passen per `make_move`, que bloqueja la partida,
valida i envia les caselles canviades per Realtime.

## Tests
Vitest cobrix al 100% les regles, la comunicació (`fetch` i `WebSocket` simulats), la sincronització i les rutes.
La interfície no es testa. El SQL no entra en la cobertura de Vitest.
