import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Building2, Compass, Disc3, ExternalLink, ListMusic, MapPin, MessageCircleHeart, Mic2, QrCode, Search, Sparkles, Store, Ticket, User, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { OnAirLamp } from '~/components/ui';
import { api, unwrap } from '~/lib/api';
import { useDebounced } from '~/lib/debounce';
import { useVenues, type Me } from '~/lib/queries';
import { useLocation } from '~/lib/location';

/**
 * ⌘K Command Palette: jump to any venue, song, or screen from anywhere in the app.
 */
export function CommandPalette({ open, onClose, me }: { open: boolean; onClose: () => void; me?: Me }) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim(), 160);
  const navigate = useNavigate();
  const loc = useLocation();
  const { data: venueRes } = useVenues({ lat: loc.current.lat, lng: loc.current.lng, radiusMi: 25 });
  const { data: songs } = useQuery({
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
    if (!open) setQ('');
  }, [open]);

  const routes = [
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
  ].filter((r) => (!me || r.roles.includes(me.role)) && (!dq || r.label.toLowerCase().includes(dq.toLowerCase()) || r.sub.toLowerCase().includes(dq.toLowerCase())));

  const matchedVenues = (venueRes?.venues ?? [])
    .filter((v) => !dq || v.name.toLowerCase().includes(dq.toLowerCase()) || v.neighborhood.toLowerCase().includes(dq.toLowerCase()))
    .slice(0, dq ? 6 : 4);

  const go = (to: string, params?: Record<string, string>) => {
    onClose();
    navigate({ to, params } as never);
  };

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
              <Search className="size-4 text-chalk-faint" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search venues, songs, or jump to a screen…"
                className="w-full !border-0 !bg-transparent !p-0 text-sm text-chalk placeholder:text-chalk-faint focus:!ring-0"
              />
              <button onClick={onClose} className="rounded-md p-1 text-chalk-faint hover:bg-booth-2 hover:text-chalk cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-[65dvh] overflow-y-auto p-2">
              {matchedVenues.length > 0 && (
                <div className="mb-2">
                  <div className="kicker px-2.5 py-1.5 text-chalk-faint">Rooms tonight</div>
                  {matchedVenues.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => go('/venues/$slug', { slug: v.slug })}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-booth-2 cursor-pointer"
                    >
                      <MapPin className="size-4 shrink-0 text-tungsten" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-chalk">{v.name}</div>
                        <div className="truncate text-xs text-chalk-muted">{v.neighborhood} · {v.distanceMi} mi</div>
                      </div>
                      {v.kjNow && <OnAirLamp compact animate={false} />}
                    </button>
                  ))}
                </div>
              )}

              {songs && songs.length > 0 && (
                <div className="mb-2">
                  <div className="kicker px-2.5 py-1.5 text-chalk-faint">Songs in catalog</div>
                  {songs.slice(0, 5).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => go('/songs')}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-booth-2 cursor-pointer"
                    >
                      <ListMusic className="size-4 shrink-0 text-wipe" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-chalk">{s.title}</div>
                        <div className="truncate text-xs text-chalk-muted">{s.artist}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {routes.length > 0 && (
                <div>
                  <div className="kicker px-2.5 py-1.5 text-chalk-faint">Navigate</div>
                  {routes.map((r) => (
                    <button
                      key={r.to}
                      onClick={() => go(r.to)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-booth-2 cursor-pointer"
                    >
                      <r.icon className="size-4 shrink-0 text-chalk-muted" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-chalk">{r.label}</div>
                        <div className="truncate text-xs text-chalk-muted">{r.sub}</div>
                      </div>
                    </button>
                  ))}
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
            </div>
            <div className="flex items-center justify-between border-t border-line bg-backstage/60 px-4 py-2 font-mono-data text-[10px] text-chalk-faint">
              <span>LAST CALL COMMAND</span>
              <span>ESC TO CLOSE</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
