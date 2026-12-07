interface Props {
  size: number;
  max: number;
  /** Texto tras el contador, p. ej. " Pokémon". */
  suffix?: string;
  className?: string;
}

/** Contador "N/M" de un equipo; en rojo si pasa del máximo (equipos de antes de que robar respetara el tope). */
export default function TeamSize({ size, max, suffix = '', className }: Props) {
  const over = size > max;
  const classes = [className, over ? 'team-size-over' : null].filter(Boolean).join(' ') || undefined;
  return (
    <span className={classes} title={over ? 'Por encima del máximo del equipo' : undefined}>
      {size}/{max}{suffix}
    </span>
  );
}
