import { cx } from './ui';

type Level = 'quiet' | 'warming-up' | 'busy' | 'packed';

const META: Record<Level, { label: string; bars: number; peak?: boolean }> = {
  quiet: { label: 'Quiet', bars: 1 },
  'warming-up': { label: 'Warming', bars: 2 },
  busy: { label: 'Busy', bars: 3 },
  packed: { label: 'Packed', bars: 4, peak: true },
};

/**
 * Single-ramp tungsten LED VU ladder.
 * Strict color discipline: crowd level stays in warm tungsten/amber (never ON AIR red).
 */
export function BusyMeter({
  level,
  count,
  compact,
  size = 'sm',
}: {
  level: Level;
  count?: number;
  compact?: boolean;
  size?: 'sm' | 'lg';
}) {
  const m = META[level];
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span
        className={cx('inline-flex items-end gap-[2.5px]', size === 'lg' ? 'h-5 gap-1' : 'h-3.5')}
        aria-label={`Crowd level: ${m.label}`}
      >
        {[1, 2, 3, 4].map((i) => {
          const lit = i <= m.bars;
          const isPeak = i === 4 && m.peak;
          return (
            <span
              key={i}
              className={cx(
                'rounded-[1.5px] transition-colors',
                size === 'lg' ? 'w-1.5' : 'w-[3px]',
                lit
                  ? isPeak
                    ? 'bg-tungsten shadow-[0_0_8px_rgb(255_181_74/0.7)]'
                    : i === 3
                      ? 'bg-tungsten/90'
                      : 'bg-tungsten/65'
                  : 'bg-chalk/12',
              )}
              style={{ height: `${35 + i * 16}%` }}
            />
          );
        })}
      </span>
      <span className={cx('font-mono-data font-semibold', m.peak ? 'text-tungsten' : 'text-tungsten/85')}>
        {m.label}
      </span>
      {!compact && count !== undefined && (
        <span className="font-mono-data text-chalk-muted">{count} here</span>
      )}
    </span>
  );
}
