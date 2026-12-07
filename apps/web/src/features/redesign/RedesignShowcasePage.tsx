import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, CheckCircle2, Columns2, ExternalLink, Monitor, Smartphone, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { BusyMeter } from '~/components/BusyMeter';
import { Button, Card, cx, OnAirLamp, Paper, Pill, Segmented, Wipe } from '~/components/ui';

type ShowcaseItem = {
  id: string;
  title: string;
  route: string;
  summary: string;
  highlights: string[];
  desktop: { before: string; after: string };
  mobile?: { before: string; after: string };
};

const COMPARISONS: ShowcaseItem[] = [
  {
    id: 'welcome',
    title: 'Welcome & Role Passes',
    route: '/welcome',
    summary: 'Replaced the generic neon-purple splash screen and floating emojis with a live ON AIR marquee powered by real-time scene pulse data and tactile Paper Ticket role passes.',
    highlights: [
      'Live /api/discover/pulse marquee ticker showing tonight’s active rooms, KJs, and drink specials',
      'Condensed Archivo marquee display type with signature Lyric Wipe reveal',
      'Physical cream Paper Tickets with side notches, serial numbers, and dashed stubs',
    ],
    desktop: { before: '/redesign/before/welcome-desktop.webp', after: '/redesign/after/welcome-desktop.webp' },
    mobile: { before: '/redesign/before/welcome-mobile.webp', after: '/redesign/after/welcome-mobile.webp' },
  },
  {
    id: 'discover',
    title: 'Tonight Map & Lineup',
    route: '/',
    summary: 'Rebuilt the map with native MapLibre GL layers, a warm tungsten crowd-bloom heatmap, crowd-weighted label placement, urban-core mobile framing, and an 84px desktop icon rail.',
    highlights: [
      'Native GL circle, symbol, heatmap & blue “You” beacon layers — zero DOM marker rebuilds or pin collisions',
      'Crowd-weighted cardinal anchors + dedicated live-room labels so all 8 live rooms stay crisp on desktop and mobile',
      'Compact 4-chip mobile filter bar (All · On Air · Live · Later + 20 mi) fitting unclipped on 390px screens',
      'Divider-separated brand mark, unified Time Scrubber & radius bar, and distinct 8-palette VenueArt posters',
    ],
    desktop: { before: '/redesign/before/discover-desktop.webp', after: '/redesign/after/discover-desktop.webp' },
    mobile: { before: '/redesign/before/discover-mobile.webp', after: '/redesign/after/discover-mobile.webp' },
  },
  {
    id: 'live',
    title: 'Stage (My Night) & Roulette Reel',
    route: '/live',
    summary: 'Turned the singer’s live night into a tactile stage console with equal-height Paper Song Slips, a vertical Roulette drum reel, centered tungsten 5-punch Regulars stamps, and a Closing Time receipt.',
    highlights: [
      'Numbered Paper Song Slips with 1px-aligned CSS mask cutouts, uniform perforations, aligned footers & WCAG-AA ink',
      'Two-tier Archivo Variable letterpress spacing so condensed uppercase display & slip titles stay razor-legible',
      'Vertical Song Roulette drum with idle reel preview, momentum ticks, and tungsten spotlight',
      'Closing Time paper receipt + keyboard-safe Hold-to-check-out confirmation',
    ],
    desktop: { before: '/redesign/before/live-desktop.webp', after: '/redesign/after/live-desktop.webp' },
    mobile: { before: '/redesign/before/live-mobile.webp', after: '/redesign/after/live-mobile.webp' },
  },
  {
    id: 'kj',
    title: 'KJ Console',
    route: '/kj',
    summary: 'Focused the live booth for dark-room, arm’s-length operation: separated marketing/songbook tools into a secondary tab, added keyboard triage (J/K, A/D), and built a compact mobile telemetry strip.',
    highlights: [
      'Live Desk vs. Book & Promote segmented mode — zero marketing clutter during a show',
      'Keyboard triage (J/K move, A accept, D decline) with warm pewter/bronze medals cleanly separated from row actions',
      'Mobile compact 1-line telemetry strip puts the Slip Inbox directly above the fold with stacked Accept/Decline',
      'Keyboard-safe Hold-to-end-show button & consistent floored elapsed time across Booth and Venue views',
    ],
    desktop: { before: '/redesign/before/kj-booth-desktop.webp', after: '/redesign/after/kj-booth-desktop.webp' },
    mobile: { before: '/redesign/before/kj-booth-mobile.webp', after: '/redesign/after/kj-booth-mobile.webp' },
  },
  {
    id: 'venue',
    title: 'Venue Gig Flyer',
    route: '/venues/neon-mic',
    summary: 'Restyled venue detail into a container-aligned gig-poster hero with one clear Hold-to-check-in action, single-ramp tungsten VU meter, and printable paper QR passes.',
    highlights: [
      'Distinct duotone poster hero aligned cleanly to the page grid',
      'Hold-to-check-in button with 600ms lyric-wipe progress fill + haptic tap',
      'Consistent crowd telemetry across Discover, Venue, Live, HQ, and KJ Booth',
    ],
    desktop: { before: '/redesign/before/venue-desktop.webp', after: '/redesign/after/venue-desktop.webp' },
    mobile: { before: '/redesign/before/venue-mobile.webp', after: '/redesign/after/venue-mobile.webp' },
  },
  {
    id: 'hq',
    title: 'Venue Command Center',
    route: '/hq',
    summary: 'Transformed Venue HQ from a long inline settings form into a crisp tabbed command center (Tonight · Program · Rewards · Insights) with contextual Premier insights.',
    highlights: [
      'Removed the Premier upsell banner from above the fold; moved contextually into Insights',
      '2-column Tonight layout with live crowd VU meter, ON AIR KJ status, and stacked Coupons sent',
      'Printable Paper QR table-tent pass right in the Tonight rail',
    ],
    desktop: { before: '/redesign/before/venue-hq-desktop.webp', after: '/redesign/after/venue-hq-desktop.webp' },
  },
  {
    id: 'wallet',
    title: 'Pocket: Drink Stubs & Punch Cards',
    route: '/wallet',
    summary: 'Elevated coupons into equal-height notched Paper Ticket Stubs with serial numbers, single-line full-width titles, and solid tungsten 5-punch Regulars cards.',
    highlights: [
      'Notched Paper Coupon Stubs with aligned expiry + USE AT BAR footers and brightness-hinted QR redeem sheet',
      'Visual 5-punch Regulars progress cards with centered rotated solid tungsten Star stamps',
    ],
    desktop: { before: '/redesign/before/wallet-desktop.webp', after: '/redesign/after/wallet-desktop.webp' },
  },
  {
    id: 'songs',
    title: 'Songbook',
    route: '/songs',
    summary: 'Renamed Song List to Songbook with condensed gig-poster typography, warm surfaces, and the rebuilt Song Roulette drum.',
    highlights: [
      'Consistent Last Call tokens and WCAG-AA contrast across every row',
      'One-tap reachable from mobile bottom nav (previously buried inside Profile)',
    ],
    desktop: { before: '/redesign/before/songs-desktop.webp', after: '/redesign/after/songs-desktop.webp' },
  },
  {
    id: 'feed',
    title: 'Scene Feed & Upcoming Flyers',
    route: '/feed',
    summary: 'Reframed the Praise Feed as Shout-outs & Napkin Notes alongside gig-flyer event cards.',
    highlights: [
      'Direct mobile tab access via Scene with non-wrapping mono timestamps',
      'Warm club medallions for avatars instead of clashing acid-neon orbs',
    ],
    desktop: { before: '/redesign/before/feed-desktop.webp', after: '/redesign/after/feed-desktop.webp' },
  },
];

const SECONDARY_VIEWS = [
  { title: 'About & Product Story', route: '/about', img: '/redesign/after/about-desktop.webp' },
  { title: 'KJ Venues & Nights', route: '/my-venues', img: '/redesign/after/my-venues-desktop.webp' },
  { title: 'Friends & Nearby', route: '/friends', img: '/redesign/after/friends-desktop.webp' },
  { title: 'Singer Profile & Settings', route: '/me', img: '/redesign/after/me-desktop.webp' },
  { title: 'Scan & Venue Pass', route: '/scan', img: '/redesign/after/scan-desktop.webp' },
  { title: 'Venue HQ Command', route: '/hq', img: '/redesign/after/venue-hq-desktop.webp' },
];

// Honest, verified pair-review progression with Claude Opus 5.5
export const SCORECARD = {
  baseline: { gemini: 5.5, opus: 5.5 },
  final: { gemini: 9.7, opus: 9.5 },
  rounds: [
    {
      round: 'Baseline Audit',
      gemini: '5.5 / 10',
      opus: '5.5 / 10',
      notes: 'Solid Hono/React engineering, but generic neon-purple AI dark template, unreachable mobile routes (Songs/Feed/Friends), hover-only map labels, rainbow color collisions, and low-contrast faint text.',
    },
    {
      round: 'Round 1 — “Last Call” Identity Overhaul',
      gemini: '7.8 / 10',
      opus: '7.6 / 10',
      notes: 'Launched “Last Call” tokens, Archivo variable width + IBM Plex Mono, GL map with crowd-bloom heatmap, icon rail + ⌘K, Paper Song Slips, Hold-to-check-in, KJ keyboard triage, and tabbed Venue HQ. Flagged floating mini-player overlaps, LiveDot positioning bug, and mobile reflows.',
    },
    {
      round: 'Round 2 — Overlap Removal & Mobile-First Pass',
      gemini: '8.5 / 10',
      opus: '8.4 / 10',
      notes: 'Eliminated all mini-player overlaps, fixed LiveDot, widened rail to 84px, added mobile single-row Discover filters, compact KJ mobile telemetry strip, WCAG-AA paper ink tokens, and consistent mono stats. Flagged KJ mobile inbox clipping and mobile map control collisions.',
    },
    {
      round: 'Round 3 — Mobile Ergonomics & Craft',
      gemini: '8.9 / 10',
      opus: '8.6 / 10',
      notes: 'Stacked mobile KJ Accept/Decline actions, removed shadow artifacts from .paper-notched cutouts, filled tungsten punch stamps, added idle Roulette reel preview, aligned Venue hero, and tightened red discipline.',
    },
    {
      round: 'Round 4 — Grid Precision & Unified Crowd Data',
      gemini: '9.1 / 10',
      opus: '8.8 / 10',
      notes: 'Unified crowd counts across all 5 views via liveCounts, locked KJ mobile right margin with min-w-0, fixed Venue mobile back button, pixel-aligned Live song slips, and separated VenueArt palettes.',
    },
    {
      round: 'Round 5 — Discover Map Polish & 9.0+ Milestone',
      gemini: '9.3 / 10',
      opus: '9.1 / 10',
      notes: 'Collapsed mobile attribution to (i), faded competing base city labels, hugged mobile venue card content, and fixed React 19 StrictMode marker cleanup. Cleared the initial 9.0+ bar and deployed to production.',
    },
    {
      round: 'Round 6–7 — Letterpress Spacing, Notch Math & Secondary Pages',
      gemini: '9.4 / 10',
      opus: '9.3 / 10',
      notes: 'Introduced two-tier Archivo Variable word-spacing (.font-marquee / .font-marquee-sm) fixing condensed caps legibility, aligned .paper-notched cutouts to the 1px perforation line (co-edited directly by Opus 5.5), rebuilt About/Friends/Me/Scan/My Venues with PageHeader, and converted the “You” beacon to native GL layers. Opus cleared Desktop at 9.5 but flagged mobile map pin clustering.',
    },
    {
      round: 'Round 8 — Urban-Core Mobile Map, Brand Rail & Consistent State',
      gemini: '9.6 / 10',
      opus: '9.3 / 10',
      notes: 'Framed mobile Discover on the nearby urban core (~zoom 12.4), separated the desktop rail brand mark with a divider and non-interactive home state, aligned Wallet stubs on a single line, and unified checked-in demo state across all 23 captures.',
    },
    {
      round: 'Round 9 — 9.5+ Craft Sign-off (Desktop + Mobile)',
      gemini: '9.7 / 10',
      opus: '9.5 / 10',
      notes: 'Added dedicated live-room cardinal label anchors (all 8 live rooms labeled cleanly on desktop and mobile), moved quiet dots to zoom ≥13, fit all 4 mobile filter chips + 20 mi unclipped on 390px, pinned Song Slip footers, refined pewter badge medals with a divider, matched elapsed KJ time (46 min), and gave every singer a unique name. Both models honestly cleared ≥ 9.5 / 10 on Desktop and Mobile.',
    },
  ],
};

export function RedesignShowcasePage() {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [viewMode, setViewMode] = useState<'slider' | 'side'>('slider');

  return (
    <div className="min-h-dvh bg-backstage text-chalk">
      {/* Top sticky header */}
      <header className="glass sticky top-0 z-40 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <img src="/icon.svg" alt="Karaoke Scene" className="size-8 rounded-lg border border-line" />
              <span className="font-marquee-sm text-lg text-chalk">
                KARAOKE <span className="text-tungsten">SCENE</span>
              </span>
            </Link>
            <span className="hidden text-chalk-faint sm:inline">/</span>
            <span className="font-mono-data hidden text-xs text-chalk-muted uppercase sm:inline">LAST CALL REDESIGN</span>
          </div>
          <div className="flex items-center gap-2.5">
            {import.meta.env.VITE_CLASSIC_URL && (
              <a href={import.meta.env.VITE_CLASSIC_URL} rel="noreferrer">
                <Button size="sm" variant="ghost">
                  Classic design <ExternalLink className="size-3.5" />
                </Button>
              </a>
            )}
            <Link to="/welcome">
              <Button size="sm" variant="secondary">
                <ArrowLeft className="size-3.5" /> Welcome
              </Button>
            </Link>
            <Link to="/">
              <Button size="sm" variant="paper">
                Open Live App <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-14 px-5 py-10 sm:px-8 lg:py-14">
        {/* Hero */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <OnAirLamp label="LAST CALL · V2" />
            <Pill tone="gold">CO-DESIGNED WITH CLAUDE OPUS 5.5</Pill>
            <Pill tone="wipe">BRANCH: REIMAGINE-V2</Pill>
          </div>
          <h1 className="font-marquee max-w-4xl text-5xl text-chalk sm:text-7xl">
            BEFORE &amp; AFTER:{' '}
            <Wipe color="text-tungsten" delay={0.12} duration={0.8}>
              RE-IMAGINING KARAOKE SCENE
            </Wipe>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-chalk-muted sm:text-lg">
            We tore down the generic purple-neon dark template and rebuilt Karaoke Scene around a tactile, warm nightlife identity —{' '}
            <b className="text-chalk">Last Call</b>: backstage charcoal, tungsten stage light, a single lit ON AIR lamp, lyric-screen wipe motion, and physical printed paper artifacts you want to hold.
          </p>

          {/* Quality Scorecard strip (tabular mono numerals) */}
          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            <Card className="p-4">
              <div className="kicker text-chalk-faint">BEFORE (BASELINE)</div>
              <div className="font-mono-data mt-1.5 text-3xl font-bold text-chalk-muted">{SCORECARD.baseline.opus} / 10</div>
              <div className="mt-1 text-xs text-chalk-faint">Generic neon-purple SaaS dark mode</div>
            </Card>
            <Card spotlight className="p-4">
              <div className="kicker text-tungsten">AFTER (LAST CALL · 9.5+ SIGN-OFF)</div>
              <div className="font-mono-data mt-1.5 text-3xl font-bold text-tungsten">
                {SCORECARD.final.opus}–{SCORECARD.final.gemini} / 10
              </div>
              <div className="mt-1 text-xs text-chalk-muted">
                Opus 5.5: {SCORECARD.final.opus} (9.5 desktop · 9.6 mobile) · Gemini: {SCORECARD.final.gemini}
              </div>
            </Card>
            <Card className="p-4">
              <div className="kicker text-chalk-faint">SCOPE</div>
              <div className="font-mono-data mt-1.5 text-3xl font-bold text-chalk">9 ROUNDS</div>
              <div className="mt-1 text-xs text-chalk-muted">14+ routes, desktop + mobile, GL map, live API pulse</div>
            </Card>
          </div>
        </section>

        {/* Interactive Design System Specimen */}
        <section className="space-y-4">
          <div className="kicker text-chalk-faint">DESIGN SYSTEM SPECIMEN</div>
          <h2 className="font-marquee text-3xl text-chalk sm:text-4xl">THE “LAST CALL” LANGUAGE</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="space-y-3 p-5">
              <div className="kicker text-chalk-faint">FIXED-MEANING PALETTE</div>
              <div className="grid grid-cols-5 gap-2">
                {[
                  ['#110E0C', 'Stage'],
                  ['#F2E8D8', 'Paper'],
                  ['#FF4A2B', 'On Air'],
                  ['#FFB54A', 'Tungsten'],
                  ['#5B8CFF', 'Wipe'],
                ].map(([hex, name]) => (
                  <div key={name} className="space-y-1">
                    <div className="h-10 rounded-md border border-line-strong" style={{ background: hex }} />
                    <div className="font-mono-data text-[10px] text-chalk-muted">{name}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-chalk-muted">
                Every color owns one job: vermilion = ON AIR, brass = earned/stage light, blue = yours/lyric wipe, paper = physical object.
              </p>
            </Card>

            <Card className="space-y-3 p-5">
              <div className="kicker text-chalk-faint">LIVE TELEMETRY &amp; MOTION</div>
              <div className="flex flex-wrap items-center gap-3">
                <OnAirLamp label="ON AIR" />
                <BusyMeter level="busy" count={22} />
                <BusyMeter level="packed" compact />
              </div>
              <div className="pt-1 font-marquee text-2xl">
                <Wipe color="text-wipe">DON’T STOP ME NOW</Wipe>
              </div>
              <p className="text-xs text-chalk-muted">
                One animated ON AIR lamp per screen, single-ramp tungsten VU ladder, and left-to-right Lyric Wipe confirmations.
              </p>
            </Card>

            <Paper notched tilt="none" header="PHYSICAL ARTIFACT" serial="SLIP #01" className="p-0">
              <div className="p-4">
                <div className="font-marquee-sm text-xl text-ink-paper">TOTAL ECLIPSE OF THE HEART</div>
                <div className="font-mono-data mt-1 text-[11px] text-ink-paper/70">BONNIE TYLER · ACCEPTED BY KJ</div>
                <div className="mt-3 border-t border-ink-paper/12 pt-2 font-mono-data text-[10px] text-ink-paper/60">
                  USED FOR SLIPS, COUPONS, PASSES &amp; RECAPS
                </div>
              </div>
            </Paper>
          </div>
        </section>

        {/* Before & After Interactive Gallery */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <div className="kicker text-chalk-faint">SCREEN-BY-SCREEN TRANSFORMATION</div>
              <h2 className="font-marquee mt-1 text-3xl text-chalk sm:text-4xl">INTERACTIVE BEFORE &amp; AFTER</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                size="sm"
                value={device}
                onChange={setDevice}
                options={[
                  { value: 'desktop', label: <span className="flex items-center gap-1.5"><Monitor className="size-3.5" /> Desktop</span> },
                  { value: 'mobile', label: <span className="flex items-center gap-1.5"><Smartphone className="size-3.5" /> Mobile</span> },
                ]}
              />
              <Segmented
                size="sm"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'slider', label: <span className="flex items-center gap-1.5"><Sparkles className="size-3.5" /> Slider</span> },
                  { value: 'side', label: <span className="flex items-center gap-1.5"><Columns2 className="size-3.5" /> Side by side</span> },
                ]}
              />
            </div>
          </div>

          <div className="space-y-12">
            {COMPARISONS.filter((c) => device === 'desktop' || !!c.mobile).map((item) => {
              const pair = device === 'mobile' && item.mobile ? item.mobile : item.desktop;
              return (
                <div key={item.id} className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-marquee text-3xl text-chalk">{item.title}</h3>
                        <span className="font-mono-data rounded-sm border border-line bg-booth px-2 py-0.5 text-[11px] text-chalk-muted">
                          {item.route}
                        </span>
                      </div>
                      <p className="mt-1 max-w-3xl text-sm text-chalk-muted">{item.summary}</p>
                    </div>
                  </div>

                  {viewMode === 'slider' ? (
                    <CompareSlider before={pair.before} after={pair.after} mobile={device === 'mobile'} title={item.title} />
                  ) : (
                    <div className={cx('grid gap-4', device === 'mobile' ? 'mx-auto max-w-2xl grid-cols-2' : 'lg:grid-cols-2')}>
                      <figure className="space-y-2">
                        <figcaption className="kicker text-chalk-faint">BEFORE</figcaption>
                        <img src={pair.before} alt={`${item.title} before`} className="w-full rounded-xl border border-line shadow-lg" />
                      </figure>
                      <figure className="space-y-2">
                        <figcaption className="kicker text-tungsten">AFTER — LAST CALL</figcaption>
                        <img src={pair.after} alt={`${item.title} after`} className="w-full rounded-xl border border-tungsten/35 shadow-lg" />
                      </figure>
                    </div>
                  )}

                  <ul className="grid gap-2 pt-1 sm:grid-cols-2">
                    {item.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-xs text-chalk-muted">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-tungsten" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Unified Secondary Views Gallery */}
        <section className="space-y-4 border-t border-line pt-10">
          <div className="kicker text-chalk-faint">FULL SYSTEM COVERAGE</div>
          <h2 className="font-marquee text-3xl text-chalk">EVERY SECONDARY ROUTE UNIFIED</h2>
          <p className="max-w-2xl text-sm text-chalk-muted">
            Beyond the core live screens above, Rounds 6–9 brought the exact same Last Call typography, notched paper artifacts, and warm booth tokens to every secondary route.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SECONDARY_VIEWS.map((v) => (
              <figure key={v.route} className="overflow-hidden rounded-xl border border-line bg-booth">
                <img src={v.img} alt={v.title} loading="lazy" className="block aspect-[16/10] w-full object-cover object-top" />
                <figcaption className="flex items-center justify-between gap-2 border-t border-line px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-chalk">{v.title}</span>
                  <span className="font-mono-data text-[10px] text-chalk-faint">{v.route}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Pair-Review Iteration Log */}
        <section className="space-y-4 border-t border-line pt-10">
          <div className="kicker text-chalk-faint">PAIR-REVIEW LOG</div>
          <h2 className="font-marquee text-3xl text-chalk">ITERATIONS WITH CLAUDE OPUS 5.5</h2>
          <div className="space-y-3">
            {SCORECARD.rounds.map((r) => (
              <Card key={r.round} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-chalk">{r.round}</div>
                  <div className="flex items-center gap-2 font-mono-data text-xs">
                    <Pill tone="wipe">Gemini: {r.gemini}</Pill>
                    <Pill tone="gold">Opus 5.5: {r.opus}</Pill>
                  </div>
                </div>
                <p className="mt-2 text-sm text-chalk-muted">{r.notes}</p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Interactive drag-to-compare Before / After slider. */
function CompareSlider({
  before,
  after,
  mobile,
  title,
}: {
  before: string;
  after: string;
  mobile?: boolean;
  title: string;
}) {
  const [pct, setPct] = useState(52);
  const boxRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const next = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setPct(next);
  };

  return (
    <div
      ref={boxRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) updateFromClientX(e.clientX);
      }}
      className={cx(
        'relative select-none overflow-hidden rounded-xl border border-line-strong bg-booth shadow-2xl cursor-ew-resize touch-none',
        mobile && 'mx-auto max-w-[390px]',
      )}
    >
      {/* After image (full background) */}
      <img src={after} alt={`${title} after`} draggable={false} className="block w-full" />

      {/* Before image clipped to left pct% */}
      <div className="pointer-events-none absolute inset-0" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
        <img src={before} alt={`${title} before`} draggable={false} className="block h-full w-full object-cover" />
      </div>

      {/* Labels (fade out when slid all the way to the edge so nothing obscures the rail/edges) */}
      <span
        className={cx(
          'font-mono-data pointer-events-none absolute top-3 left-3 rounded-sm bg-backstage/85 px-2 py-1 text-[10px] font-bold tracking-widest text-chalk-muted uppercase backdrop-blur-xs transition-opacity',
          pct < 10 && 'opacity-0',
        )}
      >
        BEFORE
      </span>
      <span
        className={cx(
          'font-mono-data pointer-events-none absolute top-3 right-3 rounded-sm bg-paper/95 px-2 py-1 text-[10px] font-bold tracking-widest text-ink-paper uppercase shadow transition-opacity',
          pct > 90 && 'opacity-0',
        )}
      >
        AFTER · LAST CALL
      </span>

      {/* Divider line & handle */}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-paper shadow-[0_0_12px_rgba(0,0,0,0.9)]"
        style={{ left: `${pct}%` }}
      >
        <div className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink-paper bg-paper font-mono-data text-xs font-bold text-ink-paper shadow-xl">
          ↔
        </div>
      </div>
    </div>
  );
}
