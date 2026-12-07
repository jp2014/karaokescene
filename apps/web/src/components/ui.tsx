import { AnimatePresence, motion } from 'motion/react';
import { clsx } from 'clsx';
import { X, Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

export const cx = clsx;

/** Avoids duplicate price prefixes like "$3 $3 Wells". */
export function formatSpecial(price: string, title: string) {
  const p = price.trim();
  const t = title.trim();
  if (!p) return { price: '', title: t };
  if (t.toLowerCase().startsWith(p.toLowerCase())) {
    return { price: p, title: t.slice(p.length).trim() };
  }
  return { price: p, title: t };
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'live' | 'paper' | 'wipe';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
};

export function Button({ variant = 'secondary', size = 'md', loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'relative inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none select-none whitespace-nowrap cursor-pointer',
        {
          primary: 'bg-paper text-ink-paper shadow-paper hover:bg-paper-2 font-bold',
          live: 'bg-onair text-chalk shadow-onair hover:brightness-110 font-bold',
          wipe: 'bg-wipe text-backstage font-bold hover:brightness-110',
          paper: 'bg-paper text-ink-paper shadow-paper hover:bg-paper-2 font-bold',
          secondary: 'bg-booth-2 text-chalk border border-line hover:bg-booth-3 hover:border-line-strong',
          ghost: 'text-chalk-muted hover:text-chalk hover:bg-chalk/[0.05]',
          danger: 'bg-transparent text-danger border border-danger/45 hover:bg-danger/10',
        }[variant],
        { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-5 text-sm tracking-wide', icon: 'h-9 w-9' }[size],
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/**
 * Press-and-hold button with signature Lyric Wipe progress fill.
 * Both pointer AND keyboard (Enter/Space) require holding for `durationMs` so destructive actions can't fire accidentally.
 */
export function HoldButton({
  onConfirm,
  durationMs = 600,
  label,
  holdingLabel = 'Hold…',
  doneLabel = 'Done',
  variant = 'primary',
  icon,
  disabled,
  loading,
  className,
}: {
  onConfirm: () => void;
  durationMs?: number;
  label: ReactNode;
  holdingLabel?: ReactNode;
  doneLabel?: ReactNode;
  variant?: 'primary' | 'danger' | 'paper';
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stamped, setStamped] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const cancel = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setHolding(false);
    setProgress(0);
  };

  const begin = () => {
    if (disabled || loading || rafRef.current) return;
    setHolding(true);
    setStamped(false);
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        rafRef.current = null;
        setHolding(false);
        setStamped(true);
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate?.(12);
        }
        onConfirm();
        setTimeout(() => {
          setStamped(false);
          setProgress(0);
        }, 900);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onPointerDown={begin}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cancel();
        }
      }}
      onBlur={cancel}
      className={cx(
        'relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-lg px-5 text-sm font-bold tracking-wide select-none transition active:scale-[0.98] disabled:opacity-45 cursor-pointer',
        variant === 'primary' && 'border border-paper/45 bg-booth-2 text-chalk hover:border-paper/75',
        variant === 'danger' && 'border border-danger/50 bg-danger/10 text-danger hover:bg-danger/15',
        variant === 'paper' && 'border border-paper-2 bg-paper text-ink-paper shadow-paper',
        className,
      )}
    >
      <span
        aria-hidden
        className={cx(
          'pointer-events-none absolute inset-y-0 left-0 transition-none',
          variant === 'primary' && 'bg-tungsten/35',
          variant === 'danger' && 'bg-danger/35',
          variant === 'paper' && 'bg-wipe/30',
        )}
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
      <span className="relative z-10 flex items-center gap-2">
        {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
        {stamped ? doneLabel : holding ? holdingLabel : label}
      </span>
    </button>
  );
}

/**
 * Signature Karaoke Lyric Wipe: reveals text left-to-right like lyrics on a stage monitor.
 */
export function Wipe({
  children,
  active = true,
  color = 'text-tungsten',
  baseColor = 'text-chalk/30',
  delay = 0.08,
  duration = 0.75,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  color?: string;
  baseColor?: string;
  delay?: number;
  duration?: number;
  className?: string;
}) {
  return (
    <span className={cx('relative inline-block', className)}>
      <span className={baseColor}>{children}</span>
      <motion.span
        aria-hidden
        initial={{ clipPath: 'inset(0 100% 0 0)' }}
        animate={{ clipPath: active ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)' }}
        transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
        className={cx('pointer-events-none absolute inset-0 select-none', color)}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Physical Printed Paper primitive: coupons, song slips, QR passes, punch cards, Closing Time recap.
 * Uses true CSS mask-image cutouts for notches and restrained 0.35deg max tilt.
 */
export function Paper({
  children,
  className,
  notched,
  tilt = 'none',
  serial,
  header,
}: {
  children: ReactNode;
  className?: string;
  notched?: boolean;
  tilt?: 'left' | 'right' | 'none';
  serial?: string;
  header?: ReactNode;
}) {
  const hasHead = !!(header || serial);
  return (
    <div
      className={cx(
        'paper-surface relative rounded-lg border border-paper-2/90 text-ink-paper transition-transform',
        notched && hasHead && 'paper-notched',
        tilt === 'left' && '-rotate-[0.35deg] hover:rotate-0',
        tilt === 'right' && 'rotate-[0.35deg] hover:rotate-0',
        className,
      )}
    >
      {hasHead && (
        <div className="paper-perf flex h-9 items-center justify-between gap-2 px-4">
          <div className="font-mono-data truncate text-[10px] font-semibold tracking-[0.14em] text-ink-paper/70 uppercase">{header}</div>
          {serial && <div className="font-mono-data shrink-0 text-[10px] font-semibold text-ink-paper/60">{serial}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

/** Unified page header used across primary and secondary views. */
export function PageHeader({
  kicker,
  title,
  accent,
  subtitle,
  action,
  className,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {kicker && <div className="kicker text-chalk-faint">{kicker}</div>}
        <h1 className="font-marquee mt-1 text-4xl text-chalk sm:text-5xl">
          {title}
          {accent && (
            <>
              {' '}
              <span className="text-tungsten">{accent}</span>
            </>
          )}
        </h1>
        {subtitle && <p className="mt-1.5 max-w-xl text-sm text-chalk-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * ON AIR Lamp: the single animated live indicator per screen (strictly for KJ on-site live state).
 */
export function OnAirLamp({
  label = 'ON AIR',
  animate = true,
  compact = false,
  className,
}: {
  label?: string;
  animate?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-sm border border-onair/60 bg-onair/15 font-mono-data font-bold tracking-[0.14em] text-onair uppercase whitespace-nowrap',
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]',
        animate && 'animate-onair',
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-onair" />
      {label}
    </span>
  );
}

export function Card({
  className,
  children,
  glow,
  spotlight,
}: {
  className?: string;
  children: ReactNode;
  glow?: 'pink' | 'cyan' | 'onair' | 'tungsten';
  spotlight?: boolean;
}) {
  return (
    <div
      className={cx(
        'rounded-xl border border-line bg-booth shadow-booth',
        (spotlight || glow === 'cyan' || glow === 'tungsten') && 'spotlight border-tungsten/25',
        (glow === 'pink' || glow === 'onair') && 'border-onair/40 shadow-onair',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Section({
  title,
  kicker,
  action,
  children,
  className,
  icon,
}: {
  title: ReactNode;
  kicker?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <section className={cx('space-y-3', className)}>
      <div>
        {kicker && <div className="kicker mb-1 text-chalk-faint">{kicker}</div>}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-chalk">
            {icon}
            {title}
          </h2>
          {action}
        </div>
      </div>
      {children}
    </section>
  );
}

export function Pill({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  tone?: 'default' | 'live' | 'pink' | 'cyan' | 'gold' | 'violet' | 'muted' | 'wipe' | 'paper';
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono-data text-[10px] font-semibold uppercase tracking-[0.1em] whitespace-nowrap',
        {
          default: 'border border-line bg-booth-2 text-chalk',
          live: 'border border-onair/50 bg-onair/15 text-onair',
          pink: 'border border-tungsten/35 bg-tungsten/12 text-tungsten',
          cyan: 'border border-wipe/40 bg-wipe/15 text-wipe',
          wipe: 'border border-wipe/40 bg-wipe/15 text-wipe',
          gold: 'border border-tungsten/40 bg-tungsten/15 text-tungsten',
          violet: 'border border-tungsten/35 bg-tungsten/12 text-tungsten',
          muted: 'border border-line bg-booth-2/70 text-chalk-muted',
          paper: 'bg-paper text-ink-paper font-bold',
        }[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Static warm live dot. No `relative` in base classes so callers can position it cleanly with `absolute`. */
export function LiveDot({ className, color = 'bg-onair', animate = false }: { className?: string; color?: string; animate?: boolean }) {
  return (
    <span className={cx('inline-flex size-2 shrink-0 rounded-full', color, animate && 'shadow-[0_0_10px_var(--color-onair)]', className)} />
  );
}

export function Chip({
  active,
  onClick,
  children,
  icon,
  compact,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  icon?: ReactNode;
  compact?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'inline-flex h-8 items-center rounded-md border font-semibold tracking-wide transition whitespace-nowrap cursor-pointer',
        compact ? 'gap-1 px-2 text-[11px]' : 'gap-1.5 px-3 text-xs',
        active
          ? 'border-paper bg-paper text-ink-paper'
          : 'border-line bg-booth-2 text-chalk-muted hover:text-chalk hover:border-line-strong',
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cx(
        'relative h-6 w-11 shrink-0 rounded-full border transition cursor-pointer',
        on ? 'border-tungsten bg-tungsten' : 'border-line-strong bg-booth-3',
        disabled && 'opacity-45',
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 600, damping: 35 }}
        className={cx('absolute top-0.5 size-4 rounded-full bg-backstage shadow', on ? 'right-0.5' : 'left-0.5')}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = 'md',
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  const id = options.map((x) => x.value).join('-');
  return (
    <div className={cx('inline-flex rounded-lg bg-booth-2 p-1 border border-line', size === 'sm' && 'text-xs')}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'relative rounded-md font-semibold transition cursor-pointer whitespace-nowrap',
            size === 'sm' ? 'px-2.5 py-1' : 'px-3.5 py-1.5 text-sm',
            value === o.value ? 'text-ink-paper' : 'text-chalk-muted hover:text-chalk',
          )}
        >
          {value === o.value && (
            <motion.span
              layoutId={`seg-${id}`}
              className="absolute inset-0 rounded-md bg-paper"
              transition={{ type: 'spring', stiffness: 520, damping: 38 }}
            />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-booth/60 px-6 py-10 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-lg border border-line bg-booth-2 text-xl text-chalk-muted">{icon}</div>
      <p className="font-semibold text-chalk">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-chalk-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx('size-5 animate-spin text-chalk-muted', className)} />;
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-chalk-muted">
        <div className="h-1 w-32 overflow-hidden rounded-full bg-booth-3">
          <motion.div
            className="h-full bg-tungsten"
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
        <span className="font-mono-data text-xs tracking-widest uppercase">Soundcheck…</span>
      </div>
    </div>
  );
}

/** Bottom sheet on phones, centered dialog on larger screens. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-black/75 backdrop-blur-xs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal
            initial={{ y: 36, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 36, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className={cx(
              'relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line-strong bg-booth shadow-2xl sm:rounded-xl pb-safe',
              wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
            )}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-chalk/20 sm:hidden" />
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
              <div className="font-display text-lg font-bold">{title}</div>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
                <X className="size-4" />
              </Button>
            </div>
            <div className="overflow-y-auto px-5 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Consistent mono stat block: every value stays chalk in one face; status shows as a small indicator dot. */
export function Stat({
  label,
  value,
  sub,
  dot,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  dot?: 'onair' | 'tungsten' | 'wipe';
}) {
  return (
    <div className="rounded-lg border border-line bg-booth-2/80 p-3.5">
      <div className="kicker flex items-center gap-1.5 text-chalk-faint">
        {dot && (
          <span
            className={cx(
              'size-1.5 rounded-full',
              dot === 'onair' && 'bg-onair',
              dot === 'tungsten' && 'bg-tungsten',
              dot === 'wipe' && 'bg-wipe',
            )}
          />
        )}
        {label}
      </div>
      <div className="font-mono-data mt-1.5 text-2xl font-bold tracking-tight text-chalk sm:text-3xl">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-chalk-muted">{sub}</div>}
    </div>
  );
}
