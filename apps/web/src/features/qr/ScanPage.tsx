import { Link } from '@tanstack/react-router';
import { Camera, ImagePlus, ScanLine, Star, Ticket } from 'lucide-react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ROLE_LABEL } from '~/components/Avatar';
import { FilePicker } from '~/components/FilePicker';
import { QrCard } from '~/components/QrCard';
import { Button, Card, cx, PageHeader, Pill, Section, Segmented } from '~/components/ui';
import { GalleryTile, VenueArt } from '~/components/VenueArt';
import { api, unwrap } from '~/lib/api';
import { DemoScans } from '~/lib/demo';
import { useAction, useBooth, useMe, useRegulars } from '~/lib/queries';
import { parseQr, useQrScan } from './useQrScan';

declare global {
  // Chrome/Edge/Android ship BarcodeDetector; elsewhere the phone's own camera app opens the QR URL.
  // eslint-disable-next-line no-var
  var BarcodeDetector: { new (o: { formats: string[] }): { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> } } | undefined;
}

export function ScanPage() {
  const [tab, setTab] = useState<'scan' | 'mine'>('scan');
  const { data: me } = useMe();
  return (
    <div className="space-y-7">
      <PageHeader
        kicker="PASS & SCANNER"
        title="SCAN &"
        accent="SHARE"
        subtitle={me?.role === 'venue' ? 'Scan a singer’s coupon stub to redeem it, or print your check-in pass.' : 'Scan a venue pass to check in. Scan a singer’s pass to connect.'}
        action={
          <Segmented
            size="sm"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'scan', label: 'Scan' },
              { value: 'mine', label: 'My pass' },
            ]}
          />
        }
      />
      {tab === 'scan' ? (
        <Scanner />
      ) : (
        me && (
          <div className="mx-auto max-w-sm">
            {me.role === 'venue' && me.venue ? (
              <QrCard kind="v" keyValue={me.venue.slug} title={me.venue.name} subtitle="Scan to check in" hue={me.avatarHue} cta="Scan to check in" />
            ) : (
              <QrCard kind="u" keyValue={me.handle} title={me.displayName} subtitle={`${ROLE_LABEL[me.role]} on Karaoke Scene`} user={me} hue={me.avatarHue} />
            )}
          </div>
        )
      )}
      {me?.role === 'singer' && <Regulars />}
      {me?.role === 'kj' && <ShareNightPhotos />}
      {me?.role === 'venue' && <RedeemByCode />}
    </div>
  );
}

/** 5 or more nights checked in at a venue makes you a Regular there. */
function Regulars() {
  const { data } = useRegulars();
  if (!data) return null;
  return (
    <Section title="Become a Regular" icon={<Star className="size-5 text-gold" />}>
      <p className="-mt-1 text-sm text-muted">Check in 5 or more nights at a venue and you're a Regular there. Regulars stand out to KJs and venues, and often get coupons.</p>
      <div className="space-y-2">
        {data.slice(0, 6).map((r) => (
          <Link key={r.venue.id} to="/venues/$slug" params={{ slug: r.venue.slug }} className={cx('flex items-center gap-3 rounded-xl border p-3 transition hover:border-line-strong', r.isRegular ? 'border-tungsten/40 bg-booth-2' : 'border-line bg-booth')}>
            <VenueArt name={r.venue.name} hue={r.venue.hue} photoUrl={r.venue.photoUrl} className="size-11 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-chalk">{r.venue.name}</div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-booth-3">
                <div className="h-full rounded-full bg-tungsten" style={{ width: `${Math.min(r.visits / 5, 1) * 100}%` }} />
              </div>
            </div>
            {r.isRegular ? (
              <Pill tone="gold">
                <Star className="size-3 fill-current" /> Regular
              </Pill>
            ) : (
              <span className="font-mono-data text-xs text-chalk-muted">{r.visits}/5 nights</span>
            )}
          </Link>
        ))}
        {!data.length && <p className="text-sm text-muted">Check in somewhere to start counting.</p>}
      </div>
    </Section>
  );
}

/** KJs share photos from their night straight into the venue's gallery. */
function ShareNightPhotos() {
  const { data: booth } = useBooth();
  const venues = booth?.venues ?? [];
  const [venueId, setVenueId] = useState<string>();
  const [caption, setCaption] = useState('');
  const [posted, setPosted] = useState<{ id: string; mediaUrl: string; caption: string; hue: number }[]>([]);
  const target = venueId ?? booth?.venue?.id ?? venues[0]?.id;
  const venue = venues.find((v) => v.id === target);
  const post = useAction(
    (mediaUrl: string) => unwrap(api.venues[':venueId'].gallery.$post({ param: { venueId: target! }, json: { mediaUrl, caption: caption || `Tonight at ${venue?.name}` } })),
    {
      invalidate: [['venue']],
      success: `Posted to ${venue?.name}'s gallery 📸`,
      onSuccess: (r) => {
        setPosted((p) => [{ id: r.id, mediaUrl: r.mediaUrl!, caption: r.caption, hue: r.hue }, ...p]);
        setCaption('');
      },
    },
  );
  if (!venues.length) return null;
  return (
    <Section title="Share photos from tonight" icon={<ImagePlus className="size-5 text-pink" />}>
      <Card className="space-y-3 p-4">
        <p className="text-sm text-muted">Snap the crowd, the stage, the group sing-along. Photos go to the venue's gallery and the venue can feature the best ones.</p>
        {venues.length > 1 && (
          <select value={target} onChange={(e) => setVenueId(e.target.value)} className="w-full text-sm">
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        )}
        <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} placeholder="Caption (optional)" className="w-full text-sm" />
        <FilePicker variant="primary" className="w-full" capture="environment" onUploaded={(url) => post.mutate(url)}>
          <Camera className="size-4" /> Take or upload a photo
        </FilePicker>
        {posted.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {posted.map((g) => (
              <GalleryTile key={g.id} hue={g.hue} emoji="📸" caption={g.caption} kind="photo" mediaUrl={g.mediaUrl} />
            ))}
          </div>
        )}
      </Card>
    </Section>
  );
}

/** Venues redeem coupons by scanning the singer's QR, or typing the code as a fallback. */
function RedeemByCode() {
  const [code, setCode] = useState('');
  const redeem = useAction((c: string) => unwrap(api.wallet.redeem.$post({ json: { code: c } })), {
    invalidate: [['issued']],
    success: (r) => `Redeemed: ${r.title} for ${r.singer?.displayName ?? 'the singer'} ✅`,
    onSuccess: () => setCode(''),
  });
  return (
    <Section title="Redeem a coupon by code" icon={<Ticket className="size-5 text-gold" />}>
      <div className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. KS284384" className="min-w-0 flex-1 font-mono tracking-widest" />
        <Button variant="primary" disabled={code.length < 4} loading={redeem.isPending} onClick={() => redeem.mutate(code)}>
          Redeem
        </Button>
      </div>
      <p className="text-xs text-faint">Each coupon works once. Award coupons to singers from Venue HQ.</p>
    </Section>
  );
}

function Scanner() {
  const video = useRef<HTMLVideoElement>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const scan = useQrScan();
  const supported = typeof window !== 'undefined' && !!window.BarcodeDetector;

  useEffect(() => {
    if (!cameraOn) return;
    let stream: MediaStream | null = null;
    let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const detector = new window.BarcodeDetector!({ formats: ['qr_code'] });
        while (!stop) {
          const codes = await detector.detect(video.current).catch(() => []);
          const hit = codes.map((c) => parseQr(c.rawValue)).find(Boolean);
          if (hit) {
            stop = true;
            await scan(hit);
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch {
        toast.error('Camera unavailable. Point your phone camera at the code instead.');
        setCameraOn(false);
      }
    })();
    return () => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [cameraOn]);

  return (
    <div className="space-y-6">
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border border-line-strong bg-backstage" style={{ ['--scan-h' as string]: '100%' }}>
        {cameraOn ? (
          <video ref={video} className="absolute inset-0 size-full object-cover" muted playsInline />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgb(255_181_74/0.14),transparent_60%)]" />
        )}
        <div className="absolute inset-10 rounded-xl border border-chalk/15">
          {['top-0 left-0 border-t-4 border-l-4 rounded-tl-xl', 'top-0 right-0 border-t-4 border-r-4 rounded-tr-xl', 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-xl', 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-xl'].map((c) => (
            <span key={c} className={`absolute size-9 border-tungsten ${c}`} />
          ))}
          <div className="absolute inset-x-3 top-0 h-[2.5px] animate-scan rounded-full bg-gradient-to-r from-transparent via-tungsten to-transparent shadow-[0_0_16px_2px_rgb(255_181_74/0.45)]" />
        </div>
        {!cameraOn && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <ScanLine className="mx-auto size-10 text-white/40" />
              {supported ? (
                <Button variant="primary" className="mt-4" onClick={() => setCameraOn(true)}>
                  <Camera className="size-4" /> Use camera
                </Button>
              ) : (
                <p className="mt-3 max-w-[220px] text-xs text-muted">Live scanning works in Chrome & Android. Or point your phone's camera at any Karaoke Scene QR card.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {DemoScans && (
        <Suspense>
          <DemoScans />
        </Suspense>
      )}
    </div>
  );
}
