import {useEffect, useRef, useState} from 'react';
import {Check, ChevronRight, Eye, EyeOff} from 'lucide-react';
import {PIANO_ROUNDS} from '../../data/content';
import type {NoteName} from '../../types';
import {audioEngine} from '../../utils/audioEngine';
import {
  BLACK_KEYS,
  WHITE_KEYS,
  evaluatePianoHit,
  formatRussianNoteHint,
  getStaffStep,
  shouldShowAccidentalOnNote,
} from '../../utils/pianoLogic';

interface PianoSheetGameProps {
  completed: boolean;
  onComplete: () => void;
}

interface FlyingNoteEffect {
  id: number;
  x: number;
  y: number;
  matched: boolean;
}

export function PianoSheetGame({completed, onComplete}: PianoSheetGameProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [roundsDone, setRoundsDone] = useState<boolean[]>(() =>
    PIANO_ROUNDS.map(() => completed)
  );
  const [showNoteHints, setShowNoteHints] = useState(false);
  const [activeKey, setActiveKey] = useState<NoteName | null>(null);
  const [wrongKey, setWrongKey] = useState<NoteName | null>(null);
  const [flyingNotes, setFlyingNotes] = useState<FlyingNoteEffect[]>([]);

  const activeTimerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const lastPointerRef = useRef<number>(0);
  const flyCounterRef = useRef<number>(0);

  useEffect(() => {
    if (roundsDone.every(Boolean) && !completed) {
      onComplete();
    }
  }, [roundsDone, completed, onComplete]);

  useEffect(() => {
    return () => {
      if (activeTimerRef.current !== null) {
        window.clearTimeout(activeTimerRef.current);
      }
      if (wrongTimerRef.current !== null) {
        window.clearTimeout(wrongTimerRef.current);
      }
    };
  }, []);

  const round = PIANO_ROUNDS[roundIdx];
  const isRoundFinished = stepIdx >= round.sequence.length;

  // Staff geometry constants
  const staffWidth = 356;
  const staffHeight = 116;
  const bottomLineY = 84; // E4 line
  const halfStepPx = 5.5; // 11px between lines
  const stepToY = (step: number) => bottomLineY - step * halfStepPx;

  const keySigWidth = round.keySignature.length * 14;
  const laneStartX = 64 + keySigWidth;
  const playheadX = Math.max(108, laneStartX + 26);
  const noteSpacing = 36;
  const clampedStep = Math.min(stepIdx, Math.max(0, round.sequence.length - 1));
  const scrollOffset = -clampedStep * noteSpacing;

  const spawnFlyingNote = (x: number, y: number, matched: boolean) => {
    flyCounterRef.current += 1;
    const id = flyCounterRef.current;
    setFlyingNotes((prev) => [...prev.slice(-6), {id, x, y, matched}]);
    window.setTimeout(() => {
      setFlyingNotes((prev) => prev.filter((item) => item.id !== id));
    }, 720);
  };

  const handleSelectRound = (idx: number) => {
    setRoundIdx(idx);
    setStepIdx(0);
    setWrongKey(null);
    setFlyingNotes([]);
  };

  const handleKeyPress = (note: NoteName) => {
    audioEngine.playPianoNote(note);

    // Highlight key immediately and cleanly reset previous timer
    if (activeTimerRef.current !== null) {
      window.clearTimeout(activeTimerRef.current);
    }
    setActiveKey(note);
    activeTimerRef.current = window.setTimeout(() => {
      setActiveKey(null);
    }, 260);

    const playedY = stepToY(getStaffStep(note));

    if (isRoundFinished) {
      spawnFlyingNote(playheadX, playedY, true);
      return;
    }

    const result = evaluatePianoHit(note, round.sequence, stepIdx);
    if (result.matched) {
      setWrongKey(null);
      setStepIdx(result.nextStep);
      spawnFlyingNote(playheadX, playedY, true);

      if (result.completed) {
        audioEngine.playVictoryChord();
        setRoundsDone((prev) => {
          if (prev[roundIdx]) return prev;
          const next = [...prev];
          next[roundIdx] = true;
          return next;
        });
      }
    } else {
      if (wrongTimerRef.current !== null) {
        window.clearTimeout(wrongTimerRef.current);
      }
      setWrongKey(note);
      wrongTimerRef.current = window.setTimeout(() => {
        setWrongKey(null);
      }, 280);
      spawnFlyingNote(playheadX, playedY, false);
    }
  };

  const handleKeyPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    note: NoteName
  ) => {
    e.preventDefault();
    lastPointerRef.current = Date.now();
    handleKeyPress(note);
  };

  const handleKeyClick = (note: NoteName) => {
    // Prevent double-trigger right after pointerDown, while allowing click() & Enter
    if (Date.now() - lastPointerRef.current < 320) return;
    handleKeyPress(note);
  };

  return (
    <div className="space-y-3">
      {/* Header & Hint Toggle */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Сыграй с листа
          </h3>
          <p className="text-xs text-[#F3EDE2]/65">
            {round.composer} — {round.piece}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={showNoteHints}
          onClick={() => setShowNoteHints((v) => !v)}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition ${
            showNoteHints
              ? 'border-[#C9A86A] bg-[#C9A86A]/20 text-[#C9A86A]'
              : 'border-[#C9A86A]/25 text-[#F3EDE2]/70 hover:border-[#C9A86A]/55'
          }`}
        >
          {showNoteHints ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          Подсказка нот
        </button>
      </div>

      {/* 3 Piece Selector */}
      <div className="grid grid-cols-3 gap-1.5">
        {PIANO_ROUNDS.map((r, idx) => (
          <button
            key={r.id}
            type="button"
            onClick={() => handleSelectRound(idx)}
            className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-medium transition ${
              idx === roundIdx
                ? 'border-[#C9A86A] bg-[#4A1624]/70 text-[#F3EDE2]'
                : 'border-[#C9A86A]/20 bg-[#101727]/70 text-[#F3EDE2]/70 hover:border-[#C9A86A]/45'
            }`}
          >
            {roundsDone[idx] && <Check className="h-3.5 w-3.5 text-[#C9A86A]" />}
            <span>Пьеса {idx + 1}</span>
          </button>
        ))}
      </div>

      {/* SVG Treble Staff with Gliding Notes & Playhead */}
      <div className="rounded-2xl border border-[#C9A86A]/40 bg-[#F3EDE2] px-2.5 py-2.5 text-[#181512] shadow-inner">
        <div className="mb-1 flex items-center justify-between px-1 text-[11px] text-[#5C4E3C]">
          <span className="font-medium">{round.piece}</span>
          <span className="italic tabular-nums">
            {round.tonality} · {Math.min(stepIdx, round.sequence.length)}/
            {round.sequence.length}
          </span>
        </div>
        <div className="mx-1 mb-1 h-1 overflow-hidden rounded-full bg-[#3A3127]/15">
          <div
            className="h-full rounded-full bg-[#8B6B2E] transition-all duration-300"
            style={{
              width: `${(Math.min(stepIdx, round.sequence.length) / round.sequence.length) * 100}%`,
            }}
          />
        </div>

        <svg
          viewBox={`0 0 ${staffWidth} ${staffHeight}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`Нотный стан: ${round.piece}`}
        >
          <defs>
            <clipPath id={`staff-lane-clip-${round.id}`}>
              <rect
                x={laneStartX - 6}
                y={0}
                width={staffWidth - laneStartX + 2}
                height={staffHeight}
              />
            </clipPath>
          </defs>

          {/* 5 Staff Lines (steps 0, 2, 4, 6, 8) */}
          {[0, 2, 4, 6, 8].map((step) => {
            const y = stepToY(step);
            return (
              <line
                key={step}
                x1={8}
                y1={y}
                x2={staffWidth - 8}
                y2={y}
                stroke="#3A3127"
                strokeWidth="1.1"
                strokeOpacity="0.65"
              />
            );
          })}

          {/* Treble Clef */}
          <text
            x={14}
            y={80}
            fontSize="58"
            fontFamily="Georgia, serif"
            fill="#1D1814"
          >
            𝄞
          </text>

          {/* Key Signature Sharps */}
          {round.keySignature.map((sig, i) => {
            const step = sig === 'F#' ? 8 : 5;
            return (
              <text
                key={sig}
                x={46 + i * 13}
                y={stepToY(step) + 5}
                fontSize="16"
                fontWeight="bold"
                fill="#1D1814"
              >
                ♯
              </text>
            );
          })}

          {/* Vertical Golden Playhead Bar */}
          <line
            x1={playheadX}
            y1={24}
            x2={playheadX}
            y2={94}
            stroke="#C9A86A"
            strokeWidth="1.6"
            strokeDasharray="3 3"
            strokeOpacity="0.75"
          />

          {/* Gliding Notes Track */}
          <g clipPath={`url(#staff-lane-clip-${round.id})`}>
            <g
              data-testid="gliding-notes-lane"
              style={{
                transform: `translateX(${scrollOffset}px)`,
                transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {round.sequence.map((note, idx) => {
                const step = getStaffStep(note);
                const x = playheadX + idx * noteSpacing;
                const y = stepToY(step);
                const isPlayed = idx < stepIdx;
                const isCurrent = idx === stepIdx;
                const showAcc = shouldShowAccidentalOnNote(
                  note,
                  round.keySignature
                );
                const stemUp = step < 4;

                const fill = isPlayed
                  ? '#B8893A'
                  : isCurrent
                    ? '#6A1C32'
                    : '#1D1814';

                return (
                  <g
                    key={`${note}-${idx}`}
                    style={{
                      opacity: isPlayed ? 0.38 : 1,
                      transition: 'opacity 300ms ease',
                    }}
                  >
                    {/* Current target halo */}
                    {isCurrent && (
                      <circle
                        cx={x}
                        cy={y}
                        r={12}
                        fill="#C9A86A"
                        fillOpacity="0.3"
                        stroke="#C9A86A"
                        strokeWidth="1"
                        strokeOpacity="0.6"
                      />
                    )}

                    {/* Sharp accidental if not in key signature */}
                    {showAcc && (
                      <text
                        x={x - 14}
                        y={y + 5}
                        fontSize="15"
                        fontWeight="bold"
                        fill={fill}
                      >
                        ♯
                      </text>
                    )}

                    {/* Note head */}
                    <ellipse
                      cx={x}
                      cy={y}
                      rx={5.8}
                      ry={4.2}
                      transform={`rotate(-18 ${x} ${y})`}
                      fill={fill}
                    />

                    {/* Note stem */}
                    <line
                      x1={stemUp ? x + 5.2 : x - 5.2}
                      y1={y}
                      x2={stemUp ? x + 5.2 : x - 5.2}
                      y2={stemUp ? y - 24 : y + 24}
                      stroke={fill}
                      strokeWidth="1.5"
                    />

                    {/* Optional note name hint */}
                    {showNoteHints && (
                      <text
                        x={x}
                        y={107}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        fill={isPlayed ? '#9B6F23' : '#4A1624'}
                      >
                        {formatRussianNoteHint(note)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </g>

          {/* Flying Golden Note Particles Bursting on Key Hit */}
          {flyingNotes.map((fn) => (
            <g key={fn.id} className="pointer-events-none">
              <circle
                cx={fn.x}
                cy={fn.y}
                r={9}
                fill="none"
                stroke={fn.matched ? '#C9A86A' : '#8E354A'}
                strokeWidth="1.6"
                className="animate-ring-expand"
              />
              <text
                x={fn.x}
                y={fn.y + 4}
                textAnchor="middle"
                fontSize="18"
                fill={fn.matched ? '#B8893A' : '#8E354A'}
                className="animate-note-fly"
              >
                ♪
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Interactive Mobile Piano Keyboard (10 white keys + 6 black keys) */}
      <div
        className="relative h-40 w-full select-none rounded-2xl border border-[#C9A86A]/45 bg-[#090D16] p-1.5 shadow-xl"
        aria-label="Фортепианная клавиатура"
      >
        {/* White Keys Row */}
        <div className="relative grid h-full grid-cols-10 gap-[2px]">
          {WHITE_KEYS.map((k) => {
            const isActive = activeKey === k.note;
            const isWrong = wrongKey === k.note;
            return (
              <button
                key={k.note}
                type="button"
                data-active={isActive ? 'true' : 'false'}
                aria-label={`Клавиша ${k.label}`}
                onPointerDown={(e) => handleKeyPointerDown(e, k.note)}
                onClick={() => handleKeyClick(k.note)}
                className={`piano-key relative flex h-full flex-col items-center justify-end rounded-b-lg border pb-2 transition-all duration-100 ${
                  isWrong
                    ? 'animate-key-shake border-[#8E354A] bg-[#F2C6CE] text-[#4A1624]'
                    : isActive
                      ? 'translate-y-[2px] border-[#C9A86A] bg-gradient-to-b from-[#FAF0D7] via-[#EAD098] to-[#C9A86A] text-[#0B101B] shadow-[0_0_18px_rgba(201,168,106,0.65)]'
                      : 'border-[#C4B9A6] bg-[#F8F4EC] text-[#5C5346] hover:bg-[#EFE8DA]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1 bottom-1 left-1 h-1 rounded-full bg-[#4A1624]/60"
                  />
                )}
                {showNoteHints && (
                  <span className="text-[10px] font-semibold leading-none">
                    {formatRussianNoteHint(k.note)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Black Keys Overlay */}
        {BLACK_KEYS.map((bk) => {
          const isActive = activeKey === bk.note;
          const isWrong = wrongKey === bk.note;
          const leftPct = (bk.offsetWhiteKeys / 10) * 100;
          return (
            <button
              key={bk.note}
              type="button"
              data-active={isActive ? 'true' : 'false'}
              aria-label={`Клавиша ${bk.label}`}
              onPointerDown={(e) => handleKeyPointerDown(e, bk.note)}
              onClick={() => handleKeyClick(bk.note)}
              style={{left: `${leftPct}%`, width: '6.6%'}}
              className={`piano-key absolute top-1.5 z-10 flex h-[58%] flex-col items-center justify-end rounded-b-md border pb-1.5 shadow-md transition-all duration-100 ${
                isWrong
                  ? 'animate-key-shake border-[#C9A86A] bg-[#7E243C] text-[#F3EDE2]'
                  : isActive
                    ? 'translate-y-[2px] border-[#F3EDE2] bg-gradient-to-b from-[#E5C687] to-[#B5893D] text-[#0B101B] shadow-[0_0_16px_rgba(201,168,106,0.85)]'
                    : 'border-[#2E3648] bg-[#141A28] text-[#F3EDE2]/75 hover:bg-[#1E273B]'
              }`}
            >
              {showNoteHints && (
                <span className="text-[8px] font-medium leading-none">
                  {formatRussianNoteHint(bk.note)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Round Completion Banner */}
      {isRoundFinished && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C9A86A]/55 bg-[#4A1624]/45 px-3.5 py-2.5 text-xs text-[#F3EDE2]">
          <p className="leading-snug">{round.congratulation}</p>
          {roundIdx < PIANO_ROUNDS.length - 1 ? (
            <button
              type="button"
              onClick={() => handleSelectRound(roundIdx + 1)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-[#C9A86A] px-3 font-semibold text-[#0B101B]"
            >
              Дальше
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelectRound(0)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#C9A86A] px-3 font-medium text-[#C9A86A]"
            >
              Сыграть ещё
            </button>
          )}
        </div>
      )}
    </div>
  );
}
