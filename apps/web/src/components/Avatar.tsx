import { Link } from '@tanstack/react-router';
import { cx } from './ui';

export type CardUser = {
  id: string;
  handle: string;
  displayName: string;
  role: 'singer' | 'kj' | 'venue';
  avatarHue: number;
  avatarEmoji: string;
  avatarUrl?: string | null;
  isPro?: boolean;
};

const SIZES = {
  xs: 'size-6 text-xs',
  sm: 'size-8 text-sm',
  md: 'size-10 text-lg',
  lg: 'size-14 text-2xl',
  xl: 'size-24 text-5xl',
};

// Warm, muted backstage tones so avatars never clash with the ON AIR / tungsten palette
const CLUB_PALETTE = [
  'linear-gradient(145deg, #3D2820, #201613)',
  'linear-gradient(145deg, #3A2E1E, #1F1912)',
  'linear-gradient(145deg, #27303C, #161B22)',
  'linear-gradient(145deg, #3B2229, #1E1316)',
  'linear-gradient(145deg, #2B3328, #171B15)',
  'linear-gradient(145deg, #382A24, #1D1714)',
];

/** The person's uploaded photo, or a warm backstage medallion with their emblem. */
export function Avatar({
  user,
  size = 'md',
  ring,
  ghost,
  className,
}: {
  user: Pick<CardUser, 'avatarHue' | 'avatarEmoji' | 'displayName' | 'role'> & { avatarUrl?: string | null };
  size?: keyof typeof SIZES;
  ring?: boolean;
  ghost?: boolean;
  className?: string;
}) {
  if (user.avatarUrl && !ghost) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.displayName}
        title={user.displayName}
        className={cx(
          'shrink-0 object-cover select-none',
          user.role === 'venue' ? 'rounded-lg' : 'rounded-full',
          SIZES[size],
          ring && 'ring-2 ring-backstage',
          className,
        )}
      />
    );
  }
  const bg = CLUB_PALETTE[Math.abs(user.avatarHue) % CLUB_PALETTE.length];
  return (
    <span
      title={user.displayName}
      className={cx(
        'relative inline-grid shrink-0 place-items-center border border-chalk/15 select-none',
        user.role === 'venue' ? 'rounded-lg' : 'rounded-full',
        SIZES[size],
        ring && 'ring-2 ring-backstage',
        ghost && 'opacity-45 grayscale',
        className,
      )}
      style={{ background: bg }}
    >
      <span className="leading-none">{ghost ? '👻' : user.avatarEmoji}</span>
    </span>
  );
}

export function AvatarStack({ users, max = 5, size = 'sm' }: { users: CardUser[]; max?: number; size?: keyof typeof SIZES }) {
  const extra = users.length - max;
  return (
    <div className="flex -space-x-2">
      {users.slice(0, max).map((u) => (
        <Avatar key={u.id} user={u} size={size} ring />
      ))}
      {extra > 0 && (
        <span
          className={cx(
            'font-mono-data inline-grid place-items-center rounded-full border border-line bg-booth-3 font-semibold text-chalk-muted ring-2 ring-backstage',
            SIZES[size],
            '!text-[10px]',
          )}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}

export const ROLE_LABEL = { singer: 'Singer', kj: 'KJ', venue: 'Venue' } as const;

export function UserRow({ user, sub, right, link = true }: { user: CardUser; sub?: React.ReactNode; right?: React.ReactNode; link?: boolean }) {
  const body = (
    <>
      <Avatar user={user} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 truncate font-semibold text-chalk">
          {user.displayName}
          {user.role !== 'singer' && (
            <span className="font-mono-data rounded-sm border border-wipe/40 bg-wipe/12 px-1.5 text-[10px] font-bold uppercase text-wipe">
              {ROLE_LABEL[user.role]}
            </span>
          )}
          {user.isPro && (
            <span className="font-mono-data rounded-sm border border-tungsten/40 bg-tungsten/12 px-1.5 text-[10px] font-bold uppercase text-tungsten">
              Pro
            </span>
          )}
        </div>
        <div className="truncate text-xs text-chalk-muted">{sub ?? `@${user.handle}`}</div>
      </div>
    </>
  );
  return (
    <div className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-chalk/[0.03]">
      {link ? (
        <Link to="/u/$handle" params={{ handle: user.handle }} className="flex min-w-0 flex-1 items-center gap-3">
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
      )}
      {right}
    </div>
  );
}
