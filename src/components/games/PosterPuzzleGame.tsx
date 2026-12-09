import {useEffect, useState} from 'react';
import {Check, ChevronRight, Eye, RotateCcw, X} from 'lucide-react';
import {POSTER_PUZZLES} from '../../data/content';
import {audioEngine} from '../../utils/audioEngine';
import {hasPublicImage, resolveAssetUrl} from '../../utils/mediaRegistry';
import {
  createShuffledPuzzle,
  isPuzzleSolved,
  swapPuzzleTiles,
} from '../../utils/pianoLogic';

interface PosterPuzzleGameProps {
  completed: boolean;
  onComplete: () => void;
}

export function PosterPuzzleGame({
  completed,
  onComplete,
}: PosterPuzzleGameProps) {
  const [posterIdx, setPosterIdx] = useState(0);
  const [boards, setBoards] = useState<number[][]>(() =>
    POSTER_PUZZLES.map((poster, idx) => {
      const total = poster.gridSize * poster.gridSize;
      if (completed && idx === 0) {
        return Array.from({length: total}, (_, i) => i);
      }
      return createShuffledPuzzle(Math.random, total);
    })
  );
  const [movesByPoster, setMovesByPoster] = useState<number[]>(() =>
    POSTER_PUZZLES.map(() => 0)
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [croppedUrls, setCroppedUrls] = useState<Record<string, string>>({});

  const poster = POSTER_PUZZLES[posterIdx];
  const gridSize = poster.gridSize;
  const board = boards[posterIdx];
  const moves = movesByPoster[posterIdx];
  const solved = isPuzzleSolved(board);
  const solvedCount = boards.filter((b) => isPuzzleSolved(b)).length;

  const hasCustomPublicPoster = hasPublicImage(poster.localImage);
  const rawPosterUrl = resolveAssetUrl(
    hasCustomPublicPoster ? poster.localImage : poster.fallbackImage
  );

  useEffect(() => {
    if (croppedUrls[poster.id]) return;

    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      try {
        const size = 900;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setCroppedUrls((prev) => ({...prev, [poster.id]: rawPosterUrl}));
          return;
        }
        if (poster.id === 'opus62' && !hasCustomPublicPoster) {
          const sx = img.width * 0.175;
          const sy = img.height * 0.055;
          const sw = img.width * 0.65;
          const sh = img.height * 0.89;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
        } else {
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        }
        setCroppedUrls((prev) => ({
          ...prev,
          [poster.id]: canvas.toDataURL('image/jpeg', 0.9),
        }));
      } catch {
        setCroppedUrls((prev) => ({...prev, [poster.id]: rawPosterUrl}));
      }
    };
    img.onerror = () => {
      if (active) {
        setImgFailed((prev) => ({...prev, [poster.id]: true}));
      }
    };
    img.src = rawPosterUrl;
    return () => {
      active = false;
    };
  }, [poster.id, rawPosterUrl, hasCustomPublicPoster, croppedUrls]);

  const handleSelectPoster = (idx: number) => {
    setPosterIdx(idx);
    setSelectedIdx(null);
    setPreviewOpen(false);
  };

  const handleTileTap = (posIdx: number) => {
    if (solved) return;
    if (selectedIdx === null) {
      setSelectedIdx(posIdx);
      return;
    }
    if (selectedIdx === posIdx) {
      setSelectedIdx(null);
      return;
    }
    const nextBoard = swapPuzzleTiles(board, selectedIdx, posIdx);
    setBoards((prev) => prev.map((b, i) => (i === posterIdx ? nextBoard : b)));
    setMovesByPoster((prev) =>
      prev.map((m, i) => (i === posterIdx ? m + 1 : m))
    );
    setSelectedIdx(null);

    if (isPuzzleSolved(nextBoard)) {
      audioEngine.playVictoryChord();
      if (!completed) {
        onComplete();
      }
    }
  };

  const handleReset = () => {
    const total = gridSize * gridSize;
    const fresh = createShuffledPuzzle(Math.random, total);
    setBoards((prev) => prev.map((b, i) => (i === posterIdx ? fresh : b)));
    setMovesByPoster((prev) => prev.map((m, i) => (i === posterIdx ? 0 : m)));
    setSelectedIdx(null);
  };

  const activeUrl = croppedUrls[poster.id] ?? rawPosterUrl;
  const failed = Boolean(imgFailed[poster.id]);

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Реставрация афиш
          </h3>
          <p className="text-xs text-[#F3EDE2]/70 tabular-nums">
            {poster.difficultyLabel} · Ходов: {moves} · Собрано {solvedCount} из{' '}
            {POSTER_PUZZLES.length}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            aria-label="Посмотреть образец афиши"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#C9A86A]/30 px-2.5 text-xs text-[#F3EDE2]/85 transition hover:border-[#C9A86A]"
          >
            <Eye className="h-3.5 w-3.5 text-[#C9A86A]" />
            Образец
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Перемешать афишу"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#C9A86A]/30 px-2.5 text-xs text-[#C9A86A] transition hover:border-[#C9A86A]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Заново
          </button>
        </div>
      </div>

      {/* 5 Progressive Poster Selector Cards */}
      <div
        role="region"
        aria-label="Выбор афиши по сложности"
        className="custom-scroll flex gap-2 overflow-x-auto pb-1.5"
      >
        {POSTER_PUZZLES.map((item, idx) => {
          const itemSolved = isPuzzleSolved(boards[idx]);
          const active = idx === posterIdx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPoster(idx)}
              className={`flex min-h-[54px] w-[156px] shrink-0 flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition ${
                active
                  ? 'border-[#C9A86A] bg-[#4A1624]/75 text-[#F3EDE2] shadow-sm'
                  : 'border-[#C9A86A]/20 bg-[#101727]/75 text-[#F3EDE2]/75 hover:border-[#C9A86A]/45'
              }`}
            >
              <span className="flex items-center justify-between gap-1 text-[11px] text-[#C9A86A] tabular-nums">
                <span>
                  Афиша {idx + 1} · {item.gridSize}×{item.gridSize}
                </span>
                {itemSolved && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#C9A86A]" />
                )}
              </span>
              <span className="mt-0.5 truncate text-xs font-medium text-[#F3EDE2]/92">
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Current Poster Caption */}
      <p className="text-center text-xs text-[#F3EDE2]/70">
        {poster.subtitle}
      </p>

      {/* Dynamic N×N Puzzle Board */}
      <div
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
        }}
        className={`mx-auto grid aspect-square w-full max-w-[344px] rounded-2xl border p-1.5 transition duration-500 ${
          gridSize >= 5 ? 'gap-[2px]' : 'gap-1'
        } ${
          solved
            ? 'border-[#C9A86A] bg-[#C9A86A]/15 shadow-[0_0_28px_rgba(201,168,106,0.3)]'
            : 'border-[#C9A86A]/35 bg-[#0A0F1A]'
        }`}
      >
        {board.map((tileId, posIdx) => {
          const row = Math.floor(tileId / gridSize);
          const col = tileId % gridSize;
          const isSelected = selectedIdx === posIdx;
          const isInPlace = tileId === posIdx;
          const posFactor = 100 / (gridSize - 1);

          return (
            <button
              key={posIdx}
              type="button"
              onClick={() => handleTileTap(posIdx)}
              aria-label={`Фрагмент афиши ${posIdx + 1}`}
              style={
                !failed
                  ? {
                      backgroundImage: `url(${activeUrl})`,
                      backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                      backgroundPosition: `${col * posFactor}% ${row * posFactor}%`,
                    }
                  : undefined
              }
              className={`relative aspect-square overflow-hidden border transition active:scale-[0.97] ${
                gridSize >= 5 ? 'rounded-[4px]' : 'rounded-lg'
              } ${
                isSelected
                  ? 'z-10 scale-[0.95] border-2 border-[#C9A86A] ring-2 ring-[#C9A86A]/70'
                  : solved
                    ? 'border-transparent'
                    : isInPlace
                      ? 'border-[#C9A86A]/45'
                      : 'border-[#C9A86A]/20'
              }`}
            >
              {failed && (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#162038] to-[#4A1624]/80 p-1 text-center">
                  <span className="font-serif-display text-sm text-[#C9A86A]">
                    {tileId + 1}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {solved && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C9A86A]/55 bg-[#4A1624]/45 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#C9A86A]" />
            Афиша «{poster.title}» восстановлена!
          </span>
          {posterIdx < POSTER_PUZZLES.length - 1 && (
            <button
              type="button"
              onClick={() => handleSelectPoster(posterIdx + 1)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-[#C9A86A] px-3 font-semibold text-[#0B101B]"
            >
              Сложнее
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Full Poster Reference Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A12]/82 px-4 backdrop-blur-sm"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            role="dialog"
            aria-label={`Образец: ${poster.title}`}
            className="w-full max-w-[380px] rounded-3xl border border-[#C9A86A]/55 bg-[#101727] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] tracking-[0.14em] text-[#C9A86A] uppercase">
                  Образец · {poster.difficultyLabel}
                </p>
                <p className="font-serif-display truncate text-xl font-semibold text-[#F3EDE2]">
                  {poster.title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Закрыть образец"
                onClick={() => setPreviewOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#F3EDE2]/75 hover:text-[#F3EDE2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={activeUrl}
              alt={poster.title}
              referrerPolicy="no-referrer"
              className="aspect-square w-full rounded-2xl border border-[#C9A86A]/35 object-cover"
            />
          </div>
        </div>
      )}
    </div>
  );
}
