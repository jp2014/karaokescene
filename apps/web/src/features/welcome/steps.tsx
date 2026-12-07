import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Disc3, Mail, MailCheck, Mic2, Store } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button, Paper } from '~/components/ui';

export type Role = 'singer' | 'kj' | 'venue';

export const ROLES: {
  role: Role;
  icon: typeof Mic2;
  passType: string;
  serial: string;
  label: string;
  blurb: string;
  tilt: 'left' | 'none' | 'right';
}[] = [
  {
    role: 'singer',
    icon: Mic2,
    passType: 'ADMIT ONE · FLOOR',
    serial: 'NO. 01-SGR',
    label: 'Singer',
    blurb: 'Find tonight’s live rooms, slip songs straight to the KJ, spin Roulette, and punch your Regulars cards.',
    tilt: 'left',
  },
  {
    role: 'kj',
    icon: Disc3,
    passType: 'BOOTH PASS · HOST',
    serial: 'NO. 02-KJB',
    label: 'KJ',
    blurb: 'Go ON AIR in one tap, triage song slips at arm’s length, manage your songbook, and pack your nights.',
    tilt: 'none',
  },
  {
    role: 'venue',
    icon: Store,
    passType: 'HOUSE PASS · OWNER',
    serial: 'NO. 03-VNU',
    label: 'Venue',
    blurb: 'Track live crowd flow, run drink specials & events, drop paper coupons to singers, and print QR table tents.',
    tilt: 'right',
  },
];

export function RolePicker({ onPick, children }: { onPick: (role: Role) => void; children?: ReactNode }) {
  return (
    <motion.div key="role" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="kicker text-chalk-muted">Pick your pass for tonight</h2>
        <span className="font-mono-data hidden text-[11px] text-chalk-faint sm:inline">TEAR A TICKET TO ENTER</span>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {ROLES.map((p, i) => (
          <motion.button
            key={p.role}
            type="button"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + i * 0.07 }}
            whileHover={{ y: -5 }}
            onClick={() => onPick(p.role)}
            className="group text-left cursor-pointer focus:outline-none"
          >
            <Paper notched tilt="none" header={p.passType} serial={p.serial} className="flex h-full flex-col">
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-marquee text-4xl text-ink-paper">{p.label}</div>
                  <div className="grid size-11 place-items-center rounded-lg border-2 border-ink-paper/15 bg-ink-paper text-paper transition group-hover:bg-onair group-hover:border-onair">
                    <p.icon className="size-5" />
                  </div>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-paper/75">{p.blurb}</p>
                <div className="mt-5 flex items-center justify-between border-t border-dashed border-ink-paper/25 pt-3.5 font-mono-data text-xs font-bold tracking-wider text-ink-paper uppercase">
                  <span>Enter as {p.label}</span>
                  <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </div>
              </div>
            </Paper>
          </motion.button>
        ))}
      </div>
      {children}
    </motion.div>
  );
}

export function StepCard({ children, onBack, title, icon }: { children: ReactNode; onBack: () => void; title: string; icon: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="max-w-md">
      <button onClick={onBack} className="mb-4 flex items-center gap-1 text-sm text-chalk-muted hover:text-chalk cursor-pointer">
        <ArrowLeft className="size-4" /> Back
      </button>
      <div className="rounded-xl border border-line-strong bg-booth p-6 shadow-booth">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-lg bg-onair text-chalk">{icon}</div>
          <h2 className="font-marquee text-3xl text-chalk">{title}</h2>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </motion.div>
  );
}

export function EmailStep({ role, busy, onBack, onNext, children }: { role?: Role; busy?: boolean; onBack: () => void; onNext: (email: string) => void; children?: ReactNode }) {
  const [email, setEmail] = useState('');
  const [legit, setLegit] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const label = ROLES.find((r) => r.role === role)?.label;
  return (
    <StepCard onBack={onBack} title={!label ? 'Sign in' : role === 'venue' ? 'Venue sign in' : `${label} sign in`} icon={<Mail className="size-5" />}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid && (role !== 'venue' || legit)) onNext(email.trim());
        }}
        className="space-y-4"
      >
        <label className="block space-y-1.5">
          <span className="kicker text-chalk-muted">{role === 'venue' ? 'Business email' : 'Email'}</span>
          <input type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder={role === 'venue' ? 'manager@yourbar.com' : 'you@example.com'} className="w-full" />
        </label>
        {role === 'venue' && (
          <label className="flex items-start gap-3 rounded-lg border border-tungsten/35 bg-tungsten/8 p-3.5 text-sm">
            <input type="checkbox" checked={legit} onChange={(e) => setLegit(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--color-tungsten)]" />
            <span>
              <b className="text-tungsten">I am the owner or an authorized operator of this business.</b>{' '}
              <span className="text-chalk-muted">Venue accounts can post specials, award coupons and rate KJs.</span>
            </span>
          </label>
        )}
        <Button variant="primary" className="w-full" type="submit" loading={busy} disabled={!valid || (role === 'venue' && !legit)}>
          Email me a code <ArrowRight className="size-4" />
        </Button>
        <p className="text-center text-xs text-chalk-faint">New here? The same code creates your account.</p>
      </form>
      {children}
    </StepCard>
  );
}

export function VerifyStep({
  email,
  busy,
  onBack,
  onDone,
  hint,
}: {
  email: string;
  busy?: boolean;
  onBack: () => void;
  onDone: (code: string) => void;
  hint?: (fill: (code: string) => void) => ReactNode;
}) {
  const [code, setCode] = useState('');
  const valid = /^\d{6}$/.test(code);
  return (
    <StepCard onBack={onBack} title="Check your email" icon={<MailCheck className="size-5" />}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onDone(code);
        }}
        className="space-y-4"
      >
        <p className="text-sm text-chalk-muted">
          Enter the 6-digit code sent to <b className="text-chalk">{email}</b>.
        </p>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="000000"
          className="font-mono-data w-full text-center text-2xl font-bold tracking-[0.4em]"
        />
        <Button variant="primary" className="w-full" type="submit" loading={busy} disabled={!valid}>
          Enter the scene <ArrowRight className="size-4" />
        </Button>
        {hint?.(setCode)}
      </form>
    </StepCard>
  );
}
