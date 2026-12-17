# Connexió

Joc per a dos jugadors en temps real. Frontend en JavaScript pur, backend en Supabase.

## Com està connectat
```
GitHub ──push──▶ Vercel ──serveix la web──▶ Navegador
                                              │  ▲
                                fetch (HTTP)  │  │  WebSocket (Realtime)
                                              ▼  │
                                           Supabase
```
- **GitHub** guarda el codi.
- **Vercel** compila el projecte amb Vite i publica la web. Només servix fitxers estàtics.
- **Supabase** fa de servidor: usuaris, base de dades Postgres, regles del joc en SQL i avisos en temps real.

## Supabase
1. Crea un projecte en [supabase.com](https://supabase.com).
2. En *SQL Editor*, executa sencer `supabase/schema.sql`. Crea les taules, els permisos i les funcions del joc.
3. En *Project Settings → API* copia l'URL del projecte i la clau *publishable*. És pública a propòsit:
   la seguretat la fan els permisos de la base de dades, no la clau.

Si la base de dades es va crear abans del rellotge, executa `supabase/migrations_rellotge.sql` i després
`schema.sql` des de `-- ===== CREAR I UNIR-SE =====` fins al final (totes les funcions són `create or replace`).

## Posada en marxa en local
1. `npm install`
2. Copia `.env.example` com `.env.local` i posa-hi l'URL i la clau publishable. Este fitxer no es puja a GitHub.
3. `npm run dev` i obri l'adreça que t'indica.
4. `npm test` executa els tests amb cobertura. També s'executen sols abans de cada commit (`.githooks`).

## Vercel
1. En [vercel.com](https://vercel.com), *Add New → Project* i importa este repositori de GitHub.
   Vercel detecta Vite: compila amb `vite build` i publica la carpeta `dist`.
2. En *Settings → Environment Variables* afig `VITE_SUPABASE_URL` i `VITE_SUPABASE_KEY`, amb els mateixos valors que `.env.local`.
3. Cada `git push` a `main` torna a desplegar la web automàticament.
   Els canvis en `schema.sql` no: s'han d'executar a mà en Supabase.

## Regles
- Tauler de 9x9. El blau connecta des de baix i el roig des de dalt: tots dos unixen les mateixes vores.
- Es juga per torns: comença el blau i després van alternant. Cada torn es llança una bola per qualsevol vora.
- Si l'entrada està lliure, la bola llisca fins a la vora o una altra bola. Si està ocupada, espenta el bloc.
- Guanya qui connecta la fila de baix amb la de dalt, sense diagonals. Si connecten els dos alhora, guanya qui ha mogut.
  En acabar, es marca el camí guanyador.
- Rellotge com en escacs: 1 minut per jugador i +1 s per cada jugada. Si tardes menys d'1 s,
  al rival se li resta la diferència. Qui es queda sense temps perd per temps.
  En línia, el temps el compta el servidor (`clock1`, `clock2` i `turn_started` en `games`);
  el client només el mostra i, quan arriba a zero, crida `claim_timeout` perquè el servidor ho comprove.

## Contra la màquina
Des de l'inici, «Contra la màquina» obri una partida que passa tota en el navegador, sense Supabase
(no compta per al rànquing). Tu eres el blau i comences. La màquina (`src/ai.js`) prova totes les jugades:
1. Si alguna la fa guanyar, la juga.
2. Descarta les que farien guanyar el rival o el deixarien guanyar en la jugada següent.
3. De la resta, tria la que deixa el rival més lluny de connectar i ella més a prop.
   La distància és el mínim de boles que falten, calculat amb un BFS 0-1.

## Base de dades (`supabase/schema.sql`)
- `profiles`: nom i victòries.
- `games`: jugadors, estat, guanyador, número de jugada (`seq`, el torn és `seq % 2 + 1`) i rellotges (`clock1`, `clock2`, `turn_started`, `timeout`).
- `cells`: una fila per casella (`game_id`, `idx` = fila*9+columna, `owner`). Cada jugada només modifica les que canvien.

Els clients només poden llegir. Les jugades passen per `make_move`, que bloqueja la partida,
valida i envia les caselles canviades per Realtime.

## Tests
Vitest cobrix al 100% les regles, la màquina, la comunicació (`fetch` i `WebSocket` simulats), la sincronització i les rutes.
La interfície no es testa. El SQL no entra en la cobertura de Vitest.
