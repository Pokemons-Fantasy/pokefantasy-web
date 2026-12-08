import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LeagueFormatBadge from './LeagueFormatBadge';

describe('LeagueFormatBadge', () => {
  it('pinta "Express" en una liga express', () => {
    render(<LeagueFormatBadge format="EXPRESS" />);
    expect(screen.getByText('Express')).toHaveClass('badge', 'badge-express');
  });

  it('nada en una liga normal o sin formato', () => {
    const { container, rerender } = render(<LeagueFormatBadge format="STANDARD" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<LeagueFormatBadge />);
    expect(container).toBeEmptyDOMElement();
  });
});
