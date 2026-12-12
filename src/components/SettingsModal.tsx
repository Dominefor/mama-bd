import {useEffect, useState} from 'react';
import {
  Check,
  Music2,
  RotateCcw,
  ScrollText,
  Shuffle,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {PIANO_ROUNDS, QUIZ_QUESTIONS} from '../data/content';
import type {AppSettings} from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  answeredQuizCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onReshuffleNow: () => void;
  onResetQuizAnswers: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  answeredQuizCount,
  onUpdateSettings,
  onReshuffleNow,
  onResetQuizAnswers,
  onClose,
}: SettingsModalProps) {
  const [confirmResetQuiz, setConfirmResetQuiz] = useState(false);
  const [justResetNotice, setJustResetNotice] = useState(false);
  const [justShuffledNotice, setJustShuffledNotice] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmResetQuiz(false);
      setJustResetNotice(false);
      setJustShuffledNotice(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const totalQuestions = QUIZ_QUESTIONS.length;
  const totalPieces = PIANO_ROUNDS.length;

  const handleConfirmResetQuiz = () => {
    onResetQuizAnswers();
    setConfirmResetQuiz(false);
    setJustResetNotice(true);
    window.setTimeout(() => setJustResetNotice(false), 2400);
  };

  const handleReshuffleClick = () => {
    onReshuffleNow();
    setJustShuffledNotice(true);
    window.setTimeout(() => setJustShuffledNotice(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/82 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Настройки квиза и музыки"
        onClick={(e) => e.stopPropagation()}
        className="custom-scroll relative max-h-[88dvh] w-full max-w-[400px] overflow-y-auto rounded-3xl border border-[#C9A86A]/65 bg-gradient-to-b from-[#172136] via-[#101727] to-[#0B101B] p-5 text-[#F3EDE2] shadow-[0_24px_64px_rgba(0,0,0,0.8)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#C9A86A]/20 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C9A86A]/45 bg-[#C9A86A]/15 text-[#C9A86A]">
              <SlidersHorizontal className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-[11px] tracking-[0.18em] text-[#C9A86A] uppercase">
                Параметры игры
              </p>
              <h2 className="font-serif-display text-2xl leading-tight font-semibold text-[#F3EDE2]">
                Настройки
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F3EDE2]/65 transition hover:bg-[#C9A86A]/15 hover:text-[#F3EDE2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Quiz Settings Section */}
          <section className="rounded-2xl border border-[#C9A86A]/25 bg-[#0F1627]/85 p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-[#C9A86A] uppercase">
              <ScrollText className="h-3.5 w-3.5" />
              <span>Квиз · {totalQuestions} историй</span>
            </div>

            {/* Shuffle Quiz Toggle */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#F3EDE2]">
                  Вопросы вперемешку
                </p>
                <p className="mt-0.5 text-xs leading-snug text-[#F3EDE2]/62">
                  Новый случайный порядок при каждом запуске
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.shuffleQuiz}
                aria-label="Перемешивать вопросы квиза при каждом запуске"
                onClick={() =>
                  onUpdateSettings({shuffleQuiz: !settings.shuffleQuiz})
                }
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                  settings.shuffleQuiz
                    ? 'border-[#C9A86A] bg-[#C9A86A]'
                    : 'border-[#C9A86A]/35 bg-[#0B101B]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full transition-transform ${
                    settings.shuffleQuiz
                      ? 'translate-x-7 bg-[#0B101B]'
                      : 'translate-x-1 bg-[#C9A86A]/75'
                  }`}
                />
              </button>
            </div>

            {/* Reset Answered Quiz Questions */}
            <div className="mt-3.5 border-t border-[#C9A86A]/15 pt-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[#F3EDE2]/70">
                <span>Отвечено вопросов:</span>
                <span className="font-semibold text-[#C9A86A] tabular-nums">
                  {answeredQuizCount} / {totalQuestions}
                </span>
              </div>

              {justResetNotice ? (
                <div className="mt-2.5 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#C9A86A]/55 bg-[#C9A86A]/15 px-3 text-xs font-medium text-[#E4CFA3]">
                  <Check className="h-4 w-4" />
                  Отвеченные вопросы сброшены
                </div>
              ) : confirmResetQuiz ? (
                <div className="mt-2.5 space-y-2 rounded-xl border border-[#8E354A] bg-[#4A1624]/45 p-2.5">
                  <p className="text-center text-xs text-[#F3EDE2]/90">
                    Сбросить все отвеченные вопросы ({answeredQuizCount})?
                    Остальные акты сохранятся.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmResetQuiz(false)}
                      className="min-h-[40px] flex-1 rounded-lg border border-[#C9A86A]/30 px-3 text-xs text-[#F3EDE2]/80 transition hover:border-[#C9A86A]"
                    >
                      Отмена
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmResetQuiz}
                      className="min-h-[40px] flex-1 rounded-lg bg-[#C9A86A] px-3 text-xs font-semibold text-[#0B101B] transition hover:bg-[#D8BA80]"
                    >
                      Да, сбросить
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={answeredQuizCount === 0}
                  onClick={() => setConfirmResetQuiz(true)}
                  className="mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/35 bg-[#121A2C] px-3.5 text-xs font-medium text-[#E4CFA3] transition hover:border-[#C9A86A] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Сбросить отвеченные вопросы
                </button>
              )}
            </div>
          </section>

          {/* Music Settings Section */}
          <section className="rounded-2xl border border-[#C9A86A]/25 bg-[#0F1627]/85 p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-[#C9A86A] uppercase">
              <Music2 className="h-3.5 w-3.5" />
              <span>Музыка · {totalPieces} произведений</span>
            </div>

            {/* Shuffle Music Toggle */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#F3EDE2]">
                  Пьесы вперемешку
                </p>
                <p className="mt-0.5 text-xs leading-snug text-[#F3EDE2]/62">
                  Для игр «С листа» и «На слух» при каждом запуске
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.shuffleMusic}
                aria-label="Перемешивать музыкальные пьесы при каждом запуске"
                onClick={() =>
                  onUpdateSettings({shuffleMusic: !settings.shuffleMusic})
                }
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                  settings.shuffleMusic
                    ? 'border-[#C9A86A] bg-[#C9A86A]'
                    : 'border-[#C9A86A]/35 bg-[#0B101B]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full transition-transform ${
                    settings.shuffleMusic
                      ? 'translate-x-7 bg-[#0B101B]'
                      : 'translate-x-1 bg-[#C9A86A]/75'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Instant Reshuffle Action when any shuffle mode is enabled */}
          {(settings.shuffleQuiz || settings.shuffleMusic) && (
            <button
              type="button"
              onClick={handleReshuffleClick}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A86A]/45 bg-[#4A1624]/55 px-4 text-xs font-medium text-[#E4CFA3] transition hover:border-[#C9A86A] hover:bg-[#4A1624]/80"
            >
              {justShuffledNotice ? (
                <>
                  <Check className="h-4 w-4 text-[#C9A86A]" />
                  Порядок обновлён!
                </>
              ) : (
                <>
                  <Shuffle className="h-3.5 w-3.5 text-[#C9A86A]" />
                  Перемешать заново сейчас
                </>
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[48px] w-full rounded-2xl bg-[#C9A86A] px-5 py-2.5 text-sm font-semibold text-[#0B101B] shadow-md transition hover:bg-[#D8BA80]"
        >
          Готово
        </button>
      </div>
    </div>
  );
}
