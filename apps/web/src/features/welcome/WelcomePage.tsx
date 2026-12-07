import { useQuery } from '@tanstack/react-query';
import { Link, useSearch } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { Suspense } from 'react';
import { formatSpecial, OnAirLamp, Wipe } from '~/components/ui';
import { api, unwrap } from '~/lib/api';
import { DemoPersonas } from '~/lib/demo';
import { SCENE_TZ, timeLabel } from '~/lib/format';
import { RealSignIn } from './RealSignIn';

export function WelcomePage() {
  const { next } = useSearch({ from: '/welcome' });
  const { data: pulse } = useQuery({
    queryKey: ['discover-pulse'],
    queryFn: () => unwrap(api.discover.pulse.$get()),
    staleTime: 30_000,
  });

  const dayName = pulse
    ? new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: SCENE_TZ }).format(new Date(pulse.now)).toUpperCase()
    : 'TONIGHT';
  const clockStr = pulse ? timeLabel(pulse.now) : '';
  const marqueeItems = pulse?.marquee ?? [];

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-backstage">
      {/* Single warm tungsten stage beam from above */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[500px]"
        style={{
          background:
            'radial-gradient(65% 75% at 50% -12%, rgb(255 181 74 / 0.16), transparent 72%), radial-gradient(38% 55% at 82% 8%, rgb(255 74 43 / 0.10), transparent 70%)',
        }}
      />

      <div className="relative mx-auto flex max-w-6xl flex-col px-5 py-6 sm:px-8 lg:py-11">
        {/* Clean single-line top bar on mobile & desktop */}
        <header className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <img src="/icon.svg" alt="Karaoke Scene" className="size-9 shrink-0 rounded-lg border border-line" />
            <div>
              <div className="font-marquee text-xl leading-none text-chalk">
                KARAOKE <span className="text-tungsten">SCENE</span>
              </div>
              <div className="font-mono-data mt-0.5 hidden text-[10px] tracking-[0.16em] text-chalk-faint uppercase sm:block">
                OMAHA · COUNCIL BLUFFS · LINCOLN
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {import.meta.env.VITE_CLASSIC_URL && (
              <a
                href={import.meta.env.VITE_CLASSIC_URL}
                rel="noreferrer"
                className="font-mono-data hidden whitespace-nowrap rounded-md border border-line bg-booth px-2.5 py-1 text-[11px] font-semibold text-chalk-muted transition hover:border-line-strong hover:text-chalk sm:inline-flex"
              >
                Classic design ↗
              </a>
            )}
            <Link to="/about" className="whitespace-nowrap text-sm font-medium text-chalk-muted hover:text-chalk">
              <span className="sm:hidden">For venues →</span>
              <span className="hidden sm:inline">For venues &amp; KJs →</span>
            </Link>
          </div>
        </header>

        {/* Live Marquee Hero */}
        <section className="mt-8 lg:mt-14">
          <div className="flex flex-wrap items-center gap-2.5">
            <OnAirLamp label={pulse?.kjCount ? `${pulse.kjCount} ON AIR` : 'ON AIR'} />
            <span className="font-mono-data text-xs tracking-widest text-chalk-muted uppercase">
              {dayName} {clockStr && `· ${clockStr}`}
              {pulse ? (
                <>
                  {' '}· {pulse.liveCount} LIVE ROOMS
                  <span className="hidden sm:inline"> · {pulse.singersOut} SINGERS OUT</span>
                </>
              ) : null}
            </span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="font-marquee mt-4 max-w-4xl text-[3.1rem] text-chalk sm:text-[4.8rem] lg:text-[6.2rem]"
          >
            THE STAGE IS OPEN.{' '}
            <Wipe color="text-tungsten" delay={0.18} duration={0.85}>
              CLAIM THE MIC.
            </Wipe>
          </motion.h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-chalk-muted sm:text-lg">
            See every live karaoke room in town, check who’s on the booth, slip your song straight to the KJ, and collect stamps and drink stubs along the way.
          </p>
        </section>

        {/* Live Venue Ticker Board (soft edge fade) */}
        {marqueeItems.length > 0 && (
          <div className="mt-7 overflow-hidden rounded-lg border border-line bg-booth/90 py-2.5 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
            <div className="flex w-max animate-marquee items-center gap-6 px-4">
              {[...marqueeItems, ...marqueeItems].map((v, idx) => {
                const sp = v.special ? formatSpecial(v.special.price, v.special.title) : null;
                return (
                  <div key={`${v.slug}-${idx}`} className="flex items-center gap-2.5 whitespace-nowrap">
                    <span className={v.kjNow ? 'size-2 rounded-full bg-onair' : 'size-2 rounded-full bg-tungsten/60'} />
                    <span className="font-marquee text-base tracking-wide text-chalk">{v.name}</span>
                    <span className="font-mono-data text-[11px] text-chalk-muted">
                      {v.kjName ? `w/ ${v.kjName}` : v.neighborhood}
                      {v.crowdCount > 0 ? ` · ${v.crowdCount} here` : ''}
                      {sp ? ` · ${sp.price}${sp.title ? ` ${sp.title}` : ''}` : ''}
                    </span>
                    <span className="text-chalk-faint/40">/</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Paper Ticket Role Picker / Sign-in */}
        {DemoPersonas ? (
          <Suspense>
            <DemoPersonas next={next} />
          </Suspense>
        ) : (
          <RealSignIn next={next} />
        )}
      </div>
    </div>
  );
}
