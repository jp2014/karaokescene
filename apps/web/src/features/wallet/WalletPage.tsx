import { Link } from '@tanstack/react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Sun, Ticket } from 'lucide-react';
import { useState } from 'react';
import { qrUrl } from '~/components/QrCard';
import { cx, EmptyState, PageLoader, Paper, Pill, Section, Sheet } from '~/components/ui';
import { DEMO } from '~/lib/demo';
import { dateLabel } from '~/lib/format';
import { useRegulars, useWallet, type Coupon } from '~/lib/queries';

/** Pocket (Wallet & Regulars): physical paper coupon stubs + 5-punch Regulars cards. */
export function WalletPage() {
  const { data, isLoading } = useWallet();
  const { data: regulars } = useRegulars();
  const [openId, setOpenId] = useState<string | null>(null);
  if (isLoading || !data) return <PageLoader />;
  const active = data.filter((c) => c.status === 'active');
  const past = data.filter((c) => c.status !== 'active');
  const open = active.find((c) => c.id === openId) ?? null;

  return (
    <div className="space-y-8">
      <div>
        <div className="kicker text-chalk-faint">POCKET</div>
        <h1 className="font-marquee mt-1 text-5xl text-chalk">
          DRINK STUBS &amp; <span className="text-tungsten">PUNCH CARDS</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-chalk-muted">
          Physical venue coupons and your 5-night Regulars progress. Tap any active stub at the bar to scan and tear.
        </p>
      </div>

      {/* Active Paper Coupon Stubs */}
      <Section kicker="ACTIVE STUBS" title={`Coupons (${active.length})`}>
        {active.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((c) => (
              <CouponStub key={c.id} c={c} onOpen={() => setOpenId(c.id)} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Ticket className="size-5" />}
            title="No active stubs yet"
            body="Venues drop drink coupons to checked-in singers and Regulars."
          />
        )}
      </Section>

      {/* Regulars 5-Punch Cards */}
      {regulars && regulars.length > 0 && (
        <Section kicker="FIVE NIGHTS = REGULAR" title="Regulars punch cards">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {regulars.map((r) => {
              const target = 5;
              const isReg = r.isRegular;
              return (
                <Link key={r.venue.id} to="/venues/$slug" params={{ slug: r.venue.slug }} className="block">
                  <div className="rounded-xl border border-line bg-booth p-4 transition hover:border-tungsten/40">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-marquee truncate text-2xl text-chalk">{r.venue.name}</div>
                      {isReg ? (
                        <Pill tone="gold">★ Regular</Pill>
                      ) : (
                        <span className="font-mono-data text-xs text-chalk-muted">
                          {r.visits}/{target}
                        </span>
                      )}
                    </div>
                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      {Array.from({ length: target }).map((_, i) => {
                        const punched = i < r.visits;
                        return (
                          <span
                            key={i}
                            className={cx(
                              'grid size-10 place-items-center rounded-full border-2 font-mono-data transition',
                              punched
                                ? 'border-tungsten bg-tungsten text-base font-bold text-backstage -rotate-12 shadow'
                                : 'border-dashed border-line-strong bg-backstage text-xs font-bold text-chalk-faint',
                            )}
                          >
                            {punched ? '★' : i + 1}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Section>
      )}

      {/* Past / Redeemed Stubs */}
      {past.length > 0 && (
        <Section kicker="ARCHIVE" title="Redeemed & expired">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((c) => (
              <CouponStub key={c.id} c={c} />
            ))}
          </div>
        </Section>
      )}

      {/* Full-contrast Paper Redeem Sheet */}
      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open?.venue.name}>
        {open && (
          <Paper notched header="ONE-TIME BAR COUPON" serial={open.code}>
            <div className="p-6 text-center">
              <div className="font-marquee text-3xl text-ink-paper">{open.title}</div>
              {open.details && <p className="mt-1 text-sm text-ink-paper/75">{open.details}</p>}
              <div className="mx-auto mt-5 w-fit rounded-lg border-2 border-ink-paper bg-white p-4">
                <QRCodeSVG value={qrUrl('c', open.code)} size={210} level="M" fgColor="#1B1512" />
              </div>
              <div className="font-mono-data mt-3 text-lg font-bold tracking-[0.28em] text-ink-paper">{open.code}</div>
              <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-dashed border-ink-paper/25 pt-3 font-mono-data text-[11px] font-semibold text-ink-paper/75 uppercase">
                <Sun className="size-3.5" /> Turn screen brightness up for the bartender
              </div>
              <p className="mt-1.5 text-xs text-ink-paper/65">
                Expires {dateLabel(open.expiresAt)} · Valid only at {open.venue.name}.
              </p>
              {DEMO && (
                <p className="mt-2 font-mono-data text-[10px] text-ink-paper/60">
                  Demo: switch to venue persona → Pass → Redeem a coupon.
                </p>
              )}
            </div>
          </Paper>
        )}
      </Sheet>
    </div>
  );
}

function CouponStub({ c, onOpen }: { c: Coupon; onOpen?: () => void }) {
  const isActive = c.status === 'active';
  const content = (
    <Paper notched tilt="none" header={c.venue.name} serial={c.code} className={cx('flex h-full flex-col text-left', !isActive && 'opacity-50 grayscale')}>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="font-marquee text-2xl leading-tight text-ink-paper">{c.title}</div>
          <span
            className={cx(
              'font-mono-data shrink-0 rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase',
              isActive ? 'bg-ink-paper text-paper' : 'bg-ink-paper/15 text-ink-paper/75',
            )}
          >
            {isActive ? 'USE AT BAR' : c.status}
          </span>
        </div>
        {c.details && <p className="mt-1.5 line-clamp-2 text-xs text-ink-paper/75">{c.details}</p>}
        <div className="mt-auto pt-4">
          <div className="border-t border-dashed border-ink-paper/25 pt-2.5 font-mono-data text-[10px] font-semibold text-ink-paper/65 uppercase">
            {c.status === 'redeemed' ? `REDEEMED ${dateLabel(c.redeemedAt!)}` : `EXPIRES ${dateLabel(c.expiresAt)}`}
          </div>
        </div>
      </div>
    </Paper>
  );

  return onOpen ? (
    <button onClick={onOpen} className="flex h-full w-full flex-col cursor-pointer">
      {content}
    </button>
  ) : (
    <Link to="/venues/$slug" params={{ slug: c.venue.slug }} className="flex h-full flex-col">
      {content}
    </Link>
  );
}
