import { DEMO } from '~/lib/demo';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Clock, Disc3, List, Map as MapIcon, MapPin, Radar, Radio, SlidersHorizontal, Sparkles, Sunset } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar, AvatarStack } from '~/components/Avatar';
import { Chip, cx, EmptyState, OnAirLamp, Segmented, Sheet, Spinner } from '~/components/ui';
import { api, unwrap } from '~/lib/api';
import { plural, SCENE_TZ, serverNow, timeLabel } from '~/lib/format';
import { useLocation } from '~/lib/location';
import { useMe, useVenues, type VenueFilters } from '~/lib/queries';
import { VenueCard } from './VenueCard';
import { VenueMap } from './VenueMap';

type When = 'all' | 'kjnow' | 'live' | 'tonight';
type Hours = 'any' | 'early' | 'prime' | 'late';
const HOURS: Record<Hours, { label: string; from?: number; to?: number }> = {
  any: { label: 'Any' },
  early: { label: '6–9p', from: 18 * 60, to: 21 * 60 },
  prime: { label: '9p–12a', from: 21 * 60, to: 24 * 60 },
  late: { label: '12a+', from: 24 * 60, to: 28 * 60 },
};

function sceneGreeting() {
  const parts = new Intl.DateTimeFormat('en-US', { weekday: 'long', hour: 'numeric', hourCycle: 'h23', timeZone: SCENE_TZ }).formatToParts(new Date(serverNow()));
  const day = parts.find((p) => p.type === 'weekday')?.value ?? 'Tonight';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 21);
  return `${day} ${hour >= 17 || hour < 4 ? 'night' : hour < 12 ? 'morning' : 'afternoon'}`;
}

export function DiscoverPage() {
  const { data: me } = useMe();
  const loc = useLocation();
  const [when, setWhen] = useState<When>('all');
  const [hours, setHours] = useState<Hours>('any');
  const [radiusMi, setRadius] = useState(20);
  const [selected, setSelected] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const filters: VenueFilters = {
    lat: Math.round(loc.current.lat * 1000) / 1000,
    lng: Math.round(loc.current.lng * 1000) / 1000,
    radiusMi,
    liveOnly: when === 'live',
    kjNowOnly: when === 'kjnow',
    tonightOnly: when === 'tonight',
    fromMin: HOURS[hours].from,
    toMin: HOURS[hours].to,
  };
  const { data, isLoading } = useVenues(filters);
  const venues = data?.venues ?? [];
  const stats = useMemo(
    () => ({
      live: venues.filter((v) => v.isLive).length,
      kjNow: venues.filter((v) => v.kjNow).length,
      singers: venues.reduce((n, v) => n + v.crowd.count, 0),
    }),
    [venues],
  );

  const timeAndRadiusControls = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-booth p-0.5">
        <Clock className="ml-2 size-3.5 text-chalk-faint" />
        {(Object.keys(HOURS) as Hours[]).map((k) => (
          <button
            key={k}
            onClick={() => setHours(k)}
            className={cx(
              'font-mono-data rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer',
              hours === k ? 'bg-paper text-ink-paper' : 'text-chalk-muted hover:text-chalk',
            )}
          >
            {HOURS[k].label}
          </button>
        ))}
      </div>
      <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-booth p-0.5">
        <MapPin className="ml-2 size-3.5 text-chalk-faint" />
        {[5, 10, 20].map((r) => (
          <button
            key={r}
            onClick={() => setRadius(r)}
            className={cx(
              'font-mono-data rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer',
              radiusMi === r ? 'bg-paper text-ink-paper' : 'text-chalk-muted hover:text-chalk',
            )}
          >
            {r} mi
          </button>
        ))}
      </div>
      {isLoading && <Spinner className="size-4" />}
    </div>
  );

  const desktopFilterBar = (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        <Chip active={when === 'all'} onClick={() => setWhen('all')}>All</Chip>
        <Chip active={when === 'kjnow'} onClick={() => setWhen('kjnow')} icon={<Disc3 className="size-3.5" />}>On Air</Chip>
        <Chip active={when === 'live'} onClick={() => setWhen('live')} icon={<Radio className="size-3.5" />}>Live</Chip>
        <Chip active={when === 'tonight'} onClick={() => setWhen('tonight')} icon={<Sunset className="size-3.5" />}>Scheduled</Chip>
      </div>
      {timeAndRadiusControls}
    </div>
  );

  const header = (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2.5">
          <OnAirLamp label={stats.kjNow ? `${stats.kjNow} ON AIR` : 'OFF AIR'} compact />
          <span className="font-mono-data text-[11px] tracking-widest text-chalk-muted uppercase">
            {sceneGreeting()} · {timeLabel(serverNow())}
          </span>
        </div>
        <h1 className="font-marquee mt-2.5 text-4xl text-chalk">
          {stats.live ? (
            <>
              <span className="text-tungsten">{plural(stats.live, 'LIVE ROOM')}</span> NEAR YOU
            </>
          ) : (
            'TONIGHT’S LINEUP'
          )}
        </h1>
        <p className="font-mono-data mt-1 text-xs text-chalk-muted">
          {stats.singers} singers checked in · {radiusMi} mi of {loc.mode === 'real' ? 'you' : loc.label}
        </p>
      </div>
      {desktopFilterBar}
    </div>
  );

  const list = (
    <div className="space-y-2.5">
      {venues.map((v) => (
        <VenueCard key={v.id} v={v} selected={v.id === selected} onHover={() => setSelected(v.id)} />
      ))}
      {!venues.length && !isLoading && (
        <EmptyState
          icon={<Radio className="size-5" />}
          title="No rooms match those filters"
          body={DEMO ? 'Try another time window, or time-travel to Friday night in Demo controls.' : 'Try a wider time window or radius.'}
        />
      )}
      {!!data?.outsideRadius && (
        <p className="font-mono-data px-2 pt-2 text-center text-[11px] text-chalk-faint">
          {plural(data.outsideRadius, 'more room')} outside {radiusMi} mi
        </p>
      )}
    </div>
  );

  return (
    <div className="lg:grid lg:h-dvh lg:grid-cols-[minmax(400px,468px)_1fr]">
      {/* Desktop lineup rail */}
      <div className="hidden overflow-y-auto border-r border-line bg-backstage p-6 lg:block">
        {header}
        {me && me.role !== 'singer' && <SingersNearYou />}
        <div className="mt-5">{list}</div>
      </div>

      {/* Map canvas */}
      <div className={cx('relative h-[calc(100dvh-114px)] lg:h-dvh', mobileView === 'list' && 'max-lg:hidden')}>
        <VenueMap
          venues={venues}
          center={data?.center ?? loc.current}
          radiusMi={radiusMi}
          me={loc.current}
          selectedId={selected}
          onSelect={setSelected}
          className="absolute inset-0"
        />
        <MapLegend />

        {data && !venues.length && (
          <div className="absolute inset-x-3 top-16 mx-auto max-w-sm rounded-xl border border-line-strong bg-booth p-4 shadow-2xl lg:top-4">
            <p className="font-semibold">No venues match yet</p>
            <p className="mt-1 text-sm text-chalk-muted">Try another time window or a wider radius.</p>
            {me?.role === 'kj' && <Link to="/my-venues" className="mt-2 block text-sm font-semibold text-tungsten">Add a venue →</Link>}
            {me?.role === 'venue' && <Link to="/hq" className="mt-2 block text-sm font-semibold text-tungsten">Set up your venue →</Link>}
          </div>
        )}

        {/* Mobile single-row floating filter strip (all 4 chips + radius fit cleanly on 390px) */}
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-backstage/85 to-transparent p-3 pb-5 lg:hidden">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scrollbar-none">
              <Chip compact active={when === 'all'} onClick={() => setWhen('all')}>All</Chip>
              <Chip compact active={when === 'kjnow'} onClick={() => setWhen('kjnow')} icon={<Disc3 className="size-3" />}>On Air</Chip>
              <Chip compact active={when === 'live'} onClick={() => setWhen('live')} icon={<Radio className="size-3" />}>Live</Chip>
              <Chip compact active={when === 'tonight'} onClick={() => setWhen('tonight')} icon={<Sunset className="size-3" />}>Later</Chip>
            </div>
            <button
              onClick={() => setFilterSheetOpen(true)}
              aria-label={`Time and radius filters (${HOURS[hours].label}, ${radiusMi} mi)`}
              className={cx(
                'inline-flex h-8 shrink-0 items-center gap-1 rounded-md border px-2 font-mono-data text-[11px] font-semibold transition cursor-pointer',
                hours !== 'any' || radiusMi !== 20
                  ? 'border-paper bg-paper text-ink-paper'
                  : 'border-line-strong bg-booth text-chalk',
              )}
            >
              <SlidersHorizontal className="size-3" />
              <span>{radiusMi} mi</span>
            </button>
          </div>
        </div>

        {/* Mobile bottom lineup drawer preview (no floating mini-player overlapping it) */}
        <div className="absolute inset-x-0 bottom-3 lg:hidden">
          <div className="mb-2 flex justify-center">
            <button
              onClick={() => setMobileView('list')}
              className="flex items-center gap-2 rounded-full border border-line-strong bg-booth/95 px-4 py-1.5 font-mono-data text-xs font-bold text-chalk shadow-xl backdrop-blur-md cursor-pointer"
            >
              <List className="size-3.5 text-tungsten" />{' '}
              {stats.live ? `${stats.live} LIVE · ${venues.length} ROOMS` : `LINEUP · ${venues.length}`}
            </button>
          </div>
          <div
            className="flex snap-x snap-mandatory items-end gap-3 overflow-x-auto px-[7vw] pb-1 scrollbar-none"
            onScroll={(e) => {
              const el = e.currentTarget;
              const idx = Math.round(el.scrollLeft / (el.scrollWidth / Math.max(venues.length, 1)));
              const v = venues[idx];
              if (v && v.id !== selected) setSelected(v.id);
            }}
          >
            {venues.map((v) => (
              <VenueCard key={v.id} v={v} selected={v.id === selected} compact />
            ))}
          </div>
        </div>
      </div>

      {/* Mobile list view */}
      {mobileView === 'list' && (
        <div className="px-4 py-5 lg:hidden">
          <div className="mb-4 flex justify-end">
            <Segmented
              size="sm"
              value={mobileView}
              onChange={setMobileView}
              options={[
                { value: 'map', label: <span className="flex items-center gap-1"><MapIcon className="size-3.5" /> Map</span> },
                { value: 'list', label: <span className="flex items-center gap-1"><List className="size-3.5" /> Lineup</span> },
              ]}
            />
          </div>
          {header}
          {me && me.role !== 'singer' && <SingersNearYou />}
          <div className="mt-5">{list}</div>
        </div>
      )}

      {/* Mobile Time & Radius Filter Sheet */}
      <Sheet open={filterSheetOpen} onClose={() => setFilterSheetOpen(false)} title="Time & Radius">
        <div className="space-y-5">
          <div>
            <div className="kicker mb-2 text-chalk-faint">Hours of karaoke</div>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(HOURS) as Hours[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setHours(k)}
                  className={cx(
                    'font-mono-data rounded-lg border py-2 text-xs font-semibold transition cursor-pointer',
                    hours === k ? 'border-paper bg-paper text-ink-paper' : 'border-line bg-booth-2 text-chalk-muted',
                  )}
                >
                  {HOURS[k].label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="kicker mb-2 text-chalk-faint">Search radius</div>
            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 20].map((r) => (
                <button
                  key={r}
                  onClick={() => setRadius(r)}
                  className={cx(
                    'font-mono-data rounded-lg border py-2 text-xs font-semibold transition cursor-pointer',
                    radiusMi === r ? 'border-paper bg-paper text-ink-paper' : 'border-line bg-booth-2 text-chalk-muted',
                  )}
                >
                  {r} miles
                </button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function MapLegend() {
  return (
    <div className="glass absolute top-2.5 left-3 hidden flex-col gap-1.5 rounded-lg border border-line px-3 py-2.5 font-mono-data text-[11px] sm:flex">
      {[
        ['#FF4A2B', 'On air'],
        ['#FFB54A', 'Live room'],
        ['#F2E8D8', 'Scheduled'],
        ['#5B8CFF', 'You'],
      ].map(([c, l]) => (
        <span key={l} className="flex items-center gap-2 text-chalk-muted">
          <span className="size-2 rounded-full" style={{ background: c }} /> {l}
        </span>
      ))}
      <span className="flex items-center gap-2 text-chalk-muted">
        <span className="size-2.5 rounded-full border-2 border-tungsten" /> Premier
      </span>
      <span className="flex items-center gap-2 text-chalk-muted">
        <span
          className="size-2.5 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255,74,43,0.9), rgba(255,181,74,0.35) 65%, transparent)' }}
        />
        Crowd glow
      </span>
    </div>
  );
}

function SingersNearYou() {
  const loc = useLocation();
  const { data } = useQuery({
    queryKey: ['singers-near', loc.current],
    queryFn: () => unwrap(api.presence['singers-near'].$get({ query: { lat: String(loc.current.lat), lng: String(loc.current.lng), radiusMi: '20' } })),
  });
  if (!data?.length) return null;
  const free = data.filter((s) => !s.checkedInVenueId);
  return (
    <div className="mt-5 rounded-xl border border-tungsten/25 bg-booth p-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Radar className="size-4 text-tungsten" /> Singers near you
        <span className="font-mono-data ml-auto text-xs text-chalk-muted">{free.length} free</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <AvatarStack users={free} max={8} size="sm" />
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
        {free.slice(0, 6).map((s) => (
          <Link
            key={s.id}
            to="/u/$handle"
            params={{ handle: s.handle }}
            className="flex shrink-0 items-center gap-2 rounded-md border border-line bg-booth-2 py-1 pr-2.5 pl-1 text-xs"
          >
            <Avatar user={s} size="xs" /> {s.displayName.split(' ')[0]} · {s.distanceMi}mi
          </Link>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-chalk-muted">
        <Sparkles className="size-3.5 text-tungsten" /> Share tonight’s venue link to invite your crowd.
      </p>
    </div>
  );
}
