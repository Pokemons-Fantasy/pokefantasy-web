# Liga express PR 3b (front) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Crear y configurar ligas express desde la web y la app, y que Calendario, Equipos, Home y la cabecera de liga se entiendan en una liga express.

**Architecture:** El back ya decide todo (mercado abierto, `locked`, `lineupOpen`, `lineupBlockedReason`, `protectedUntil`, formato y finde). El front añade los tipos, un módulo puro `utils/express.ts` (findes, textos, estado del torneo, motivo del candado) y ramas de presentación en los componentes que hoy hablan de jornadas, ventanas y fechas.

**Tech Stack:** React 19, Vite, TypeScript, React Query, Vitest + Testing Library.

**Spec:** `C:\PokeFantasy\vault\50 Features\Liga express.md` (sección "Frontend") y `C:\PokeFantasy\vault\70 Decisiones\ADR-023 Bloqueo y protección en Liga express.md`. Decisiones del 2026-12-07: el finde se elige entre los próximos 8; formato y finde se editan en una sección propia de Configuración con su botón; el motivo del candado se deriva del calendario en el front; el back del PR 3a (`lineupBlockedReason`) va antes.

## Global Constraints

- Rama `feature/liga-express-front` desde `origin/main`. PR contra `main`.
- **Orden de despliegue:** mergear solo cuando el back con #226 y el PR 3a esté en producción (release del back). Si no, una liga "express" creada desde la web se guardaría como normal. Va con release de APK y el aviso de actualización de la app.
- Campos nuevos opcionales en los tipos: con un back sin formato, todo se pinta como hoy (`format` ausente = normal).
- `import type` para tipos; llamadas HTTP solo en `src/api/*.ts`; tipo manual + entrada en `contract.ts` para cada campo nuevo.
- El front no decide permisos: `locked`, `lineupOpen`, mercado abierto y `protectedUntil` vienen del back. Las horas del torneo que se calculan aquí (`sábado 00:00`, `domingo 23:59`) son solo texto, en hora local, como el resto de `utils/dates.ts`.
- Textos de UI en español; en las fechas, "sáb 12 y dom 13 dic" (sin rayas).
- Componentes nuevos accesibles (labels, `role="status"` en los avisos) y con `prefers-reduced-motion` si animan.
- Antes del push: `npm run lint`, `npm run api:check`, `npx vitest run` (ver gotcha de `rtk` en la memoria: `rtk proxy npx vitest run`), `npm run build`.
- Commits con `git commit -F <fichero>` (UTF-8 sin BOM), terminando en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- Liga normal con el back nuevo y liga cualquiera con el back viejo (sin `format`): ninguna pantalla cambia.
- Domingo por la noche: la lista de findes empieza por el finde en curso (el back lo acepta hasta el domingo) y no por el siguiente.
- Finde guardado que ya no está entre los próximos 8 (pasado o lejano): el selector lo enseña igualmente como opción seleccionada.
- Pokémon de una liga express bloqueado y a la vez en una alineación revelada: el candado dice la protección (lo mismo que el 409 del back).
- Admin que mueve el finde con calendario generado: confirma antes, porque se borran las alineaciones declaradas.

---

### Task 1: Tipos de la API y funciones nuevas

**Files:**
- Modify: `openapi.json`, `src/api/schema.d.ts` (generados), `src/api/leagues.ts`, `src/api/contract.ts`
- Test: `src/api/leagues.test.ts` (crear si no existe, con el patrón de `src/api/auth.test.ts`)

**Interfaces:**
- Produces (en `src/api/leagues.ts`):
  - `export type LeagueFormat = 'STANDARD' | 'EXPRESS'`
  - `League` y `LeagueDetail`: `format?: LeagueFormat; expressWeekend?: string | null` (sábado `YYYY-MM-DD`).
  - `ScheduleResponse`: `format?: LeagueFormat; expressWeekend?: string | null`.
  - `MatchDto`: `protectedUntil?: string | null` (instante ISO con zona); `lineupBlockedReason?: string | null`.
  - `createLeague(name: string, format?: LeagueFormat, expressWeekend?: string): Promise<string>`: manda `{ name, format, expressWeekend }` (sin las claves si son `undefined`).
  - `updateLeagueFormat(leagueId: string, format: LeagueFormat, expressWeekend?: string): Promise<void>`: `PUT /v1/leagues/{id}/format`.

- [ ] **Step 1: Regenerar tipos**

Back en local desde `develop` con el PR 3a mergeado (o desde su rama), con `API_DOCS_ENABLED=true` y `SPRING_MAIN_LAZY_INITIALIZATION=true`; `npm run api:spec` y `npm run api:types`.
Expected: `schema.d.ts` con `LeagueFormat`, `UpdateLeagueFormatRequest`, `protectedUntil` y `lineupBlockedReason`.

- [ ] **Step 2: Tests de las funciones**

`createLeague_mandaFormatoYFinde` (mock de `apiClient.post`: body `{ name: 'Copa', format: 'EXPRESS', expressWeekend: '2026-12-12' }`), `createLeague_soloNombre` (body `{ name: 'Liga' }`), `updateLeagueFormat_put` (URL `/v1/leagues/l1/format`, body `{ format: 'EXPRESS', expressWeekend: '2026-12-19' }`).

- [ ] **Step 3: Ver fallar, implementar los tipos y funciones y las entradas de `contract.ts` (`UpdateLeagueFormatRequest` si se tipa el payload), ver pasar**

Run: `rtk proxy npx vitest run src/api/leagues.test.ts` y `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit`
Expected: FAIL antes; PASS y `tsc` limpio después.

- [ ] **Step 4: Commit** `feat(liga): tipos y llamadas de la liga express`

---

### Task 2: `utils/express.ts`

**Files:**
- Create: `src/utils/express.ts`, `src/utils/express.test.ts`

**Interfaces:**
- Consumes: `formatDate`, `parseLocalDate`, `formatTime` de `utils/dates.ts`; tipos de Task 1; `DraftPick` de `api/pokemons`.
- Produces:
  - `isExpress(x: { format?: LeagueFormat } | null | undefined): boolean`
  - `upcomingWeekends(now: Date, count = 8): string[]`: sábados `YYYY-MM-DD`. El primero es el del finde en curso si `now` es sábado o domingo; si no, el próximo sábado.
  - `weekendLabel(saturday: string): string`: `"sáb 12 y dom 13 dic"`; si cambia de mes, `"sáb 31 ene y dom 1 feb"`.
  - `type TournamentPhase = 'upcoming' | 'playing' | 'finished'`; `tournamentPhase(saturday: string, now: Date): TournamentPhase` (sábado 00:00 y lunes 00:00 locales).
  - `type LockReason = { kind: 'jornada'; jornada: number } | { kind: 'protected'; until: Date } | { kind: 'next-match' }`
  - `lockReason(pick: DraftPick, schedule: ScheduleResponse | null | undefined, now: Date): LockReason | null`: `null` si `!isPickLocked(pick)`. Si el Pokémon está en la alineación de su dueño (comparación sin mayúsculas) de un partido con `protectedUntil` posterior a `now` → `protected` con el `until` más tardío. Si no, `lockedThroughJornada != null` → `jornada`. Si no, liga express → `next-match`. Si no, `null`.

- [ ] **Step 1: Tests**

- `upcomingWeekends`: miércoles 2026-12-09 → empieza en `2026-12-12`, 8 elementos de 7 en 7 días; sábado 2026-12-12 10:00 → `2026-12-12`; domingo 2026-12-13 23:00 → `2026-12-12`; lunes 2026-12-14 00:30 → `2026-12-19`.
- `weekendLabel('2026-12-12')` → `'sáb 12 y dom 13 dic'`; `weekendLabel('2027-01-30')` → `'sáb 30 y dom 31 ene'`; `weekendLabel('2026-10-31')` → `'sáb 31 oct y dom 1 nov'`.
- `tournamentPhase`: viernes 23:59 → `upcoming`; sábado 00:00 → `playing`; domingo 23:59 → `playing`; lunes 00:00 → `finished`.
- `lockReason`: no bloqueado → `null`; bloqueado con `lockedThroughJornada: 3` en liga normal → `{ kind: 'jornada', jornada: 3 }`; bloqueado en express sin partido protegido → `next-match`; bloqueado en express y en `player2Lineup` de un partido con `protectedUntil` dentro de 1 h y su dueño `player2` → `protected` con esa hora; mismo partido con `protectedUntil` ya pasado → `next-match`; nombre con otras mayúsculas en la alineación → `protected`.

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Run: `rtk proxy npx vitest run src/utils/express.test.ts`
Expected: FAIL (módulo inexistente) y luego PASS.

- [ ] **Step 3: Commit** `feat(liga): utilidades de la liga express`

---

### Task 3: Crear liga express y badge "Express"

**Files:**
- Modify: `src/components/CreateLeagueModal.tsx`, `src/pages/LeaguesPage.tsx`, `src/components/home/HomeLeagueCard.tsx`, `src/components/league/DesktopLeagueShell.tsx`, `src/components/shell/MobileLeagueShell.tsx`, `src/styles/pokemon.css`
- Create: `src/components/LeagueFormatBadge.tsx`, `src/components/ExpressWeekendSelect.tsx`
- Test: `src/components/CreateLeagueModal.test.tsx` (crear), `src/components/LeagueFormatBadge.test.tsx`

**Interfaces:**
- Consumes: `upcomingWeekends`, `weekendLabel`, `isExpress` (Task 2); `createLeague` (Task 1).
- Produces:
  - `ExpressWeekendSelect({ id, value, onChange, disabled? }: { id: string; value: string; onChange: (saturday: string) => void; disabled?: boolean })`: `<select>` con `upcomingWeekends(new Date())`; si `value` no está en la lista, se añade al principio. Lo reutiliza Task 4.
  - `CreateLeagueModal` `onConfirm(name: string, format: LeagueFormat, expressWeekend?: string)`.
  - `LeagueFormatBadge({ format }: { format?: LeagueFormat })`: `<span className="badge badge-express">Express</span>` solo con `EXPRESS`; nada si no.

- [ ] **Step 1: Tests**

`CreateLeagueModal`: por defecto "Normal" marcado y sin selector de finde, "Crear" llama a `onConfirm('Liga', 'STANDARD', undefined)`; al marcar "Express" aparece "Fin de semana del torneo" con el primer finde elegido y "Crear" llama a `onConfirm('Copa', 'EXPRESS', <primer sábado>)` (fijar la hora con `vi.setSystemTime`). Texto de ayuda bajo Express: "Todo el torneo se juega en un fin de semana, a una vuelta."
`LeagueFormatBadge`: `EXPRESS` pinta "Express"; `STANDARD` y `undefined` no pintan nada.

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Formato con dos radios en un `fieldset` con `legend` "Formato". `LeaguesPage` pasa los tres valores a `createLeague`. Badge junto a `LeaguePhaseBadge` en `LeaguesPage`, `HomeLeagueCard` (las tres variantes) y los dos shells (`league.format`). `.badge-express` con los tokens de `--info-*` o un color propio de `tokens.css` que pase contraste en claro y oscuro.
Run: `rtk proxy npx vitest run src/components/CreateLeagueModal.test.tsx src/components/LeagueFormatBadge.test.tsx src/pages/HomePage.test.tsx`
Expected: PASS.

- [ ] **Step 3: Commit** `feat(liga): crear una liga express`

---

### Task 4: Configuración: sección "Formato"

**Files:**
- Create: `src/components/leagueConfig/FormatSection.tsx`, `src/components/leagueConfig/FormatSection.test.tsx`
- Modify: `src/pages/LeagueConfigPage.tsx`, `src/pages/LeagueConfigPage.test.tsx`

**Interfaces:**
- Consumes: `ExpressWeekendSelect` (Task 3), `updateLeagueFormat` (Task 1), `ConfirmDialog`.
- Produces: `FormatSection({ leagueId, league, isAdmin, draftInProgress, schedule }: { leagueId: string; league: LeagueDetail; isAdmin: boolean; draftInProgress: boolean; schedule: ScheduleResponse | null | undefined })`, con su propio estado, su botón "Guardar formato" y su `useMutation`. No entra en la `SaveBar` de ajustes ni en el `useBlocker`.

Reglas de la sección (solo presentación; el back valida):
- No admin: texto de solo lectura ("Normal" o "Express · sáb 12 y dom 13 dic").
- Radios de formato deshabilitados si hay calendario (`schedule` no nulo; ayuda "El formato solo se puede cambiar hasta que termine el draft.") o si `draftInProgress` (ayuda "Con el draft en curso solo se puede mover el fin de semana.").
- Selector de finde visible con Express; deshabilitado si el calendario tiene algún partido `COMPLETED` (ayuda "Con resultados ya no se puede mover el torneo.").
- "Guardar formato" habilitado si cambia el formato o el finde. Si hay calendario y cambia el finde, primero `ConfirmDialog` "¿Mover el torneo?": "Se borran las alineaciones ya declaradas y se avisa a todos los jugadores." (`danger`).
- `onSuccess`: toast "Formato guardado" e invalidar `league-detail`, `my-leagues` y `schedule` de la liga; `onError`: toast con `extractErrorMessage`.

En `LeagueConfigPage`: `FormatSection` arriba del formulario cuando hay `league`; con `isExpress(league)` no se pinta `CalendarSection` (fecha de inicio y ventanas).

- [ ] **Step 1: Tests**

`FormatSection.test.tsx`: admin cambia a Express y guarda → `updateLeagueFormat('l1', 'EXPRESS', <primer sábado>)`; con calendario y otro finde → aparece el diálogo y solo llama al confirmar; con un resultado → selector deshabilitado; con calendario → radios deshabilitados; no admin → sin controles.
`LeagueConfigPage.test.tsx`: liga express → no aparece "Fecha del primer fin de semana" ni las ventanas; liga normal → siguen.

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Run: `rtk proxy npx vitest run src/components/leagueConfig/FormatSection.test.tsx src/pages/LeagueConfigPage.test.tsx`
Expected: PASS.

- [ ] **Step 3: Commit** `feat(liga): cambiar formato y mover el torneo desde la configuracion`

---

### Task 5: Mercado y candados en express

**Files:**
- Modify: `src/utils/market.ts`, `src/utils/market.test.ts`, `src/components/teams/MarketStatus.tsx`, `src/components/teams/MarketStatus.test.tsx`, `src/components/teams/LockChip.tsx`, `src/components/teams/PokemonCard.tsx`, `src/components/teams/PokemonCard.test.tsx`, `src/components/teams/OwnTeamGrid.tsx`, `src/components/teams/RivalTeamsList.tsx`, `src/components/teams/SwapModal.tsx` (+ su test), `src/pages/teams/useTeamsPage.ts`, `TeamsDesktopView.tsx`, `TeamsMobileView.tsx`, `TeamsModals.tsx`

**Interfaces:**
- Consumes: `lockReason`, `LockReason`, `isExpress`, `weekendLabel` (Task 2).
- Produces:
  - `expressMarketStatus(schedule: ScheduleResponse, now: Date): WindowStatus` en `utils/market.ts`: abierto → `abierto · ${closesText(domingo 23:59 del finde, now, 'cierra')}`; cerrado → `cerrado · torneo terminado`. (`open` sigue siendo `schedule.stealWindowOpen`.)
  - `MarketStatus`: en express un solo chip "Mercado" con `expressMarketStatus`; en normal, igual que hoy.
  - `LockChip({ reason }: { reason: LockReason | null })`: `jornada` → "🔒 J3" (como hoy, mismo label); `protected` → "🔒 14:30", label "En una alineación revelada: protegido hasta el resultado o las 14:30"; `next-match` → "🔒 próx. partido", label "Bloqueado hasta que su dueño juegue su próximo partido".
  - `PokemonCard` prop nueva `lockReason?: LockReason | null` que sustituye al uso de `pick.lockedThroughJornada`; si no se pasa, `{ kind: 'jornada', jornada }` como hoy.
  - `useTeamsPage` expone `lockReasonOf(pick: DraftPick): LockReason | null` (con `schedule` y `useNow()`), y las vistas lo pasan a `OwnTeamGrid`, `RivalTeamsList` y `SwapModal`.

- [ ] **Step 1: Tests**

`market.test.ts` (`closesText` recibe el verbo, `'cierra' | 'cierran'`, y las ventanas normales siguen con "cierran"): express abierto el sábado 2026-12-12 12:00 → `{ open: true, text: 'abierto · cierra dom 23:59' }`; domingo 2026-12-13 23:30 → `'abierto · cierra en 29 min'`; domingo 10:00 → `'abierto · cierra en 13 h'`; express con `stealWindowOpen: false` → `{ open: false, text: 'cerrado · torneo terminado' }`; los tests actuales de ventanas normales, sin cambios.
`MarketStatus.test.tsx`: express → un solo chip "Mercado"; normal → dos chips como hoy.
`PokemonCard.test.tsx`: `lockReason` `protected` → texto "14:30" y label accesible; `next-match` → "próx. partido"; sin `lockReason` → "J3" como hoy.
`SwapModal.test.tsx`: los existentes siguen pasando con `lockReasonOf`.

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Run: `rtk proxy npx vitest run src/utils/market.test.ts src/components/teams src/pages/TeamsPage.test.tsx src/pages/TeamsPage.mobile.test.tsx`
Expected: PASS.

- [ ] **Step 3: Commit** `feat(liga): mercado y candados de la liga express en Equipos`

---

### Task 6: Calendario y Home en express

**Files:**
- Create: `src/components/schedule/ExpressBanner.tsx`, `src/components/schedule/ExpressBanner.test.tsx`
- Modify: `src/pages/schedule/useSchedulePage.ts`, `ScheduleDesktopView.tsx`, `ScheduleMobileView.tsx`, `src/components/schedule/JornadaCard.tsx`, `src/components/schedule/MatchRow.tsx`, `src/components/home/HomeLeagueCard.tsx`, tests `src/pages/SchedulePage.test.tsx`, `SchedulePage.mobile.test.tsx`, `HomePage.test.tsx`

**Interfaces:**
- Consumes: `isExpress`, `weekendLabel`, `tournamentPhase` (Task 2); `MatchDto.protectedUntil`, `MatchDto.lineupBlockedReason` (Task 1).
- Produces:
  - `ExpressBanner({ saturday }: { saturday: string })` con `role="status"`: "Torneo express · sáb 12 y dom 13 dic" y debajo, según `tournamentPhase(saturday, useNow())`: `upcoming` → "Empieza el sábado a las 00:00. Ya puedes declarar alineaciones; se revelan desde el sábado."; `playing` → "En juego: el mercado cierra el domingo a las 23:59 y los replays valen hasta el lunes a las 23:59."; `finished` → "Torneo terminado.".
  - `useSchedulePage` expone `express: boolean`; `jornadaLabel` en express devuelve `Jornada N` (sin "vuelta").
  - `JornadaCard` prop `showCurrentTag?: boolean` (por defecto `true`); en express `false` (las jornadas no tienen orden).
  - `MatchRow`: estado `lineupBlockedReason` cuando es tu partido pendiente, `!lineupOpen` y viene el motivo (prioridad sobre "X ya ha enviado su alineación"); con `protectedUntil` futuro, línea "Alineaciones reveladas: sus Pokémon no se pueden mover hasta el resultado o las 14:30." (`formatTime(new Date(protectedUntil))`).
  - `HomeLeagueCard` `SeasonCard` en express: la línea de jornada pasa a "Torneo · sáb 12 y dom 13 dic" (o "Torneo terminado" en `finished`), y en vez de "Descansas / Ya has jugado esta jornada" sale "Próximo: X" o "Has jugado todos tus partidos".

- [ ] **Step 1: Tests**

`ExpressBanner.test.tsx`: las tres fases con `vi.setSystemTime`.
`SchedulePage.test.tsx`: calendario express → banner, "Jornada 1" sin "Primera vuelta", sin "Jornada actual", un solo chip de mercado, sin "Aplazar desde aquí"; partido propio con `lineupOpen: false` y `lineupBlockedReason` → se ve el motivo y no "Declarar alineación"; partido con `protectedUntil` en 1 h → la línea de protección. Calendario normal → igual que hoy (los tests existentes).
`SchedulePage.mobile.test.tsx`: banner y motivo también en móvil.
`HomePage.test.tsx`: tarjeta de liga express en temporada → "Torneo · …" y "Próximo: X".

- [ ] **Step 2: Ver fallar, implementar, ver pasar**

Run: `rtk proxy npx vitest run src/components/schedule src/pages/SchedulePage.test.tsx src/pages/SchedulePage.mobile.test.tsx src/pages/HomePage.test.tsx`
Expected: PASS.

- [ ] **Step 3: Commit** `feat(liga): calendario y home de la liga express`

---

### Task 7: Verificación, docs y PR

- [ ] **Step 1:** `npm run lint`, `npm run api:check`, `rtk proxy npx vitest run`, `npm run build`. Expected: todo en verde.
- [ ] **Step 2:** Prueba en el navegador con el back local (`.env.local` con `VITE_API_URL=http://localhost:8080`): crear una liga express, cambiar el finde en Configuración, completar un draft de 2 jugadores, ver Calendario y Equipos en escritorio y móvil (375 px). Capturas para el PR.
- [ ] **Step 3:** Vault (`git pull` antes): `Liga express.md` (`prs_front`, estado, sección Frontend con lo hecho), `40 Frontend/Estructura frontend.md` si cambian piezas compartidas (`utils/express.ts`, `FormatSection`, `ExpressBanner`), `API REST.md` (página ↔ endpoint de `PUT /format`). Commit y push a `main`.
- [ ] **Step 4:** Push y PR contra `main` por la API REST, con el aviso de orden de despliegue (esperar a la release del back) y `🤖 Generated with [Claude Code](https://claude.com/claude-code)` al final.
