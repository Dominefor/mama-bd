import {
  Check,
  ChevronRight,
  KeyRound,
  Lock,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {QUIZ_QUESTIONS} from '../data/content';
import {getTimeOfDayGreeting} from '../data/notes';
import type {AppProgress, ScreenId} from '../types';
import {
  ACT1_MIN_QUESTIONS_FOR_KEY,
  ACT2_TOTAL_HOTSPOTS,
  canEnterFinale,
  countEarnedKeys,
  getEarnedKeys,
  hasExploredAnySection,
} from '../utils/progress';
import {CornerVignettes} from './CornerVignettes';

interface MainFoyerProps {
  progress: AppProgress;
  onNavigate: (screen: ScreenId) => void;
  onEarlyUnlockFinale: () => void;
  onOpenSettings: () => void;
  onReset: () => void;
}

export function MainFoyer({
  progress,
  onNavigate,
  onEarlyUnlockFinale,
  onOpenSettings,
  onReset,
}: MainFoyerProps) {
  const keys = getEarnedKeys(progress);
  const keyCount = countEarnedKeys(progress);
  const finaleOpen = canEnterFinale(progress);
  const canShowEarlyOption = !finaleOpen && hasExploredAnySection(progress);
  const greeting = getTimeOfDayGreeting();

  const answeredCount = Object.keys(progress.quizAnswers).length;
  const totalQuestions = QUIZ_QUESTIONS.length;
  const act1AllDone = answeredCount >= totalQuestions;
  const openedBoxCount = new Set(progress.musicBoxOpened).size;
  const act3GamesDone =
    (progress.act3Completed.memory ? 1 : 0) +
    (progress.act3Completed.piano ? 1 : 0) +
    (progress.act3Completed.puzzle ? 1 : 0);

  return (
    <div className="custom-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6">
      {/* Program Poster Header with Vignettes & Warm Table-Lamp Glow */}
      <header className="relative overflow-hidden rounded-2xl border border-[#C9A86A]/22 bg-[#0F1627]/70 px-4 py-5 text-center">
        <div
          aria-hidden="true"
          className="animate-lamp-glow pointer-events-none absolute -top-10 left-1/2 h-44 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,_rgba(232,184,110,0.22)_0%,_rgba(201,168,106,0.08)_46%,_transparent_74%)]"
        />
        <CornerVignettes insetClass="inset-2" />

        <div className="relative z-10">
          <p className="text-xs tracking-[0.22em] text-[#C9A86A] uppercase">
            9 декабря · Санкт-Петербург
          </p>
          <h1 className="font-serif-display mt-2 text-5xl leading-none font-semibold tracking-tight text-[#F3EDE2]">
            ОПУС 62
          </h1>
          <p className="font-serif-display mt-1.5 text-xl text-[#F3EDE2]/88 italic">
            {greeting.title}
          </p>
          <p className="mx-auto mt-1 max-w-[32ch] text-xs leading-relaxed text-[#F3EDE2]/68">
            {greeting.subtitle}
          </p>
        </div>
      </header>

      {/* 3 Golden Keys Indicator */}
      <section
        aria-label="Золотые ключи от Императорской ложи"
        className="my-4 flex items-center justify-between gap-3 border-b border-[#C9A86A]/15 pb-4"
      >
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#F3EDE2]/85">
            3 Золотых ключа от Императорской ложи
          </p>
          <p className="mt-0.5 text-xs text-[#F3EDE2]/55 tabular-nums">
            Собрано {keyCount} из 3
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {[
            {id: 'act1', active: keys.act1, label: 'Ключ I'},
            {id: 'act2', active: keys.act2, label: 'Ключ II'},
            {id: 'act3', active: keys.act3, label: 'Ключ III'},
          ].map((k) => (
            <div
              key={k.id}
              title={k.label}
              aria-label={`${k.label}: ${k.active ? 'получен' : 'не получен'}`}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                k.active
                  ? 'border-[#C9A86A] bg-[#C9A86A]/20 text-[#C9A86A]'
                  : 'border-[#C9A86A]/20 bg-[#121A2C]/60 text-[#F3EDE2]/25'
              }`}
            >
              <KeyRound className="h-4 w-4" />
            </div>
          ))}
        </div>
      </section>

      {/* 3 Act Portal Cards */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onNavigate('act1')}
          className={`group flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.99] ${
            act1AllDone
              ? 'border-[#C9A86A]/65 bg-[#141E33]/95 hover:border-[#C9A86A]'
              : 'border-[#C9A86A]/25 bg-[#11192A]/85 hover:border-[#C9A86A]/55'
          }`}
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A] tabular-nums">
              {act1AllDone && <Check className="h-3.5 w-3.5 shrink-0" />}
              <span>
                Акт I ·{' '}
                {act1AllDone
                  ? `Этап завершён (${totalQuestions}/${totalQuestions})`
                  : keys.act1
                    ? `Ключ получен (${answeredCount}/${totalQuestions})`
                    : `Пройдено ${answeredCount} из ${totalQuestions} (ключ от ${ACT1_MIN_QUESTIONS_FOR_KEY})`}
              </span>
            </p>
            <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[#F3EDE2]">
              Петербургский дневник
            </h2>
            <p className="mt-0.5 text-xs text-[#F3EDE2]/65">
              {totalQuestions} историй о Петербурге, пригородах, театре и музыке
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#C9A86A]/70 transition group-hover:translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('act2')}
          className={`group flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.99] ${
            keys.act2
              ? 'border-[#C9A86A]/65 bg-[#141E33]/95 hover:border-[#C9A86A]'
              : 'border-[#C9A86A]/25 bg-[#11192A]/85 hover:border-[#C9A86A]/55'
          }`}
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A] tabular-nums">
              {keys.act2 && <Check className="h-3.5 w-3.5 shrink-0" />}
              <span>
                Акт II ·{' '}
                {keys.act2
                  ? 'Этап завершён (5/5)'
                  : `Открыто ${openedBoxCount} из ${ACT2_TOTAL_HOTSPOTS}`}
              </span>
            </p>
            <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[#F3EDE2]">
              Ночная музыкальная шкатулка
            </h2>
            <p className="mt-0.5 text-xs text-[#F3EDE2]/65">
              Окно над Невой, 5 памятных мелодий и тёплых слов
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#C9A86A]/70 transition group-hover:translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('act3')}
          className={`group flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.99] ${
            keys.act3
              ? 'border-[#C9A86A]/65 bg-[#141E33]/95 hover:border-[#C9A86A]'
              : 'border-[#C9A86A]/25 bg-[#11192A]/85 hover:border-[#C9A86A]/55'
          }`}
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs text-[#C9A86A] tabular-nums">
              {keys.act3 && <Check className="h-3.5 w-3.5 shrink-0" />}
              <span>
                Акт III ·{' '}
                {keys.act3
                  ? 'Этап завершён (3/3)'
                  : `Этюдов завершено: ${act3GamesDone} из 3`}
              </span>
            </p>
            <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[#F3EDE2]">
              Тайна потерянной арии
            </h2>
            <p className="mt-0.5 text-xs text-[#F3EDE2]/65">
              Парные карты, живое пианино с нотами и старинная афиша
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#C9A86A]/70 transition group-hover:translate-x-0.5" />
        </button>

        {/* 4th Card: Finale Imperial Box */}
        <div
          className={`rounded-2xl border px-4 py-4 transition ${
            finaleOpen
              ? 'border-[#C9A86A] bg-gradient-to-br from-[#4A1624]/85 via-[#28111C] to-[#121A2C] shadow-[0_8px_28px_rgba(201,168,106,0.16)]'
              : 'border-[#C9A86A]/20 bg-[#0F1524]/70'
          }`}
        >
          <button
            type="button"
            disabled={!finaleOpen}
            onClick={() => finaleOpen && onNavigate('finale')}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-75"
          >
            <div className="min-w-0">
              <p className="text-xs text-[#C9A86A]">
                Финал ·{' '}
                {finaleOpen
                  ? 'Двери открыты'
                  : 'Откроется после трёх ключей'}
              </p>
              <h2 className="font-serif-display mt-0.5 text-2xl font-semibold text-[#F3EDE2]">
                Императорская ложа
              </h2>
              <p className="mt-0.5 text-xs text-[#F3EDE2]/70">
                Главное поздравление и золотой билет в Мариинский театр
              </p>
            </div>
            {finaleOpen ? (
              <ChevronRight className="h-5 w-5 shrink-0 text-[#C9A86A]" />
            ) : (
              <Lock className="h-4 w-4 shrink-0 text-[#C9A86A]/50" />
            )}
          </button>

          {canShowEarlyOption && (
            <div className="mt-3 border-t border-[#C9A86A]/15 pt-2.5 text-center">
              <button
                type="button"
                onClick={onEarlyUnlockFinale}
                className="min-h-[36px] text-xs text-[#C9A86A]/85 underline decoration-[#C9A86A]/40 underline-offset-4 transition hover:text-[#C9A86A]"
              >
                Открыть ложу досрочно
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Discreet footer actions */}
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#C9A86A]/15 pt-4 text-xs text-[#F3EDE2]/45">
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="inline-flex min-h-[44px] items-center px-1 text-xs text-[#C9A86A]/80 underline decoration-[#C9A86A]/35 underline-offset-4 transition hover:text-[#C9A86A]"
        >
          О подарке · Памятка
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#C9A86A]/30 bg-[#121A2C]/80 px-3 text-xs font-medium text-[#C9A86A] transition hover:border-[#C9A86A] hover:bg-[#172136]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Настройки
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs text-[#F3EDE2]/50 transition hover:text-[#C9A86A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Начать заново
        </button>
      </footer>
    </div>
  );
}
