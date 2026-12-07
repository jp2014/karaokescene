import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Compass,
  Disc3,
  ExternalLink,
  ListMusic,
  MapPin,
  MessageCircleHeart,
  Mic2,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Star,
  Store,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cx, OnAirLamp, Spinner } from '~/components/ui';
import { api, unwrap } from '~/lib/api';
import { useDebounced } from '~/lib/debounce';
import { useLocation } from '~/lib/location';
import { useMySongs, useVenues, type Me } from '~/lib/queries';

type PaletteAction =
  | { key: string; run: () => void }
  | { key: string; href: string };

/**
 * ⌘K Command Palette: jump directly to any venue, song page, or screen from anywhere in the app.
 */
export function CommandPalette({ open, onClose, me }: { open: boolean; onClose: () => void; me?: Me }) {
  const [q, setQ] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const dq = useDebounced(q.trim(), 160);
  const navigate = useNavigate();
  const loc = useLocation();
  const listRef = useRef<HTMLDivElement>(null);

  const { data: venueRes } = useVenues({ lat: loc.current.lat, lng: loc.current.lng, radiusMi: 25 });
  const { data: mySongs } = useMySongs();
  const mySongIds = useMemo(() => new Set(mySongs?.map((s) => s.id)), [mySongs]);
  const myGoToIds = useMemo(() => new Set(mySongs?.filter((s) => s.isGoTo).map((s) => s.id)), [mySongs]);

  const { data: songs, isFetching: songsFetching } = useQuery({
    queryKey: ['cmd-songs', dq],
    queryFn: () => unwrap(api.songs.search.$get({ query: { q: dq } })),
    enabled: open && dq.length >= 2,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
        else window.dispatchEvent(new CustomEvent('ks:open-cmd'));
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setQ('');
      setActiveIdx(0);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [dq]);

  const routes = useMemo(() => {
    const term = dq.toLowerCase();
    return [
      { to: '/', label: 'Tonight Map', sub: 'Find live rooms near you', icon: Compass, roles: ['singer'] },
      { to: '/live', label: 'Stage (My Night)', sub: 'Song slips, roulette & room', icon: Mic2, roles: ['singer'] },
      { to: '/songs', label: 'Songbook', sub: 'Signature songs & catalog', icon: ListMusic, roles: ['singer'] },
      { to: '/wallet', label: 'Pocket & Regulars', sub: 'Coupons & venue punch cards', icon: Ticket, roles: ['singer'] },
      { to: '/kj', label: 'KJ Console', sub: 'Live triage & booth', icon: Disc3, roles: ['kj'] },
      { to: '/my-venues', label: 'My Venues', sub: 'Schedule & Auto Promote', icon: Building2, roles: ['kj'] },
      { to: '/hq', label: 'Venue HQ', sub: 'Tonight command center', icon: Store, roles: ['venue'] },
      { to: '/feed', label: 'Scene Feed', sub: 'Praise & shout-outs', icon: MessageCircleHeart, roles: ['singer', 'kj', 'venue'] },
      { to: '/friends', label: me?.role === 'singer' ? 'Friends' : 'Singers Near You', sub: 'Who’s out tonight', icon: Users, roles: ['singer', 'kj', 'venue'] },
      { to: '/scan', label: 'Scan & Pass', sub: 'QR check-in & pass', icon: QrCode, roles: ['singer', 'kj', 'venue'] },
      { to: '/me', label: 'Profile & Settings', sub: 'Account, privacy & plan', icon: User, roles: ['singer', 'kj', 'venue'] },
      { to: '/redesign', label: 'Before & After Showcase', sub: 'Last Call redesign tour', icon: Sparkles, roles: ['singer', 'kj', 'venue'] },
    ].filter(
      (r) =>
        (!me || r.roles.includes(me.role)) &&
        (!term || r.label.toLowerCase().includes(term) || r.sub.toLowerCase().includes(term)),
    );
  }, [me, dq]);

  const matchedVenues = useMemo(() => {
    const term = dq.toLowerCase();
    return (venueRes?.venues ?? [])
      .filter(
        (v) =>
          !term ||
          v.name.toLowerCase().includes(term) ||
          v.neighborhood.toLowerCase().includes(term) ||
          v.city.toLowerCase().includes(term) ||
          v.vibes.some((tag) => tag.toLowerCase().includes(term)),
      )
      .slice(0, dq ? 6 : 4);
  }, [venueRes, dq]);

  const matchedSongs = useMemo(() => (dq.length >= 2 ? (songs ?? []).slice(0, 6) : []), [songs, dq]);

  const go = (to: string, opts?: { params?: Record<string, string>; search?: Record<string, unknown> }) => {
    onClose();
    navigate({ to, ...opts } as never);
  };

  // Flat ordered action list so ArrowUp / ArrowDown / Enter work cleanly across every section.
  const actions = useMemo<PaletteAction[]>(() => {
    const list: PaletteAction[] = [];
    for (const v of matchedVenues) {
      list.push({ key: `venue:${v.id}`, run: () => go('/venues/$slug', { params: { slug: v.slug } }) });
    }
    for (const s of matchedSongs) {
      list.push({ key: `song:${s.id}`, run: () => go('/songs/$songId', { params: { songId: s.id } }) });
    }
    for (const r of routes) {
      list.push({ key: `route:${r.to}`, run: () => go(r.to) });
    }
    if (!matchedVenues.length && !matchedSongs.length && !routes.length && dq.length >= 2 && me?.role === 'singer') {
      list.push({ key: 'add-custom', run: () => go('/songs', { search: { q: dq } }) });
    }
    return list;
  }, [matchedVenues, matchedSongs, routes, dq, me?.role]);

  const safeIdx = actions.length ? Math.min(activeIdx, actions.length - 1) : -1;
  const activeKey = safeIdx >= 0 ? actions[safeIdx]?.key : null;

  useEffect(() => {
    if (!activeKey || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-palette-key="${CSS.escape(activeKey)}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeKey]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!actions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % actions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + actions.length) % actions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = actions[safeIdx];
      if (target && 'run' in target) target.run();
    }
  };

  const hasResults = matchedVenues.length > 0 || matchedSongs.length > 0 || routes.length > 0;
  const indexOfKey = (key: string) => actions.findIndex((a) => a.key === key);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[110] flex items-start justify-center p-4 pt-[10vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-xl overflow-hidden rounded-xl border border-line-strong bg-booth shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="size-4 shrink-0 text-chalk-faint" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search venues, songs, or jump to a screen…"
                className="w-full !border-0 !bg-transparent !p-0 text-sm text-chalk placeholder:text-chalk-faint focus:!ring-0"
              />
              {songsFetching && <Spinner className="size-4 shrink-0" />}
              <button onClick={onClose} aria-label="Close search" className="rounded-md p-1 text-chalk-faint hover:bg-booth-2 hover:text-chalk cursor-pointer">
                <X className="size-4" />
              </button>
            </div>

            <div ref={listRef} className="max-h-[65dvh] overflow-y-auto p-2">
              {matchedVenues.length > 0 && (
                <div className="mb-2">
                  <div className="kicker px-2.5 py-1.5 text-chalk-faint">Rooms tonight</div>
                  {matchedVenues.map((v) => {
                    const key = `venue:${v.id}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={v.id}
                        data-palette-key={key}
                        onMouseEnter={() => setActiveIdx(indexOfKey(key))}
                        onClick={() => go('/venues/$slug', { params: { slug: v.slug } })}
                        className={cx(
                          'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition cursor-pointer',
                          active ? 'bg-booth-2 ring-1 ring-tungsten/35' : 'hover:bg-booth-2',
                        )}
                      >
                        <MapPin className="size-4 shrink-0 text-tungsten" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-chalk">{v.name}</div>
                          <div className="truncate text-xs text-chalk-muted">
                            {v.neighborhood} · {v.distanceMi} mi
                          </div>
                        </div>
                        {v.kjNow && <OnAirLamp compact animate={false} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {matchedSongs.length > 0 && (
                <div className="mb-2">
                  <div className="kicker px-2.5 py-1.5 text-chalk-faint">Songs in catalog</div>
                  {matchedSongs.map((s) => {
                    const key = `song:${s.id}`;
                    const active = activeKey === key;
                    const onList = me?.role === 'singer' && mySongIds.has(s.id);
                    const isStar = me?.role === 'singer' && myGoToIds.has(s.id);
                    return (
                      <button
                        key={s.id}
                        data-palette-key={key}
                        onMouseEnter={() => setActiveIdx(indexOfKey(key))}
                        onClick={() => go('/songs/$songId', { params: { songId: s.id } })}
                        className={cx(
                          'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition cursor-pointer',
                          active ? 'bg-booth-2 ring-1 ring-tungsten/35' : 'hover:bg-booth-2',
                        )}
                      >
                        <ListMusic className="size-4 shrink-0 text-wipe" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-chalk">{s.title}</div>
                          <div className="truncate text-xs text-chalk-muted">
                            {s.artist}
                            {s.genre ? ` · ${s.genre}` : ''}
                            {s.decade && s.decade !== 'Unknown' ? ` · ${s.decade}` : ''}
                          </div>
                        </div>
                        {onList && (
                          <span className="font-mono-data inline-flex shrink-0 items-center gap-1 rounded-sm border border-tungsten/35 bg-tungsten/10 px-1.5 py-0.5 text-[10px] font-bold text-tungsten uppercase">
                            {isStar && <Star className="size-2.5 fill-current" />}
                            In book
                          </span>
                        )}
                        <ArrowRight className={cx('size-3.5 shrink-0 transition', active ? 'text-tungsten' : 'text-chalk-faint')} />
                      </button>
                    );
                  })}
                </div>
              )}

              {routes.length > 0 && (
                <div>
                  <div className="kicker px-2.5 py-1.5 text-chalk-faint">Navigate</div>
                  {routes.map((r) => {
                    const key = `route:${r.to}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={r.to}
                        data-palette-key={key}
                        onMouseEnter={() => setActiveIdx(indexOfKey(key))}
                        onClick={() => go(r.to)}
                        className={cx(
                          'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition cursor-pointer',
                          active ? 'bg-booth-2 ring-1 ring-tungsten/35' : 'hover:bg-booth-2',
                        )}
                      >
                        <r.icon className="size-4 shrink-0 text-chalk-muted" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-chalk">{r.label}</div>
                          <div className="truncate text-xs text-chalk-muted">{r.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                  {import.meta.env.VITE_CLASSIC_URL && (
                    <a
                      href={import.meta.env.VITE_CLASSIC_URL}
                      rel="noreferrer"
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-booth-2"
                    >
                      <ExternalLink className="size-4 shrink-0 text-tungsten" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-chalk">Switch to Classic Design</div>
                        <div className="truncate text-xs text-chalk-muted">Open the previous v1 site</div>
                      </div>
                    </a>
                  )}
                </div>
              )}

              {!hasResults && !songsFetching && dq.length >= 2 && (
                <div className="space-y-2 px-2.5 py-5 text-center">
                  <p className="text-sm text-chalk-muted">No rooms, songs, or screens match “{dq}”.</p>
                  {me?.role === 'singer' && (
                    <button
                      data-palette-key="add-custom"
                      onClick={() => go('/songs', { search: { q: dq } })}
                      className={cx(
                        'mx-auto inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                        activeKey === 'add-custom'
                          ? 'border-tungsten/50 bg-booth-2 text-tungsten'
                          : 'border-line bg-booth-2 text-chalk hover:border-tungsten/40',
                      )}
                    >
                      <Plus className="size-3.5" /> Add “{dq}” to your Songbook
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-backstage/60 px-4 py-2 font-mono-data text-[10px] text-chalk-faint">
              <span>↑↓ MOVE · ↵ OPEN</span>
              <span>ESC TO CLOSE</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
