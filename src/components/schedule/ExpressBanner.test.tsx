import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import ExpressBanner from './ExpressBanner';

describe('ExpressBanner', () => {
  afterEach(() => { vi.useRealTimers(); });

  const at = (date: Date) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(date);
    render(<ExpressBanner saturday="2026-12-12" />);
    return screen.getByRole('status');
  };

  it('antes del sábado: se puede declarar y se revela desde el sábado', () => {
    const banner = at(new Date(2026, 11, 11, 20, 0));
    expect(banner).toHaveTextContent('Torneo express · sáb 12 y dom 13 dic');
    expect(banner).toHaveTextContent('Empieza el sábado a las 00:00. Ya puedes declarar alineaciones; se revelan desde el sábado.');
  });

  it('en juego: cierres del mercado y de los replays', () => {
    expect(at(new Date(2026, 11, 13, 12, 0)))
      .toHaveTextContent('En juego: el mercado cierra el domingo a las 23:59 y los replays valen hasta el lunes a las 23:59.');
  });

  it('desde el lunes: terminado', () => {
    expect(at(new Date(2026, 11, 14, 9, 0))).toHaveTextContent('Torneo terminado.');
  });
});
