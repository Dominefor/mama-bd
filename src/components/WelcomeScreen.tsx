import {ChevronRight, KeyRound, Music, Sparkles} from 'lucide-react';

interface WelcomeScreenProps {
  onContinue: () => void;
}

export function WelcomeScreen({onContinue}: WelcomeScreenProps) {
  return (
    <div className="custom-scroll flex flex-1 flex-col justify-between overflow-y-auto px-4 pt-4 pb-4">
      <div>
        <header className="border-b border-[#C9A86A]/25 pb-4 text-center">
          <p className="text-xs tracking-[0.22em] text-[#C9A86A] uppercase">
            9 декабря · Санкт-Петербург
          </p>
          <h1 className="font-serif-display mt-1.5 text-[34px] leading-tight font-semibold text-[#F3EDE2]">
            С днём рождения, мамочка!
          </h1>
          <p className="mx-auto mt-2 max-w-[34ch] text-[15px] leading-relaxed text-[#F3EDE2]/90">
            Мы собрали для тебя зимнюю программку — про твой любимый Петербург,
            музыку и тёплые воспоминания.
          </p>
        </header>

        {/* How it works & what to do */}
        <section className="mt-4 space-y-3" aria-label="Как устроен вечер">
          <p className="text-xs tracking-[0.18em] text-[#C9A86A] uppercase">
            Как устроен этот подарок
          </p>

          <div className="rounded-2xl border border-[#C9A86A]/25 bg-[#11192A]/85 p-3.5 sm:p-4">
            <div className="flex items-start gap-3">
              <span className="font-serif-display pt-0.5 text-xl leading-none font-semibold text-[#C9A86A] tabular-nums">
                01.
              </span>
              <div>
                <h2 className="text-[17px] leading-snug font-semibold text-[#F3EDE2]">
                  Пройди три небольших акта
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-[#F3EDE2]/85">
                  Истории о городе в «Дневнике» (достаточно 5 ответов), 5
                  мелодий у окна в «Шкатулке» и три игры в «Тайне потерянной
                  арии».
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#C9A86A]/25 bg-[#11192A]/85 p-3.5 sm:p-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C9A86A]/45 text-[#C9A86A]">
                <KeyRound className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-[17px] leading-snug font-semibold text-[#F3EDE2]">
                  Собери три Золотых ключа
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-[#F3EDE2]/85">
                  Каждый акт дарит один ключ. Они откроют Императорскую ложу, где
                  за занавесом ждёт главное поздравление и подарок.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#C9A86A]/25 bg-[#11192A]/75 p-3.5 sm:p-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C9A86A]/40 text-[#C9A86A]">
                <Music className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-[17px] leading-snug font-semibold text-[#F3EDE2]">
                  Слушай в своём темпе
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-[#F3EDE2]/85">
                  Внизу всегда работает плеер с выбором песен и текстами
                  («Либретто»). Прогресс сохраняется автоматически.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-4 pt-1">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A86A] bg-[#C9A86A] px-6 py-3 text-[17px] font-semibold text-[#0B101B] shadow-lg transition hover:bg-[#D8BA80] active:scale-[0.98]"
        >
          <Sparkles className="h-4 w-4" />
          Открыть программку
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
