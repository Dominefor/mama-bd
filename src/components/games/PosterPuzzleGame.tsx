import {useEffect, useState} from 'react';
import {Check, RotateCcw} from 'lucide-react';
import {IMAGE_CONFIG} from '../../data/content';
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
  const [board, setBoard] = useState<number[]>(() =>
    completed ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : createShuffledPuzzle()
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [croppedPosterUrl, setCroppedPosterUrl] = useState<string | null>(null);

  const solved = isPuzzleSolved(board);
  const hasCustomPublicPoster = hasPublicImage(IMAGE_CONFIG.posterPuzzle.local);
  const rawPosterUrl = resolveAssetUrl(
    hasCustomPublicPoster
      ? IMAGE_CONFIG.posterPuzzle.local
      : IMAGE_CONFIG.posterPuzzle.fallback
  );

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      try {
        const size = 600;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setCroppedPosterUrl(rawPosterUrl);
          return;
        }
        if (!hasCustomPublicPoster) {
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
        setCroppedPosterUrl(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        setCroppedPosterUrl(rawPosterUrl);
      }
    };
    img.onerror = () => {
      if (active) setImgFailed(true);
    };
    img.src = rawPosterUrl;
    return () => {
      active = false;
    };
  }, [rawPosterUrl, hasCustomPublicPoster]);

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
    setBoard(nextBoard);
    setSelectedIdx(null);
    setMoves((m) => m + 1);

    if (isPuzzleSolved(nextBoard) && !completed) {
      onComplete();
    }
  };

  const handleReset = () => {
    setBoard(createShuffledPuzzle());
    setSelectedIdx(null);
    setMoves(0);
  };

  const activeUrl = croppedPosterUrl ?? rawPosterUrl;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Реставрация афиши
          </h3>
          <p className="text-xs text-[#F3EDE2]/65 tabular-nums">
            Нажми на два фрагмента, чтобы поменять их местами · Ходов: {moves}
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C9A86A]/30 px-3 text-xs text-[#C9A86A] transition hover:border-[#C9A86A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Перемешать
        </button>
      </div>

      {/* 3x3 Puzzle Board */}
      <div
        className={`mx-auto grid aspect-square w-full max-w-[340px] grid-cols-3 gap-1 rounded-2xl border p-1.5 transition duration-500 ${
          solved
            ? 'border-[#C9A86A] bg-[#C9A86A]/15 shadow-[0_0_28px_rgba(201,168,106,0.3)]'
            : 'border-[#C9A86A]/35 bg-[#0A0F1A]'
        }`}
      >
        {board.map((tileId, posIdx) => {
          const row = Math.floor(tileId / 3);
          const col = tileId % 3;
          const isSelected = selectedIdx === posIdx;
          const isInPlace = tileId === posIdx;

          return (
            <button
              key={posIdx}
              type="button"
              onClick={() => handleTileTap(posIdx)}
              aria-label={`Фрагмент афиши ${posIdx + 1}`}
              style={
                !imgFailed
                  ? {
                      backgroundImage: `url(${activeUrl})`,
                      backgroundSize: '300% 300%',
                      backgroundPosition: `${col * 50}% ${row * 50}%`,
                    }
                  : undefined
              }
              className={`relative aspect-square overflow-hidden rounded-lg border transition active:scale-[0.97] ${
                isSelected
                  ? 'z-10 scale-[0.96] border-2 border-[#C9A86A] ring-2 ring-[#C9A86A]/70'
                  : solved
                    ? 'border-transparent'
                    : isInPlace
                      ? 'border-[#C9A86A]/45'
                      : 'border-[#C9A86A]/20'
              }`}
            >
              {imgFailed && (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#162038] to-[#4A1624]/80 p-1 text-center">
                  <span className="font-serif-display text-lg text-[#C9A86A]">
                    {tileId + 1}
                  </span>
                  <span className="text-[9px] text-[#F3EDE2]/60">Опус 62</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {solved && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/55 bg-[#4A1624]/45 px-4 py-3 text-xs text-[#F3EDE2]">
          <Check className="h-4 w-4 text-[#C9A86A]" />
          Афиша зимнего бенефиса полностью восстановлена!
        </div>
      )}
    </div>
  );
}
