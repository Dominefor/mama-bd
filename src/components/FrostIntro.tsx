import {useCallback, useEffect, useRef, useState} from 'react';
import {IMAGE_CONFIG} from '../data/content';
import {SmartImage} from './SmartImage';

interface FrostIntroProps {
  onComplete: () => void;
  onFirstTouch: () => void;
}

export function FrostIntro({onComplete, onFirstTouch}: FrostIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const touchedRef = useRef(false);
  const completedRef = useRef(false);
  const lastPointRef = useRef<{x: number; y: number} | null>(null);
  const strokeCounterRef = useRef(0);

  const [erasedPct, setErasedPct] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      onComplete();
    }, 520);
  }, [onComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(480, Math.round(rect.height));

    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return;

    ctx.scale(dpr, dpr);

    // Draw rich frosted glass layer with icy crystal filigree
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(216, 228, 244, 0.94)');
    grad.addColorStop(0.5, 'rgba(198, 214, 236, 0.91)');
    grad.addColorStop(1, 'rgba(176, 196, 224, 0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle crystalline frost textures & fern-like ice branches
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    for (let i = 0; i < 42; i++) {
      const sx = (Math.sin(i * 19.3) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 11.7) * 0.5 + 0.5) * h;
      const len = 24 + (i % 5) * 16;
      const angle = (i * 0.7) % (Math.PI * 2);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
      ctx.stroke();

      for (let b = 1; b <= 3; b++) {
        const bx = sx + Math.cos(angle) * (len * b * 0.28);
        const by = sy + Math.sin(angle) * (len * b * 0.28);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(
          bx + Math.cos(angle + 0.55) * 10,
          by + Math.sin(angle + 0.55) * 10
        );
        ctx.moveTo(bx, by);
        ctx.lineTo(
          bx + Math.cos(angle - 0.55) * 10,
          by + Math.sin(angle - 0.55) * 10
        );
        ctx.stroke();
      }
    }

    // Soft organic frost speckle
    const hash = (n: number) => {
      const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < 480; i++) {
      const rx = hash(i * 2 + 1) * w;
      const ry = hash(i * 2 + 2) * h;
      const size = 1 + hash(i * 3) * 1.8;
      ctx.fillStyle =
        i % 2 === 0
          ? 'rgba(255, 255, 255, 0.34)'
          : 'rgba(130, 155, 190, 0.14)';
      ctx.fillRect(rx, ry, size, size);
    }
  }, []);

  const computeClearedRatio = () => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return 0;
    const {width, height} = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    // Sample every 16th pixel for instant mobile performance
    let cleared = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total += 1;
      if (data[i] < 45) cleared += 1;
    }
    return total > 0 ? Math.round((cleared / total) * 100) : 0;
  };

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || completedRef.current) return;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.save();
    ctx.setTransform(
      canvas.width / rect.width,
      0,
      0,
      canvas.height / rect.height,
      0,
      0
    );
    ctx.globalCompositeOperation = 'destination-out';

    const drawSoftBrush = (bx: number, by: number) => {
      const radius = 42;
      const g = ctx.createRadialGradient(bx, by, 8, bx, by, radius);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    if (lastPointRef.current) {
      const dx = x - lastPointRef.current.x;
      const dy = y - lastPointRef.current.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist / 12));
      for (let s = 1; s <= steps; s++) {
        drawSoftBrush(
          lastPointRef.current.x + (dx * s) / steps,
          lastPointRef.current.y + (dy * s) / steps
        );
      }
    } else {
      drawSoftBrush(x, y);
    }
    ctx.restore();

    lastPointRef.current = {x, y};
    strokeCounterRef.current += 1;

    if (strokeCounterRef.current % 8 === 0) {
      const pct = computeClearedRatio();
      setErasedPct(pct);
      if (pct >= 48) {
        triggerComplete();
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!touchedRef.current) {
      touchedRef.current = true;
      onFirstTouch();
    }
    isDrawingRef.current = true;
    lastPointRef.current = null;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    eraseAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    eraseAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const pct = computeClearedRatio();
    setErasedPct(pct);
    if (pct >= 48) {
      triggerComplete();
    }
  };

  const handleSkipClick = () => {
    if (!touchedRef.current) {
      touchedRef.current = true;
      onFirstTouch();
    }
    triggerComplete();
  };

  return (
    <div
      ref={containerRef}
      data-testid="frost-intro"
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden transition-opacity duration-500 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Warm St. Petersburg evening glow beneath the frosted pane */}
      <div className="absolute inset-0">
        <SmartImage
          localSrc={IMAGE_CONFIG.frostBg.local}
          fallbackSrc={IMAGE_CONFIG.frostBg.fallback}
          alt="Заснеженная петербургская набережная и огни фонарей"
          className="h-full w-full"
          imgClassName="h-full w-full object-cover brightness-95"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B101B]/85 via-[#0B101B]/25 to-[#0B101B]/55" />
      </div>

      {/* Frost glass canvas */}
      <canvas
        ref={canvasRef}
        data-testid="frost-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{touchAction: 'none'}}
        className="absolute inset-0 z-10 h-full w-full cursor-pointer"
      />

      {/* Top archival kicker (passes pointer events through to canvas) */}
      <div className="pointer-events-none relative z-20 px-6 pt-14 text-center">
        <p className="text-xs tracking-[0.24em] text-[#1A2740]/85 uppercase">
          9 декабря · Санкт-Петербург
        </p>
        <h1 className="font-serif-display mt-3 text-3xl leading-tight font-semibold text-[#0B101B] drop-shadow-[0_1px_12px_rgba(255,255,255,0.65)]">
          9 декабря в Петербурге морозно...
        </h1>
        <p className="mx-auto mt-3 max-w-[26ch] text-sm leading-relaxed font-medium text-[#18243A]/90">
          Проведи пальцем по стеклу, чтобы войти
        </p>
      </div>

      {/* Bottom delicate action & progress */}
      <div className="relative z-20 flex flex-col items-center gap-3 px-6 pb-8">
        <p className="pointer-events-none text-xs tracking-wider text-[#18243A]/80 tabular-nums">
          {erasedPct > 0
            ? `Очищено ${Math.min(100, erasedPct * 2)}%`
            : 'Проведи по инею, чтобы открыть вечер'}
        </p>
        <button
          type="button"
          onClick={handleSkipClick}
          className="min-h-[44px] rounded-full border border-[#0B101B]/25 bg-[#F3EDE2]/90 px-6 py-2.5 text-sm font-medium text-[#0B101B] shadow-sm backdrop-blur-sm transition hover:bg-[#F3EDE2] active:scale-[0.98]"
        >
          Очистить стекло
        </button>
      </div>
    </div>
  );
}
