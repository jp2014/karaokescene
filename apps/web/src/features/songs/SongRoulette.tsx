import { AnimatePresence, motion } from 'motion/react';
import { Dices } from 'lucide-react';
import { useState } from 'react';
import { Button, cx, Wipe } from '~/components/ui';
import { api, unwrap } from '~/lib/api';

type Song = { id: string; title: string; artist: string };

/**
 * Song Roulette Reel: tactile vertical stage drum with momentum ticks and tungsten spotlight.
 */
export function SongRoulette({
  pool,
  kjId,
  onLanded,
  action,
}: {
  pool: Song[];
  kjId?: string;
  onLanded?: (s: Song) => void;
  action?: (s: Song) => React.ReactNode;
}) {
  const [spinning, setSpinning] = useState(false);
  const [shown, setShown] = useState<Song | null>(null);
  const [landed, setLanded] = useState(false);

  async function spin() {
    if (spinning) return;
    setSpinning(true);
    setLanded(false);
    const result = unwrap(api.songs.roulette.$post({ json: { kjId } }));
    const deck = pool.length ? pool : [{ id: '?', title: 'Mystery track', artist: 'Add songs to your book' }];
    for (let i = 0; i < 16; i++) {
      setShown(deck[Math.floor(Math.random() * deck.length)]);
      if (i > 11 && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.(6);
      }
      await new Promise((r) => setTimeout(r, 45 + i * i * 1.5));
    }
    const pick = await result;
    if (pick) {
      setShown(pick);
      setLanded(true);
      onLanded?.(pick);
    }
    setSpinning(false);
  }

  return (
    <div className={cx('relative overflow-hidden rounded-xl border bg-booth p-5 transition', landed ? 'spotlight border-tungsten/50' : 'border-line')}>
      <div className="flex items-center justify-between">
        <div className="kicker flex items-center gap-1.5 text-tungsten">
          <Dices className="size-3.5" /> Song Roulette
        </div>
        <span className="font-mono-data text-[10px] text-chalk-faint">{pool.length} IN REEL</span>
      </div>

      {/* Drum window */}
      <div className="relative mt-4 flex h-24 items-center justify-center overflow-hidden rounded-lg border border-line-strong bg-backstage px-4 text-center">
        {/* Top & bottom drum shadow vignette */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-backstage to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-backstage to-transparent" />
        {/* Center pointer ticks */}
        <span aria-hidden className="absolute left-1.5 h-3 w-1 rounded-full bg-tungsten" />
        <span aria-hidden className="absolute right-1.5 h-3 w-1 rounded-full bg-tungsten" />

        <AnimatePresence mode="popLayout">
          {shown ? (
            <motion.div
              key={shown.id + (landed ? '-landed' : '')}
              initial={{ y: -28, opacity: 0 }}
              animate={{ y: 0, opacity: 1, scale: landed ? [1, 1.05, 1] : 1 }}
              exit={{ y: 28, opacity: 0 }}
              transition={{ duration: spinning ? 0.07 : 0.3 }}
              className="max-w-full"
            >
              {landed ? (
                <Wipe color="text-tungsten" duration={0.45} delay={0} className="font-marquee-sm block truncate text-2xl">
                  {shown.title}
                </Wipe>
              ) : (
                <div className="font-marquee-sm truncate text-2xl text-chalk">{shown.title}</div>
              )}
              <div className="font-mono-data mt-0.5 truncate text-xs text-chalk-muted">{shown.artist}</div>
            </motion.div>
          ) : (
            <div className="relative flex w-full flex-col items-center justify-center gap-1">
              {pool.length > 0 && (
                <div aria-hidden className="pointer-events-none flex flex-col items-center gap-0.5 opacity-25 select-none">
                  {pool.slice(0, 3).map((s) => (
                    <span key={s.id} className="font-marquee-sm max-w-[260px] truncate text-sm text-chalk-muted">
                      {s.title}
                    </span>
                  ))}
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="rounded-md bg-backstage/85 px-3 py-1 text-xs font-medium text-chalk-muted backdrop-blur-[2px]">
                  Spin the reel to pick your next track
                </span>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant={landed ? 'secondary' : 'paper'} onClick={spin} loading={spinning} className="flex-1">
          <Dices className="size-4" /> {shown ? 'Spin again' : 'Spin the reel'}
        </Button>
        {landed && shown && action?.(shown)}
      </div>
    </div>
  );
}
