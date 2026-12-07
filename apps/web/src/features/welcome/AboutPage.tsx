import { DEMO } from '~/lib/demo';
import { Link } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { Award, Check, Disc3, Map, Megaphone, Mic2, QrCode, Star, Store } from 'lucide-react';
import { Button, Card, OnAirLamp, Paper, Pill, Wipe } from '~/components/ui';

const LOOP = [
  { icon: Map, title: 'Discover', body: 'Singers see every karaoke room within 20 miles, with live ON AIR status and crowd VU levels.' },
  { icon: QrCode, title: 'Check in', body: 'Walk in for Auto Check-in, or scan the printed paper pass by the stage.' },
  { icon: Mic2, title: 'Sing', body: 'Drop a paper song slip from your songbook or spin Song Roulette. See the moment the KJ accepts it.' },
  { icon: Award, title: 'Get recognized', body: 'Positive-only badges and napkin shout-outs. Reputation follows you from bar to bar.' },
];

const AUDIENCES = [
  {
    icon: Disc3,
    passType: 'BOOTH PASS · HOST',
    serial: 'NO. 01-KJB',
    who: 'For KJs',
    points: [
      'Upload your songbook so singers know what you have',
      'Triage song slips at arm’s length; keep your own rotation software',
      'List the venues you host at, even before the owner joins',
      'Promote tonight to singers near you',
      'KJ Pro: Auto Promote reminders, Auto Leave, and Message Blast',
    ],
  },
  {
    icon: Store,
    passType: 'HOUSE PASS · OWNER',
    serial: 'NO. 02-VNU',
    who: 'For Venues',
    points: [
      'Post events, drink specials, hours, happy hours, and your menu',
      'Reward singers with one-time paper bar coupons',
      'Rate your KJs and manage who hosts your room',
      'Print ready-to-scan table tent QR passes',
      'Premier: priority pin, RSVP headcounts, Peak Hours, special reminders',
    ],
  },
  {
    icon: Mic2,
    passType: 'ADMIT ONE · FLOOR',
    serial: 'NO. 03-SGR',
    who: 'For Singers',
    points: [
      'Find tonight’s best live room in one glance',
      'Keep your Signature songs ready for any KJ in town',
      'Invite friends out, or switch on Ghost Mode anytime',
      'Punch your 5-night Regulars cards and collect drink stubs',
      'Rate rooms and KJs, and send shout-outs across the floor',
    ],
  },
];

const PRICING = [
  { name: 'Singer Plus', price: '$2.99', per: '/mo', body: 'Smart song recommendations and venue coupons.', icon: Star },
  { name: 'KJ Pro', price: '$9', per: '/mo', body: 'Auto Promote reminders, Auto Leave alerts, and Message Blast to your singers.', icon: Megaphone, featured: true },
  { name: 'Venue Premier', price: '$49', per: '/mo', body: 'Premier map pin, RSVP headcounts, Peak Hours curve, and special share reminders.', icon: Store },
];

export function AboutPage() {
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-backstage text-chalk">
      {/* Single warm tungsten stage beam */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px]"
        style={{ background: 'radial-gradient(60% 70% at 50% -10%, rgb(255 181 74 / 0.14), transparent 72%)' }}
      />

      <div className="relative mx-auto max-w-6xl px-5 py-7 sm:px-8 lg:py-11">
        <header className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <Link to="/welcome" className="flex items-center gap-2.5 whitespace-nowrap">
            <img src="/icon.svg" alt="Karaoke Scene" className="size-9 rounded-lg border border-line" />
            <span className="font-marquee-sm text-xl text-chalk">
              KARAOKE <span className="text-tungsten">SCENE</span>
            </span>
          </Link>
          <Link to="/welcome">
            <Button variant="paper" size="sm">{DEMO ? 'Try the demo' : 'Get started'}</Button>
          </Link>
        </header>

        {/* Hero */}
        <section className="mx-auto mt-14 max-w-3xl text-center lg:mt-20">
          <div className="flex justify-center">
            <OnAirLamp label="BUILT FOR NIGHTLIFE" />
          </div>
          <h1 className="font-marquee mt-5 text-5xl text-chalk sm:text-7xl">
            THE NETWORK THAT FILLS{' '}
            <Wipe color="text-tungsten" delay={0.12} duration={0.8}>
              KARAOKE NIGHTS.
            </Wipe>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-chalk-muted sm:text-lg">
            Karaoke Scene connects singers, KJs, and venues in one local ecosystem. More singers find your room, great hosts get recognized, and every night runs smoother.
          </p>
        </section>

        {/* How the loop works */}
        <section className="mt-20">
          <div className="kicker text-center text-chalk-faint">HOW THE NIGHT FLOWS</div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LOOP.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
              >
                <Card className="relative h-full p-5">
                  <div className="font-mono-data absolute top-4 right-4 text-xs font-bold text-chalk-faint">0{i + 1}</div>
                  <div className="grid size-10 place-items-center rounded-lg border border-line bg-booth-2 text-tungsten">
                    <s.icon className="size-5" />
                  </div>
                  <div className="font-marquee-sm mt-4 text-xl text-chalk">{s.title}</div>
                  <p className="mt-2 text-sm leading-relaxed text-chalk-muted">{s.body}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Three Audience Paper Tickets */}
        <section className="mt-20">
          <div className="kicker mb-6 text-center text-chalk-faint">THREE PASSES · ONE SCENE</div>
          <div className="grid gap-5 lg:grid-cols-3">
            {AUDIENCES.map((a) => (
              <Paper key={a.who} notched header={a.passType} serial={a.serial} className="flex flex-col">
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-marquee text-3xl text-ink-paper">{a.who}</h3>
                    <div className="grid size-10 place-items-center rounded-lg bg-ink-paper text-paper">
                      <a.icon className="size-5" />
                    </div>
                  </div>
                  <ul className="mt-5 space-y-2.5 border-t border-ink-paper/12 pt-4">
                    {a.points.map((p) => (
                      <li key={p} className="flex gap-2.5 text-sm leading-snug text-ink-paper/85">
                        <Check className="mt-0.5 size-4 shrink-0 text-wipe-ink" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Paper>
            ))}
          </div>
        </section>

        {/* Simple plans */}
        <section className="mt-20">
          <div className="text-center">
            <div className="kicker text-chalk-faint">SIMPLE PLANS</div>
            <h2 className="font-marquee mt-1.5 text-4xl text-chalk sm:text-5xl">FREE TO START. UPGRADE WHEN READY.</h2>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {PRICING.map((p) => (
              <Card key={p.name} spotlight={p.featured} className="flex flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-chalk">
                    <p.icon className="size-4 text-tungsten" /> {p.name}
                  </div>
                  {p.featured && <Pill tone="gold">Popular</Pill>}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-mono-data text-4xl font-bold text-chalk">{p.price}</span>
                  <span className="font-mono-data text-xs text-chalk-muted">{p.per}</span>
                </div>
                <p className="mt-3 flex-1 text-sm text-chalk-muted">{p.body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="my-20">
          <Card spotlight className="p-8 text-center sm:p-12">
            <div className="kicker text-tungsten">LAST CALL</div>
            <h2 className="font-marquee mt-2 text-4xl text-chalk sm:text-5xl">READY TO STEP UP TO THE MIC?</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-chalk-muted">
              Free for singers, KJs, and venues to join. See who’s singing tonight in under a minute.
            </p>
            <div className="mt-6 flex justify-center">
              <Link to="/welcome">
                <Button variant="paper" size="lg">{DEMO ? 'Launch the Omaha demo' : 'Enter Karaoke Scene'}</Button>
              </Link>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
