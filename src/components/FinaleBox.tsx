import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Ticket,
  Volume2,
  X,
  ZoomIn,
} from 'lucide-react';
import {FINALE_LETTER, IMAGE_CONFIG} from '../data/content';
import {audioEngine} from '../utils/audioEngine';
import {
  decryptCertificateBytes,
  type DecryptedCertificate,
} from '../utils/certificateVault';
import {
  findCertificateAsset,
  findSafeCertificatePreview,
} from '../utils/mediaRegistry';
import {PdfPreview} from './PdfPreview';
import {SmartImage} from './SmartImage';

interface FinaleBoxProps {
  curtainOpened: boolean;
  bravoCount: number;
  onOpenCurtain: () => void;
  onBravo: () => void;
  onBack: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  rot: number;
  vRot: number;
  flutterPhase: number;
  flutterSpeed: number;
  alpha: number;
  fadeRate: number;
  kind: 'spark' | 'petal' | 'confetti';
  color: string;
}

export function FinaleBox({
  curtainOpened,
  bravoCount,
  onOpenCurtain,
  onBravo,
  onBack,
}: FinaleBoxProps) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [decryptedCert, setDecryptedCert] = useState<DecryptedCertificate | null>(null);
  const [decryptedImageUrl, setDecryptedImageUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const openedInitiallyRef = useRef(curtainOpened);

  const certificateAsset = findCertificateAsset();
  const safePreviewUrl = findSafeCertificatePreview();

  useEffect(() => {
    if (!decryptedCert || decryptedCert.kind !== 'image') {
      setDecryptedImageUrl(null);
      return;
    }
    const blob = new Blob(
      [
        decryptedCert.bytes.buffer.slice(
          decryptedCert.bytes.byteOffset,
          decryptedCert.bytes.byteOffset + decryptedCert.bytes.byteLength
        ) as ArrayBuffer,
      ],
      {type: decryptedCert.mimeType}
    );
    const url = URL.createObjectURL(blob);
    setDecryptedImageUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [decryptedCert]);

  const handleUnlockVault = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!certificateAsset || certificateAsset.kind !== 'encrypted') return;
      if (!passphrase.trim()) {
        setUnlockError('Введи, пожалуйста, секретный код');
        return;
      }
      setUnlockError(null);
      setUnlockBusy(true);
      try {
        const res = await fetch(certificateAsset.url);
        if (!res.ok) {
          throw new Error('Не удалось загрузить файл сейфа');
        }
        const buf = await res.arrayBuffer();
        const unlocked = await decryptCertificateBytes(
          new Uint8Array(buf),
          passphrase
        );
        setDecryptedCert(unlocked);
        audioEngine.playVictoryChord();
      } catch (err) {
        setUnlockError(
          err instanceof Error
            ? err.message
            : 'Код не подошёл — попробуй ещё раз'
        );
      } finally {
        setUnlockBusy(false);
      }
    },
    [certificateAsset, passphrase]
  );

  const triggerBlobDownload = useCallback((blob: Blob, filename: string) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  }, []);

  const createCommemorativeTicketBlob = useCallback(async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const bg = ctx.createLinearGradient(0, 0, 1200, 720);
    bg.addColorStop(0, '#2C1520');
    bg.addColorStop(0.55, '#141B2D');
    bg.addColorStop(1, '#0B101B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 720);

    // Gilded double border
    ctx.strokeStyle = '#C9A86A';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, 1132, 652);
    ctx.strokeStyle = 'rgba(201, 168, 106, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 1104, 624);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#C9A86A';
    ctx.font = '600 24px Manrope, sans-serif';
    ctx.fillText('ИМПЕРАТОРСКАЯ ЛОЖА · САНКТ-ПЕТЕРБУРГ', 600, 122);

    ctx.fillStyle = '#F3EDE2';
    ctx.font = '600 72px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Мариинский театр', 600, 224);

    ctx.strokeStyle = 'rgba(201, 168, 106, 0.45)';
    ctx.beginPath();
    ctx.moveTo(220, 268);
    ctx.lineTo(980, 268);
    ctx.stroke();

    ctx.fillStyle = '#E1C182';
    ctx.font = 'italic 600 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Подарочный сертификат · С открытой датой', 600, 336);

    ctx.strokeStyle = 'rgba(201, 168, 106, 0.45)';
    ctx.beginPath();
    ctx.moveTo(220, 378);
    ctx.lineTo(980, 378);
    ctx.stroke();

    ctx.fillStyle = 'rgba(243, 237, 226, 0.9)';
    ctx.font = '400 28px Manrope, sans-serif';
    ctx.fillText('Выбирай любой вечер, любую оперу или балет —', 600, 446);
    ctx.fillText('места в твоём любимом зале ждут своего звонка.', 600, 488);

    ctx.fillStyle = '#C9A86A';
    ctx.font = 'italic 600 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(FINALE_LETTER.ticketFromLine, 600, 580);

    ctx.fillStyle = 'rgba(243, 237, 226, 0.72)';
    ctx.font = '500 22px Manrope, sans-serif';
    ctx.fillText('Любимой мамочке · 9 декабря · Опус 62', 600, 634);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }, []);

  const handleDownloadCertificate = useCallback(async () => {
    setDownloadStatus('saving');
    try {
      if (decryptedCert) {
        const ext =
          decryptedCert.filename.split('.').pop() ||
          (decryptedCert.kind === 'pdf' ? 'pdf' : 'jpg');
        const blob = new Blob(
          [
            decryptedCert.bytes.buffer.slice(
              decryptedCert.bytes.byteOffset,
              decryptedCert.bytes.byteOffset + decryptedCert.bytes.byteLength
            ) as ArrayBuffer,
          ],
          {type: decryptedCert.mimeType}
        );
        triggerBlobDownload(blob, `Mariinsky_Sertifikat_Opus62.${ext}`);
      } else if (certificateAsset && certificateAsset.kind !== 'encrypted') {
        const ext = certificateAsset.filename.split('.').pop() || 'jpg';
        const friendlyName = `Mariinsky_Sertifikat_Opus62.${ext}`;
        const res = await fetch(certificateAsset.url);
        if (res.ok) {
          const blob = await res.blob();
          triggerBlobDownload(blob, friendlyName);
        } else {
          const link = document.createElement('a');
          link.href = certificateAsset.url;
          link.download = friendlyName;
          document.body.appendChild(link);
          link.click();
          link.remove();
        }
      } else {
        const blob = await createCommemorativeTicketBlob();
        if (blob) {
          triggerBlobDownload(blob, 'Mariinsky_Bilet_Opus62.png');
        }
      }
      setDownloadStatus('saved');
      window.setTimeout(() => setDownloadStatus('idle'), 2600);
    } catch {
      setDownloadStatus('idle');
    }
  }, [
    certificateAsset,
    decryptedCert,
    createCommemorativeTicketBlob,
    triggerBlobDownload,
  ]);

  const letterSegments = useMemo(
    () => [
      FINALE_LETTER.greeting,
      ...FINALE_LETTER.paragraphs,
      FINALE_LETTER.signature,
    ],
    []
  );
  const totalLetterChars = useMemo(
    () => letterSegments.reduce((sum, s) => sum + s.length, 0),
    [letterSegments]
  );

  const [typedChars, setTypedChars] = useState<number>(() =>
    openedInitiallyRef.current ? totalLetterChars : 0
  );

  useEffect(() => {
    if (!curtainOpened) {
      setTypedChars(0);
      return;
    }
    if (typedChars >= totalLetterChars) return;

    const startDelay = typedChars === 0 ? 950 : 26;
    const timer = window.setTimeout(() => {
      setTypedChars((c) => Math.min(totalLetterChars, c + 1));
    }, startDelay);

    return () => window.clearTimeout(timer);
  }, [curtainOpened, typedChars, totalLetterChars]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const spawnAllSidesBurst = useCallback((density: 'grand' | 'encore') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const colorsConfetti = [
      '#C9A86A',
      '#F3EDE2',
      '#E8C67A',
      '#9B2B46',
      '#2B6994',
      '#FCE7B2',
    ];
    const colorsPetal = ['#8C243D', '#B63E59', '#D87A8E', '#F3EDE2'];
    const colorsSpark = ['#C9A86A', '#E7CD96', '#FFF4D6'];

    const sideCount = density === 'grand' ? 32 : 20;
    const topCount = density === 'grand' ? 48 : 26;
    const bottomCount = density === 'grand' ? 36 : 24;

    const pickKind = (idx: number): Particle['kind'] =>
      idx % 3 === 0 ? 'petal' : idx % 3 === 1 ? 'confetti' : 'spark';

    // Left edge cannons shooting right & up
    for (let i = 0; i < sideCount; i++) {
      const kind = pickKind(i);
      particlesRef.current.push({
        x: -4,
        y: rect.height * (0.12 + Math.random() * 0.68),
        vx: 3.4 + Math.random() * 5.2,
        vy: -(2.6 + Math.random() * 4.4),
        gravity: kind === 'confetti' ? 0.065 : 0.085,
        drag: 0.986,
        size: kind === 'spark' ? 2.2 + Math.random() * 2.5 : 5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 0.14 + Math.random() * 0.12,
        alpha: 1,
        fadeRate: 0.0055,
        kind,
        color:
          kind === 'confetti'
            ? colorsConfetti[i % colorsConfetti.length]
            : kind === 'petal'
              ? colorsPetal[i % colorsPetal.length]
              : colorsSpark[i % colorsSpark.length],
      });
    }

    // Right edge cannons shooting left & up
    for (let i = 0; i < sideCount; i++) {
      const kind = pickKind(i + 1);
      particlesRef.current.push({
        x: rect.width + 4,
        y: rect.height * (0.12 + Math.random() * 0.68),
        vx: -(3.4 + Math.random() * 5.2),
        vy: -(2.6 + Math.random() * 4.4),
        gravity: kind === 'confetti' ? 0.065 : 0.085,
        drag: 0.986,
        size: kind === 'spark' ? 2.2 + Math.random() * 2.5 : 5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 0.14 + Math.random() * 0.12,
        alpha: 1,
        fadeRate: 0.0055,
        kind,
        color:
          kind === 'confetti'
            ? colorsConfetti[i % colorsConfetti.length]
            : kind === 'petal'
              ? colorsPetal[i % colorsPetal.length]
              : colorsSpark[i % colorsSpark.length],
      });
    }

    // Top shower fluttering down across full width
    for (let i = 0; i < topCount; i++) {
      const kind = i % 4 === 0 ? 'petal' : 'confetti';
      particlesRef.current.push({
        x: rect.width * (0.04 + Math.random() * 0.92),
        y: -12 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.4 + Math.random() * 2.4,
        gravity: 0.035,
        drag: 0.992,
        size: 5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 0.12 + Math.random() * 0.14,
        alpha: 1,
        fadeRate: 0.0045,
        kind,
        color:
          kind === 'confetti'
            ? colorsConfetti[i % colorsConfetti.length]
            : colorsPetal[i % colorsPetal.length],
      });
    }

    // Bottom fountains launching upward
    for (let i = 0; i < bottomCount; i++) {
      const kind = pickKind(i + 2);
      particlesRef.current.push({
        x: rect.width * (0.1 + Math.random() * 0.8),
        y: rect.height - 14,
        vx: (Math.random() - 0.5) * 4.2,
        vy: -(5.2 + Math.random() * 5.4),
        gravity: kind === 'confetti' ? 0.075 : 0.095,
        drag: 0.99,
        size: kind === 'spark' ? 2.2 + Math.random() * 2.5 : 5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.15,
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 0.13 + Math.random() * 0.12,
        alpha: 1,
        fadeRate: 0.0055,
        kind,
        color:
          kind === 'confetti'
            ? colorsConfetti[i % colorsConfetti.length]
            : kind === 'petal'
              ? colorsPetal[i % colorsPetal.length]
              : colorsSpark[i % colorsSpark.length],
      });
    }

    if (rafRef.current !== null) return;

    const animate = () => {
      const c = canvasRef.current;
      if (!c) {
        rafRef.current = null;
        return;
      }
      const ctx = c.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      ctx.clearRect(0, 0, c.width, c.height);
      const alive: Particle[] = [];

      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.rot += p.vRot;
        p.flutterPhase += p.flutterSpeed;
        p.alpha -= p.fadeRate;

        if (p.alpha <= 0.02 || p.y > c.height + 40) continue;
        alive.push(p);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.kind === 'confetti') {
          const w = p.size * 1.35;
          const h = Math.max(1.5, Math.abs(Math.cos(p.flutterPhase)) * p.size * 0.72);
          ctx.fillRect(-w / 2, -h / 2, w, h);
        } else if (p.kind === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      particlesRef.current = alive;
      if (alive.length > 0) {
        rafRef.current = window.requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, c.width, c.height);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(animate);
  }, []);

  const handleOpenCurtainCelebration = () => {
    onOpenCurtain();
    audioEngine.playApplause();
    spawnAllSidesBurst('grand');
    window.setTimeout(() => {
      spawnAllSidesBurst('encore');
    }, 650);
  };

  const launchBravoEffect = () => {
    onBravo();
    spawnAllSidesBurst('encore');
  };

  const [curtainDismissed, setCurtainDismissed] = useState(curtainOpened);

  useEffect(() => {
    if (!curtainOpened) {
      setCurtainDismissed(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setCurtainDismissed(true);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [curtainOpened]);

  // Compute partially typed text segments cleanly
  let remaining = typedChars;
  let activeSegmentIdx = -1;
  const displayedSegments = letterSegments.map((seg, idx) => {
    if (remaining <= 0) return '';
    if (remaining >= seg.length) {
      remaining -= seg.length;
      return seg;
    }
    activeSegmentIdx = idx;
    const slice = seg.slice(0, remaining);
    remaining = 0;
    return slice;
  });

  const isTyping = curtainOpened && typedChars < totalLetterChars;
  const greetingText = displayedSegments[0];
  const paragraphTexts = displayedSegments.slice(1, -1);
  const signatureText = displayedSegments[displayedSegments.length - 1];

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* Particles Canvas Overlay for Confetti, Sparks & Rose Petals */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      />

      {/* Top Bar */}
      <div className="relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[#C9A86A]/20 px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 pr-2 text-sm text-[#C9A86A] transition hover:text-[#F3EDE2]"
        >
          <ArrowLeft className="h-4 w-4" />
          В фойе
        </button>
        <div className="text-right">
          <p className="text-[11px] tracking-[0.16em] text-[#C9A86A] uppercase">
            Императорская ложа
          </p>
          <p className="text-xs text-[#F3EDE2]/70">Бенефис 9 декабря</p>
        </div>
      </div>

      {/* Main Content Behind Curtain */}
      <div className="relative flex-1 overflow-hidden">
        <div className="custom-scroll h-full overflow-y-auto px-4 pt-4 pb-8">
          {/* Mariinsky Header Photo */}
          <SmartImage
            localSrc={IMAGE_CONFIG.finaleStage.local}
            fallbackSrc={IMAGE_CONFIG.finaleStage.fallback}
            alt="Рояль с белыми розами при свете хрустальных люстр"
            caption="Императорская ложа"
            motif="music"
            className="aspect-[16/9] w-full rounded-2xl border border-[#C9A86A]/35"
          />

          {/* Heartfelt Letter (Live Typewriter) */}
          <article className="mt-4 rounded-2xl border border-[#C9A86A]/30 bg-[#101727]/95 p-5 shadow-lg">
            <p className="font-serif-display min-h-[2rem] text-2xl font-semibold text-[#C9A86A] italic">
              {greetingText}
              {activeSegmentIdx === 0 && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-5 w-[2px] animate-pulse bg-[#C9A86A] align-middle"
                />
              )}
            </p>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#F3EDE2]/92">
              {paragraphTexts.map((text, idx) =>
                text ? (
                  <p key={idx}>
                    {text}
                    {activeSegmentIdx === idx + 1 && (
                      <span
                        aria-hidden="true"
                        className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#C9A86A] align-middle"
                      />
                    )}
                  </p>
                ) : null
              )}
            </div>
            {(signatureText || typedChars >= totalLetterChars) && (
              <p className="font-serif-display mt-4 border-t border-[#C9A86A]/20 pt-3 text-lg text-[#C9A86A] italic">
                {signatureText}
                {activeSegmentIdx === letterSegments.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#C9A86A] align-middle"
                  />
                )}
              </p>
            )}
            {isTyping && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setTypedChars(totalLetterChars)}
                  className="text-xs text-[#C9A86A]/80 underline decoration-[#C9A86A]/40 underline-offset-4 transition hover:text-[#C9A86A]"
                >
                  Показать письмо целиком
                </button>
              </div>
            )}
          </article>

          {/* Golden Ticket Block */}
          <section className="mt-4 rounded-2xl border border-[#C9A86A] bg-gradient-to-br from-[#2C1520] via-[#191423] to-[#0E1525] p-4 shadow-[0_8px_28px_rgba(201,168,106,0.18)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] tracking-[0.2em] text-[#C9A86A] uppercase">
                  Главный подарок
                </p>
                <h3 className="font-serif-display mt-0.5 text-2xl font-semibold text-[#F3EDE2]">
                  {FINALE_LETTER.ticketTitle}
                </h3>
              </div>
              <Ticket className="h-6 w-6 shrink-0 text-[#C9A86A]" />
            </div>

            {/* Warm Family Attribution Plaque */}
            <div className="mt-3 rounded-xl border border-[#C9A86A]/35 bg-[#C9A86A]/10 px-3.5 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] tracking-[0.16em] text-[#C9A86A] uppercase">
                <Heart className="h-3.5 w-3.5 shrink-0 fill-[#C9A86A]/30" />
                {FINALE_LETTER.ticketFromTitle}
              </p>
              <p className="font-serif-display mt-1 text-lg leading-snug text-[#F3EDE2] italic">
                {FINALE_LETTER.ticketFromLine}
              </p>
            </div>

            {/* Certificate Preview / Vault Unlock / Inline PDF */}
            {certificateAsset?.kind === 'encrypted' && !decryptedCert ? (
              <div className="mt-3 space-y-3">
                {safePreviewUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="group relative block w-full overflow-hidden rounded-xl border border-[#C9A86A]/50"
                  >
                    <img
                      src={safePreviewUrl}
                      alt="Подарочная карта Мариинского театра номиналом 10 500 рублей"
                      referrerPolicy="no-referrer"
                      className="h-auto w-full object-cover"
                    />
                    <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-[#0B101B]/85 px-3 py-1.5 text-xs text-[#C9A86A]">
                      <ZoomIn className="h-3.5 w-3.5" />
                      Приблизить
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-[#C9A86A]/50 bg-gradient-to-b from-[#172033] via-[#111828] to-[#0B101B] p-4 text-center">
                    <p className="text-[11px] tracking-[0.22em] text-[#C9A86A] uppercase">
                      Мариинский театр · Подарочная карта
                    </p>
                    <div className="my-2.5 flex items-baseline justify-center gap-2">
                      <span className="text-xs text-[#F3EDE2]/70">Номинал:</span>
                      <span className="font-serif-display text-3xl font-semibold text-[#C9A86A] tabular-nums">
                        {FINALE_LETTER.ticketNominal}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#F3EDE2]/80">
                      {FINALE_LETTER.ticketNote}
                    </p>
                  </div>
                )}

                <form
                  onSubmit={handleUnlockVault}
                  className="space-y-3 rounded-xl border border-[#C9A86A]/45 bg-[#0B101B]/70 p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C9A86A]/45 bg-[#C9A86A]/15 text-[#C9A86A]">
                      <Lock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#F3EDE2]">
                        Штрихкод и PDF защищены кодом
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#F3EDE2]/75">
                        Введи секретный семейный код, чтобы открыть код карты,
                        штрихкод и скачать оригинал сертификата.
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassphrase ? 'text' : 'password'}
                      value={passphrase}
                      onChange={(e) => {
                        setPassphrase(e.target.value);
                        setUnlockError(null);
                      }}
                      placeholder="Введи секретный код"
                      aria-label="Секретный код сертификата"
                      className="min-h-[46px] w-full rounded-xl border border-[#C9A86A]/40 bg-[#101829] pr-11 pl-3.5 text-sm text-[#F3EDE2] placeholder:text-[#F3EDE2]/40 focus:border-[#C9A86A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassphrase((v) => !v)}
                      aria-label={showPassphrase ? 'Скрыть код' : 'Показать код'}
                      className="absolute top-1/2 right-1 flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center text-[#C9A86A]/80 hover:text-[#C9A86A]"
                    >
                      {showPassphrase ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {unlockError && (
                    <p className="text-xs text-[#F28B9C]">{unlockError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={unlockBusy}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A] bg-[#C9A86A] px-4 py-2.5 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80] disabled:opacity-60"
                  >
                    <KeyRound className="h-4 w-4" />
                    {unlockBusy
                      ? 'Открываем сейф...'
                      : 'Открыть оригинал сертификата'}
                  </button>
                </form>
              </div>
            ) : (certificateAsset?.kind === 'encrypted' && decryptedCert?.kind === 'pdf') ||
              certificateAsset?.kind === 'pdf' ? (
              <div className="mt-3 space-y-2.5">
                {decryptedCert && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Сейф открыт · подлинный сертификат
                  </p>
                )}
                <div className="group relative overflow-hidden rounded-xl border border-[#C9A86A]/55 bg-[#0B101B]/60 p-1.5">
                  <PdfPreview
                    source={
                      decryptedCert ? decryptedCert.bytes : certificateAsset.url
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="absolute right-3.5 bottom-3.5 inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#0B101B]/88 px-3 py-1.5 text-xs font-medium text-[#C9A86A] shadow-md backdrop-blur-sm transition hover:bg-[#0B101B]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    Увеличить
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCertificate}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/65 bg-[#0B101B]/70 px-4 py-2.5 text-sm font-medium text-[#C9A86A] transition hover:bg-[#C9A86A]/15 active:scale-[0.99]"
                >
                  {downloadStatus === 'saved' ? (
                    <>
                      <Check className="h-4 w-4" />
                      Сертификат сохранён
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Скачать сертификат на телефон
                    </>
                  )}
                </button>
              </div>
            ) : (certificateAsset?.kind === 'encrypted' && decryptedImageUrl) ||
              certificateAsset?.kind === 'image' ? (
              <div className="mt-3 space-y-2.5">
                {decryptedCert && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Сейф открыт · подлинный сертификат
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="group relative block w-full overflow-hidden rounded-xl border border-[#C9A86A]/50"
                >
                  <img
                    src={decryptedImageUrl ?? certificateAsset.url}
                    alt="Подарочный сертификат в Мариинский театр"
                    referrerPolicy="no-referrer"
                    className="h-auto w-full object-cover"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-[#0B101B]/85 px-3 py-1.5 text-xs text-[#C9A86A]">
                    <ZoomIn className="h-3.5 w-3.5" />
                    Приблизить
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCertificate}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/65 bg-[#0B101B]/70 px-4 py-2.5 text-sm font-medium text-[#C9A86A] transition hover:bg-[#C9A86A]/15 active:scale-[0.99]"
                >
                  {downloadStatus === 'saved' ? (
                    <>
                      <Check className="h-4 w-4" />
                      Сертификат сохранён
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Скачать сертификат на телефон
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="w-full rounded-xl border border-dashed border-[#C9A86A]/55 bg-[#0B101B]/55 p-4 text-left transition hover:border-[#C9A86A]"
                >
                  <p className="font-serif-display text-lg font-medium text-[#F3EDE2]">
                    {FINALE_LETTER.ticketSubtitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#F3EDE2]/75">
                    {FINALE_LETTER.ticketNote}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs text-[#C9A86A]">
                    <ZoomIn className="h-3.5 w-3.5" />
                    Рассмотреть билет
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCertificate}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/65 bg-[#0B101B]/70 px-4 py-2.5 text-sm font-medium text-[#C9A86A] transition hover:bg-[#C9A86A]/15 active:scale-[0.99]"
                >
                  {downloadStatus === 'saved' ? (
                    <>
                      <Check className="h-4 w-4" />
                      Билет сохранён на устройство
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Скачать сертификат на телефон
                    </>
                  )}
                </button>
              </div>
            )}
          </section>

          {/* Interactive Bravo & Encore Button */}
          <div className="mt-5 flex flex-col items-center gap-2 text-center">
            <button
              type="button"
              onClick={launchBravoEffect}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A86A] bg-[#C9A86A] px-6 py-3 text-base font-semibold text-[#0B101B] shadow-lg transition hover:bg-[#D8BA80] active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              Браво и бис
            </button>
            <p className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A]/85 tabular-nums">
              <Volume2 className="h-3.5 w-3.5" />
              {bravoCount > 0
                ? `Аплодисменты прозвучали: ${bravoCount}`
                : 'Нажми, чтобы устроить овации в зале'}
            </p>
          </div>
        </div>

        {/* Interactive Golovin-Style Heavy Velvet Theatre Curtain */}
        {!curtainDismissed && (
          <div
            aria-hidden={curtainOpened}
            className="pointer-events-none absolute inset-0 z-20 flex overflow-hidden"
          >
            {/* Warm stage light glow parting at the center */}
            <div
              className={`absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#F6DC9E]/45 to-transparent blur-md transition-opacity duration-1000 ${
                curtainOpened ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Left Heavy Pleated Velvet Wing */}
            <div
              className={`relative flex h-full w-1/2 overflow-hidden border-r-2 border-[#C9A86A]/75 shadow-[12px_0_32px_rgba(0,0,0,0.65)] ${
                curtainOpened ? 'curtain-wing-left-open' : 'curtain-wing-left'
              }`}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((pleat) => (
                <div
                  key={pleat}
                  className="h-full flex-1"
                  style={{
                    background:
                      pleat % 2 === 0
                        ? 'linear-gradient(90deg, #0B1F30 0%, #19415F 48%, #0E263A 100%)'
                        : 'linear-gradient(90deg, #0D2336 0%, #1F4D70 52%, #0B1E2E 100%)',
                    boxShadow: 'inset -3px 0 8px rgba(0,0,0,0.35)',
                  }}
                />
              ))}
              {/* Gold brocade embroidery & fringe */}
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 30%, rgba(201,168,106,0.35) 0%, transparent 65%)',
                }}
              />
              <div className="pointer-events-none absolute inset-y-3 right-2 left-3 border border-[#C9A86A]/40" />
              <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-3 bg-gradient-to-t from-[#C9A86A]/75 via-[#C9A86A]/25 to-transparent" />
            </div>

            {/* Right Heavy Pleated Velvet Wing */}
            <div
              className={`relative flex h-full w-1/2 overflow-hidden border-l-2 border-[#C9A86A]/75 shadow-[-12px_0_32px_rgba(0,0,0,0.65)] ${
                curtainOpened ? 'curtain-wing-right-open' : 'curtain-wing-right'
              }`}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((pleat) => (
                <div
                  key={pleat}
                  className="h-full flex-1"
                  style={{
                    background:
                      pleat % 2 === 0
                        ? 'linear-gradient(90deg, #0B1E2E 0%, #1F4D70 48%, #0D2336 100%)'
                        : 'linear-gradient(90deg, #0E263A 0%, #19415F 52%, #0B1F30 100%)',
                    boxShadow: 'inset 3px 0 8px rgba(0,0,0,0.35)',
                  }}
                />
              ))}
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 30%, rgba(201,168,106,0.35) 0%, transparent 65%)',
                }}
              />
              <div className="pointer-events-none absolute inset-y-3 right-3 left-2 border border-[#C9A86A]/40" />
              <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-3 bg-gradient-to-t from-[#C9A86A]/75 via-[#C9A86A]/25 to-transparent" />
            </div>

            {/* Curtain Call-To-Action Overlay */}
            {!curtainOpened && (
              <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center bg-[#0B101B]/35 px-6 text-center backdrop-blur-[1px]">
                <p className="text-xs tracking-[0.26em] text-[#C9A86A] uppercase">
                  Третий звонок
                </p>
                <h2 className="font-serif-display mt-2 text-4xl font-semibold text-[#F3EDE2]">
                  Занавес Мариинского
                </h2>
                <p className="mt-2 max-w-[26ch] text-sm text-[#F3EDE2]/80">
                  Коснись занавеса, чтобы войти в Императорскую ложу и услышать
                  главную мелодию
                </p>
                <button
                  type="button"
                  onClick={handleOpenCurtainCelebration}
                  className="mt-6 min-h-[48px] rounded-full border border-[#C9A86A] bg-[#C9A86A] px-7 py-3 text-sm font-semibold text-[#0B101B] shadow-xl transition hover:bg-[#D8BA80] active:scale-95"
                >
                  Раздвинуть занавес
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Zoom Modal for Golden Ticket / Certificate */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A12]/88 p-4 backdrop-blur-sm"
          onClick={() => setZoomOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Подарочный сертификат в Мариинский театр"
            className="custom-scroll relative max-h-[88dvh] w-full max-w-[440px] overflow-y-auto rounded-3xl border border-[#C9A86A] bg-[#12192A] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Закрыть просмотр сертификата"
              onClick={() => setZoomOpen(false)}
              className="sticky top-0 z-10 ml-auto flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#12192A]/90 text-[#F3EDE2]/80 hover:text-[#F3EDE2]"
            >
              <X className="h-5 w-5" />
            </button>

            {(certificateAsset?.kind === 'encrypted' && decryptedCert?.kind === 'pdf') ||
            certificateAsset?.kind === 'pdf' ? (
              <div className="mt-2 space-y-3">
                <PdfPreview
                  source={
                    decryptedCert ? decryptedCert.bytes : certificateAsset.url
                  }
                  maxScale={2.8}
                />
                <p className="font-serif-display text-center text-base text-[#C9A86A] italic">
                  {FINALE_LETTER.ticketFromLine}
                </p>
                <button
                  type="button"
                  onClick={handleDownloadCertificate}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A] bg-[#C9A86A] px-4 py-2.5 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
                >
                  <Download className="h-4 w-4" />
                  {downloadStatus === 'saved'
                    ? 'Сертификат сохранён'
                    : 'Скачать сертификат'}
                </button>
              </div>
            ) : (certificateAsset?.kind === 'encrypted' && decryptedImageUrl) ||
              certificateAsset?.kind === 'image' ||
              safePreviewUrl ? (
              <div className="mt-2 space-y-3">
                <img
                  src={decryptedImageUrl ?? safePreviewUrl ?? certificateAsset?.url ?? ''}
                  alt="Подарочный сертификат в Мариинский театр"
                  referrerPolicy="no-referrer"
                  className="h-auto w-full rounded-xl border border-[#C9A86A]/40"
                />
                <p className="font-serif-display text-center text-base text-[#C9A86A] italic">
                  {FINALE_LETTER.ticketFromLine}
                </p>
                {(decryptedImageUrl || certificateAsset?.kind === 'image') && (
                  <button
                    type="button"
                    onClick={handleDownloadCertificate}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A] bg-[#C9A86A] px-4 py-2.5 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
                  >
                    <Download className="h-4 w-4" />
                    {downloadStatus === 'saved'
                      ? 'Сертификат сохранён'
                      : 'Скачать сертификат'}
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-2 rounded-2xl border border-[#C9A86A]/65 bg-gradient-to-br from-[#2D141F] via-[#131A2C] to-[#0B101B] p-6 text-center">
                <p className="text-xs tracking-[0.24em] text-[#C9A86A] uppercase">
                  Императорская ложа · Санкт-Петербург
                </p>
                <h3 className="font-serif-display mt-3 text-3xl font-semibold text-[#F3EDE2]">
                  Мариинский театр
                </h3>
                <div className="my-4 border-y border-[#C9A86A]/35 py-3">
                  <p className="font-serif-display text-xl text-[#C9A86A] italic">
                    Подарочный сертификат • С открытой датой
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-[#F3EDE2]/85">
                  {FINALE_LETTER.ticketNote}
                </p>
                <p className="font-serif-display mt-4 text-base text-[#C9A86A] italic">
                  {FINALE_LETTER.ticketFromLine}
                </p>
                <p className="mt-1 text-xs text-[#F3EDE2]/65">
                  Любимой мамочке · 9 декабря
                </p>
                <button
                  type="button"
                  onClick={handleDownloadCertificate}
                  className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A] bg-[#C9A86A] px-4 py-2 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
                >
                  <Download className="h-4 w-4" />
                  {downloadStatus === 'saved'
                    ? 'Сертификат сохранён'
                    : 'Скачать сертификат'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
