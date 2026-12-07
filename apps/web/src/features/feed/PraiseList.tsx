import { Link } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { MapPin, Music2 } from 'lucide-react';
import { Avatar } from '~/components/Avatar';
import { ago } from '~/lib/format';
import type { usePraiseFeed } from '~/lib/queries';

type PraiseItem = NonNullable<ReturnType<typeof usePraiseFeed>['data']>['items'][number];

export function PraiseList({ items, hideTo }: { items: PraiseItem[]; hideTo?: boolean }) {
  return (
    <ul className="space-y-3">
      {items.map((p, i) => (
        <motion.li
          key={p.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(i * 0.03, 0.25) }}
          className="rounded-xl border border-line bg-booth p-4"
        >
          <div className="flex items-start gap-3">
            <Link to="/u/$handle" params={{ handle: p.from.handle }}>
              <Avatar user={p.from} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-sm">
                <div className="min-w-0">
                  <Link to="/u/$handle" params={{ handle: p.from.handle }} className="font-semibold text-chalk hover:underline">
                    {p.from.displayName}
                  </Link>
                  {!hideTo && (
                    <>
                      <span className="text-chalk-muted"> praised </span>
                      <Link to="/u/$handle" params={{ handle: p.to.handle }} className="font-semibold text-chalk hover:underline">
                        {p.to.displayName}
                      </Link>
                    </>
                  )}
                </div>
                <span className="font-mono-data shrink-0 whitespace-nowrap text-[11px] text-chalk-faint">{ago(p.createdAt)}</span>
              </div>
              <div className="mt-2.5 flex items-start gap-2.5 rounded-lg border border-line bg-booth-2/80 p-3">
                <span className="text-xl leading-none">{p.emoji}</span>
                <p className="text-sm font-medium leading-relaxed text-chalk">{p.message}</p>
              </div>
              {(p.song || p.venue) && (
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono-data text-[11px] text-chalk-muted">
                  {p.song && (
                    <span className="inline-flex items-center gap-1">
                      <Music2 className="size-3 text-tungsten" /> {p.song.title} · {p.song.artist}
                    </span>
                  )}
                  {p.venue && (
                    <Link to="/venues/$slug" params={{ slug: p.venue.slug }} className="inline-flex items-center gap-1 hover:text-chalk">
                      <MapPin className="size-3 text-chalk-faint" /> {p.venue.name}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}
