import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import TeamSize from './TeamSize';

describe('TeamSize', () => {
  it('por encima del máximo se marca y lo explica', () => {
    render(<TeamSize size={11} max={10} />);

    const counter = screen.getByText('11/10');
    expect(counter).toHaveClass('team-size-over');
    expect(counter).toHaveAttribute('title', 'Por encima del máximo del equipo');
  });

  it('en el máximo no se marca', () => {
    render(<TeamSize size={10} max={10} className="rival-team-size" />);

    const counter = screen.getByText('10/10');
    expect(counter).not.toHaveClass('team-size-over');
    expect(counter).toHaveClass('rival-team-size');
    expect(counter).not.toHaveAttribute('title');
  });

  it('con sufijo', () => {
    render(<TeamSize size={10} max={10} suffix=" Pokémon" />);

    expect(screen.getByText('10/10 Pokémon')).toBeInTheDocument();
  });
});
