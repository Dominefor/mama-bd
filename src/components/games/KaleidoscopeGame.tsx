import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {Download, RotateCcw, Sparkles} from 'lucide-react';
import {audioEngine} from '../../utils/audioEngine';
import {
  getKaleidoscopeSymmetryPoints,
  pickKaleidoscopeNoteFreq,
} from '../../utils/pianoLogic';

interface PaletteOption {
  id: 'frost' | 'gold' | 'lilac';
  label: string;
  colors: string[];
  bgInner: string;
  bgOuter: string;
}

const PALETTES: PaletteOption[] = [
  {
    id: 'frost',
    label: 'Декабрьский иней',
    colors: ['#F3EDE2', '#A8CCF0', '#C9A86A', '#DCEEFD'],
    bgInner: '#132038',
    bgOuter: '#080D17',
  },
  {
    id: 'gold',
    label: 'Золото ложи',
    colors: ['#C9A86A', '#F7E2B2', '#B9546D', '#F3EDE2'],
    bgInner: '#241422',
    bgOuter: '#0B0F1A',
  },
  {
    id: 'lilac',
    label: 'Белая сирень',
    colors: ['#F3EDE2', '#D8C7EE', '#9EC7DB', '#C9A86A'],
    bgInner: '#171C33',
    bgOuter: '#090D18',
  },
];

const CANVAS_CSS_SIZE = 312;

export function KaleidoscopeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{dx: number; dy: number} | null>(null);
  const lastSoundMsRef = useRef(0);
  const strokeStepRef = useRef(0);

  const [axes, setAxes] = useState<8 | 12>(12);
  const [paletteId, setPaletteId] = useState<PaletteOption['id']>('frost');
  const [strokeCount, setStrokeCount] = useState(0);

  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];

  const paintBackdropAndGuide = useCallback(
    (ctx: CanvasRenderingContext2D, size: number, pal: PaletteOption, numAxes: 8 | 12) => {
      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2;

      ctx.clearRect(0, 0, size, size);

      // Clip to circular kaleidoscope lens
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
      ctx.clip();

      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius);
      grad.addColorStop(0, pal.bgInner);
      grad.addColorStop(1, pal.bgOuter);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle engraved filigree radial guide lines
      ctx.strokeStyle = 'rgba(201, 168, 106, 0.11)';
      ctx.lineWidth = 0.8;
      for (let i = 0; i < numAxes; i++) {
        const theta = (i * Math.PI * 2) / numAxes;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(theta) * radius, cy + Math.sin(theta) * radius);
        ctx.stroke();
      }

      // Faint concentric frost rings
      for (const frac of [0.32, 0.64, 0.92]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    },
    []
  );

  const drawSymmetricSegment = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      size: number,
      from: {dx: number; dy: number},
      to: {dx: number; dy: number},
      numAxes: 8 | 12,
      pal: PaletteOption,
      colorStep: number
    ) => {
      const cx = size / 2;
      const cy = size / 2;
      const ptsFrom = getKaleidoscopeSymmetryPoints(from.dx, from.dy, numAxes);
      const ptsTo = getKaleidoscopeSymmetryPoints(to.dx, to.dy, numAxes);

      const primaryColor = pal.colors[colorStep % pal.colors.length];
      const dist = Math.hypot(to.dx, to.dy);
      const distNorm = Math.min(1, dist / (size / 2));

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
      ctx.clip();

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = primaryColor;
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 7;
      ctx.lineWidth = 1.6 + (1 - distNorm) * 1.4;

      for (let i = 0; i < ptsFrom.length; i++) {
        const [x1, y1] = ptsFrom[i];
        const [x2, y2] = ptsTo[i];
        ctx.beginPath();
        ctx.moveTo(cx + x1, cy + y1);
        ctx.lineTo(cx + x2, cy + y2);
        ctx.stroke();
      }

      // Occasional delicate crystal dot
      if (colorStep % 4 === 0) {
        ctx.shadowBlur = 4;
        ctx.fillStyle = pal.colors[(colorStep + 1) % pal.colors.length];
        for (let i = 0; i < ptsTo.length; i++) {
          const [x2, y2] = ptsTo[i];
          ctx.beginPath();
          ctx.arc(cx + x2, cy + y2, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    },
    []
  );

  const initStarterPattern = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_CSS_SIZE * dpr;
    canvas.height = CANVAS_CSS_SIZE * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    paintBackdropAndGuide(ctx, CANVAS_CSS_SIZE, palette, axes);

    // Draw a subtle initial frost star so the eyepiece greets gently
    const petals = 18;
    let prev = {dx: 14, dy: 4};
    for (let i = 1; i <= petals; i++) {
      const t = i / petals;
      const angle = t * Math.PI * 0.72;
      const rad = 16 + Math.sin(t * Math.PI) * 76;
      const next = {
        dx: Math.cos(angle) * rad,
        dy: Math.sin(angle) * rad,
      };
      drawSymmetricSegment(ctx, CANVAS_CSS_SIZE, prev, next, axes, palette, i);
      prev = next;
    }
    setStrokeCount(0);
  }, [axes, palette, paintBackdropAndGuide, drawSymmetricSegment]);

  useEffect(() => {
    initStarterPattern();
  }, [initStarterPattern]);

  const getLocalOffset = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_CSS_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_CSS_SIZE;
    return {
      dx: x - CANVAS_CSS_SIZE / 2,
      dy: y - CANVAS_CSS_SIZE / 2,
    };
  };

  const maybeChime = (dx: number, dy: number, force = false) => {
    const now = performance.now();
    if (!force && now - lastSoundMsRef.current < 135) return;
    lastSoundMsRef.current = now;

    const distNorm = Math.min(1, Math.hypot(dx, dy) / (CANVAS_CSS_SIZE / 2));
    const angleNorm = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
    audioEngine.playCrystalHarmonic(pickKaleidoscopeNoteFreq(distNorm, angleNorm));
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getLocalOffset(e);
    lastPtRef.current = pt;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      strokeStepRef.current += 1;
      drawSymmetricSegment(
        ctx,
        CANVAS_CSS_SIZE,
        pt,
        {dx: pt.dx + 0.8, dy: pt.dy + 0.8},
        axes,
        palette,
        strokeStepRef.current
      );
      setStrokeCount((c) => c + 1);
    }
    maybeChime(pt.dx, pt.dy, true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pt = getLocalOffset(e);
    const prev = lastPtRef.current ?? pt;
    const distMoved = Math.hypot(pt.dx - prev.dx, pt.dy - prev.dy);
    if (distMoved < 1.8) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      strokeStepRef.current += 1;
      drawSymmetricSegment(
        ctx,
        CANVAS_CSS_SIZE,
        prev,
        pt,
        axes,
        palette,
        strokeStepRef.current
      );
      setStrokeCount((c) => c + 1);
    }
    lastPtRef.current = pt;
    maybeChime(pt.dx, pt.dy, false);
  };

  const handlePointerEnd = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    paintBackdropAndGuide(ctx, CANVAS_CSS_SIZE, palette, axes);
    setStrokeCount(0);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kaleidoscope-opus62.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Морозный калейдоскоп
          </h3>
          <p className="text-xs text-[#F3EDE2]/65">
            Проведи пальцем по стеклу — иней отзовётся музыкой
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#C9A86A]/30 bg-[#121A2C] px-2.5 py-1 text-[11px] text-[#C9A86A] tabular-nums">
          <Sparkles className="h-3 w-3" />
          {axes} лучей
        </span>
      </div>

      {/* Circular Brass Kaleidoscope Lens */}
      <div className="flex justify-center py-1">
        <div className="relative rounded-full border-2 border-[#C9A86A]/75 bg-[#080D17] p-1.5 shadow-[0_0_36px_rgba(201,168,106,0.18)]">
          <div className="pointer-events-none absolute inset-1 rounded-full border border-[#C9A86A]/25" />
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="block h-[312px] w-[312px] max-w-full cursor-crosshair touch-none rounded-full"
            aria-label="Холст морозного калейдоскопа"
          />
        </div>
      </div>

      {/* Palette Selector */}
      <div className="grid grid-cols-3 gap-1.5">
        {PALETTES.map((opt) => {
          const active = opt.id === paletteId;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPaletteId(opt.id)}
              className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                active
                  ? 'border-[#C9A86A] bg-[#4A1624]/75 text-[#F3EDE2]'
                  : 'border-[#C9A86A]/25 bg-[#121A2C]/80 text-[#F3EDE2]/70 hover:text-[#F3EDE2]'
              }`}
            >
              <span className="mb-1 flex justify-center gap-1" aria-hidden="true">
                {opt.colors.slice(0, 3).map((hex) => (
                  <span
                    key={hex}
                    className="h-2 w-2 rounded-full"
                    style={{backgroundColor: hex}}
                  />
                ))}
              </span>
              <span className="block truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Controls Row */}
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label="Число осей симметрии"
          className="grid shrink-0 grid-cols-2 gap-1 rounded-xl border border-[#C9A86A]/25 bg-[#0F1625] p-1"
        >
          {([8, 12] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={axes === n}
              onClick={() => setAxes(n)}
              className={`min-h-[40px] rounded-lg border px-2.5 text-xs font-medium tabular-nums transition ${
                axes === n
                  ? 'border-[#C9A86A]/65 bg-[#4A1624] text-[#F3EDE2]'
                  : 'border-transparent text-[#F3EDE2]/65 hover:text-[#F3EDE2]'
              }`}
            >
              {n}×
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C9A86A]/35 bg-[#121A2C] px-3 text-xs font-medium text-[#C9A86A] transition hover:border-[#C9A86A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Очистить
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C9A86A] px-3 text-xs font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
        >
          <Download className="h-3.5 w-3.5" />
          Сохранить
        </button>
      </div>

      {strokeCount === 0 && (
        <p className="text-center text-[11px] text-[#F3EDE2]/55">
          Коснись стекла в любом месте, чтобы добавить новые морозные узоры.
        </p>
      )}
    </div>
  );
}
