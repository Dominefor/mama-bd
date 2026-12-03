import {RefreshCw, X} from 'lucide-react';
import {CornerVignettes} from './CornerVignettes';

interface WarmNoteModalProps {
  open: boolean;
  noteText: string;
  noteKey: number;
  seenNumber: number;
  totalNotes: number;
  onDrawNext: () => void;
  onClose: () => void;
}

export function WarmNoteModal({
  open,
  noteText,
  noteKey,
  seenNumber,
  totalNotes,
  onDrawNext,
  onClose,
}: WarmNoteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/82 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Тёплая записка"
        className="w-full max-w-[400px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tactile Unfolding Archival Paper Card */}
        <article
          key={noteKey}
          className="animate-paper-unfold relative overflow-hidden rounded-2xl border border-[#C9A86A]/75 bg-gradient-to-b from-[#F7F1E4] via-[#EFE5D1] to-[#E6D9BE] px-6 pt-6 pb-7 text-[#231D16] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        >
          <CornerVignettes tone="sepia" insetClass="inset-2.5" />

          {/* Subtle horizontal paper fold crease line across the sheet */}
          <div
            aria-hidden="true"
            className="animate-paper-crease pointer-events-none absolute top-1/2 right-4 left-4 h-[1px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#7A5E3B]/35 to-transparent shadow-[0_1px_4px_rgba(90,65,35,0.2)]"
          />

          <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#8B6F47]/20 pb-3">
            <p className="text-xs font-medium tracking-[0.12em] text-[#7A5E3B] uppercase tabular-nums">
              Записка для тебя · {seenNumber} из {totalNotes}
            </p>
            <button
              type="button"
              aria-label="Сложить и закрыть записку"
              onClick={onClose}
              className="-mr-2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#5C4930]/75 transition hover:bg-[#8B6F47]/10 hover:text-[#231D16]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative z-10 py-6">
            <p className="font-serif-display text-[24px] leading-[1.42] font-medium text-[#231D16]">
              «{noteText}»
            </p>
          </div>

          <div className="relative z-10 border-t border-[#8B6F47]/20 pt-3 text-right">
            <span className="font-serif-display text-base text-[#7A5E3B] italic">
              С теплом · 9 декабря
            </span>
          </div>
        </article>

        {/* Actions below folded paper */}
        <div className="mt-3.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onDrawNext}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#C9A86A] bg-[#C9A86A] px-4 py-2.5 text-sm font-semibold text-[#0B101B] shadow-lg transition hover:bg-[#D8BA80] active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            Вытянуть ещё записку
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#C9A86A]/40 bg-[#101727]/90 px-4 py-2.5 text-sm font-medium text-[#F3EDE2]/90 transition hover:border-[#C9A86A] hover:text-[#F3EDE2]"
          >
            Сложить
          </button>
        </div>
      </div>
    </div>
  );
}
