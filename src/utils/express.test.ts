import { describe, it, expect } from 'vitest';
import type { MatchDto, ScheduleResponse } from '../api/leagues';
import type { DraftPick } from '../api/pokemons';
import { isExpress, jornadaLock, lockReason, tournamentPhase, upcomingWeekends, weekendLabel } from './express';

describe('isExpress', () => {
  it('solo con formato EXPRESS', () => {
    expect(isExpress({ format: 'EXPRESS' })).toBe(true);
    expect(isExpress({ format: 'STANDARD' })).toBe(false);
    expect(isExpress({})).toBe(false);
    expect(isExpress(null)).toBe(false);
  });
});

describe('upcomingWeekends', () => {
  it('entre semana empieza en el próximo sábado, de 7 en 7 días', () => {
    const weekends = upcomingWeekends(new Date(2026, 11, 9, 12, 0));
    expect(weekends).toHaveLength(8);
    expect(weekends[0]).toBe('2026-12-12');
    expect(weekends[1]).toBe('2026-12-19');
    expect(weekends[7]).toBe('2027-01-30');
  });

  it('el sábado y el domingo empieza en el finde en curso', () => {
    expect(upcomingWeekends(new Date(2026, 11, 12, 10, 0))[0]).toBe('2026-12-12');
    expect(upcomingWeekends(new Date(2026, 11, 13, 23, 0))[0]).toBe('2026-12-12');
  });

  it('el lunes ya es el siguiente', () => {
    expect(upcomingWeekends(new Date(2026, 11, 14, 0, 30))[0]).toBe('2026-12-19');
  });

  it('acepta otra cantidad', () => {
    expect(upcomingWeekends(new Date(2026, 11, 9), 3)).toEqual(['2026-12-12', '2026-12-19', '2026-12-26']);
  });
});

describe('weekendLabel', () => {
  it('sábado y domingo del mismo mes', () => {
    expect(weekendLabel('2026-12-12')).toBe('sáb 12 y dom 13 dic');
    expect(weekendLabel('2027-01-30')).toBe('sáb 30 y dom 31 ene');
  });

  it('cambio de mes', () => {
    expect(weekendLabel('2026-10-31')).toBe('sáb 31 oct y dom 1 nov');
  });
});

describe('tournamentPhase', () => {
  it('del sábado 00:00 al lunes 00:00 se juega', () => {
    expect(tournamentPhase('2026-12-12', new Date(2026, 11, 11, 23, 59))).toBe('upcoming');
    expect(tournamentPhase('2026-12-12', new Date(2026, 11, 12, 0, 0))).toBe('playing');
    expect(tournamentPhase('2026-12-12', new Date(2026, 11, 13, 23, 59))).toBe('playing');
    expect(tournamentPhase('2026-12-12', new Date(2026, 11, 14, 0, 0))).toBe('finished');
  });
});

describe('jornadaLock', () => {
  it('la jornada del back, o nada', () => {
    expect(jornadaLock({ lockedThroughJornada: 3 })).toEqual({ kind: 'jornada', jornada: 3 });
    expect(jornadaLock({ lockedThroughJornada: null })).toBeNull();
    expect(jornadaLock({})).toBeNull();
  });
});

describe('lockReason', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  const pick = (over: Partial<DraftPick> = {}): DraftPick =>
    ({ username: 'misty', pokemonName: 'Starmie', pokemonId: 121, round: 1, pickedAt: '', locked: true, ...over });
  const match = (over: Partial<MatchDto> = {}): MatchDto =>
    ({ id: 'm1', player1: 'ash', player2: 'misty', status: 'PENDING', ...over });
  const schedule = (format: 'STANDARD' | 'EXPRESS', matches: MatchDto[] = []): ScheduleResponse => ({
    leagueId: 'l1', format, stealWindowOpen: true, swapWindowOpen: true,
    jornadas: [{ roundNumber: 1, matches }],
  });
  const revealed = (protectedUntil: string, names = ['Starmie']) => match({
    player1Lineup: { pokemonNames: ['Pikachu'] },
    player2Lineup: { pokemonNames: names },
    protectedUntil,
  });

  it('sin bloqueo, nada', () => {
    expect(lockReason(pick({ locked: false }), schedule('EXPRESS'), now)).toBeNull();
  });

  it('liga normal: la jornada', () => {
    expect(lockReason(pick({ lockedThroughJornada: 3 }), schedule('STANDARD'), now)).toEqual({ kind: 'jornada', jornada: 3 });
  });

  it('express sin partido protegido: hasta su próximo partido', () => {
    expect(lockReason(pick(), schedule('EXPRESS', [match()]), now)).toEqual({ kind: 'next-match' });
  });

  it('express en la alineación revelada de su dueño: protegido hasta esa hora', () => {
    const until = '2026-12-12T11:00:00Z';
    expect(lockReason(pick(), schedule('EXPRESS', [revealed(until)]), now))
      .toEqual({ kind: 'protected', until: new Date(until) });
  });

  it('protección ya caducada: hasta su próximo partido', () => {
    expect(lockReason(pick(), schedule('EXPRESS', [revealed('2026-12-12T09:59:00Z')]), now)).toEqual({ kind: 'next-match' });
  });

  it('el nombre en la alineación con otras mayúsculas también protege', () => {
    const until = '2026-12-12T11:30:00Z';
    expect(lockReason(pick(), schedule('EXPRESS', [revealed(until, ['STARMIE'])]), now))
      .toEqual({ kind: 'protected', until: new Date(until) });
  });

  it('la alineación del rival no protege al Pokémon de otro', () => {
    const m = match({ player1Lineup: { pokemonNames: ['Starmie'] }, player2Lineup: { pokemonNames: ['Psyduck'] },
      protectedUntil: '2026-12-12T11:00:00Z' });
    expect(lockReason(pick(), schedule('EXPRESS', [m]), now)).toEqual({ kind: 'next-match' });
  });

  it('sin calendario ni jornada, nada', () => {
    expect(lockReason(pick(), null, now)).toBeNull();
  });
});
