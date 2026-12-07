import { Link } from '@tanstack/react-router';
import { MessageCircleHeart, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '~/components/Avatar';
import { Card, PageLoader, Pill, Section, EmptyState } from '~/components/ui';
import { dateLabel, timeLabel } from '~/lib/format';
import { useCircle, useEvents, useMe, usePraiseFeed } from '~/lib/queries';
import { PraiseSheet } from '~/features/profile/ProfileActions';
import { PraiseList } from './PraiseList';

export function FeedPage() {
  const { data, isLoading } = usePraiseFeed();
  const { data: events } = useEvents();
  const { data: me } = useMe();
  const { data: circle } = useCircle();
  const [to, setTo] = useState<{ id: string; displayName: string; handle: string } | null>(null);
  if (isLoading) return <PageLoader />;

  return (
    <div className="grid gap-8 [&>*]:min-w-0 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <div>
          <div className="kicker text-chalk-faint">SCENE FEED</div>
          <h1 className="font-marquee mt-1 text-5xl text-chalk">
            SHOUT-OUTS &amp; <span className="text-tungsten">NAPKIN NOTES</span>
          </h1>
          <p className="mt-1.5 text-sm text-chalk-muted">
            {data?.scope ? `Live praise from ${data.scope.venueName}.` : 'Positive vibes and stage shout-outs from around town.'}
          </p>
        </div>

        {me?.role === 'singer' && !!circle?.friends.length && (
          <Card className="p-4">
            <div className="kicker mb-3 flex items-center gap-1.5 text-tungsten">
              <MessageCircleHeart className="size-3.5" /> Hype up a friend
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 pr-6 scrollbar-none [mask-image:linear-gradient(to_right,black_88%,transparent)]">
              {circle.friends.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setTo(f)}
                  className="group flex w-16 shrink-0 flex-col items-center gap-1.5 text-center cursor-pointer"
                >
                  <Avatar user={f} size="lg" className="transition group-hover:scale-105" />
                  <span className="w-full truncate text-[11px] font-medium text-chalk-muted group-hover:text-chalk">
                    {f.displayName.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        )}

        <PraiseList items={data?.items ?? []} />
        {data && !data.items.length && (
          <EmptyState
            icon={<MessageCircleHeart className="size-5" />}
            title="No shout-outs yet"
            body={data.scope ? 'Shout-outs from singers and KJs in this room land here.' : 'Check into a room and drop the first shout-out of the night.'}
          />
        )}
      </div>

      <aside className="space-y-6">
        <Section kicker="UPCOMING FLYERS" title="Happening soon" icon={<Trophy className="size-4 text-tungsten" />}>
          <div className="space-y-2.5">
            {events && !events.length && <p className="text-sm text-chalk-muted">No upcoming events posted yet.</p>}
            {events?.slice(0, 8).map((e) => (
              <Link
                key={e.id}
                to="/venues/$slug"
                params={{ slug: e.venueSlug }}
                className="block rounded-xl border border-line bg-booth p-3.5 transition hover:border-tungsten/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <Pill tone={e.kind === 'competition' ? 'gold' : e.kind === 'scene' ? 'wipe' : 'muted'}>{e.kind}</Pill>
                  <span className="font-mono-data text-[11px] text-chalk-faint">{dateLabel(e.startsAt)}</span>
                </div>
                <div className="font-marquee-sm mt-2 text-xl text-chalk">{e.title}</div>
                <div className="font-mono-data mt-0.5 text-[11px] text-chalk-muted">
                  {e.venueName} · {timeLabel(e.startsAt)}
                </div>
              </Link>
            ))}
          </div>
        </Section>
      </aside>
      {to && <PraiseSheet open={!!to} onClose={() => setTo(null)} to={to} />}
    </div>
  );
}
