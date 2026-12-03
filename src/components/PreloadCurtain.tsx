import {useEffect, useRef, useState} from 'react';
import {Music, Sparkles, Volume2} from 'lucide-react';
import {audioEngine} from '../utils/audioEngine';
import {
  preloadCriticalAssets,
  warmRemainingAssets,
  type PreloadState,
} from '../utils/preloader';

interface PreloadCurtainProps {
  onReady: () => void;
}

export function PreloadCurtain({onReady}: PreloadCurtainProps) {
  const [state, setState] = useState<PreloadState>({
    percent: 4,
    stageLabel: 'Настраиваю фоновую музыку...',
    done: false,
  });
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const userInteractedRef = useRef(false);
  const completedRef = useRef(false);

  const finishAndEnter = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    audioEngine.startAmbient();
    warmRemainingAssets();
    onReady();
  };

  useEffect(() => {
    let active = true;

    void preloadCriticalAssets((next) => {
      if (!active) return;
      setState(next);
    }).then(async () => {
      if (!active) return;

      // If the user already tapped during loading, or browser allows autoplay, start immediately!
      if (userInteractedRef.current) {
        finishAndEnter();
        return;
      }

      const autoPlayed = await audioEngine.tryAutoStartAmbient();
      if (!active) return;

      if (autoPlayed) {
        completedRef.current = true;
        warmRemainingAssets();
        onReady();
      } else {
        // Mobile Safari/Chrome blocks sound until first tap; invite one warm tap so music plays at frame 0
        setNeedsTapToPlay(true);
      }
    });

    return () => {
      active = false;
    };
  }, [onReady]);

  const handleUserTap = () => {
    userInteractedRef.current = true;
    if (state.done || needsTapToPlay) {
      finishAndEnter();
    } else {
      // Prime Web Audio context during loading if user tapped early
      audioEngine.startAmbient();
    }
  };

  return (
    <div
      data-testid="preload-curtain"
      onClick={handleUserTap}
      className="relative flex h-full w-full cursor-pointer flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top,_#1B2842_0%,_#0B101B_62%,_#240E18_100%)] px-6 py-12 text-center select-none"
    >
      {/* Subtle Gilded Frame */}
      <div className="pointer-events-none absolute inset-4 rounded-[22px] border border-[#C9A86A]/20" />

      <div className="relative z-10 pt-4">
        <p className="text-[11px] tracking-[0.26em] text-[#C9A86A] uppercase">
          9 декабря · Санкт-Петербург
        </p>
        <p className="font-serif-display mt-2 text-lg text-[#C9A86A]/90 italic">
          Опус 62
        </p>
      </div>

      {/* Center Emblem + Loading Progress */}
      <div className="relative z-10 flex w-full max-w-[310px] flex-col items-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#C9A86A]/45 bg-[#121A2C]/90 shadow-[0_0_40px_rgba(201,168,106,0.2)]">
          {!state.done && (
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#C9A86A]"
              style={{animationDuration: '1.6s'}}
            />
          )}
          <Music
            className={`h-8 w-8 text-[#C9A86A] transition-transform duration-500 ${
              state.done ? 'scale-110' : 'animate-pulse'
            }`}
          />
        </div>

        <h1 className="font-serif-display mt-6 text-2xl leading-snug font-semibold text-[#F3EDE2]">
          {state.done
            ? 'Зал готов к открытию'
            : 'Подожди немного, мамочка — сейчас всё загружу'}
        </h1>

        <p className="mt-2 min-h-[20px] text-xs text-[#F3EDE2]/75">
          {needsTapToPlay
            ? 'Нажми на кнопку, чтобы сразу зазвучала музыка и открылось зимнее окно'
            : state.stageLabel}
        </p>

        {/* Smooth Progress Runner */}
        <div className="mt-5 w-full">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3EDE2]/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#A68246] via-[#E1C182] to-[#C9A86A] transition-[width] duration-200 ease-out"
              style={{width: `${state.percent}%`}}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#C9A86A]/85 tabular-nums">
            <span>{state.done ? 'Загружено' : 'Подготовка'}</span>
            <span>{state.percent}%</span>
          </div>
        </div>
      </div>

      {/* Bottom Action */}
      <div className="relative z-10 w-full max-w-[300px] pb-2">
        {needsTapToPlay ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finishAndEnter();
            }}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A86A] bg-[#C9A86A] px-6 py-3 text-base font-semibold text-[#0B101B] shadow-[0_8px_28px_rgba(201,168,106,0.35)] transition hover:bg-[#D8BA80] active:scale-[0.98]"
          >
            <Volume2 className="h-4 w-4" />
            Войти в зимний вечер
          </button>
        ) : (
          <p className="inline-flex items-center justify-center gap-1.5 text-xs text-[#F3EDE2]/55">
            <Sparkles className="h-3.5 w-3.5 text-[#C9A86A]/75" />
            Готовим звук и фотографии...
          </p>
        )}
      </div>
    </div>
  );
}
