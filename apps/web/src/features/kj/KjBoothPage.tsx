import { Link } from '@tanstack/react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Check, CheckCircle2, DoorOpen, Inbox, Megaphone, MessageCircleHeart, Power, Star, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Avatar } from '~/components/Avatar';
import { BadgeMedal } from '~/components/Badge';
import { PremiumGate, PremiumPill } from '~/components/Premium';
import { Button, Card, cx, EmptyState, HoldButton, OnAirLamp, PageLoader, Section, Segmented, Stat } from '~/components/ui';
import { VenueArt } from '~/components/VenueArt';
import { AwardBadgeSheet, PraiseSheet } from '~/features/profile/ProfileActions';
import { PromoteCard } from '~/features/promo/PromoteCard';
import { api, unwrap } from '~/lib/api';
import { ago, duration, serverNow, timeLabel } from '~/lib/format';
import { qk, useAction, useBooth, type Booth } from '~/lib/queries';
import { SongbookCard } from './SongbookCard';

export function KjBoothPage() {
  const { data, isLoading } = useBooth();
  if (isLoading || !data) return <PageLoader />;
  return data.session && data.venue ? <LiveBooth b={data as LiveBoothData} /> : <StartShow b={data} />;
}

type LiveBoothData = Booth & { session: NonNullable<Booth['session']>; venue: NonNullable<Booth['venue']> };

function StartShow({ b }: { b: Booth }) {
  const start = useAction((venueId: string) => unwrap(api.presence.kj.start.$post({ json: { venueId } })), {
    invalidate: [qk.booth, qk.me, ['venues']],
    success: 'You are ON AIR. Regulars and fans just got notified.',
  });
  return (
    <div className="space-y-8">
      <div>
        <div className="kicker text-chalk-faint">KJ CONSOLE</div>
        <h1 className="font-marquee mt-1 text-5xl text-chalk">
          STEP INTO THE <span className="text-tungsten">BOOTH</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-chalk-muted">
          Go ON AIR at a venue to light up the Tonight map, receive paper song slips, and see who’s in the room.
        </p>
      </div>
      <Section
        kicker="READY TO HOST"
        title="Your venues"
        action={
          <Link to="/my-venues" className="font-mono-data text-xs font-semibold text-tungsten hover:underline">
            MANAGE SCHEDULE →
          </Link>
        }
      >
        {!b.venues.length && (
          <EmptyState
            icon={<Power className="size-5" />}
            title="Add your first venue"
            body="List where you host and set your hours to start taking song slips."
            action={
              <Link to="/my-venues" className="font-mono-data text-xs font-semibold text-tungsten">
                ADD A VENUE →
              </Link>
            }
          />
        )}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {b.venues.map((v) => (
            <Card key={v.id} className="overflow-hidden">
              <VenueArt name={v.name} hue={v.hue} photoUrl={v.photoUrl} className="h-28" />
              <div className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-marquee-sm truncate text-xl text-chalk">{v.name}</div>
                  <div className="font-mono-data text-xs text-chalk-muted">{v.neighborhood}</div>
                </div>
                <Button variant="primary" onClick={() => start.mutate(v.id)} loading={start.isPending && start.variables === v.id}>
                  <Power className="size-4" /> Go On Air
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <SongbookCard />
        <PromoteCard venues={b.venues} />
      </div>
    </div>
  );
}

function LiveBooth({ b }: { b: LiveBoothData }) {
  const [awardTo, setAwardTo] = useState<{ id: string; displayName: string; handle: string } | null>(null);
  const [praiseTo, setPraiseTo] = useState<{ id: string; displayName: string; handle: string } | null>(null);
  const [mode, setMode] = useState<'desk' | 'tools'>('desk');
  const [focusIdx, setFocusIdx] = useState(0);

  const inv = [qk.booth];
  const end = useAction(() => unwrap(api.presence.kj.end.$post()), {
    invalidate: [qk.booth, qk.me, ['venues']],
    success: 'Show wrapped. Great night.',
  });
  const decide = useAction(
    (x: { id: string; accept: boolean }) => unwrap(api.live.submissions[':id'].decision.$put({ param: { id: x.id }, json: { accept: x.accept } })),
    {
      invalidate: inv,
      success: (_, x) => (x.accept ? 'Slip accepted — singer notified.' : 'Slip declined.'),
    },
  );
  const add = useAction((x: { singerId: string; songId: string }) => unwrap(api.live['add-for-singer'].$post({ json: x })), {
    invalidate: inv,
    success: 'Added to tonight’s log.',
  });

  const waiting = new Set(b.submitted.map((q) => q.singerId));
  const safeFocus = Math.min(focusIdx, Math.max(0, b.submitted.length - 1));

  // Keyboard triage shortcuts (J/K navigate, A accept, D decline) when on Live Desk
  useEffect(() => {
    if (mode !== 'desk') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey) return;
      const key = e.key.toLowerCase();
      if (key === 'j' && b.submitted.length) {
        e.preventDefault();
        setFocusIdx((i) => Math.min(b.submitted.length - 1, i + 1));
      } else if (key === 'k' && b.submitted.length) {
        e.preventDefault();
        setFocusIdx((i) => Math.max(0, i - 1));
      } else if (key === 'a' && b.submitted[safeFocus] && !decide.isPending) {
        e.preventDefault();
        decide.mutate({ id: b.submitted[safeFocus].id, accept: true });
      } else if (key === 'd' && b.submitted[safeFocus] && !decide.isPending) {
        e.preventDefault();
        decide.mutate({ id: b.submitted[safeFocus].id, accept: false });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, b.submitted, safeFocus, decide]);

  return (
    <div className="space-y-6">
      {/* ON AIR Console Header (compact on mobile so Slip Inbox starts above the fold) */}
      <Card spotlight className="relative overflow-hidden">
        <VenueArt name={b.venue.name} hue={b.venue.hue} photoUrl={b.venue.photoUrl} big className="absolute inset-0 opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-backstage via-backstage/92 to-backstage/45" />
        <div className="relative flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:p-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <OnAirLamp label="ON AIR" compact />
              <span className="font-mono-data text-xs text-chalk-muted uppercase">
                LIVE SINCE {timeLabel(b.session.startedAt)}
              </span>
            </div>
            <Link to="/venues/$slug" params={{ slug: b.venue.slug }} className="font-marquee mt-1.5 block text-3xl text-chalk hover:text-tungsten sm:mt-2 sm:text-5xl">
              {b.venue.name}
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented
              size="sm"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'desk', label: `Live Desk (${b.submitted.length})` },
                { value: 'tools', label: 'Book & Promote' },
              ]}
            />
            <div className="hidden sm:block">
              <HoldButton
                variant="danger"
                durationMs={700}
                label="Hold to end show"
                holdingLabel="Ending show…"
                doneLabel="Show ended"
                icon={<Power className="size-4" />}
                loading={end.isPending}
                onConfirm={() => end.mutate(undefined)}
                className="!h-10 !px-4 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Mobile compact 1-line telemetry strip (even spacing, matching desktop labels) */}
        <div className="relative flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-line bg-backstage/55 px-4 py-2 font-mono-data text-[11px] text-chalk-muted sm:hidden">
          <span><b className="text-chalk">{b.singers.length}</b> HERE</span>
          <span className="text-chalk-faint">·</span>
          <span><b className="text-chalk">{b.submitted.length}</b> INBOX</span>
          <span className="text-chalk-faint">·</span>
          <span><b className="text-chalk">{b.accepted.length}</b> ACCEPTED</span>
          <span className="text-chalk-faint">·</span>
          <span><b className="text-chalk">{duration(serverNow() - b.session.startedAt).toUpperCase()}</b></span>
        </div>

        {/* Desktop 4-stat grid (consistent chalk mono values, matching unit typography) */}
        <div className="relative hidden grid-cols-4 gap-3 px-6 pb-6 sm:grid">
          <Stat label="In the room" value={b.singers.length} />
          <Stat label="Inbox slips" value={b.submitted.length} dot={b.submitted.length > 0 ? 'tungsten' : undefined} />
          <Stat label="Accepted" value={b.accepted.length} dot="wipe" />
          <Stat
            label="On air"
            dot="onair"
            value={(() => {
              const d = duration(serverNow() - b.session.startedAt);
              const m = /^(\d+)\s*(.+)$/.exec(d);
              return m ? (
                <>
                  {m[1]}
                  <span className="ml-1 text-[0.52em] font-semibold tracking-[0.1em] text-chalk-muted uppercase">{m[2]}</span>
                </>
              ) : (
                d
              );
            })()}
          />
        </div>
      </Card>

      {mode === 'desk' ? (
        <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Triage Inbox */}
          <Section
            kicker="SLIP INBOX"
            title="Submitted songs"
            icon={<Inbox className="size-4 text-onair" />}
            action={
              <span className="font-mono-data hidden text-[10px] tracking-wider text-chalk-faint uppercase sm:inline">
                J/K MOVE · A ACCEPT · D DECLINE
              </span>
            }
          >
            <Card className="divide-y divide-line overflow-hidden">
              <AnimatePresence initial={false}>
                {b.submitted.map((q, idx) => {
                  const focused = idx === safeFocus;
                  return (
                    <motion.div
                      key={q.id}
                      layout
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      onClick={() => setFocusIdx(idx)}
                      className={cx(
                        'flex flex-col gap-3 px-4 py-3.5 transition cursor-pointer sm:flex-row sm:items-center',
                        focused ? 'spotlight bg-booth-2/95' : 'hover:bg-booth-2/50',
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar user={q.singer} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="truncate font-display text-base font-bold text-chalk">{q.song.title}</span>
                              {q.source === 'roulette' && (
                                <span className="font-mono-data shrink-0 rounded-sm border border-tungsten/40 bg-tungsten/12 px-1.5 py-0.5 text-[9px] font-bold text-tungsten uppercase">
                                  Roulette
                                </span>
                              )}
                            </div>
                            <span className="font-mono-data shrink-0 whitespace-nowrap text-[11px] text-chalk-faint sm:hidden">
                              {ago(q.createdAt)}
                            </span>
                          </div>
                          <div className="font-mono-data mt-0.5 truncate text-xs text-chalk-muted">
                            {q.song.artist} · <span className="text-chalk">{q.singer.displayName}</span>
                            <span className="hidden sm:inline"> · {ago(q.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pl-[52px] sm:pl-0">
                        <Button
                          size="sm"
                          variant={focused ? 'paper' : 'secondary'}
                          className="flex-1 sm:h-10 sm:flex-initial sm:px-4 sm:text-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            decide.mutate({ id: q.id, accept: true });
                          }}
                          disabled={decide.isPending}
                        >
                          <Check className="size-4" /> Accept
                        </Button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            decide.mutate({ id: q.id, accept: false });
                          }}
                          className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-chalk-faint transition hover:border-danger/50 hover:text-danger cursor-pointer sm:size-10"
                          title="Decline (D)"
                          aria-label="Decline submission"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {!b.submitted.length && (
                <div className="p-6 text-center text-sm text-chalk-muted">Inbox clear. New slips land here in real time.</div>
              )}
            </Card>

            {b.accepted.length > 0 && (
              <div className="pt-2">
                <div className="kicker mb-2 text-chalk-faint">Accepted tonight ({b.accepted.length})</div>
                <Card className="divide-y divide-line">
                  {b.accepted.slice(0, 10).map((q) => (
                    <div key={q.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <CheckCircle2 className="size-4 shrink-0 text-wipe" />
                      <span className="min-w-0 flex-1 truncate">
                        <b className="text-chalk">{q.song.title}</b> <span className="text-chalk-muted">· {q.singer.displayName}</span>
                      </span>
                      <span className="font-mono-data text-[11px] text-chalk-faint">{ago(q.decidedAt ?? q.createdAt)}</span>
                    </div>
                  ))}
                </Card>
              </div>
            )}
          </Section>

          {/* Room Roster + Merged Auto Leave */}
          <div className="space-y-6">
            <Section kicker="FLOOR ROSTER" title={`In the room (${b.singers.length})`} icon={<Users className="size-4 text-tungsten" />}>
              <div className="space-y-2.5">
                {b.singers.map((s) => (
                  <Card key={s.id} className={cx('p-3.5', s.ghost && 'border-dashed')}>
                    <div className="flex items-center gap-3">
                      <Avatar user={s} ghost={s.ghost} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 truncate font-semibold text-chalk">
                          {s.displayName}
                          {s.ghost && <span className="font-mono-data text-[10px] text-chalk-faint uppercase">Ghost</span>}
                          {waiting.has(s.id) && (
                            <span className="font-mono-data rounded-sm border border-tungsten/40 bg-tungsten/12 px-1.5 py-0.5 text-[9px] font-bold text-tungsten uppercase">
                              Slip
                            </span>
                          )}
                        </div>
                        <div className="font-mono-data text-[11px] text-chalk-muted">
                          {ago(s.checkedInAt)} · {s.listSize} songs
                          {s.method === 'qr' ? ' · QR' : s.method === 'geo' ? ' · AUTO' : ''}
                        </div>
                      </div>
                      {s.badges.length > 0 && (
                        <div className="hidden items-center gap-1 border-r border-line pr-2.5 sm:flex">
                          {s.badges.slice(0, 2).map((badge) => (
                            <span key={badge.key} title={`${badge.label} ×${badge.count}`}>
                              <BadgeMedal badge={badge} size="sm" />
                            </span>
                          ))}
                        </div>
                      )}
                      {!s.ghost && (
                        <Button size="icon" variant="ghost" className="!size-8 text-chalk-muted hover:text-onair" onClick={() => setPraiseTo(s)} title="Send shout-out">
                          <MessageCircleHeart className="size-4" />
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="!size-8 text-tungsten" onClick={() => setAwardTo(s)} title="Award badge">
                        <Award className="size-4" />
                      </Button>
                    </div>
                    {s.goTo.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {s.goTo.map((song) => (
                          <button
                            key={song.id}
                            onClick={() => add.mutate({ singerId: s.id, songId: song.id })}
                            className="flex items-center gap-1 rounded-md border border-line bg-booth-2 px-2.5 py-1 text-xs font-medium text-chalk-muted transition hover:border-tungsten/50 hover:text-chalk cursor-pointer"
                            title="Add signature song for singer"
                          >
                            <Star className="size-3 fill-tungsten text-tungsten" /> {song.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </Card>
                ))}
                {!b.singers.length && <EmptyState icon={<Users className="size-5" />} title="Room is quiet" body="Check-ins appear here the moment singers arrive." />}
              </div>
            </Section>

            {/* Compact Auto Leave Feed */}
            <Section kicker="KJ PRO" title="Recent departures" icon={<DoorOpen className="size-4 text-tungsten" />} action={<PremiumPill role="kj" />}>
              <PremiumGate feature="Auto Leave" blurb="See when a singer walks out; waiting slips are pulled automatically." teaser={false}>
                <Card className="divide-y divide-line">
                  {b.departures.map((d, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <Avatar user={d.user} size="xs" />
                      <span className="min-w-0 flex-1 truncate">
                        <b className="text-chalk">{d.user.displayName}</b> <span className="text-chalk-muted">left · slips withdrawn</span>
                      </span>
                      <span className="font-mono-data text-[11px] text-chalk-faint">{ago(d.at)}</span>
                    </div>
                  ))}
                  {!b.departures.length && (
                    <div className="p-4 text-xs text-chalk-muted">No departures yet tonight.</div>
                  )}
                </Card>
              </PremiumGate>
            </Section>
          </div>
        </div>
      ) : (
        /* Book & Promote Tab (cleanly separated from live triage) */
        <div className="grid gap-6 lg:grid-cols-3">
          <MessageBlastCard />
          <SongbookCard />
          <PromoteCard venues={[b.venue, ...b.venues.filter((x) => x.id !== b.venue.id)]} />
        </div>
      )}

      {/* Mobile End Show button placed cleanly at bottom so inbox stays above the fold */}
      <div className="pt-2 sm:hidden">
        <HoldButton
          variant="danger"
          durationMs={700}
          label="Hold to end show"
          holdingLabel="Ending show…"
          doneLabel="Show ended"
          icon={<Power className="size-4" />}
          loading={end.isPending}
          onConfirm={() => end.mutate(undefined)}
          className="w-full"
        />
      </div>

      {awardTo && <AwardBadgeSheet open onClose={() => setAwardTo(null)} to={awardTo} />}
      {praiseTo && <PraiseSheet open onClose={() => setPraiseTo(null)} to={praiseTo} venueId={b.venue.id} />}
    </div>
  );
}

function MessageBlastCard() {
  const [message, setMessage] = useState('');
  const blast = useAction(() => unwrap(api.promo.blast.$post({ json: { message } })), {
    success: (r) => `Sent to ${r.sent} singers.`,
    onSuccess: () => setMessage(''),
  });
  return (
    <Section kicker="REACH YOUR CROWD" title="Message Blast" icon={<Megaphone className="size-4 text-onair" />} action={<PremiumPill role="kj" />}>
      <PremiumGate feature="Message Blast" blurb="Ping every singer who follows you or has sung at your venues lately.">
        <Card className="space-y-3 p-4">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            maxLength={280}
            className="w-full text-sm"
            placeholder="Just added 300 new tracks to the book. See you Friday at The Neon Mic."
          />
          <Button size="sm" variant="primary" className="w-full" disabled={message.trim().length < 3} loading={blast.isPending} onClick={() => blast.mutate(undefined)}>
            <Megaphone className="size-4" /> Send to my singers
          </Button>
        </Card>
      </PremiumGate>
    </Section>
  );
}
