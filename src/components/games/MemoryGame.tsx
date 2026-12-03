import {useEffect, useState} from 'react';
import {Check, RotateCcw} from 'lucide-react';
import {MEMORY_PAIRS} from '../../data/content';
import {
  checkMemoryPairMatch,
  createShuffledMemoryDeck,
  type MemoryTile,
} from '../../utils/pianoLogic';
import {SmartImage} from '../SmartImage';

interface MemoryGameProps {
  completed: boolean;
  onComplete: () => void;
}

export function MemoryGame({completed, onComplete}: MemoryGameProps) {
  const [deck, setDeck] = useState<MemoryTile[]>(() =>
    createShuffledMemoryDeck(MEMORY_PAIRS.map((p) => p.id))
  );
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>(() =>
    completed ? MEMORY_PAIRS.map((p) => p.id) : []
  );
  const [locked, setLocked] = useState(false);

  const pairMap = new Map(MEMORY_PAIRS.map((p) => [p.id, p]));

  useEffect(() => {
    if (matchedPairs.length === MEMORY_PAIRS.length && !completed) {
      onComplete();
    }
  }, [matchedPairs.length, completed, onComplete]);

  const handleFlip = (idx: number) => {
    if (locked) return;
    const tile = deck[idx];
    if (!tile) return;
    if (flipped.includes(idx) || matchedPairs.includes(tile.pairId)) return;

    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [a, b] = nextFlipped;
      if (checkMemoryPairMatch(deck, a, b)) {
        const pairId = deck[a].pairId;
        setMatchedPairs((prev) =>
          prev.includes(pairId) ? prev : [...prev, pairId]
        );
        setFlipped([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  const handleRestart = () => {
    setDeck(createShuffledMemoryDeck(MEMORY_PAIRS.map((p) => p.id)));
    setFlipped([]);
    setMatchedPairs([]);
    setLocked(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Парные этюды
          </h3>
          <p className="text-xs text-[#F3EDE2]/65 tabular-nums">
            Найдено пар: {matchedPairs.length} / {MEMORY_PAIRS.length}
          </p>
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C9A86A]/30 px-3 text-xs text-[#C9A86A] transition hover:border-[#C9A86A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Заново
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {deck.map((tile, idx) => {
          const info = pairMap.get(tile.pairId)!;
          const isMatched = matchedPairs.includes(tile.pairId);
          const isFaceUp = isMatched || flipped.includes(idx);

          return (
            <button
              key={tile.uid}
              type="button"
              onClick={() => handleFlip(idx)}
              aria-label={
                isFaceUp
                  ? `Открыта карта: ${info.title}`
                  : `Закрытая карта ${idx + 1}`
              }
              className={`relative aspect-[3/4] overflow-hidden rounded-xl border text-left transition duration-200 active:scale-[0.97] ${
                isMatched
                  ? 'border-[#C9A86A] shadow-[0_0_16px_rgba(201,168,106,0.22)]'
                  : isFaceUp
                    ? 'border-[#C9A86A]/70'
                    : 'border-[#C9A86A]/25 bg-gradient-to-br from-[#162035] to-[#0B101B] hover:border-[#C9A86A]/55'
              }`}
            >
              {isFaceUp ? (
                <>
                  <SmartImage
                    localSrc={info.localImage}
                    fallbackSrc={info.fallbackImage}
                    alt={info.title}
                    caption={info.title}
                    motif={info.motif}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover object-[center_20%]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B101B]/90 via-[#0B101B]/25 to-transparent" />
                  <div className="absolute right-1.5 bottom-1.5 left-1.5">
                    <p className="font-serif-display truncate text-sm leading-tight font-semibold text-[#F3EDE2]">
                      {info.title}
                    </p>
                    <p className="truncate text-[10px] text-[#C9A86A]">
                      {info.subtitle}
                    </p>
                  </div>
                  {isMatched && (
                    <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#C9A86A] text-[#0B101B]">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
                  <div className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#C9A86A]/20" />
                  <span className="font-serif-display text-2xl text-[#C9A86A]/70">
                    𝄞
                  </span>
                  <span className="mt-1 text-[10px] tracking-[0.2em] text-[#F3EDE2]/45 uppercase">
                    Опус 62
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {matchedPairs.length === MEMORY_PAIRS.length && (
        <div className="rounded-xl border border-[#C9A86A]/50 bg-[#4A1624]/45 px-4 py-3 text-center text-xs text-[#F3EDE2]">
          Все шесть памятных пар найдены. Этюд засчитан!
        </div>
      )}
    </div>
  );
}
