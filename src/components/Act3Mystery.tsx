import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Check, KeyRound, SlidersHorizontal, Trophy} from 'lucide-react';
import type {Act3Tab, AppProgress} from '../types';
import {audioEngine} from '../utils/audioEngine';
import {isAct3Complete} from '../utils/progress';
import {EarQuizGame} from './games/EarQuizGame';
import {KaleidoscopeGame} from './games/KaleidoscopeGame';
import {MemoryGame} from './games/MemoryGame';
import {PianoSheetGame} from './games/PianoSheetGame';
import {PosterPuzzleGame} from './games/PosterPuzzleGame';

interface Act3MysteryProps {
  progress: AppProgress;
  shuffleNonce: number;
  onCompleteGame: (game: 'memory' | 'piano' | 'puzzle') => void;
  onOpenSettings: () => void;
  onBack: () => void;
}

export function Act3Mystery({
  progress,
  shuffleNonce,
  onCompleteGame,
  onOpenSettings,
  onBack,
}: Act3MysteryProps) {
  const [activeTab, setActiveTab] = useState<Act3Tab>('memory');
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  const hasKey = isAct3Complete(progress);
  const prevHasKeyRef = useRef(hasKey);

  useEffect(() => {
    if (!prevHasKeyRef.current && hasKey) {
      audioEngine.playVictoryChord();
      setShowCompleteModal(true);
    }
    prevHasKeyRef.current = hasKey;
  }, [hasKey]);

  useEffect(() => {
    const isPianoAudioActive = activeTab === 'piano' || activeTab === 'ear';
    audioEngine.setPianoSilence(isPianoAudioActive);
    return () => {
      if (isPianoAudioActive) {
        audioEngine.setPianoSilence(false);
      }
    };
  }, [activeTab]);

  const doneCount =
    (progress.act3Completed.memory ? 1 : 0) +
    (progress.act3Completed.piano ? 1 : 0) +
    (progress.act3Completed.puzzle ? 1 : 0);

  const tabs: Array<{id: Act3Tab; label: string; done?: boolean}> = [
    {id: 'memory', label: 'Этюды', done: progress.act3Completed.memory},
    {id: 'piano', label: 'С листа', done: progress.act3Completed.piano},
    {id: 'ear', label: 'На слух'},
    {id: 'puzzle', label: 'Афиша', done: progress.act3Completed.puzzle},
    {id: 'kaleidoscope', label: 'Узор'},
  ];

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
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-[11px] tracking-[0.16em] text-[#C9A86A] uppercase">
              Творческая мастерская
            </p>
            <p className="text-xs text-[#F3EDE2]/70 tabular-nums">
              {hasKey ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#C9A86A]">
                  <Check className="h-3.5 w-3.5" />
                  Этап завершён · 3/3
                </span>
              ) : (
                `Для ключа: ${doneCount} / 3`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Настройки музыки и квиза"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C9A86A]/30 bg-[#121A2C]/80 text-[#C9A86A] transition hover:border-[#C9A86A] hover:bg-[#172136]"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 5 Scrollable Workshop Tabs */}
      <div className="shrink-0 px-4 pt-3">
        <div
          role="tablist"
          aria-label="Разделы творческой мастерской"
          className="custom-scroll flex items-center gap-1 overflow-x-auto rounded-xl border border-[#C9A86A]/25 bg-[#0F1625] p-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-100 ${
                  active
                    ? 'border-[#C9A86A]/70 bg-[#4A1624] text-[#F3EDE2] shadow-sm'
                    : 'border-transparent text-[#F3EDE2]/70 hover:text-[#F3EDE2]'
                }`}
              >
                {tab.done && <Check className="h-3.5 w-3.5 text-[#C9A86A]" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Game Viewport */}
      <div className="custom-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6">
        {hasKey && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-[#C9A86A]/55 bg-gradient-to-r from-[#4A1624]/60 to-[#162035]/90 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
            <KeyRound className="h-4 w-4 shrink-0 text-[#C9A86A]" />
            Этап завершён! Третий Золотой ключ получен — Императорская ложа
            ждёт тебя.
          </div>
        )}

        {activeTab === 'memory' && (
          <MemoryGame
            completed={progress.act3Completed.memory}
            onComplete={() => onCompleteGame('memory')}
          />
        )}
        {activeTab === 'piano' && (
          <PianoSheetGame
            completed={progress.act3Completed.piano}
            shuffleMusic={progress.settings.shuffleMusic}
            shuffleNonce={shuffleNonce}
            onComplete={() => onCompleteGame('piano')}
          />
        )}
        {activeTab === 'ear' && (
          <EarQuizGame
            shuffleMusic={progress.settings.shuffleMusic}
            shuffleNonce={shuffleNonce}
          />
        )}
        {activeTab === 'puzzle' && (
          <PosterPuzzleGame
            completed={progress.act3Completed.puzzle}
            onComplete={() => onCompleteGame('puzzle')}
          />
        )}
        {activeTab === 'kaleidoscope' && <KaleidoscopeGame />}
      </div>

      {/* Stage 3 Completion Celebration Modal */}
      {showCompleteModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A12]/82 px-4 backdrop-blur-sm"
          onClick={() => setShowCompleteModal(false)}
        >
          <div
            role="dialog"
            aria-label="Третий акт завершён"
            className="w-full max-w-[390px] rounded-3xl border border-[#C9A86A] bg-gradient-to-b from-[#172136] to-[#0D1320] p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A86A]/65 bg-[#C9A86A]/18 text-[#C9A86A]">
              <Trophy className="h-7 w-7" />
            </div>

            <p className="mt-3 text-[11px] tracking-[0.22em] text-[#C9A86A] uppercase">
              Акт III · Этап завершён
            </p>
            <h3 className="font-serif-display mt-1 text-3xl font-semibold text-[#F3EDE2]">
              Тайна арии разгадана!
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#F3EDE2]/88">
              Парные этюды собраны, партитура исполнена и старинная афиша
              отреставрирована. Третий Золотой ключ у тебя!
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
                Остаться и сыграть ещё
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
