import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Download, Link2 } from 'lucide-react';
import { useRef } from 'react';
import { toast } from 'sonner';
import { Avatar, type CardUser } from './Avatar';
import { Paper } from './ui';

export const qrUrl = (kind: 'u' | 'v' | 'c', key: string) => `${window.location.origin}/q/${kind}/${key}`;

/**
 * Tactile printed Paper QR pass: works on screen and exports as a print-ready table-tent PNG.
 */
export function QrCard({
  kind,
  keyValue,
  title,
  subtitle,
  user,
  cta,
}: {
  kind: 'u' | 'v';
  keyValue: string;
  title: string;
  subtitle: string;
  user?: CardUser;
  hue?: number;
  cta?: string;
}) {
  const url = qrUrl(kind, keyValue);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const serial = `KS-${kind.toUpperCase()}-${keyValue.slice(0, 6).toUpperCase()}`;

  function download() {
    const qr = canvasRef.current;
    if (!qr) return;
    const W = 720;
    const H = 1080;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d')!;
    // Warm cream paper print stock
    g.fillStyle = '#F2E8D8';
    g.fillRect(0, 0, W, H);
    // Double ink border
    g.strokeStyle = '#1B1512';
    g.lineWidth = 6;
    g.strokeRect(32, 32, W - 64, H - 64);
    g.lineWidth = 1.5;
    g.strokeRect(46, 46, W - 92, H - 92);
    // ON AIR header band
    g.fillStyle = '#FF4A2B';
    g.fillRect(68, 72, 170, 36);
    g.fillStyle = '#F5EFE6';
    g.font = '700 18px ui-monospace, monospace';
    g.textAlign = 'left';
    g.fillText('● ON AIR PASS', 84, 96);
    g.fillStyle = '#1B1512';
    g.textAlign = 'right';
    g.fillText(serial, W - 68, 96);
    // Venue / singer title
    g.textAlign = 'center';
    g.fillStyle = '#1B1512';
    g.font = '900 54px system-ui, sans-serif';
    g.fillText(title.toUpperCase(), W / 2, 195, W - 120);
    g.fillStyle = '#5A4D43';
    g.font = '500 26px system-ui, sans-serif';
    g.fillText(subtitle, W / 2, 240, W - 120);
    // QR frame
    g.fillStyle = '#FFFFFF';
    g.fillRect(130, 290, 460, 460);
    g.strokeStyle = '#1B1512';
    g.lineWidth = 3;
    g.strokeRect(130, 290, 460, 460);
    g.drawImage(qr, 155, 315, 410, 410);
    // Dashed tear line
    g.setLineDash([10, 8]);
    g.strokeStyle = 'rgba(27,21,18,0.35)';
    g.beginPath();
    g.moveTo(68, 820);
    g.lineTo(W - 68, 820);
    g.stroke();
    g.setLineDash([]);
    // CTA footer
    g.fillStyle = '#1B1512';
    g.font = '800 34px system-ui, sans-serif';
    g.fillText((cta ?? 'SCAN TO CHECK IN').toUpperCase(), W / 2, 900);
    g.fillStyle = '#5A4D43';
    g.font = '600 22px ui-monospace, monospace';
    g.fillText('KARAOKE SCENE · LAST CALL', W / 2, 960);

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `karaoke-scene-${keyValue}.png`;
    a.click();
  }

  return (
    <Paper notched header={kind === 'v' ? 'VENUE CHECK-IN PASS' : 'SINGER PASS'} serial={serial} className="overflow-hidden">
      <div className="p-5">
        <div className="flex items-center gap-3">
          {user && <Avatar user={user} size="md" />}
          <div className="min-w-0">
            <div className="font-marquee truncate text-2xl text-ink-paper">{title}</div>
            <div className="truncate text-xs text-ink-paper/70">{subtitle}</div>
          </div>
        </div>
        <div className="mx-auto my-5 w-fit rounded-lg border-2 border-ink-paper bg-white p-3">
          <QRCodeSVG value={url} size={172} level="M" fgColor="#1B1512" marginSize={0} />
        </div>
        <QRCodeCanvas ref={canvasRef} value={url} size={410} level="M" marginSize={1} className="hidden" />
        <div className="border-t border-dashed border-ink-paper/25 pt-4 text-center">
          <p className="font-mono-data text-xs font-bold tracking-widest text-ink-paper uppercase">{cta ?? 'Scan to connect'}</p>
          <div className="mt-3 flex justify-center gap-2">
            <button
              type="button"
              onClick={download}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink-paper px-3 text-xs font-semibold text-paper transition hover:opacity-90 cursor-pointer"
            >
              <Download className="size-3.5" /> Printable PNG
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(url);
                toast.success('Pass link copied');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ink-paper/25 px-3 text-xs font-semibold text-ink-paper transition hover:bg-ink-paper/10 cursor-pointer"
            >
              <Link2 className="size-3.5" /> Copy link
            </button>
          </div>
        </div>
      </div>
    </Paper>
  );
}
