import {useEffect, useRef} from 'react';

interface SnowCanvasProps {
  enabled: boolean;
  className?: string;
  density?: 'ambient' | 'overlay';
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
}

export function SnowCanvas({
  enabled,
  className = 'pointer-events-none fixed inset-0 z-10 h-full w-full',
  density = 'ambient',
}: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];

    const createFlakes = (w: number, h: number): Flake[] => {
      const targetCount =
        density === 'overlay'
          ? Math.min(48, Math.max(32, Math.floor((w * h) / 9500)))
          : Math.min(64, Math.max(28, Math.floor(w / 22)));

      return Array.from({length: targetCount}, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r:
          density === 'overlay'
            ? 1.1 + Math.random() * 1.9
            : 0.9 + Math.random() * 2.1,
        vy: 0.4 + Math.random() * 0.85,
        vx: -0.22 + Math.random() * 0.44,
        alpha:
          density === 'overlay'
            ? 0.28 + Math.random() * 0.42
            : 0.22 + Math.random() * 0.45,
      }));
    };

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(rect.width || window.innerWidth));
      const nextH = Math.max(1, Math.round(rect.height || window.innerHeight));
      if (nextW === width && nextH === height) return;

      width = nextW;
      height = nextH;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (flakes.length === 0) {
        flakes = createFlakes(width, height);
      } else {
        for (const f of flakes) {
          if (f.x > width) f.x = Math.random() * width;
          if (f.y > height) f.y = Math.random() * height;
        }
      }
    };

    syncSize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncSize)
        : null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', syncSize);

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.y * 0.014) * 0.2;
        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(243, 237, 226, ${f.alpha})`;
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, [enabled, density]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
