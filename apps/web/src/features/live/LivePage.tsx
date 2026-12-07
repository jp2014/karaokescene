import { DEMO } from '~/lib/demo';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Clock3, LogOut, MapPin, Mic2, Music2, Search, Send, Star, X } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '~/components/Avatar';
import { BusyMeter } from '~/components/BusyMeter';
import { Button, Card, cx, EmptyState, HoldButton, OnAirLamp, PageLoader, Paper, Pill, Section, Segmented, Sheet, Spinner, Toggle, Wipe } from '~/components/ui';
import { VenueArt } from '~/components/VenueArt';
import { VenueCard } from '~/features/discover/VenueCard';
import { AwardBadgeSheet, PraiseSheet } from '~/features/profile/ProfileActions';
import { SongRoulette } from '~/features/songs/SongRoulette';
import { api, unwrap } from '~/lib/api';
import { useDebounced } from '~/lib/debounce';
import { ago, duration, serverNow } from '~/lib/format';
import { useLocation } from '~/lib/location';
import { qk, useAction, useMe, useMyLive, useMySongs, useVenue, useVenues } from '~/lib/queries';

/** Stage (formerly My Night): paper song slips, unified song deck, roulette reel & live room. */
export function LivePage() {
  const { data, isLoading } = useMyLive();
  if (isLoading) return <PageLoader />;
  if (!data?.checkin || !data.venue) return <NotCheckedIn />;
  return <LiveNight data={data as LiveData} />;
}

type LiveData = NonNullable<ReturnType<typeof useMyLive>['data']> & {
  venue: NonNullable<NonNullable<ReturnType<typeof useMyLive>['data']>['venue']>;
  checkin: NonNullable<NonNullable<ReturnType<typeof useMyLive>['data']>['checkin']>;
};

function LiveNight({ data }: { data: LiveData }) {
  const { data: songs } = useMySongs(data.kj?.id);
  const { data: venue } = useVenue(data.venue.slug);
  const { data: me } = useMe();
  const [praiseTo, setPraiseTo] = useState<{ id: string; displayName: string; handle: string } | null>(null);
  const [rate, setRate] = useState<{ id: string; displayName: string; handle: string } | null>(null);
  const [onlyKjBook, setOnlyKjBook] = useState(true);
  const [deckTab, setDeckTab] = useState<'book' | 'search'>('book');
  const [recapOpen, setRecapOpen] = useState(false);

  const inv = [qk.myLive, qk.me, ['venues'], qk.venue(data.venue.slug)];
  const submit = useAction((x: { songId: string; source: 'list' | 'roulette' | 'search' }) => unwrap(api.live.submissions.$post({ json: x })), {
    invalidate: inv,
    success: 'Slip sent to the KJ booth.',
  });
  const withdraw = useAction((id: string) => unwrap(api.live.submissions[':id'].$delete({ param: { id } })), {
    invalidate: inv,
    success: 'Song slip pulled back.',
  });
  const checkOut = useAction(() => unwrap(api.presence['check-out'].$post()), {
    invalidate: inv,
    success: 'Checked out. Great set tonight.',
  });

  const pending = data.submissions.filter((q) => q.status === 'submitted');
  const acceptedCount = data.submissions.filter((q) => q.status === 'accepted').length;
  const sent = new Set(pending.map((q) => q.song.id));
  const canSubmit = !!data.kjSessionId && pending.length < 3;
  const hasBookInfo = songs?.some((s) => s.inKjBook != null);
  const list = (songs ?? []).filter((s) => !onlyKjBook || s.inKjBook !== false);
  const hidden = (songs?.length ?? 0) - list.length;

  return (
    <div className="space-y-7">
      {/* Stage Header Marquee */}
      <Card spotlight className="relative overflow-hidden">
        <VenueArt name={data.venue.name} hue={data.venue.hue} photoUrl={data.venue.photoUrl} big className="absolute inset-0 opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-backstage via-backstage/90 to-backstage/45" />
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <Pill tone="gold">CHECKED IN</Pill>
              <span className="font-mono-data text-xs text-chalk-muted uppercase">
                {serverNow() - data.checkin.checkedInAt < 60_000 ? 'JUST NOW' : duration(serverNow() - data.checkin.checkedInAt)}
              </span>
              {me?.ghostMode && <Pill tone="muted">Ghost Mode</Pill>}
            </div>
            <Link to="/venues/$slug" params={{ slug: data.venue.slug }} className="font-marquee mt-2 block text-4xl text-chalk hover:text-tungsten sm:text-5xl">
              {data.venue.name}
            </Link>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-chalk-muted">
              {data.kj ? (
                <span className="flex items-center gap-2">
                  <Avatar user={data.kj} size="xs" />
                  <span>
                    Booth: <b className="text-chalk">{data.kj.displayName}</b>
                  </span>
                </span>
              ) : (
                <span>KJ hasn’t gone ON AIR yet. Song slips open once they start.</span>
              )}
              {venue && <BusyMeter level={venue.crowd.level} count={venue.crowd.count} />}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRecapOpen(true)} className="self-start sm:self-center">
            <LogOut className="size-3.5" /> Wrap up night
          </Button>
        </div>
      </Card>

      <div className="grid gap-7 [&>*]:min-w-0 lg:grid-cols-[1fr_360px]">
        <div className="space-y-7">
          {/* Paper Song Slips */}
          <Section
            kicker="YOUR SETLIST TONIGHT"
            title="Song slips"
            icon={<Music2 className="size-4 text-tungsten" />}
            action={
              <span className="font-mono-data text-xs text-chalk-faint">
                {pending.length}/3 WAITING
              </span>
            }
          >
            {data.submissions.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.submissions.map((q, idx) => {
                  const isAccepted = q.status === 'accepted';
                  return (
                    <Paper
                      key={q.id}
                      notched
                      tilt="none"
                      header={isAccepted ? 'ACCEPTED BY KJ' : 'IN BOOTH INBOX'}
                      serial={`SLIP #${String(idx + 1).padStart(2, '0')}`}
                      className="flex h-full flex-col"
                    >
                      <div className="relative flex flex-1 flex-col p-4">
                        {q.status === 'submitted' && (
                          <button
                            onClick={() => withdraw.mutate(q.id)}
                            className="absolute top-3 right-3 rounded-md p-1 text-ink-paper/50 hover:bg-ink-paper/10 hover:text-ink-paper cursor-pointer"
                            aria-label="Withdraw slip"
                            title="Pull slip back"
                          >
                            <X className="size-4" />
                          </button>
                        )}
                        <div className="min-w-0 pr-7">
                          {/* Wrap (balanced) instead of truncate: Wipe is inline-block, so `truncate` hard-clipped mid-glyph with no ellipsis */}
                          <Link
                            to="/songs/$songId"
                            params={{ songId: q.song.id }}
                            className="font-marquee-sm block text-xl text-balance break-words text-ink-paper hover:underline decoration-ink-paper/35 underline-offset-4 sm:text-2xl"
                          >
                            {isAccepted ? (
                              <Wipe className="block" color="text-wipe-ink" baseColor="text-ink-paper/25" delay={0.05} duration={0.55}>
                                {q.song.title}
                              </Wipe>
                            ) : (
                              q.song.title
                            )}
                          </Link>
                          <div className="mt-1 truncate text-xs font-medium text-ink-paper/75">{q.song.artist}</div>
                        </div>
                        <div className="mt-auto pt-3.5">
                          <div className="flex items-center justify-between border-t border-ink-paper/12 pt-2.5 font-mono-data text-[10px] font-bold uppercase">
                            <span className={cx('flex items-center gap-1', isAccepted ? 'text-wipe-ink' : 'text-ink-paper/75')}>
                              {isAccepted ? <CheckCircle2 className="size-3.5" /> : <Clock3 className="size-3.5" />}
                              {isAccepted ? `Accepted ${ago(q.decidedAt ?? q.createdAt)}` : `Sent ${ago(q.createdAt)}`}
                            </span>
                            <span className="text-ink-paper/65">{q.source === 'roulette' ? 'ROULETTE' : q.source === 'kj' ? 'KJ PICK' : 'SONGBOOK'}</span>
                          </div>
                        </div>
                      </div>
                    </Paper>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={<Music2 className="size-5" />}
                title="No slips sent yet"
                body={data.kj ? 'Pick a track from your songbook or search the KJ’s catalog below.' : 'Slips open as soon as the KJ goes ON AIR.'}
              />
            )}
          </Section>

          {/* Unified Send a Song Deck */}
          <Section
            kicker="DROP A SLIP"
            title="Send a song"
            icon={<Mic2 className="size-4 text-tungsten" />}
            action={
              data.kj && (
                <Segmented
                  size="sm"
                  value={deckTab}
                  onChange={setDeckTab}
                  options={[
                    { value: 'book', label: `My book (${list.length})` },
                    { value: 'search', label: 'Search KJ book' },
                  ]}
                />
              )
            }
          >
            {deckTab === 'search' && data.kj ? (
              <SongBookSearch
                kj={data.kj}
                action={(id) => (
                  <Button size="sm" variant="primary" disabled={!canSubmit || sent.has(id)} onClick={() => submit.mutate({ songId: id, source: 'search' })}>
                    <Send className="size-3.5" /> {sent.has(id) ? 'Sent' : 'Slip'}
                  </Button>
                )}
              />
            ) : (
              <div className="space-y-3">
                {hasBookInfo && data.kj && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-line bg-booth px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <Toggle on={onlyKjBook} onChange={setOnlyKjBook} label="Only songs the KJ has" />
                      <span className="text-chalk-muted">
                        In <b className="text-chalk">{data.kj.displayName}</b>’s book only
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {onlyKjBook && hidden > 0 && <span className="font-mono-data text-chalk-faint">{hidden} hidden</span>}
                      <Link to="/songs" className="font-mono-data font-semibold text-tungsten hover:underline">
                        EDIT BOOK →
                      </Link>
                    </div>
                  </div>
                )}
                <Card className="max-h-[420px] divide-y divide-line overflow-y-auto">
                  {list.map((s) => (
                    <div key={s.id} className="group flex items-center gap-3 px-4 py-2.5 transition hover:bg-booth-2/70">
                      {s.isGoTo ? <Star className="size-3.5 shrink-0 fill-tungsten text-tungsten" /> : <span className="size-3.5 shrink-0" />}
                      <Link to="/songs/$songId" params={{ songId: s.id }} className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-chalk transition hover:text-tungsten">{s.title}</div>
                        <div className="truncate text-xs text-chalk-muted">
                          {s.artist}
                          {s.inKjBook === false && <span className="text-chalk-faint"> · not in KJ book</span>}
                        </div>
                      </Link>
                      <Button
                        size="sm"
                        variant="secondary"
                        className={cx(!sent.has(s.id) && 'group-hover:border-paper group-hover:bg-paper group-hover:text-ink-paper')}
                        disabled={!canSubmit || sent.has(s.id)}
                        onClick={() => submit.mutate({ songId: s.id, source: 'list' })}
                      >
                        <Send className="size-3" /> {sent.has(s.id) ? 'Sent' : 'Slip'}
                      </Button>
                    </div>
                  ))}
                  {!list.length && (
                    <div className="p-5 text-sm text-chalk-muted">
                      {data.kj ? `No saved songs match ${data.kj.displayName}’s book. Switch to “Search KJ book” above.` : 'Add songs in your Songbook to queue them in one tap.'}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </Section>
        </div>

        {/* Right Stage Rail: Roulette, Punch Card & Room */}
        <aside className="space-y-6">
          <SongRoulette
            pool={list}
            kjId={data.kj?.id}
            action={(s) => (
              <Button variant="paper" disabled={!canSubmit || sent.has(s.id)} onClick={() => submit.mutate({ songId: s.id, source: 'roulette' })}>
                <Send className="size-3.5" /> Slip to KJ
              </Button>
            )}
          />

          {/* Regulars 5-Punch Progress + Quick Rate */}
          {venue && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="kicker flex items-center gap-1.5 text-tungsten">
                  <Award className="size-3.5" /> Regulars Card
                </div>
                <span className="font-mono-data text-xs font-bold text-chalk">
                  {Math.min(venue.myVisits, venue.regularAfter)}/{venue.regularAfter}
                </span>
              </div>
              {/* Tactile punch-card stamps (centered Star SVG) */}
              <div className="mt-3.5 flex items-center justify-between gap-2">
                {Array.from({ length: venue.regularAfter }).map((_, i) => {
                  const punched = i < venue.myVisits;
                  return (
                    <span
                      key={i}
                      className={cx(
                        'grid size-11 place-items-center rounded-full border-2 font-mono-data transition',
                        punched
                          ? 'border-tungsten bg-tungsten text-backstage -rotate-12 shadow'
                          : 'border-dashed border-line-strong bg-backstage text-xs font-bold text-chalk-faint',
                      )}
                    >
                      {punched ? <Star className="size-4 fill-current" /> : i + 1}
                    </span>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-chalk-muted">
                {venue.myVisits >= venue.regularAfter
                  ? `Regular status unlocked (${venue.myVisits} nights here).`
                  : `${venue.regularAfter - venue.myVisits} more night${venue.regularAfter - venue.myVisits === 1 ? '' : 's'} to become a Regular.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3.5">
                <Button size="sm" onClick={() => setRate({ id: venue.venue.ownerId, displayName: venue.venue.name, handle: venue.venue.ownerHandle ?? venue.venue.slug })}>
                  Rate venue
                </Button>
                {data.kj && (
                  <Button size="sm" onClick={() => setRate(data.kj!)}>
                    Rate {data.kj.displayName}
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* Room strip (exact other-singer count + incognito hint + +N overflow chip) */}
          {venue && venue.here.length > 0 && (() => {
            const others = venue.here.filter((u) => u.id !== me?.id);
            const ghosts = Math.max(0, venue.crowd.count - venue.here.length);
            const extra = Math.max(0, others.length - 18);
            return (
              <Section
                kicker="SEND A SHOUT-OUT"
                title={
                  <>
                    In the room{' '}
                    <span className="font-mono-data text-sm font-medium text-chalk-muted">· {others.length}</span>
                  </>
                }
                action={ghosts > 0 ? <span className="font-mono-data text-[10px] text-chalk-faint">+{ghosts} incognito</span> : undefined}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {others.slice(0, 18).map((u) => (
                    <button
                      key={u.id}
                      onClick={() => u.role === 'singer' && setPraiseTo(u)}
                      title={`Send shout-out to ${u.displayName}`}
                      className="transition hover:scale-110 cursor-pointer"
                    >
                      <Avatar user={u} size="md" />
                    </button>
                  ))}
                  {extra > 0 && (
                    <span className="font-mono-data grid size-10 place-items-center rounded-full border border-line bg-booth-2 text-xs font-semibold text-chalk-muted">
                      +{extra}
                    </span>
                  )}
                </div>
                <p className="font-mono-data text-[11px] text-chalk-faint">TAP A SINGER TO DROP A NAPKIN SHOUT-OUT</p>
              </Section>
            );
          })()}
        </aside>
      </div>

      {/* Closing Time Recap Sheet */}
      <Sheet open={recapOpen} onClose={() => setRecapOpen(false)} title="Closing Time">
        <div className="space-y-5">
          <Paper notched header="NIGHT RECEIPT" serial={`KS-${data.venue.slug.slice(0, 5).toUpperCase()}`}>
            <div className="p-5">
              <div className="font-marquee text-3xl text-ink-paper">{data.venue.name}</div>
              <div className="font-mono-data mt-1 text-xs text-ink-paper/70">
                TIME OUT: {duration(serverNow() - data.checkin.checkedInAt)}
                {data.kj ? ` · HOST: ${data.kj.displayName.toUpperCase()}` : ''}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-y border-dashed border-ink-paper/25 py-3.5">
                <div>
                  <div className="font-mono-data text-[10px] text-ink-paper/60 uppercase">Songs Accepted</div>
                  <div className="font-marquee text-3xl text-ink-paper">{acceptedCount}</div>
                </div>
                <div>
                  <div className="font-mono-data text-[10px] text-ink-paper/60 uppercase">Total Slips</div>
                  <div className="font-marquee text-3xl text-ink-paper">{data.submissions.length}</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-ink-paper/75">
                Thanks for singing tonight. Hold below to check out and save your night.
              </div>
            </div>
          </Paper>
          <HoldButton
            variant="danger"
            className="w-full"
            label="Hold to check out"
            holdingLabel="Checking out…"
            doneLabel="Checked out"
            icon={<LogOut className="size-4" />}
            loading={checkOut.isPending}
            onConfirm={() => {
              checkOut.mutate(undefined, { onSuccess: () => setRecapOpen(false) });
            }}
          />
        </div>
      </Sheet>

      {praiseTo && <PraiseSheet open onClose={() => setPraiseTo(null)} to={praiseTo} venueId={data.venue.id} />}
      {rate && <AwardBadgeSheet open onClose={() => setRate(null)} to={rate} />}
    </div>
  );
}

function SongBookSearch({ kj, action }: { kj: { id: string; displayName: string }; action: (songId: string) => React.ReactNode }) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim());
  const search = useQuery({
    queryKey: ['song-search', dq, kj.id],
    queryFn: () => unwrap(api.songs.search.$get({ query: { q: dq, kjId: kj.id } })),
    enabled: dq.length > 1,
  });
  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search className="absolute top-3 left-3.5 size-4 text-chalk-faint" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${kj.displayName}’s catalog…`}
          aria-label="Search the KJ's song book"
          className="h-10 w-full pl-10 text-sm"
        />
        {search.isFetching && <Spinner className="absolute top-2.5 right-3.5" />}
      </div>
      {dq.length > 1 && search.data && (
        <Card className="max-h-72 divide-y divide-line overflow-y-auto">
          {search.data.map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-4 py-2.5">
              <Link to="/songs/$songId" params={{ songId: s.id }} className="min-w-0 flex-1 group">
                <div className="truncate text-sm font-semibold text-chalk transition group-hover:text-tungsten">{s.title}</div>
                <div className="truncate text-xs text-chalk-muted">{s.artist}</div>
              </Link>
              {action(s.id)}
            </div>
          ))}
          {!search.data.length && <div className="p-4 text-sm text-chalk-muted">No match in {kj.displayName}’s catalog.</div>}
        </Card>
      )}
    </div>
  );
}

function NotCheckedIn() {
  const loc = useLocation();
  const { data } = useVenues({ lat: loc.current.lat, lng: loc.current.lng, radiusMi: 20, liveOnly: true });
  return (
    <div className="space-y-7">
      <div>
        <div className="kicker text-chalk-faint">STAGE</div>
        <h1 className="font-marquee mt-1 text-5xl text-chalk">
          STEP UP TO THE <span className="text-tungsten">MIC</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-chalk-muted">
          Check in at a live room to drop paper song slips to the KJ, spin Song Roulette, and send shout-outs.
        </p>
      </div>
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <div className="grid size-11 place-items-center rounded-lg border border-line bg-booth-2 text-tungsten">
          <MapPin className="size-5" />
        </div>
        <div className="flex-1 text-sm text-chalk-muted">
          Walk into a venue for Auto Check-in, or scan the stage QR pass.
          {DEMO && <> In demo mode, open <b className="text-chalk">Demo controls → Stand inside venue</b>.</>}
        </div>
        <Link to="/scan">
          <Button variant="paper">Scan venue pass</Button>
        </Link>
      </Card>
      <Section kicker="ON AIR NOW" title="Live rooms nearby">
        {data?.venues.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {data.venues.map((v) => (
              <VenueCard key={v.id} v={v} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Mic2 className="size-5" />}
            title="No rooms live right now"
            body={DEMO ? 'Time-travel to Friday night in Demo controls to see live rooms.' : 'Browse tonight’s schedule on the map.'}
          />
        )}
      </Section>
    </div>
  );
}
