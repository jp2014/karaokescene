import { Link, useParams, useRouter } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  Disc3,
  ListMusic,
  Mic2,
  Music2,
  Plus,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import { Avatar } from '~/components/Avatar';
import { Button, Card, cx, EmptyState, OnAirLamp, PageLoader, Paper, Pill, Section, Stat, Wipe } from '~/components/ui';
import { api, unwrap } from '~/lib/api';
import { ago } from '~/lib/format';
import { qk, useAction, useMe, useMyLive, useSong } from '~/lib/queries';

/** Dedicated Song page: role-aware Songbook / KJ Book / Live Slip actions, KJs carrying the track, and more by the artist. */
export function SongPage() {
  const { songId } = useParams({ from: '/songs_/$songId' });
  const router = useRouter();
  const { data: me } = useMe();
  const { data, isLoading, error } = useSong(songId);
  const { data: live } = useMyLive(me?.role === 'singer' && !!me?.checkin);

  const inv = [qk.song(songId), qk.mySongs, ['recs']];
  const addMine = useAction(() => unwrap(api.songs.mine[':songId'].$put({ param: { songId } })), {
    invalidate: inv,
    success: 'Added to your songbook.',
  });
  const removeMine = useAction(() => unwrap(api.songs.mine[':songId'].$delete({ param: { songId } })), {
    invalidate: inv,
    success: 'Removed from your songbook.',
  });
  const toggleGoTo = useAction((on: boolean) => unwrap(api.songs.mine[':songId']['go-to'].$put({ param: { songId }, json: { on } })), {
    invalidate: inv,
    success: (_, on) => (on ? 'Starred as a Signature song.' : 'Removed Signature star.'),
  });
  const addKjBook = useAction(() => unwrap(api.songs.songbook[':songId'].$put({ param: { songId } })), {
    invalidate: [qk.song(songId), ['songbook']],
    success: 'Added to your KJ Song Book.',
  });
  const removeKjBook = useAction(() => unwrap(api.songs.songbook[':songId'].$delete({ param: { songId } })), {
    invalidate: [qk.song(songId), ['songbook']],
    success: 'Removed from your KJ Song Book.',
  });
  const sendSlip = useAction(() => unwrap(api.live.submissions.$post({ json: { songId, source: 'search' } })), {
    invalidate: [qk.myLive, qk.booth],
    success: 'Paper slip dropped in the KJ inbox.',
  });

  if (isLoading) return <PageLoader />;
  if (error || !data) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => router.history.back()}>
          <ArrowLeft className="size-4" /> Back
        </Button>
        <EmptyState
          icon={<Music2 className="size-5" />}
          title="Song not found"
          body="That track isn’t in the catalog or may have been removed."
          action={
            <Link to={me?.role === 'singer' ? '/songs' : '/'}>
              <Button size="sm" variant="paper">
                {me?.role === 'singer' ? 'Open Songbook' : 'Back to Tonight'}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { song, stats, inMyList, isGoTo, inMyKjBook, kjsWithSong, moreByArtist, moreInGenre } = data;
  const relatedSongs = moreByArtist.length ? moreByArtist : moreInGenre;
  const relatedByArtist = moreByArtist.length > 0;
  const activeSubmission = live?.submissions.find((q) => q.song.id === song.id) ?? null;
  const pendingCount = live?.submissions.filter((q) => q.status === 'submitted').length ?? 0;
  const inActiveKjBook = !!live?.kj && kjsWithSong.some((k) => k.kj.id === live.kj!.id);
  const canSubmitSlip = !!live?.kj && !activeSubmission && pendingCount < 3;
  const liveKjs = kjsWithSong.filter((k) => k.liveVenue);

  return (
    <div className="space-y-7">
      {/* Song Marquee Header */}
      <Card spotlight className="relative overflow-hidden p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="icon" onClick={() => router.history.back()} aria-label="Back">
              <ArrowLeft className="size-4" />
            </Button>
            {me?.role === 'singer' && (
              <Link
                to="/songs"
                className="font-mono-data text-[11px] font-semibold tracking-wider text-chalk-muted uppercase transition hover:text-chalk"
              >
                Songbook
              </Link>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {liveKjs.length > 0 && <OnAirLamp label={`${liveKjs.length} ON AIR NOW`} compact animate={false} />}
            <Pill tone="muted">{song.genre}</Pill>
            {song.decade && song.decade !== 'Unknown' && <Pill tone="muted">{song.decade}</Pill>}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="kicker text-chalk-faint">CATALOG TRACK</div>
            <h1 className="font-marquee mt-1.5 text-4xl text-chalk sm:text-6xl">{song.title}</h1>
            <p className="mt-2 text-lg font-medium text-chalk-muted">{song.artist}</p>
          </div>

          {/* Role-aware primary actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {me?.role === 'singer' && (
              <>
                {inMyList ? (
                  <>
                    <Button
                      variant={isGoTo ? 'primary' : 'secondary'}
                      size="sm"
                      loading={toggleGoTo.isPending}
                      onClick={() => toggleGoTo.mutate(!isGoTo)}
                    >
                      <Star className={cx('size-4', isGoTo && 'fill-current')} />
                      {isGoTo ? 'Signature song' : 'Star signature'}
                    </Button>
                    <Button variant="ghost" size="sm" loading={removeMine.isPending} onClick={() => removeMine.mutate(undefined)}>
                      <Trash2 className="size-3.5" /> Remove
                    </Button>
                  </>
                ) : (
                  <Button variant="paper" loading={addMine.isPending} onClick={() => addMine.mutate(undefined)}>
                    <Plus className="size-4" /> Add to Songbook
                  </Button>
                )}
              </>
            )}

            {me?.role === 'kj' && (
              inMyKjBook ? (
                <Button variant="secondary" loading={removeKjBook.isPending} onClick={() => removeKjBook.mutate(undefined)}>
                  <Check className="size-4 text-tungsten" /> In your Song Book · Remove
                </Button>
              ) : (
                <Button variant="paper" loading={addKjBook.isPending} onClick={() => addKjBook.mutate(undefined)}>
                  <Plus className="size-4" /> Add to my Song Book
                </Button>
              )
            )}
          </div>
        </div>
      </Card>

      {/* Checked-in Live Stage Action Strip (Singers currently at a venue) */}
      {me?.role === 'singer' && live?.venue && (
        activeSubmission ? (
          <Paper
            notched
            tilt="none"
            header={activeSubmission.status === 'accepted' ? 'ACCEPTED BY KJ' : 'IN BOOTH INBOX'}
            serial={live.venue.name}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
              <div className="min-w-0">
                <div className="font-marquee-sm text-xl text-ink-paper sm:text-2xl">
                  {activeSubmission.status === 'accepted' ? (
                    <Wipe className="block" color="text-wipe-ink" baseColor="text-ink-paper/25" delay={0.05} duration={0.55}>
                      {song.title}
                    </Wipe>
                  ) : (
                    song.title
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-mono-data text-[11px] font-bold uppercase">
                  <span className={cx('flex items-center gap-1', activeSubmission.status === 'accepted' ? 'text-wipe-ink' : 'text-ink-paper/75')}>
                    {activeSubmission.status === 'accepted' ? <CheckCircle2 className="size-3.5" /> : <Clock3 className="size-3.5" />}
                    {activeSubmission.status === 'accepted'
                      ? `Accepted ${ago(activeSubmission.decidedAt ?? activeSubmission.createdAt)}`
                      : `Sent ${ago(activeSubmission.createdAt)}`}
                  </span>
                </div>
              </div>
              <Link to="/live">
                <Button size="sm" variant="secondary" className="!border-ink-paper/20 !bg-ink-paper !text-paper hover:!bg-ink-paper/90">
                  Open Stage <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            </div>
          </Paper>
        ) : (
          <Card className="flex flex-wrap items-center justify-between gap-4 border-tungsten/35 p-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              {live.kj ? (
                <Avatar user={live.kj} size="sm" />
              ) : (
                <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-booth-2 text-tungsten">
                  <Mic2 className="size-4" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-chalk">
                  Checked in at <Link to="/venues/$slug" params={{ slug: live.venue.slug }} className="text-tungsten hover:underline">{live.venue.name}</Link>
                </div>
                <div className="text-xs text-chalk-muted">
                  {live.kj
                    ? inActiveKjBook
                      ? `In ${live.kj.displayName}’s book tonight — ready to slip.`
                      : `Not listed in ${live.kj.displayName}’s catalog, but you can still send a slip.`
                    : 'No KJ is ON AIR here yet. Song slips open once the booth starts.'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {live.kj && (
                <Button
                  size="sm"
                  variant="paper"
                  disabled={!canSubmitSlip}
                  loading={sendSlip.isPending}
                  onClick={() => sendSlip.mutate(undefined)}
                >
                  <Send className="size-3.5" /> {pendingCount >= 3 ? '3/3 slips waiting' : 'Drop paper slip'}
                </Button>
              )}
              <Link to="/live">
                <Button size="sm" variant="ghost">
                  Stage <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            </div>
          </Card>
        )
      )}

      {/* Scene Telemetry Strip */}
      <div className="grid grid-cols-3 gap-3">
        <Stat label="On songbooks" value={stats.singerCount} />
        <Stat label="Signature picks" value={stats.goToCount} dot={stats.goToCount > 0 ? 'tungsten' : undefined} />
        <Stat label="KJ catalogs" value={stats.kjCount} dot={liveKjs.length > 0 ? 'onair' : undefined} />
      </div>

      {/* KJs Carrying This Track & More By Artist */}
      <div className="grid gap-7 [&>*]:min-w-0 lg:grid-cols-[1.15fr_0.85fr]">
        <Section
          kicker="WHERE TO SING IT"
          title={`KJs with this track (${kjsWithSong.length})`}
          icon={<Disc3 className="size-4 text-tungsten" />}
        >
          {kjsWithSong.length ? (
            <Card className="divide-y divide-line">
              {kjsWithSong.map(({ kj, liveVenue }) => (
                <div key={kj.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <Link to="/u/$handle" params={{ handle: kj.handle }} className="flex min-w-0 flex-1 items-center gap-3 group">
                    <Avatar user={kj} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-chalk transition group-hover:text-tungsten">{kj.displayName}</div>
                      <div className="font-mono-data truncate text-[11px] text-chalk-muted">
                        {liveVenue ? `Hosting at ${liveVenue.name} · ${liveVenue.neighborhood}` : 'In songbook'}
                      </div>
                    </div>
                  </Link>
                  {liveVenue ? (
                    <Link to="/venues/$slug" params={{ slug: liveVenue.slug }} className="flex items-center gap-2">
                      <OnAirLamp compact animate={false} />
                      <span className="font-mono-data text-[11px] font-semibold text-tungsten hover:underline">Room →</span>
                    </Link>
                  ) : (
                    <Link
                      to="/u/$handle"
                      params={{ handle: kj.handle }}
                      className="font-mono-data text-[11px] text-chalk-faint transition hover:text-chalk"
                    >
                      Profile →
                    </Link>
                  )}
                </div>
              ))}
            </Card>
          ) : (
            <EmptyState
              icon={<BookOpen className="size-5" />}
              title="No local KJs have imported this yet"
              body="Singers can still save it to their Songbook — KJs see custom tracks when they view your list."
            />
          )}
        </Section>

        <Section
          kicker={relatedByArtist ? 'SAME ARTIST' : `MORE ${song.genre.toUpperCase()}`}
          title={relatedByArtist ? `More by ${song.artist}` : `More ${song.genre} tracks`}
          icon={<ListMusic className="size-4 text-wipe" />}
        >
          {relatedSongs.length ? (
            <Card className="divide-y divide-line">
              {relatedSongs.map((other) => (
                <Link
                  key={other.id}
                  to="/songs/$songId"
                  params={{ songId: other.id }}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-booth-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-chalk">{other.title}</div>
                    <div className="font-mono-data truncate text-[11px] text-chalk-muted">
                      {relatedByArtist ? other.genre : other.artist}
                      {other.decade && other.decade !== 'Unknown' ? ` · ${other.decade}` : ''}
                    </div>
                  </div>
                  <ArrowRight className="size-3.5 shrink-0 text-chalk-faint" />
                </Link>
              ))}
            </Card>
          ) : (
            <EmptyState
              icon={<Music2 className="size-5" />}
              title={`Only track by ${song.artist}`}
              body="Search the catalog anytime with ⌘K to explore more artists."
            />
          )}
        </Section>
      </div>
    </div>
  );
}
