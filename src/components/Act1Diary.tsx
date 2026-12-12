import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {QUIZ_QUESTIONS} from '../data/content';
import {audioEngine} from '../utils/audioEngine';
import {buildOrderedDeck} from '../utils/pianoLogic';
import {ACT1_MIN_QUESTIONS_FOR_KEY} from '../utils/progress';
import {SmartImage} from './SmartImage';

interface Act1DiaryProps {
  answers: Record<number, number>;
  shuffleQuiz: boolean;
  shuffleNonce: number;
  onAnswer: (questionId: number, optionIndex: number) => void;
  onOpenSettings: () => void;
  onBack: () => void;
}

export function Act1Diary({
  answers,
  shuffleQuiz,
  shuffleNonce,
  onAnswer,
  onOpenSettings,
  onBack,
}: Act1DiaryProps) {
  const orderedQuestions = useMemo(
    () => buildOrderedDeck(QUIZ_QUESTIONS, shuffleQuiz),
    [shuffleQuiz, shuffleNonce]
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const [currentIdx, setCurrentIdx] = useState(() => {
    const firstUnanswered = orderedQuestions.findIndex(
      (q) => answers[q.id] === undefined
    );
    return firstUnanswered >= 0 ? firstUnanswered : 0;
  });

  const didMountDeckRef = useRef(false);
  useEffect(() => {
    if (!didMountDeckRef.current) {
      didMountDeckRef.current = true;
      return;
    }
    const latestAnswers = answersRef.current;
    const firstUnanswered = orderedQuestions.findIndex(
      (q) => latestAnswers[q.id] === undefined
    );
    setCurrentIdx(firstUnanswered >= 0 ? firstUnanswered : 0);
  }, [orderedQuestions]);

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;
  const hasKey = answeredCount >= ACT1_MIN_QUESTIONS_FOR_KEY;
  const isFullyDone = answeredCount >= QUIZ_QUESTIONS.length;

  const [celebrationKind, setCelebrationKind] = useState<
    'key' | 'completed' | null
  >(null);
  const prevAnsweredRef = useRef(answeredCount);

  useEffect(() => {
    const prev = prevAnsweredRef.current;
    prevAnsweredRef.current = answeredCount;

    if (prev < QUIZ_QUESTIONS.length && answeredCount === QUIZ_QUESTIONS.length) {
      audioEngine.playVictoryChord();
      setCelebrationKind('completed');
    } else if (
      prev < ACT1_MIN_QUESTIONS_FOR_KEY &&
      answeredCount >= ACT1_MIN_QUESTIONS_FOR_KEY
    ) {
      audioEngine.playVictoryChord();
      setCelebrationKind('key');
    }
  }, [answeredCount]);

  const activeTabRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [currentIdx, orderedQuestions]);

  const question = orderedQuestions[currentIdx] ?? orderedQuestions[0];
  const selectedIdx = answers[question.id];
  const isAnswered = selectedIdx !== undefined;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Compact Top Navigation */}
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
              Петербургский дневник
            </p>
            <p className="text-xs text-[#F3EDE2]/70 tabular-nums">
              {isFullyDone ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#C9A86A]">
                  <Check className="h-3.5 w-3.5" />
                  Этап завершён · {QUIZ_QUESTIONS.length}/{QUIZ_QUESTIONS.length}
                </span>
              ) : (
                <>
                  Ответов: {answeredCount} / {QUIZ_QUESTIONS.length}
                  {shuffleQuiz && ' · вперемешку'}
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Настройки квиза"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C9A86A]/30 bg-[#121A2C]/80 text-[#C9A86A] transition hover:border-[#C9A86A] hover:bg-[#172136]"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="custom-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6">
        {/* Route Points Navigator */}
        <div
          aria-label="Точки маршрута"
          className="custom-scroll mb-2 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {orderedQuestions.map((q, idx) => {
            const done = answers[q.id] !== undefined;
            const active = idx === currentIdx;
            return (
              <button
                key={q.id}
                ref={active ? activeTabRef : undefined}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                aria-label={`Вопрос ${q.id}: ${q.title}`}
                className={`flex h-9 min-w-[38px] shrink-0 items-center justify-center rounded-lg border px-1.5 text-xs font-medium tabular-nums transition ${
                  active
                    ? 'border-[#C9A86A] bg-[#C9A86A] text-[#0B101B]'
                    : done
                      ? 'border-[#C9A86A]/50 bg-[#4A1624]/60 text-[#F3EDE2]'
                      : 'border-[#C9A86A]/20 bg-[#11192A]/70 text-[#F3EDE2]/65 hover:border-[#C9A86A]/45'
                }`}
              >
                {q.id}
              </button>
            );
          })}
        </div>

        {/* Quick Prev / Next Sheet Controls */}
        <div className="mb-3 flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C9A86A]/25 bg-[#11192A]/75 px-2.5 text-[#C9A86A] transition hover:border-[#C9A86A]/60 disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Предыдущий
          </button>
          <span className="text-[11px] tracking-wider text-[#F3EDE2]/60 tabular-nums">
            Лист {currentIdx + 1} из {orderedQuestions.length}
          </span>
          <button
            type="button"
            disabled={currentIdx >= orderedQuestions.length - 1}
            onClick={() =>
              setCurrentIdx((i) =>
                Math.min(orderedQuestions.length - 1, i + 1)
              )
            }
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C9A86A]/25 bg-[#11192A]/75 px-2.5 text-[#C9A86A] transition hover:border-[#C9A86A]/60 disabled:opacity-35"
          >
            Следующий
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Completion / Key Status Banner */}
        {isFullyDone ? (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-[#C9A86A]/65 bg-gradient-to-r from-[#4A1624]/65 to-[#162035]/90 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
            <span className="flex items-center gap-2">
              <Trophy className="h-4 w-4 shrink-0 text-[#C9A86A]" />
              <span>
                Этап завершён! Все {QUIZ_QUESTIONS.length} историй открыты (верно:{' '}
                {correctCount}/{QUIZ_QUESTIONS.length}).
              </span>
            </span>
            <button
              type="button"
              onClick={() => setCelebrationKind('completed')}
              className="shrink-0 font-semibold text-[#C9A86A] underline underline-offset-4"
            >
              Итог
            </button>
          </div>
        ) : (
          hasKey && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-[#C9A86A]/45 bg-[#4A1624]/45 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
              <span className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 shrink-0 text-[#C9A86A]" />
                Первый Золотой ключ получен! Можно читать дальше или вернуться
                в фойе.
              </span>
            </div>
          )
        )}

        {/* Photo / Engraving Card */}
        <SmartImage
          key={question.id}
          localSrc={question.localImage}
          fallbackSrc={question.fallbackImage}
          alt={question.title}
          caption={question.title}
          roman={question.roman}
          motif={question.engravingMotif}
          className="aspect-[16/10] w-full rounded-2xl border border-[#C9A86A]/25"
        />

        {/* Unboxed Editorial Metadata */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#C9A86A]">
          <span>Лист {question.roman}</span>
          <span aria-hidden="true">·</span>
          <span>{question.location}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#F3EDE2]/65">{question.era}</span>
        </div>

        <h2 className="font-serif-display mt-1 text-2xl leading-snug font-semibold text-[#F3EDE2]">
          {question.title}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#F3EDE2]/90">
          {question.question}
        </p>

        {/* 4 Option Buttons */}
        <div className="mt-4 space-y-2.5">
          {question.options.map((opt, idx) => {
            const isChosen = selectedIdx === idx;
            const isCorrect = idx === question.correctIndex;

            let btnStyle =
              'border-[#C9A86A]/25 bg-[#121A2C]/85 text-[#F3EDE2]/90 hover:border-[#C9A86A]/55';
            if (isAnswered) {
              if (isCorrect) {
                btnStyle =
                  'border-[#C9A86A] bg-[#C9A86A]/18 text-[#F3EDE2]';
              } else if (isChosen) {
                btnStyle =
                  'border-[#8E354A] bg-[#4A1624]/60 text-[#F3EDE2]/80';
              } else {
                btnStyle =
                  'border-[#C9A86A]/10 bg-[#0F1524]/50 text-[#F3EDE2]/45';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onAnswer(question.id, idx)}
                className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm leading-snug transition active:scale-[0.99] ${btnStyle}`}
              >
                <span>{opt}</span>
                {isAnswered && isCorrect && (
                  <Check className="h-4 w-4 shrink-0 text-[#C9A86A]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Historical Fact Explanation */}
        {isAnswered && (
          <div className="mt-4 rounded-2xl border border-[#C9A86A]/35 bg-[#12192A]/95 p-4">
            <p className="text-xs font-medium tracking-wider text-[#C9A86A] uppercase">
              {selectedIdx === question.correctIndex
                ? 'Точно в ноту'
                : 'Любопытная деталь'}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#F3EDE2]/90">
              {question.fact}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#C9A86A]/15 pt-3">
              {currentIdx < orderedQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#C9A86A] px-4 py-2 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
                >
                  Следующий лист
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCelebrationKind('completed')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#C9A86A] px-4 py-2 text-sm font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
                >
                  <Sparkles className="h-4 w-4" />
                  Завершить дневник
                </button>
              )}
              <span className="text-xs text-[#F3EDE2]/55 tabular-nums">
                {currentIdx + 1} / {orderedQuestions.length}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Stage Celebration / Key Earned Modal */}
      {celebrationKind && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A12]/82 px-4 backdrop-blur-sm"
          onClick={() => setCelebrationKind(null)}
        >
          <div
            role="dialog"
            aria-label={
              celebrationKind === 'completed'
                ? 'Первый акт завершён'
                : 'Первый Золотой ключ получен'
            }
            className="w-full max-w-[390px] rounded-3xl border border-[#C9A86A] bg-gradient-to-b from-[#172136] to-[#0D1320] p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A86A]/65 bg-[#C9A86A]/18 text-[#C9A86A]">
              {celebrationKind === 'completed' ? (
                <Trophy className="h-7 w-7" />
              ) : (
                <KeyRound className="h-7 w-7" />
              )}
            </div>

            <p className="mt-3 text-[11px] tracking-[0.22em] text-[#C9A86A] uppercase">
              {celebrationKind === 'completed'
                ? 'Акт I · Этап завершён'
                : 'Первый Золотой ключ'}
            </p>
            <h3 className="font-serif-display mt-1 text-3xl font-semibold text-[#F3EDE2]">
              {celebrationKind === 'completed'
                ? 'Петербургский дневник пройден!'
                : 'Ключ уже в твоих руках!'}
            </h3>

            {celebrationKind === 'completed' ? (
              <p className="mt-2.5 text-sm leading-relaxed text-[#F3EDE2]/88">
                Мамочка, ты открыла все {QUIZ_QUESTIONS.length} историй
                петербургского маршрута (точных ответов:{' '}
                <strong className="text-[#C9A86A]">
                  {correctCount} из {QUIZ_QUESTIONS.length}
                </strong>
                ). Первый Золотой ключ сияет — впереди музыкальная шкатулка и
                императорская ложа!
              </p>
            ) : (
              <p className="mt-2.5 text-sm leading-relaxed text-[#F3EDE2]/88">
                Ты ответила на 5 вопросов и открыла Первый Золотой ключ! Можно
                продолжить читать остальные истории о любимом городе или прямо
                сейчас вернуться в фойе.
              </p>
            )}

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
                onClick={() => setCelebrationKind(null)}
                className="min-h-[44px] w-full rounded-2xl border border-[#C9A86A]/35 px-5 py-2 text-sm text-[#C9A86A] transition hover:border-[#C9A86A]"
              >
                {celebrationKind === 'completed'
                  ? 'Перечитать истории'
                  : 'Продолжить дневник'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
