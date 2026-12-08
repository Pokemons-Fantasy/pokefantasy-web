import { describe, it, expect } from 'vitest';
import { expressMarketStatus, windowStatus } from './market';
import type { JornadaDto, ScheduleResponse } from '../api/leagues';

const jornada = (roundNumber: number, done: boolean, extra: Partial<JornadaDto> = {}): JornadaDto => ({
  roundNumber,
  matches: [{ id: `m${roundNumber}`, player1: 'ash', player2: 'brock', status: done ? 'COMPLETED' : 'PENDING' }],
  ...extra,
});

const schedule = (jornadas: JornadaDto[], open: Partial<Pick<ScheduleResponse, 'stealWindowOpen' | 'swapWindowOpen'>> = {}): ScheduleResponse => ({
  leagueId: 'l1', jornadas, stealWindowOpen: false, swapWindowOpen: false, ...open,
});

// Jueves 2026-06-04: la jornada 2 tiene cierre de robos ese jueves a las 23:59
const J2 = jornada(2, false, {
  startDate: '2026-06-01', stealDeadline: '2026-06-04T23:59:00', swapDeadline: '2026-06-05T16:00:00',
});

describe('windowStatus', () => {
  it('abierta con más de un día por delante: muestra día y hora de cierre', () => {
    const s = schedule([jornada(1, true), J2], { stealWindowOpen: true });
    expect(windowStatus('steal', s, new Date('2026-06-02T10:00:00'))).toEqual({
      open: true, text: 'abiertos · cierran jue 23:59',
    });
  });

  it('abierta con menos de 24 h: cuenta atrás en horas', () => {
    const s = schedule([jornada(1, true), J2], { stealWindowOpen: true });
    expect(windowStatus('steal', s, new Date('2026-06-04T18:30:00')).text).toBe('abiertos · cierran en 5 h');
  });

  it('abierta con menos de una hora: cuenta atrás en minutos', () => {
    const s = schedule([jornada(1, true), J2], { swapWindowOpen: true });
    expect(windowStatus('swap', s, new Date('2026-06-05T15:35:00')).text).toBe('abiertos · cierran en 25 min');
  });

  it('abierta sin fecha de cierre', () => {
    const s = schedule([jornada(1, false)], { swapWindowOpen: true });
    expect(windowStatus('swap', s, new Date('2026-06-02T10:00:00')).text).toBe('abiertos');
  });

  it('cerrada: abre al completarse la jornada activa', () => {
    const s = schedule([jornada(1, true), J2]);
    expect(windowStatus('steal', s, new Date('2026-06-05T10:00:00'))).toEqual({
      open: false, text: 'cerrados · abren al completarse la jornada 2',
    });
  });

  it('cerrada con la temporada terminada', () => {
    const s = schedule([jornada(1, true), jornada(2, true)]);
    expect(windowStatus('swap', s, new Date('2026-06-05T10:00:00')).text).toBe('cerrados · temporada terminada');
  });

  it('cerrada sin fechas en el calendario', () => {
    const s = schedule([jornada(1, false)]);
    expect(windowStatus('steal', s, new Date('2026-06-05T10:00:00')).text).toBe('cerrados · falta la fecha de la jornada 1');
  });
});

describe('expressMarketStatus', () => {
  const express = (open: boolean): ScheduleResponse => ({
    leagueId: 'l1', format: 'EXPRESS', expressWeekend: '2026-12-12', stealWindowOpen: open, swapWindowOpen: open,
    jornadas: [jornada(1, false)],
  });

  it('abierto el sábado: cierra el domingo a las 23:59', () => {
    expect(expressMarketStatus(express(true), new Date(2026, 11, 12, 12, 0)))
      .toEqual({ open: true, text: 'abierto · cierra dom 23:59' });
  });

  it('abierto el domingo: cuenta atrás en horas y en minutos', () => {
    expect(expressMarketStatus(express(true), new Date(2026, 11, 13, 10, 0)).text).toBe('abierto · cierra en 13 h');
    expect(expressMarketStatus(express(true), new Date(2026, 11, 13, 23, 30)).text).toBe('abierto · cierra en 29 min');
  });

  it('cerrado: torneo terminado', () => {
    expect(expressMarketStatus(express(false), new Date(2026, 11, 14, 10, 0)))
      .toEqual({ open: false, text: 'cerrado · torneo terminado' });
  });
});
