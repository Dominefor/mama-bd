import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  ChevronRight,
  Disc3,
  Headphones,
  Play,
  Square,
  Sparkles,
} from 'lucide-react';
import {COMPOSER_PRAISES, PIANO_ROUNDS} from '../../data/content';
import type {PianoRound} from '../../types';
import {audioEngine} from '../../utils/audioEngine';
import {resolveAssetUrl} from '../../utils/mediaRegistry';
import {
  buildOrderedDeck,
  createEarQuizQuestionForRound,
  getDurationMs,
  type EarQuizQuestion,
} from '../../utils/pianoLogic';

const SNIPPET_NOTE_LIMIT = 12;

interface EarQuizGameProps {
  shuffleMusic: boolean;
  shuffleNonce: number;
}

export function EarQuizGame({shuffleMusic, shuffleNonce}: EarQuizGameProps) {
  const [deck, setDeck] = useState<PianoRound[]>(() =>
    buildOrderedDeck(PIANO_ROUNDS, shuffleMusic)
  );
  const [deckCursor, setDeckCursor] = useState(0);
  const [question, setQuestion] = useState<EarQuizQuestion>(() =>
    createEarQuizQuestionForRound(PIANO_ROUNDS, deck[0])
  );
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [playedCount, setPlayedCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [snippetStep, setSnippetStep] = useState(0);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const timersRef = useRef<number[]>([]);
  const didMountDeckRef = useRef(false);

  const snippetNotes = useMemo(
    () => question.round.sequence.slice(0, SNIPPET_NOTE_LIMIT),
    [question.round]
  );

  const clearPlaybackTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const stopSnippet = useCallback(() => {
    clearPlaybackTimers();
    setIsPlaying(false);
    setSnippetStep(0);
  }, [clearPlaybackTimers]);

  useEffect(() => {
    if (!didMountDeckRef.current) {
      didMountDeckRef.current = true;
      return;
    }
    stopSnippet();
    const nextDeck = buildOrderedDeck(PIANO_ROUNDS, shuffleMusic);
    setDeck(nextDeck);
    setDeckCursor(0);
    setQuestion(createEarQuizQuestionForRound(PIANO_ROUNDS, nextDeck[0]));
    setSelectedRoundId(null);
    setPortraitFailed(false);
  }, [shuffleMusic, shuffleNonce, stopSnippet]);

  const playSnippet = useCallback(
    (round: PianoRound) => {
      clearPlaybackTimers();
      const notes = round.sequence.slice(0, SNIPPET_NOTE_LIMIT);
      if (notes.length === 0) return;

      setIsPlaying(true);
      setSnippetStep(0);

      let elapsedMs = 40;
      notes.forEach((note, idx) => {
        const dur = round.durations[idx] ?? '4';
        const durMs = getDurationMs(dur, round.tempoBpm);
        const sustainSec = Math.max(0.5, Math.min(2.4, (durMs / 1000) * 1.15));

        const t = window.setTimeout(() => {
          setSnippetStep(idx + 1);
          audioEngine.playPianoNote(note, sustainSec);
        }, elapsedMs);

        timersRef.current.push(t);
        elapsedMs += durMs;
      });

      const endTimer = window.setTimeout(() => {
        setIsPlaying(false);
        setSnippetStep(0);
      }, elapsedMs + 220);

      timersRef.current.push(endTimer);
    },
    [clearPlaybackTimers]
  );

  // Auto-play snippet delicately whenever a new round loads, clean up on unmount
  useEffect(() => {
    const startTimer = window.setTimeout(() => {
      playSnippet(question.round);
    }, 220);

    return () => {
      window.clearTimeout(startTimer);
      clearPlaybackTimers();
    };
  }, [question.round, playSnippet, clearPlaybackTimers]);

  const handleSelectOption = (choiceId: string) => {
    if (selectedRoundId !== null) return;
    setSelectedRoundId(choiceId);
    setPlayedCount((c) => c + 1);

    if (choiceId === question.round.id) {
      setScore((s) => s + 1);
      audioEngine.playVictoryChord();
    }
  };

  const handleNextQuestion = () => {
    stopSnippet();
    const nextCursor = deckCursor + 1;
    let targetDeck = deck;
    let resolvedCursor = nextCursor;

    if (nextCursor >= deck.length) {
      targetDeck = buildOrderedDeck(PIANO_ROUNDS, shuffleMusic);
      if (targetDeck.length > 1 && targetDeck[0].id === question.round.id) {
        targetDeck = [targetDeck[1], targetDeck[0], ...targetDeck.slice(2)];
      }
      setDeck(targetDeck);
      resolvedCursor = 0;
    }

    setDeckCursor(resolvedCursor);
    setQuestion(
      createEarQuizQuestionForRound(PIANO_ROUNDS, targetDeck[resolvedCursor])
    );
    setSelectedRoundId(null);
    setPortraitFailed(false);
  };

  const isAnswered = selectedRoundId !== null;
  const isCorrect = selectedRoundId === question.round.id;
  const praise = COMPOSER_PRAISES[question.round.composerKey];
  const progressPercent =
    isPlaying && snippetNotes.length > 0
      ? Math.round((snippetStep / snippetNotes.length) * 100)
      : 0;

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Угадай пьесу на слух
          </h3>
          <p className="text-xs text-[#F3EDE2]/65 tabular-nums">
            Мелодия {deckCursor + 1} из {deck.length}
            {shuffleMusic && ' · вперемешку'}
          </p>
        </div>
        <div className="rounded-xl border border-[#C9A86A]/35 bg-[#121A2C] px-3 py-1.5 text-right tabular-nums">
          <p className="text-[10px] tracking-wider text-[#C9A86A] uppercase">
            Угадано
          </p>
          <p className="text-sm font-semibold text-[#F3EDE2]">
            {score}
            {playedCount > 0 ? ` / ${playedCount}` : ''}
          </p>
        </div>
      </div>

      {/* Gilded Disc Snippet Player */}
      <div className="rounded-2xl border border-[#C9A86A]/35 bg-gradient-to-br from-[#162035] via-[#101726] to-[#26111B] p-4 shadow-inner">
        <div className="flex items-center gap-3.5">
          <div
            className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#C9A86A]/65 bg-[#0B101B] text-[#C9A86A] shadow-[0_0_24px_rgba(201,168,106,0.22)] ${
              isPlaying ? 'motion-safe:animate-pulse' : ''
            }`}
          >
            {isPlaying ? (
              <Disc3 className="h-7 w-7 motion-safe:animate-[spin_5s_linear_infinite]" />
            ) : (
              <Headphones className="h-6 w-6" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] tracking-[0.16em] text-[#C9A86A] uppercase">
              {isPlaying ? 'Звучит фрагмент' : 'Музыкальная загадка'}
            </p>
            <p className="font-serif-display truncate text-lg font-semibold text-[#F3EDE2]">
              {isAnswered
                ? `${question.round.composer} — ${question.round.piece}`
                : 'Прислушайся к роялю…'}
            </p>
            {/* Progress Track */}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B101B]/80">
              <div
                className="h-full rounded-full bg-[#C9A86A] transition-all duration-150"
                style={{width: `${isPlaying ? progressPercent : isAnswered ? 100 : 0}%`}}
              />
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={stopSnippet}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/55 bg-[#4A1624]/60 px-4 text-xs font-semibold text-[#F3EDE2] transition hover:bg-[#4A1624]"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Остановить
            </button>
          ) : (
            <button
              type="button"
              onClick={() => playSnippet(question.round)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C9A86A] px-4 text-xs font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Прослушать ещё раз
            </button>
          )}
        </div>
      </div>

      {/* 4 Choice Buttons */}
      <div className="space-y-2" role="group" aria-label="Варианты мелодии">
        {question.choices.map((choice) => {
          const isThisChoice = selectedRoundId === choice.id;
          const isTarget = choice.id === question.round.id;

          let cardClass =
            'border-[#C9A86A]/25 bg-[#121A2C]/85 text-[#F3EDE2] hover:border-[#C9A86A]/60';
          if (isAnswered) {
            if (isTarget) {
              cardClass =
                'border-[#C9A86A] bg-[#C9A86A]/18 text-[#F3EDE2] shadow-[0_0_18px_rgba(201,168,106,0.18)]';
            } else if (isThisChoice) {
              cardClass =
                'border-[#8E354A] bg-[#4A1624]/65 text-[#F3EDE2]/80';
            } else {
              cardClass =
                'border-[#C9A86A]/10 bg-[#0D1320]/60 text-[#F3EDE2]/45';
            }
          }

          return (
            <button
              key={choice.id}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectOption(choice.id)}
              className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition active:scale-[0.99] ${cardClass}`}
            >
              <div className="min-w-0">
                <p className="font-serif-display truncate text-base leading-tight font-semibold">
                  {choice.piece}
                </p>
                <p className="truncate text-[11px] text-[#C9A86A]">
                  {choice.composer}
                </p>
              </div>
              {isAnswered && isTarget && (
                <Check className="h-4 w-4 shrink-0 text-[#C9A86A]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Reveal Card after Answer */}
      {isAnswered && (
        <div className="rounded-2xl border border-[#C9A86A]/45 bg-[#12192A]/95 p-4">
          <div className="flex items-start gap-3">
            {praise && !portraitFailed && (
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#C9A86A]/70 bg-[#0B101B]">
                <img
                  src={resolveAssetUrl(praise.portraitLocal)}
                  alt={praise.name}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[#C9A86A] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                {isCorrect ? 'Безупречный слух!' : 'Отгадка'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#F3EDE2]/90">
                {question.round.congratulation}
              </p>
              <p className="mt-1 text-xs text-[#C9A86A]/85 italic">
                {question.round.tonality}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextQuestion}
            className="mt-3.5 inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#C9A86A] px-4 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
          >
            Следующая мелодия
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
