import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  Compass,
  Disc3,
  Home,
  ListMusic,
  LogOut,
  MessageCircleHeart,
  Mic2,
  QrCode,
  Radar,
  Search,
  Store,
  Ticket,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Avatar } from '~/components/Avatar';
import { cx, LiveDot, Pill } from '~/components/ui';
import { DemoControls } from '~/lib/demo';
import { NotificationsSheet } from './NotificationsSheet';
import { CommandPalette } from './CommandPalette';
import { usePresenceHeartbeat } from './usePresence';
import { useNotificationToasts } from './useNotificationToasts';
import { useRealtimeSync } from './useRealtimeSync';
import { signOut } from '~/lib/session';
import { useMe, useMyLive, useNotifications, type Me } from '~/lib/queries';

type NavItem = { to: string; label: string; icon: typeof Home; live?: boolean };

function navFor(me: Me): NavItem[] {
  const scene = { to: '/feed', label: 'Scene', icon: MessageCircleHeart };
  const profile = { to: '/me', label: 'You', icon: User };
  if (me.role === 'kj')
    return [
      { to: '/kj', label: 'Console', icon: Disc3, live: !!me.kjSession },
      { to: '/my-venues', label: 'Nights', icon: Building2 },
      scene,
      { to: '/friends', label: 'Nearby', icon: Radar },
      profile,
    ];
  if (me.role === 'venue')
    return [
      { to: '/hq', label: 'Tonight', icon: Store },
      scene,
      { to: '/friends', label: 'Nearby', icon: Radar },
      profile,
    ];
  return [
    { to: '/', label: 'Tonight', icon: Compass },
    { to: '/live', label: 'Stage', icon: Mic2, live: !!me.checkin },
    { to: '/songs', label: 'Songbook', icon: ListMusic },
    { to: '/wallet', label: 'Pocket', icon: Ticket },
    scene,
    { to: '/friends', label: 'Friends', icon: Users },
    profile,
  ];
}

function homeFor(me: Me | undefined) {
  if (me?.role === 'kj') return '/kj';
  if (me?.role === 'venue') return '/hq';
  return '/';
}

function BrandMark({ showWordmark, to, onHome }: { showWordmark?: boolean; to: string; onHome?: boolean }) {
  const inner = (
    <>
      <img
        src="/icon.svg"
        alt="Karaoke Scene"
        className={cx('size-9 shrink-0 rounded-lg transition', !onHome && 'group-hover:ring-1 group-hover:ring-tungsten/50')}
      />
      {showWordmark && (
        <span className="font-marquee-sm text-xl text-chalk">
          KARAOKE <span className="text-tungsten">SCENE</span>
        </span>
      )}
    </>
  );

  if (onHome) {
    return (
      <div className="flex items-center gap-2.5 whitespace-nowrap select-none" aria-label="Karaoke Scene">
        {inner}
      </div>
    );
  }

  return (
    <Link to={to} title="Karaoke Scene — Home" className="group flex items-center gap-2.5 whitespace-nowrap rounded-lg">
      {inner}
    </Link>
  );
}

export function AppShell() {
  const { data: me } = useMe();
  const { data: notes } = useNotifications();
  const [notesOpen, setNotesOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const qc = useQueryClient();
  const navigate = useNavigate();

  usePresenceHeartbeat(me);
  useRealtimeSync(me);
  useNotificationToasts();

  useEffect(() => {
    const open = () => setCmdOpen(true);
    window.addEventListener('ks:open-cmd', open);
    return () => window.removeEventListener('ks:open-cmd', open);
  }, []);

  const nav = me ? navFor(me) : [];
  const homePath = homeFor(me);
  const onHome = path === homePath;
  const isActive = (to: string) => (to === '/' ? path === '/' : path.startsWith(to));
  const unread = notes?.unread ?? 0;
  const fullBleed = path === '/';

  return (
    <div className="min-h-dvh lg:pl-[84px]">
      {/* Desktop 84px Icon Rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[84px] flex-col items-center border-r border-line bg-backstage/95 py-4 lg:flex">
        <div className="flex flex-col items-center border-b border-line pb-3.5">
          <BrandMark to={homePath} onHome={onHome} />
        </div>

        <button
          onClick={() => setCmdOpen(true)}
          title="Search & Jump (⌘K)"
          className="mt-3.5 grid size-10 place-items-center rounded-lg border border-line bg-booth text-chalk-muted transition hover:border-line-strong hover:text-chalk cursor-pointer"
        >
          <Search className="size-4" />
        </button>

        <nav className="mt-5 flex flex-1 flex-col items-center gap-1">
          {nav.map((n) => {
            const active = isActive(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                title={n.label}
                className={cx(
                  'group relative flex w-[64px] flex-col items-center justify-center rounded-lg py-2 transition',
                  active ? 'bg-booth-2 text-chalk' : 'text-chalk-faint hover:bg-booth hover:text-chalk',
                )}
              >
                {active && <span className="absolute -left-[10px] h-6 w-[3px] rounded-r-full bg-onair" />}
                <n.icon className={cx('size-[19px]', active && 'text-tungsten')} strokeWidth={1.75} />
                <span className="mt-1 text-[10px] font-semibold leading-none tracking-tight">{n.label}</span>
                {n.live && <LiveDot className="absolute top-1.5 right-2" animate={false} />}
              </Link>
            );
          })}
          <Link
            to="/scan"
            title="Scan & Pass"
            className={cx(
              'group relative flex w-[64px] flex-col items-center justify-center rounded-lg py-2 transition',
              isActive('/scan') ? 'bg-booth-2 text-chalk' : 'text-chalk-faint hover:bg-booth hover:text-chalk',
            )}
          >
            <QrCode className={cx('size-[19px]', isActive('/scan') && 'text-tungsten')} strokeWidth={1.75} />
            <span className="mt-1 text-[10px] font-semibold leading-none tracking-tight">Pass</span>
          </Link>
        </nav>

        <div className="flex flex-col items-center gap-2">
          <button
            onClick={() => setNotesOpen(true)}
            title="Notifications"
            className="relative grid size-10 place-items-center rounded-lg text-chalk-muted transition hover:bg-booth hover:text-chalk cursor-pointer"
          >
            <Bell className="size-[19px]" strokeWidth={1.75} />
            {unread > 0 && (
              <span className="font-mono-data absolute top-1 right-1 grid min-w-4 place-items-center rounded-sm bg-onair px-1 text-[9px] font-bold text-chalk">
                {unread}
              </span>
            )}
          </button>

          {DemoControls && (
            <button
              data-demo-controls
              onClick={() => setDebugOpen(true)}
              title="Demo controls"
              className="grid size-10 place-items-center rounded-lg border border-dashed border-tungsten/40 bg-tungsten/5 text-tungsten transition hover:bg-tungsten/15 cursor-pointer"
            >
              <Wrench className="size-4" />
            </button>
          )}

          {me && (
            <div className="mt-1 flex flex-col items-center gap-1.5 border-t border-line pt-2.5">
              <Link to="/me" title={`${me.displayName} (${me.role})`}>
                <Avatar user={me} size="sm" />
              </Link>
              <button
                title="Sign out"
                onClick={async () => {
                  await signOut(qc);
                  navigate({ to: '/welcome' });
                }}
                className="grid size-7 place-items-center rounded-md text-chalk-faint hover:bg-booth hover:text-chalk cursor-pointer"
              >
                <LogOut className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile top bar (clean: brand + search + bell) */}
      <header className="glass sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-line px-4 py-2.5 pt-safe lg:hidden">
        <BrandMark showWordmark to={homePath} onHome={onHome} />
        <div className="flex items-center gap-1">
          <IconBtn onClick={() => setCmdOpen(true)} label="Search">
            <Search className="size-[19px]" />
          </IconBtn>
          <IconBtn onClick={() => setNotesOpen(true)} label="Notifications">
            <Bell className="size-[19px]" />
            {unread > 0 && (
              <span className="font-mono-data absolute top-1 right-1 grid min-w-4 place-items-center rounded-sm bg-onair px-1 text-[9px] font-bold text-chalk">
                {unread}
              </span>
            )}
          </IconBtn>
        </div>
      </header>

      {/* Desktop non-floating slim stage bar (never overlaps any page content; hidden on /, /live, and checked-in venue) */}
      {me?.checkin && me.role === 'singer' && path !== '/live' && path !== '/' && (
        <DesktopStageStrip currentPath={path} />
      )}

      {/* Main content */}
      <main className={cx(fullBleed ? '' : 'mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9', 'pb-24 lg:pb-10')}>
        <Outlet />
      </main>

      {/* Mobile 5-tab contextual bar */}
      {me && <BottomTabs me={me} path={path} isActive={isActive} />}

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} me={me} />
      <NotificationsSheet open={notesOpen} onClose={() => setNotesOpen(false)} />
      {DemoControls && debugOpen && (
        <Suspense>
          <DemoControls open onClose={() => setDebugOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

function IconBtn({ children, onClick, label }: { children: ReactNode; onClick: () => void; label: string }) {
  return (
    <button aria-label={label} onClick={onClick} className="relative grid size-9 place-items-center rounded-lg text-chalk-muted hover:bg-booth hover:text-chalk cursor-pointer">
      {children}
    </button>
  );
}

/** Non-overlapping 40px top strip on desktop when checked in (hidden on /, /live, and the venue you're checked into). */
function DesktopStageStrip({ currentPath }: { currentPath: string }) {
  const { data } = useMyLive();
  if (!data?.venue) return null;
  if (currentPath === `/venues/${data.venue.slug}`) return null;
  const accepted = data.submissions.filter((s) => s.status === 'accepted').length;
  const sent = data.submissions.filter((s) => s.status === 'submitted').length;
  const statusText = accepted || sent
    ? [accepted ? `${accepted} accepted` : null, sent ? `${sent} sent` : null].filter(Boolean).join(' · ')
    : data.kj
      ? `w/ ${data.kj.displayName}`
      : 'Checked in';

  return (
    <Link
      to="/live"
      className="hidden h-10 items-center justify-between gap-4 border-b border-line bg-booth/90 px-10 text-xs transition hover:bg-booth-2 lg:flex"
    >
      <div className="flex items-center gap-3">
        <Pill tone="gold">CHECKED IN</Pill>
        <span className="font-marquee-sm text-base text-chalk">{data.venue.name}</span>
        <span className="font-mono-data text-chalk-muted">{statusText}</span>
      </div>
      <span className="font-mono-data font-bold text-tungsten uppercase">Open Stage →</span>
    </Link>
  );
}

function BottomTabs({ me, path, isActive }: { me: Me; path: string; isActive: (to: string) => boolean }) {
  const tab = (to: string, label: string, icon: typeof Home, live = false) => ({ to, label, icon, live });
  const youTab = tab('/me', 'You', User);
  const [left, right] =
    me.role === 'kj'
      ? [[tab('/kj', 'Console', Disc3, !!me.kjSession), tab('/my-venues', 'Nights', Building2)], [tab('/feed', 'Scene', MessageCircleHeart), youTab]]
      : me.role === 'venue'
        ? [[tab('/hq', 'Tonight', Store), tab('/friends', 'Nearby', Radar)], [tab('/feed', 'Scene', MessageCircleHeart), youTab]]
        : [[tab('/', 'Tonight', Compass), tab('/songs', 'Songs', ListMusic)], [tab('/feed', 'Scene', MessageCircleHeart), youTab]];

  const centerIsStage = me.role === 'singer' && !!me.checkin;

  const Tab = (t: (typeof left)[number]) => {
    // On mobile, Pocket (/wallet) and Friends (/friends) live under the You tab for singers.
    const active = isActive(t.to) || (t.to === '/me' && me.role === 'singer' && (path.startsWith('/wallet') || path.startsWith('/friends')));
    return (
      <Link
        key={t.to}
        to={t.to}
        className={cx('relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold tracking-wide', active ? 'text-chalk' : 'text-chalk-faint')}
      >
        <t.icon className={cx('size-[20px]', active && 'text-tungsten')} strokeWidth={1.75} />
        {t.label}
        {t.live && <LiveDot className="absolute top-1.5 right-[28%]" animate={false} />}
      </Link>
    );
  };

  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-safe lg:hidden">
      <div className="mx-auto flex max-w-md items-center px-2">
        {left.map(Tab)}
        <Link to={centerIsStage ? '/live' : '/scan'} className="flex flex-1 flex-col items-center py-1.5" aria-label={centerIsStage ? 'Open Stage' : 'Scan QR'}>
          <span
            className={cx(
              'grid h-10 w-14 place-items-center rounded-lg border font-mono-data text-[10px] font-bold transition',
              centerIsStage
                ? 'border-onair/70 bg-onair text-chalk shadow-onair'
                : 'border-paper-2 bg-paper text-ink-paper shadow-paper',
            )}
          >
            {centerIsStage ? <Mic2 className="size-5" /> : <QrCode className="size-5" />}
          </span>
        </Link>
        {right.map(Tab)}
      </div>
    </nav>
  );
}
