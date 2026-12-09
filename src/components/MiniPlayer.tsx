import {useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  BookOpen,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {TRACKS} from '../data/content';
import type {PlayerSnapshot} from '../utils/audioEngine';

interface MiniPlayerProps {
  player: PlayerSnapshot;
  onTogglePlay: (trackId?: string) => void;
  onSelectTrack: (trackId: string) => void;
  onSeek: (seconds: number) => void;
  onToggleBgmMute: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function MiniPlayer({
  player,
  onTogglePlay,
  onSelectTrack,
  onSeek,
  onToggleBgmMute,
}: MiniPlayerProps) {
  const [expanded, setExpanded] = useState(false);
  const [showLibretto, setShowLibretto] = useState(false);

  const activeTrack =
    TRACKS.find((t) => t.id === player.currentTrackId) ?? TRACKS[0];
  const activeIdx = TRACKS.findIndex((t) => t.id === activeTrack.id);

  const handlePrev = () => {
    const prev = TRACKS[(activeIdx - 1 + TRACKS.length) % TRACKS.length];
    onSelectTrack(prev.id);
  };

  const handleNext = () => {
    const next = TRACKS[(activeIdx + 1) % TRACKS.length];
    onSelectTrack(next.id);
  };

  const pct =
    player.durationSec > 0
      ? Math.min(100, (player.progressSec / player.durationSec) * 100)
      : 0;

  return (
    <>
      {/* Expanded Player Sheet */}
      {expanded && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#070A12]/75 backdrop-blur-sm"
          onClick={() => setExpanded(false)}
        >
          <div
            role="dialog"
            aria-label="Музыкальная программка"
            className="pb-safe w-full max-w-[440px] rounded-t-3xl border-t border-[#C9A86A]/35 bg-[#0F1626] px-5 pt-3 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#C9A86A]/35" />

            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <p className="text-[11px] tracking-[0.2em] text-[#C9A86A] uppercase">
                  Пластинка · Номер {activeTrack.number}
                </p>
                <h3 className="font-serif-display text-2xl font-semibold text-[#F3EDE2]">
                  {activeTrack.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Свернуть плеер"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#C9A86A]/25 text-[#F3EDE2]/80 transition hover:border-[#C9A86A]/60"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            {/* Mode tabs: Плейлист / Либретто */}
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[#C9A86A]/20 bg-[#0B101B] p-1">
              <button
                type="button"
                onClick={() => setShowLibretto(false)}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition ${
                  !showLibretto
                    ? 'bg-[#4A1624] text-[#F3EDE2]'
                    : 'text-[#F3EDE2]/70 hover:text-[#F3EDE2]'
                }`}
              >
                Пластинки (5)
              </button>
              <button
                type="button"
                onClick={() => setShowLibretto(true)}
                className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition ${
                  showLibretto
                    ? 'bg-[#4A1624] text-[#F3EDE2]'
                    : 'text-[#F3EDE2]/70 hover:text-[#F3EDE2]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Либретто
              </button>
            </div>

            {showLibretto ? (
              <div className="custom-scroll mb-4 max-h-56 overflow-y-auto rounded-2xl border border-[#C9A86A]/20 bg-[#0B101B]/80 p-4">
                <p className="font-serif-display mb-2 text-lg text-[#C9A86A] italic">
                  {activeTrack.librettoTitle}
                </p>
                <div className="space-y-1.5 text-sm leading-relaxed text-[#F3EDE2]/90">
                  {activeTrack.libretto.map((line, i) =>
                    line === '' ? (
                      <div key={i} className="h-2" />
                    ) : (
                      <p key={i}>{line}</p>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="custom-scroll mb-4 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {TRACKS.map((track) => {
                  const isCurrent = track.id === activeTrack.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onSelectTrack(track.id)}
                      className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition ${
                        isCurrent
                          ? 'border-[#C9A86A]/60 bg-[#4A1624]/45 text-[#F3EDE2]'
                          : 'border-[#C9A86A]/10 bg-[#0B101B]/60 text-[#F3EDE2]/80 hover:border-[#C9A86A]/35'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {track.number}. {track.title}
                        </p>
                        <p className="truncate text-xs text-[#F3EDE2]/55">
                          {track.subtitle}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-[#C9A86A] tabular-nums">
                        {isCurrent && player.isPlaying
                          ? 'Звучит'
                          : track.durationLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Background Ambient Track Toggle (separate from piano & UI sounds) */}
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-[#C9A86A]/20 bg-[#0B101B]/70 px-3.5 py-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F3EDE2]">
                  Фоновая мелодия
                </p>
                <p className="text-[11px] text-[#F3EDE2]/60">
                  {player.pianoSilence
                    ? 'Стихла на время игры на фортепиано'
                    : player.bgmMuted
                      ? 'Выключена (рояль и звуки кнопок работают)'
                      : 'Звучит тихо на фоне'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleBgmMute}
                aria-pressed={!player.bgmMuted}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                  player.bgmMuted
                    ? 'border-[#C9A86A]/25 bg-[#121A2B] text-[#F3EDE2]/70 hover:border-[#C9A86A]/55'
                    : 'border-[#C9A86A]/65 bg-[#4A1624]/70 text-[#F3EDE2]'
                }`}
              >
                {player.bgmMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    Выкл
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#C9A86A]" />
                    Вкл
                  </>
                )}
              </button>
            </div>

            {/* Scrubber & transport */}
            <div className="space-y-2 border-t border-[#C9A86A]/15 pt-3">
              <div className="flex items-center gap-2 text-[11px] text-[#F3EDE2]/65 tabular-nums">
                <span>{formatTime(player.progressSec)}</span>
                <input
                  type="range"
                  aria-label="Перемотка трека"
                  min={0}
                  max={player.durationSec || 180}
                  value={Math.min(player.progressSec, player.durationSec || 180)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-[#C9A86A]"
                />
                <span>{formatTime(player.durationSec)}</span>
              </div>

              <div className="flex items-center justify-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Предыдущая композиция"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#F3EDE2]/80 hover:text-[#C9A86A]"
                >
                  <SkipBack className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePlay(activeTrack.id)}
                  aria-label={
                    player.isPlaying ? 'Пауза' : 'Воспроизвести композицию'
                  }
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A86A] bg-[#C9A86A] text-[#0B101B] transition active:scale-95"
                >
                  {player.isPlaying ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="ml-0.5 h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Следующая композиция"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#F3EDE2]/80 hover:text-[#C9A86A]"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Gold Mini-Player Bar (<= 58px for mobile sticky cap) */}
      <div className="pb-safe relative z-30 shrink-0 border-t border-[#C9A86A]/35 bg-[#0F1625]/95 backdrop-blur-md">
        <div
          className="h-[2px] bg-[#C9A86A]/85 transition-all duration-300"
          style={{width: `${pct}%`}}
        />
        <div className="flex h-[54px] items-center justify-between gap-2 px-3">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Открыть музыкальный плеер и либретто"
            className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C9A86A]/45 bg-[#4A1624]/60 text-[#C9A86A]">
              <Music className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[#F3EDE2]">
                {activeTrack.number}. {activeTrack.title}
              </p>
              <p className="truncate text-[11px] text-[#C9A86A]/85">
                {player.isLoading
                  ? 'Загрузка мелодии...'
                  : player.isPlaying
                    ? 'Играет · Открыть либретто'
                    : player.pianoSilence
                      ? 'Пауза для игры на фортепиано'
                      : player.bgmMuted
                        ? 'Фон выкл. · Выбрать трек'
                        : 'Ночной ноктюрн · Выбрать трек'}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleBgmMute}
              aria-label={
                player.bgmMuted
                  ? 'Включить фоновую мелодию'
                  : 'Выключить фоновую мелодию'
              }
              aria-pressed={!player.bgmMuted}
              className={`inline-flex min-h-[40px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap transition ${
                player.bgmMuted || player.pianoSilence
                  ? 'border-[#C9A86A]/25 text-[#F3EDE2]/55 hover:border-[#C9A86A]/50 hover:text-[#F3EDE2]'
                  : 'border-[#C9A86A]/45 bg-[#C9A86A]/10 text-[#C9A86A] hover:bg-[#C9A86A]/20'
              }`}
            >
              {player.bgmMuted ? (
                <VolumeX className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
              )}
              Фон
            </button>
            <button
              type="button"
              onClick={() => onTogglePlay(activeTrack.id)}
              aria-label={player.isPlaying ? 'Поставить на паузу' : 'Играть'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#C9A86A] transition hover:bg-[#C9A86A]/15"
            >
              {player.isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Развернуть плеер"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#F3EDE2]/75 transition hover:text-[#F3EDE2]"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
