import { Link } from '@tanstack/react-router';
import { Heart, Star, Wine } from 'lucide-react';
import { AvatarStack } from '~/components/Avatar';
import { BusyMeter } from '~/components/BusyMeter';
import { cx, formatSpecial, OnAirLamp } from '~/components/ui';
import { VenueArt } from '~/components/VenueArt';
import { DAYS, hoursLabel, timeLabel } from '~/lib/format';
import type { VenueSummary } from '~/lib/queries';

export function StatusLine({ v }: { v: VenueSummary }) {
  if (v.kjNow)
    return (
      <span className="flex items-center gap-2 text-xs">
        <OnAirLamp compact animate={false} />
        <span className="truncate font-medium text-chalk">{v.kjNow.kj.displayName}</span>
      </span>
    );
  if (v.isLive)
    return (
      <span className="font-mono-data text-[11px] font-semibold text-tungsten uppercase tracking-wide">
        Live now · KJ not checked in yet
      </span>
    );
  if (v.tonight)
    return (
      <span className="font-mono-data text-[11px] font-medium text-chalk-muted uppercase tracking-wide">
        Tonight {hoursLabel(v.tonight.startMin, v.tonight.endMin)}
      </span>
    );
  if (v.nextNight)
    return (
      <span className="font-mono-data text-[11px] text-chalk-faint">
        Next: {DAYS[v.nextNight.dayOfWeek]} {timeLabel(v.nextNight.startsAt)}
      </span>
    );
  return <span className="font-mono-data text-[11px] text-chalk-faint">No karaoke scheduled</span>;
}

export function VenueCard({
  v,
  selected,
  onHover,
  compact,
}: {
  v: VenueSummary;
  selected?: boolean;
  onHover?: () => void;
  compact?: boolean;
}) {
  return (
    <Link
      to="/venues/$slug"
      params={{ slug: v.slug }}
      onMouseEnter={onHover}
      className={cx(
        'group flex gap-3.5 rounded-xl border p-3 transition',
        selected
          ? 'spotlight border-tungsten/50 bg-booth-2'
          : 'border-line bg-booth hover:border-line-strong hover:bg-booth-2',
        compact && 'w-[86vw] max-w-sm shrink-0 snap-center shadow-2xl',
      )}
    >
      <div className="relative shrink-0">
        <VenueArt name={v.name} hue={v.hue} photoUrl={v.photoUrl} className="size-20 rounded-lg sm:size-[88px]" />
        {v.isPremiere && (
          <span
            className="absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-sm bg-tungsten text-backstage shadow"
            title="Premier Partner"
          >
            <Star className="size-3 fill-current" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-marquee-sm truncate text-xl text-chalk">{v.name}</div>
            <div className="font-mono-data truncate text-[11px] text-chalk-faint">
              {v.neighborhood} · {v.distanceMi} mi
            </div>
          </div>
          {v.isFavorite && <Heart className="size-4 shrink-0 fill-onair text-onair" />}
        </div>

        <StatusLine v={v} />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {(v.isLive || v.crowd.count > 0) && <BusyMeter level={v.crowd.level} count={v.crowd.count} compact={compact} />}
          {v.friendsHere.length > 0 && (
            <span className="flex items-center gap-1.5 text-xs text-chalk-muted">
              <AvatarStack users={v.friendsHere} max={3} size="xs" />
              <span className="font-mono-data text-[11px]">
                {v.friendsHere.length} friend{v.friendsHere.length > 1 ? 's' : ''}
              </span>
            </span>
          )}
        </div>

        {v.specialsToday[0] && (() => {
          const sp = formatSpecial(v.specialsToday[0].price, v.specialsToday[0].title);
          return (
            <div className="flex items-center gap-1.5 truncate pt-0.5 text-xs">
              <Wine className="size-3.5 shrink-0 text-tungsten" />
              <span className="font-mono-data font-bold text-tungsten">{sp.price}</span>
              {sp.title && <span className="truncate text-chalk-muted">{sp.title}</span>}
            </div>
          );
        })()}
      </div>
    </Link>
  );
}
