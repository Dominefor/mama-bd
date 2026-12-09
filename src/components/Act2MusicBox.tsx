import {useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  KeyRound,
  Play,
  ScrollText,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {IMAGE_CONFIG, MUSIC_BOX_HOTSPOTS, TRACKS} from '../data/content';
import type {MusicBoxHotspot} from '../types';
import {audioEngine} from '../utils/audioEngine';
import {ACT2_TOTAL_HOTSPOTS} from '../utils/progress';
import {CornerVignettes} from './CornerVignettes';
import {SmartImage} from './SmartImage';

interface Act2MusicBoxProps {
  openedIds: string[];
  onOpenHotspot: (hotspotId: string, trackId: string) => void;
  onDrawNote: () => void;
  onBack: () => void;
}

export function Act2MusicBox({
  openedIds,
  onOpenHotspot,
  onDrawNote,
  onBack,
}: Act2MusicBoxProps) {
  const [activeHotspot, setActiveHotspot] = useState<MusicBoxHotspot | null>(
    null
  );
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  const openedSet = new Set(openedIds);
  const openedCount = openedSet.size;
  const hasKey = openedCount >= ACT2_TOTAL_HOTSPOTS;
  const justCompletedPendingRef = useRef(false);

  const handleSelectHotspot = (spot: MusicBoxHotspot) => {
    if (!openedSet.has(spot.id) && openedCount + 1 >= ACT2_TOTAL_HOTSPOTS) {
      justCompletedPendingRef.current = true;
    }
    setActiveHotspot(spot);
    onOpenHotspot(spot.id, spot.trackId);
  };

  const handleCloseHotspotModal = () => {
    setActiveHotspot(null);
    if (justCompletedPendingRef.current) {
      justCompletedPendingRef.current = false;
      audioEngine.playVictoryChord();
      setShowCompleteModal(true);
    }
  };

  const activeTrack = activeHotspot
    ? TRACKS.find((t) => t.id === activeHotspot.trackId)
    : null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#C9A86A]/20 px-4 py-2.5">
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
            Ночная музыкальная шкатулка
          </p>
          <p className="text-xs text-[#F3EDE2]/70 tabular-nums">
            {hasKey ? (
              <span className="inline-flex items-center gap-1 font-medium text-[#C9A86A]">
                <Check className="h-3.5 w-3.5" />
                Этап завершён · {ACT2_TOTAL_HOTSPOTS}/{ACT2_TOTAL_HOTSPOTS}
              </span>
            ) : (
              `Открыто предметов: ${openedCount} / ${ACT2_TOTAL_HOTSPOTS}`
            )}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="custom-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6">
        <p className="mb-3 text-xs leading-relaxed text-[#F3EDE2]/75">
          Коснись пяти мерцающих предметов у вечернего петербургского окна,
          чтобы услышать мелодию и прочитать записку.
        </p>

        {hasKey && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-[#C9A86A]/55 bg-gradient-to-r from-[#4A1624]/60 to-[#162035]/90 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
            <span className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-[#C9A86A]" />
              Этап завершён! Все пять пластинок открыты, Второй ключ получен.
            </span>
          </div>
        )}

        {/* Interactive Window Scene with Vignettes & Warm Lamp Aura */}
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[#C9A86A]/35 shadow-xl">
          <SmartImage
            localSrc={IMAGE_CONFIG.windowSpb.local}
            fallbackSrc={IMAGE_CONFIG.windowSpb.fallback}
            alt="Вечернее окно над заснеженной Невой и Вантовым мостом"
            className="h-full w-full"
            imgClassName="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B101B]/55 via-transparent to-[#0B101B]/20" />
          <div
            aria-hidden="true"
            className="animate-lamp-glow pointer-events-none absolute top-[44%] left-[20%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,_rgba(244,196,116,0.22)_0%,_rgba(201,168,106,0.06)_50%,_transparent_75%)]"
          />
          <CornerVignettes insetClass="inset-2" />

          {/* 5 Shimmering Hotspots */}
          {MUSIC_BOX_HOTSPOTS.map((spot, idx) => {
            const isOpened = openedSet.has(spot.id);
            return (
              <button
                key={spot.id}
                type="button"
                aria-label={`${spot.label}: ${spot.itemTitle}`}
                onClick={() => handleSelectHotspot(spot)}
                style={{
                  left: `${spot.xPercent}%`,
                  top: `${spot.yPercent}%`,
                }}
                className="group absolute flex min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 items-center justify-center focus-visible:outline-none"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-sm transition ${
                    isOpened
                      ? 'border-[#C9A86A] bg-[#0B101B]/80 text-[#C9A86A]'
                      : 'animate-hotspot border-[#F3EDE2] bg-[#C9A86A]/85 text-[#0B101B]'
                  }`}
                >
                  {isOpened ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="text-xs font-bold tabular-nums">
                      {idx + 1}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Centered Draw-a-Note Button Below Active Hotspots */}
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onDrawNote}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#C9A86A]/55 bg-[#121A2C] px-5 py-2.5 text-sm font-medium text-[#C9A86A] shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition hover:border-[#C9A86A] hover:bg-[#192338] active:scale-[0.98]"
          >
            <ScrollText className="h-4 w-4 shrink-0" />
            Вытянуть тёплую записку
          </button>
        </div>

        {/* Accessible Quick-List Below Window */}
        <div className="mt-4 space-y-2">
          {MUSIC_BOX_HOTSPOTS.map((spot, idx) => {
            const isOpened = openedSet.has(spot.id);
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => handleSelectHotspot(spot)}
                className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  isOpened
                    ? 'border-[#C9A86A]/45 bg-[#141D30]/90 text-[#F3EDE2]'
                    : 'border-[#C9A86A]/20 bg-[#101727]/80 text-[#F3EDE2]/85 hover:border-[#C9A86A]/45'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#C9A86A]">
                    {idx + 1}. {spot.label}
                  </p>
                  <p className="truncate text-sm font-medium">
                    {spot.itemTitle}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#C9A86A]">
                  <Play className="h-3.5 w-3.5" />
                  {isOpened ? 'Открыто' : 'Слушать'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedication Card Modal */}
      {activeHotspot && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A12]/80 px-4 backdrop-blur-sm"
          onClick={handleCloseHotspotModal}
        >
          <div
            role="dialog"
            aria-label={activeHotspot.itemTitle}
            className="w-full max-w-[400px] rounded-3xl border border-[#C9A86A]/45 bg-[#101727] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#C9A86A]/20 pb-3">
              <div>
                <p className="text-xs text-[#C9A86A]">
                  {activeHotspot.label} · Пьеса {activeTrack?.number}
                </p>
                <h3 className="font-serif-display mt-0.5 text-2xl font-semibold text-[#F3EDE2]">
                  {activeHotspot.itemTitle}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Закрыть открытку"
                onClick={handleCloseHotspotModal}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#F3EDE2]/70 hover:text-[#F3EDE2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#F3EDE2]/92">
              {activeHotspot.dedication}
            </p>

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#C9A86A]/15 pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A]">
                <Sparkles className="h-3.5 w-3.5" />
                Звучит в плеере
              </span>
              <button
                type="button"
                onClick={handleCloseHotspotModal}
                className="min-h-[44px] rounded-xl bg-[#C9A86A] px-5 py-2 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage 2 Completion Celebration Modal */}
      {showCompleteModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A12]/82 px-4 backdrop-blur-sm"
          onClick={() => setShowCompleteModal(false)}
        >
          <div
            role="dialog"
            aria-label="Второй акт завершён"
            className="w-full max-w-[390px] rounded-3xl border border-[#C9A86A] bg-gradient-to-b from-[#172136] to-[#0D1320] p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A86A]/65 bg-[#C9A86A]/18 text-[#C9A86A]">
              <Trophy className="h-7 w-7" />
            </div>

            <p className="mt-3 text-[11px] tracking-[0.22em] text-[#C9A86A] uppercase">
              Акт II · Этап завершён
            </p>
            <h3 className="font-serif-display mt-1 text-3xl font-semibold text-[#F3EDE2]">
              Музыкальная шкатулка открыта!
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#F3EDE2]/88">
              Все пять памятных мелодий и записок у зимнего окна собраны!
              Второй Золотой ключ получен.
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onBack}
                className="min-h-[48px] w-full rounded-2xl bg-[#C9A86A] px-5 py-2.5 text-sm font-semibold text-[#0B101B] shadow-md transition hover:bg-[#D8BA80]"
              >
                Вернуться в фойе
              </button>
              <button
                type="button"
                onClick={() => setShowCompleteModal(false)}
                className="min-h-[44px] w-full rounded-2xl border border-[#C9A86A]/35 px-5 py-2 text-sm text-[#C9A86A] transition hover:border-[#C9A86A]"
              >
                Остаться у окна
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
