import { cx } from './ui';

/**
 * Distinct duotone gig-poster colorways + geometric motifs per venue
 * so neighbouring rooms (NM, NN, ME, DD) are immediately distinguishable.
 */
const POSTER_THEMES = [
  { bg: '#2C1512', glow: 'rgba(255, 110, 64, 0.52)', ink: '#FFE2D6', accent: '#FF6E40', motif: 'lines' }, // Vermilion Brass
  { bg: '#112630', glow: 'rgba(56, 189, 248, 0.48)', ink: '#D6F3FF', accent: '#38BDF8', motif: 'dots' }, // Cyan Club
  { bg: '#132A1E', glow: 'rgba(74, 222, 128, 0.44)', ink: '#D8FBE4', accent: '#4ADE80', motif: 'diag' }, // Emerald Lounge
  { bg: '#2A1633', glow: 'rgba(192, 132, 252, 0.48)', ink: '#F1E1FF', accent: '#C084FC', motif: 'rings' }, // Velvet Plum
  { bg: '#2E2210', glow: 'rgba(255, 181, 74, 0.54)', ink: '#FFF2D6', accent: '#FFB54A', motif: 'bars' }, // Tungsten Gold
  { bg: '#161D36', glow: 'rgba(96, 165, 250, 0.50)', ink: '#DCE9FF', accent: '#60A5FA', motif: 'dots' }, // Midnight Cobalt
  { bg: '#301522', glow: 'rgba(244, 114, 182, 0.48)', ink: '#FFE0F0', accent: '#F472B6', motif: 'diag' }, // Rose Neon
  { bg: '#232614', glow: 'rgba(163, 230, 53, 0.42)', ink: '#ECFAD2', accent: '#A3E635', motif: 'lines' }, // Chartreuse Dive
] as const;

function pickTheme(name: string, hue: number) {
  let h = Math.abs(hue) * 13 + name.length * 29;
  for (let i = 0; i < name.length; i++) h = (h * 37 + name.charCodeAt(i)) % 1009;
  return POSTER_THEMES[h % POSTER_THEMES.length];
}

function motifStyle(motif: (typeof POSTER_THEMES)[number]['motif']) {
  if (motif === 'dots') {
    return { backgroundImage: 'radial-gradient(rgb(245 239 230 / 0.22) 1px, transparent 1px)', backgroundSize: '8px 8px' };
  }
  if (motif === 'diag') {
    return { backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 8px, rgb(245 239 230 / 0.16) 8px 9px)' };
  }
  if (motif === 'bars') {
    return { backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 10px, rgb(245 239 230 / 0.14) 10px 11px)' };
  }
  if (motif === 'rings') {
    return { backgroundImage: 'repeating-radial-gradient(circle at 80% 80%, transparent 0 9px, rgb(245 239 230 / 0.15) 9px 10px)' };
  }
  return { backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 9px, rgb(245 239 230 / 0.16) 9px 10px)' };
}

export function VenueArt({
  name,
  hue,
  className,
  big,
  photoUrl,
}: {
  name: string;
  hue: number;
  className?: string;
  big?: boolean;
  photoUrl?: string | null;
}) {
  if (photoUrl) {
    return (
      <div className={cx('overflow-hidden bg-booth-2', !/\b(absolute|fixed)\b/.test(className ?? '') && 'relative', className)}>
        <img src={photoUrl} alt={name} className="absolute inset-0 size-full object-cover" />
      </div>
    );
  }
  const initials = name
    .replace(/^The /, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const t = pickTheme(name, hue);

  return (
    <div
      className={cx('overflow-hidden border border-line', !/\b(absolute|fixed)\b/.test(className ?? '') && 'relative', className)}
      style={{
        background: `radial-gradient(115% 85% at 15% 0%, ${t.glow}, transparent 68%), linear-gradient(155deg, ${t.bg}, #110E0C 88%)`,
      }}
    >
      <div className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: t.accent }} />
      <div className="absolute inset-0 opacity-60" style={motifStyle(t.motif)} />
      {!big && (
        <span
          className="font-marquee absolute inset-0 grid place-items-center text-[1.75rem] tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)] select-none"
          style={{ color: t.ink }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}

export function GalleryTile({
  hue,
  emoji,
  caption,
  kind,
  featured,
  mediaUrl,
  className,
}: {
  hue: number;
  emoji: string;
  caption: string;
  kind: string;
  featured?: boolean;
  mediaUrl?: string | null;
  className?: string;
}) {
  const t = pickTheme(caption, hue);
  return (
    <div
      className={cx('group relative aspect-square overflow-hidden rounded-lg border border-line', className)}
      style={{ background: `radial-gradient(100% 80% at 50% 0%, ${t.glow}, transparent 75%), ${t.bg}` }}
    >
      {mediaUrl && kind === 'video' ? (
        <video src={mediaUrl} className="absolute inset-0 size-full object-cover" muted playsInline loop autoPlay />
      ) : mediaUrl ? (
        <img src={mediaUrl} alt={caption} loading="lazy" className="absolute inset-0 size-full object-cover transition group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-4xl transition group-hover:scale-110">{emoji}</div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-backstage/95 via-backstage/60 to-transparent p-2.5 pt-8 text-xs font-medium text-chalk">
        {caption}
      </div>
      {kind === 'video' && (
        <span className="font-mono-data absolute top-2 left-2 rounded-sm bg-backstage/80 px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
          VIDEO
        </span>
      )}
      {featured && (
        <span className="font-mono-data absolute top-2 right-2 rounded-sm bg-tungsten px-1.5 py-0.5 text-[10px] font-bold text-backstage uppercase">
          FEATURED
        </span>
      )}
    </div>
  );
}
