// Captures full-viewport desktop & mobile screenshots for the /redesign before/after showcase route.
// Usage: node scripts/redesign/capture-showcase.mjs <before|after>
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const phase = process.argv[2];
if (!['before', 'after'].includes(phase)) {
  console.error('Usage: node scripts/redesign/capture-showcase.mjs <before|after>');
  process.exit(1);
}

const base = process.env.BASE_URL ?? 'http://localhost:5173';
const outDir = resolve(`apps/web/public/redesign/${phase}`);
mkdirSync(outDir, { recursive: true });

const api = async (path, { token, method = 'GET', body } = {}) => {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${await res.text()}`);
  return res.json();
};

const signIn = async (userId) =>
  (await api('/demo/sign-in', { method: 'POST', body: { userId } })).token;

// Reset demo state to a consistent, lively Friday 10:15pm scene
await api('/demo/reset', { method: 'POST' });
const tokens = {
  singer: await signIn('usr_jess'),
  kj: await signIn('usr_velvetvox'),
  venue: await signIn('usr_neon-mic'),
};

// Check Jess into The Neon Mic and seed a realistic live night (1 accepted, 1 pending)
await api('/presence/check-in', {
  token: tokens.singer,
  method: 'POST',
  body: { venueId: 'ven_neon-mic', method: 'manual' },
});
const songs = await api('/songs/mine?kjId=usr_velvetvox', { token: tokens.singer });
const inBook = songs.filter((s) => s.inKjBook);
if (inBook.length >= 2) {
  const sub1 = await api('/live/submissions', {
    token: tokens.singer,
    method: 'POST',
    body: { songId: inBook[0].id, source: 'list' },
  });
  await api('/live/submissions', {
    token: tokens.singer,
    method: 'POST',
    body: { songId: inBook[1].id, source: 'roulette' },
  });
  await api(`/live/submissions/${sub1.id}/decision`, {
    token: tokens.kj,
    method: 'PUT',
    body: { accept: true },
  });
}

const browser = await chromium.launch({ channel: 'chrome' });
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});

const SHOTS = [
  { name: 'welcome-desktop', path: '/welcome', as: null, kind: 'desktop' },
  { name: 'welcome-mobile', path: '/welcome', as: null, kind: 'mobile' },
  { name: 'discover-desktop', path: '/', as: 'singer', kind: 'desktop' },
  { name: 'discover-mobile', path: '/', as: 'singer', kind: 'mobile' },
  { name: 'venue-desktop', path: '/venues/neon-mic', as: 'singer', kind: 'desktop' },
  { name: 'venue-mobile', path: '/venues/neon-mic', as: 'singer', kind: 'mobile' },
  { name: 'live-desktop', path: '/live', as: 'singer', kind: 'desktop' },
  { name: 'live-mobile', path: '/live', as: 'singer', kind: 'mobile' },
  { name: 'songs-desktop', path: '/songs', as: 'singer', kind: 'desktop' },
  { name: 'songs-mobile', path: '/songs', as: 'singer', kind: 'mobile' },
  { name: 'kj-booth-desktop', path: '/kj', as: 'kj', kind: 'desktop' },
  { name: 'kj-booth-mobile', path: '/kj', as: 'kj', kind: 'mobile' },
  { name: 'venue-hq-desktop', path: '/hq', as: 'venue', kind: 'desktop' },
  { name: 'venue-hq-mobile', path: '/hq', as: 'venue', kind: 'mobile' },
  { name: 'wallet-desktop', path: '/wallet', as: 'singer', kind: 'desktop' },
  { name: 'wallet-mobile', path: '/wallet', as: 'singer', kind: 'mobile' },
  { name: 'feed-desktop', path: '/feed', as: 'singer', kind: 'desktop' },
  { name: 'feed-mobile', path: '/feed', as: 'singer', kind: 'mobile' },
  { name: 'me-desktop', path: '/me', as: 'singer', kind: 'desktop' },
  { name: 'friends-desktop', path: '/friends', as: 'singer', kind: 'desktop' },
  { name: 'scan-desktop', path: '/scan', as: 'singer', kind: 'desktop' },
  { name: 'my-venues-desktop', path: '/my-venues', as: 'kj', kind: 'desktop' },
  { name: 'about-desktop', path: '/about', as: null, kind: 'desktop' },
];

const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
for (const s of SHOTS.filter((x) => !only || only.has(x.name))) {
  const ctx = s.kind === 'desktop' ? desktop : mobile;
  const page = await ctx.newPage();
  await page.addInitScript((token) => {
    if (token) {
      sessionStorage.setItem('ks.token', token);
      localStorage.setItem('ks.token', token);
    } else {
      sessionStorage.clear();
      localStorage.clear();
    }
  }, s.as ? tokens[s.as] : null);
  // Keep the seeded check-in intact across every capture so crowd counts (22 here · Packed)
  // and checked-in views (Stage, Songs KJ banner) stay 100% consistent across all shots.
  await page.route('**/api/presence/location', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        autoLeft: null,
        arrivedAt: null,
        checkedInAt: s.as === 'singer' ? { venueId: 'ven_neon-mic', name: 'The Neon Mic', slug: 'neon-mic' } : null,
      }),
    }),
  );
  await page.goto(`${base}${s.path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  // Hide transient toasts and local dev wrench button for clean product screenshots
  await page.addStyleTag({ content: '[data-sonner-toaster],[data-demo-controls]{display:none!important}' });
  const outPath = resolve(outDir, `${s.name}.png`);
  await page.screenshot({ path: outPath });
  console.log(`Captured ${phase}/${s.name}.png`);
  await page.close();
}

await browser.close();
console.log(`Done capturing ${SHOTS.length} ${phase} screenshots in ${outDir}`);
