import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Music2,
  Play,
  Square,
  X,
} from 'lucide-react';
import {COMPOSER_PRAISES, PIANO_ROUNDS} from '../../data/content';
import type {NoteName} from '../../types';
import {audioEngine} from '../../utils/audioEngine';
import {resolveAssetUrl} from '../../utils/mediaRegistry';
import {
  BLACK_KEYS,
  WHITE_KEYS,
  buildOrderedDeck,
  computeStaffLayout,
  evaluatePianoHit,
  formatRussianNoteHint,
  getDurationMs,
  getFlagCount,
  getStaffStep,
  hasNoteDot,
  hasNoteStem,
  isHollowNoteHead,
  shouldShowAccidentalOnNote,
} from '../../utils/pianoLogic';

interface PianoSheetGameProps {
  completed: boolean;
  shuffleMusic: boolean;
  shuffleNonce: number;
  onComplete: () => void;
}

interface FlyingNoteEffect {
  id: number;
  x: number;
  y: number;
  matched: boolean;
}

export function PianoSheetGame({
  completed,
  shuffleMusic,
  shuffleNonce,
  onComplete,
}: PianoSheetGameProps) {
  const orderedRounds = useMemo(
    () => buildOrderedDeck(PIANO_ROUNDS, shuffleMusic),
    [shuffleMusic, shuffleNonce]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [doneRoundIds, setDoneRoundIds] = useState<Set<string>>(() =>
    completed ? new Set(PIANO_ROUNDS.map((r) => r.id)) : new Set<string>()
  );
  const [showNoteHints, setShowNoteHints] = useState(false);
  const [activeKey, setActiveKey] = useState<NoteName | null>(null);
  const [wrongKey, setWrongKey] = useState<NoteName | null>(null);
  const [flyingNotes, setFlyingNotes] = useState<FlyingNoteEffect[]>([]);

  const [isReplaying, setIsReplaying] = useState(false);
  const [replayStepIdx, setReplayStepIdx] = useState<number | null>(null);
  const [showComposerOvation, setShowComposerOvation] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const activeTimerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const replayTimersRef = useRef<number[]>([]);
  const lastPointerRef = useRef<number>(0);
  const flyCounterRef = useRef<number>(0);
  const activeCardRef = useRef<HTMLButtonElement | null>(null);
  const didMountDeckRef = useRef(false);

  const doneRoundsCount = doneRoundIds.size;

  useEffect(() => {
    if (doneRoundsCount >= 3 && !completed) {
      onComplete();
    }
  }, [doneRoundsCount, completed, onComplete]);

  const clearReplayTimers = () => {
    for (const timerId of replayTimersRef.current) {
      window.clearTimeout(timerId);
    }
    replayTimersRef.current = [];
  };

  useEffect(() => {
    if (!didMountDeckRef.current) {
      didMountDeckRef.current = true;
      return;
    }
    clearReplayTimers();
    setIsReplaying(false);
    setReplayStepIdx(null);
    setActiveKey(null);
    setRoundIdx(0);
    setStepIdx(0);
    setWrongKey(null);
    setFlyingNotes([]);
    setShowComposerOvation(false);
    setPortraitFailed(false);
  }, [orderedRounds]);

  useEffect(() => {
    activeCardRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [roundIdx, orderedRounds]);

  useEffect(() => {
    return () => {
      if (activeTimerRef.current !== null) {
        window.clearTimeout(activeTimerRef.current);
      }
      if (wrongTimerRef.current !== null) {
        window.clearTimeout(wrongTimerRef.current);
      }
      clearReplayTimers();
    };
  }, []);

  const round = orderedRounds[roundIdx] ?? orderedRounds[0];
  const praise = COMPOSER_PRAISES[round.composerKey];
  const isRoundFinished = stepIdx >= round.sequence.length;

  // Staff geometry constants
  const staffWidth = 356;
  const staffHeight = 122;
  const bottomLineY = 86; // E4 line
  const halfStepPx = 5.5; // 11px between staff lines
  const stepToY = (step: number) => bottomLineY - step * halfStepPx;

  const keySigWidth = round.keySignature.length * 14;
  const timeSigX = 48 + keySigWidth;
  const laneStartX = timeSigX + 22;
  const playheadX = Math.max(118, laneStartX + 24);
  const noteSpacing = 36;

  const staffLayout = useMemo(
    () =>
      computeStaffLayout(
        round.sequence,
        round.durations,
        round.timeSignature,
        round.pickupBeats ?? 0,
        playheadX,
        noteSpacing
      ),
    [round, playheadX]
  );

  const effectiveActiveIdx =
    isReplaying && replayStepIdx !== null ? replayStepIdx : stepIdx;

  const clampedFocusIdx = Math.min(
    effectiveActiveIdx,
    Math.max(0, staffLayout.noteXs.length - 1)
  );
  const focusedX = staffLayout.noteXs[clampedFocusIdx] ?? playheadX;
  const scrollOffset = playheadX - focusedX;

  const spawnFlyingNote = (x: number, y: number, matched: boolean) => {
    flyCounterRef.current += 1;
    const id = flyCounterRef.current;
    setFlyingNotes((prev) => [...prev.slice(-6), {id, x, y, matched}]);
    window.setTimeout(() => {
      setFlyingNotes((prev) => prev.filter((item) => item.id !== id));
    }, 720);
  };

  const stopRhythmicReplay = (clearKey = true) => {
    clearReplayTimers();
    setIsReplaying(false);
    setReplayStepIdx(null);
    if (clearKey) {
      if (activeTimerRef.current !== null) {
        window.clearTimeout(activeTimerRef.current);
        activeTimerRef.current = null;
      }
      setActiveKey(null);
    }
  };

  const startRhythmicReplay = (showOvationOnEnd: boolean) => {
    stopRhythmicReplay(true);
    setShowComposerOvation(false);
    setIsReplaying(true);
    setReplayStepIdx(0);

    let elapsedMs = 40;
    round.sequence.forEach((note, idx) => {
      const dur = round.durations[idx] ?? '4';
      const durMs = getDurationMs(dur, round.tempoBpm);
      const sustainSec = Math.max(0.55, Math.min(2.6, (durMs / 1000) * 1.15));
      const pressMs = Math.max(120, Math.min(durMs * 0.82, durMs - 26));

      const startTimer = window.setTimeout(() => {
        setReplayStepIdx(idx);
        setActiveKey(note);
        audioEngine.playPianoNote(note, sustainSec);
        spawnFlyingNote(playheadX, stepToY(getStaffStep(note)), true);
      }, elapsedMs);

      const releaseTimer = window.setTimeout(() => {
        setActiveKey((prev) => (prev === note ? null : prev));
      }, elapsedMs + pressMs);

      replayTimersRef.current.push(startTimer, releaseTimer);
      elapsedMs += durMs;
    });

    const finishTimer = window.setTimeout(() => {
      setIsReplaying(false);
      setReplayStepIdx(null);
      setActiveKey(null);
      if (showOvationOnEnd) {
        setShowComposerOvation(true);
      }
    }, elapsedMs + 260);

    replayTimersRef.current.push(finishTimer);
  };

  const handleSelectRound = (idx: number) => {
    stopRhythmicReplay(true);
    setRoundIdx(idx);
    setStepIdx(0);
    setWrongKey(null);
    setFlyingNotes([]);
    setShowComposerOvation(false);
    setPortraitFailed(false);
  };

  const handleKeyPress = (note: NoteName) => {
    if (isReplaying) {
      stopRhythmicReplay(false);
    }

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
        setDoneRoundIds((prev) => {
          if (prev.has(round.id)) return prev;
          const next = new Set(prev);
          next.add(round.id);
          return next;
        });

        const kickOffTimer = window.setTimeout(() => {
          startRhythmicReplay(true);
        }, 420);
        replayTimersRef.current.push(kickOffTimer);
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
    if (Date.now() - lastPointerRef.current < 320) return;
    handleKeyPress(note);
  };

  const portraitSrc = resolveAssetUrl(praise.portraitLocal);
  const progressNumerator = isReplaying
    ? (replayStepIdx ?? 0) + 1
    : Math.min(stepIdx, round.sequence.length);

  return (
    <div className="space-y-3">
      {/* Header & Hint Toggle */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif-display text-xl font-semibold text-[#F3EDE2]">
            Сыграй с листа
          </h3>
          <p className="text-xs text-[#F3EDE2]/70">
            {round.composer} — {round.piece}
          </p>
          <p className="mt-0.5 text-[11px] text-[#C9A86A]/85 tabular-nums">
            Сыграно пьес: {doneRoundsCount} из {orderedRounds.length}
            {!completed && ' · для ключа достаточно 3'}
            {shuffleMusic && ' · вперемешку'}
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

      {/* Scrollable Classical Repertoire Selector */}
      <div
        role="region"
        aria-label="Выбор музыкального произведения"
        className="custom-scroll flex gap-2 overflow-x-auto pb-1.5"
      >
        {orderedRounds.map((r, idx) => (
          <button
            key={r.id}
            ref={idx === roundIdx ? activeCardRef : undefined}
            type="button"
            onClick={() => handleSelectRound(idx)}
            className={`flex min-h-[52px] w-[164px] shrink-0 flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition ${
              idx === roundIdx
                ? 'border-[#C9A86A] bg-[#4A1624]/75 text-[#F3EDE2] shadow-sm'
                : 'border-[#C9A86A]/20 bg-[#101727]/75 text-[#F3EDE2]/75 hover:border-[#C9A86A]/45'
            }`}
          >
            <span className="flex items-center justify-between gap-1 text-[11px] text-[#C9A86A] tabular-nums">
              <span className="truncate font-medium">
                {idx + 1}. {r.composer}
              </span>
              {doneRoundIds.has(r.id) && (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#C9A86A]" />
              )}
            </span>
            <span className="mt-0.5 truncate text-xs font-medium text-[#F3EDE2]/92">
              {r.piece}
            </span>
          </button>
        ))}
      </div>

      {/* SVG Treble Staff with Authentic Note Durations, Beams, Time Signature & Barlines */}
      <div className="rounded-2xl border border-[#C9A86A]/40 bg-[#F3EDE2] px-2.5 py-2.5 text-[#181512] shadow-inner">
        <div className="mb-1 flex items-center justify-between gap-2 px-1 text-[11px] text-[#5C4E3C]">
          <span className="truncate font-medium">
            {isReplaying
              ? `Звучит в настоящем ритме · ♪ = ${round.tempoBpm}`
              : round.piece}
          </span>
          <span className="shrink-0 italic tabular-nums">
            {round.tonality} · {round.timeSignature[0]}/{round.timeSignature[1]} ·{' '}
            {progressNumerator}/{round.sequence.length}
          </span>
        </div>
        <div className="mx-1 mb-1 h-1 overflow-hidden rounded-full bg-[#3A3127]/15">
          <div
            className="h-full rounded-full bg-[#8B6B2E] transition-all duration-300"
            style={{
              width: `${(progressNumerator / round.sequence.length) * 100}%`,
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
                width={staffWidth - laneStartX + 4}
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
            y={82}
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
                x={44 + i * 13}
                y={stepToY(step) + 5}
                fontSize="16"
                fontWeight="bold"
                fill="#1D1814"
              >
                ♯
              </text>
            );
          })}

          {/* Time Signature */}
          <g
            aria-label={`Размер ${round.timeSignature[0]} на ${round.timeSignature[1]}`}
          >
            <text
              x={timeSigX}
              y={61}
              textAnchor="middle"
              fontSize="20"
              fontWeight="700"
              fontFamily="Georgia, serif"
              fill="#1D1814"
            >
              {round.timeSignature[0]}
            </text>
            <text
              x={timeSigX}
              y={84}
              textAnchor="middle"
              fontSize="20"
              fontWeight="700"
              fontFamily="Georgia, serif"
              fill="#1D1814"
            >
              {round.timeSignature[1]}
            </text>
          </g>

          {/* Vertical Golden Playhead Bar */}
          <line
            x1={playheadX}
            y1={20}
            x2={playheadX}
            y2={96}
            stroke="#C9A86A"
            strokeWidth="1.6"
            strokeDasharray="3 3"
            strokeOpacity="0.8"
          />

          {/* Gliding Notes, Beams & Barlines Track */}
          <g clipPath={`url(#staff-lane-clip-${round.id})`}>
            <g
              data-testid="gliding-notes-lane"
              style={{
                transform: `translateX(${scrollOffset}px)`,
                transition: isReplaying
                  ? 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)'
                  : 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Measure Barlines */}
              {staffLayout.barlineXs.map((bx, bIdx) => (
                <line
                  key={`bar-${bIdx}`}
                  data-testid="staff-barline"
                  x1={bx}
                  y1={stepToY(8)}
                  x2={bx}
                  y2={stepToY(0)}
                  stroke="#3A3127"
                  strokeWidth="1.25"
                  strokeOpacity="0.62"
                />
              ))}

              {/* Final Double Barline */}
              <g data-testid="staff-double-barline">
                <line
                  x1={staffLayout.doubleBarX - 4}
                  y1={stepToY(8)}
                  x2={staffLayout.doubleBarX - 4}
                  y2={stepToY(0)}
                  stroke="#3A3127"
                  strokeWidth="1.15"
                  strokeOpacity="0.72"
                />
                <line
                  x1={staffLayout.doubleBarX}
                  y1={stepToY(8)}
                  x2={staffLayout.doubleBarX}
                  y2={stepToY(0)}
                  stroke="#1D1814"
                  strokeWidth="2.8"
                  strokeOpacity="0.82"
                />
              </g>

              {/* Beams for Grouped Eighths & Sixteenths */}
              {staffLayout.beamGroups.map((group, gIdx) => {
                const firstIdx = group.noteIndices[0];
                const lastIdx = group.noteIndices[group.noteIndices.length - 1];
                const stemOffset = group.stemUp ? 5.2 : -5.2;
                const x1 = (staffLayout.noteXs[firstIdx] ?? 0) + stemOffset;
                const x2 = (staffLayout.noteXs[lastIdx] ?? 0) + stemOffset;
                const beamY = stepToY(group.beamTipStep);

                const allPlayed = lastIdx < effectiveActiveIdx;
                const includesActive = group.noteIndices.includes(effectiveActiveIdx);
                const beamColor = allPlayed
                  ? '#B8893A'
                  : includesActive
                    ? '#4A1624'
                    : '#1D1814';
                const beamOpacity = allPlayed ? 0.38 : 1;

                // Secondary sub-beams for 16th notes
                const subBeamSegments: Array<{sx1: number; sx2: number}> = [];
                group.noteIndices.forEach((nIdx, pos) => {
                  if (round.durations[nIdx] !== '16') return;
                  const sx = (staffLayout.noteXs[nIdx] ?? 0) + stemOffset;
                  const nextIdx = group.noteIndices[pos + 1];
                  const prevIdx = group.noteIndices[pos - 1];
                  if (nextIdx !== undefined && round.durations[nextIdx] === '16') {
                    subBeamSegments.push({
                      sx1: sx,
                      sx2: (staffLayout.noteXs[nextIdx] ?? 0) + stemOffset,
                    });
                  } else if (prevIdx === undefined || round.durations[prevIdx] !== '16') {
                    // Partial stub facing inward toward neighboring note in group
                    const stubLen = pos === 0 ? 8 : -8;
                    subBeamSegments.push({
                      sx1: sx,
                      sx2: sx + stubLen,
                    });
                  }
                });
                const subBeamY = beamY + (group.stemUp ? 4.8 : -4.8);

                return (
                  <g
                    key={`beam-${gIdx}`}
                    style={{opacity: beamOpacity, transition: 'opacity 280ms ease'}}
                  >
                    <line
                      x1={x1}
                      y1={beamY}
                      x2={x2}
                      y2={beamY}
                      stroke={beamColor}
                      strokeWidth="3.1"
                      strokeLinecap="butt"
                    />
                    {subBeamSegments.map((seg, sIdx) => (
                      <line
                        key={`subbeam-${gIdx}-${sIdx}`}
                        x1={seg.sx1}
                        y1={subBeamY}
                        x2={seg.sx2}
                        y2={subBeamY}
                        stroke={beamColor}
                        strokeWidth="2.4"
                        strokeLinecap="butt"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Individual Notes */}
              {round.sequence.map((note, idx) => {
                const dur = round.durations[idx] ?? '4';
                const step = getStaffStep(note);
                const x = staffLayout.noteXs[idx] ?? playheadX;
                const y = stepToY(step);
                const isPlayed = idx < effectiveActiveIdx;
                const isCurrent = idx === effectiveActiveIdx;
                const showAcc = shouldShowAccidentalOnNote(
                  note,
                  round.keySignature
                );

                const beamGroupIdx = staffLayout.noteBeamGroupIdx[idx];
                const beamGroup =
                  beamGroupIdx !== null
                    ? staffLayout.beamGroups[beamGroupIdx]
                    : null;

                const hollow = isHollowNoteHead(dur);
                const stemVisible = hasNoteStem(dur);
                const dotVisible = hasNoteDot(dur);
                const flagCount = beamGroup ? 0 : getFlagCount(dur);
                const stemUp = beamGroup ? beamGroup.stemUp : step < 4;
                const stemX = stemUp ? x + 5.2 : x - 5.2;
                const stemEndY = beamGroup
                  ? stepToY(beamGroup.beamTipStep)
                  : stemUp
                    ? y - 24
                    : y + 24;

                const dotStep = step % 2 === 0 ? step + 1 : step;
                const fill = isPlayed
                  ? '#B8893A'
                  : isCurrent
                    ? '#6A1C32'
                    : '#1D1814';

                return (
                  <g
                    key={`${note}-${idx}`}
                    data-duration={dur}
                    style={{
                      opacity: isPlayed ? 0.38 : 1,
                      transition: 'opacity 280ms ease',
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
                        x={x - 14.5}
                        y={y + 5}
                        fontSize="15"
                        fontWeight="bold"
                        fill={fill}
                      >
                        ♯
                      </text>
                    )}

                    {/* Note head (hollow for whole/half notes, solid for shorter) */}
                    <ellipse
                      cx={x}
                      cy={y}
                      rx={dur === '1' ? 6.4 : 5.8}
                      ry={dur === '1' ? 4.4 : 4.1}
                      transform={
                        dur === '1' ? undefined : `rotate(-18 ${x} ${y})`
                      }
                      fill={hollow ? '#F3EDE2' : fill}
                      stroke={hollow ? fill : 'none'}
                      strokeWidth={hollow ? 1.85 : 0}
                    />

                    {/* Augmentation dot */}
                    {dotVisible && (
                      <circle
                        cx={x + 9.8}
                        cy={stepToY(dotStep)}
                        r={1.75}
                        fill={fill}
                      />
                    )}

                    {/* Note stem */}
                    {stemVisible && (
                      <line
                        x1={stemX}
                        y1={y}
                        x2={stemX}
                        y2={stemEndY}
                        stroke={fill}
                        strokeWidth="1.5"
                      />
                    )}

                    {/* Single/Double curved flags for unbeamed 8th and 16th notes */}
                    {flagCount >= 1 && (
                      <path
                        d={
                          stemUp
                            ? `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY + 4}, ${stemX + 9} ${stemEndY + 11}, ${stemX + 4} ${stemEndY + 15}`
                            : `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY - 4}, ${stemX + 9} ${stemEndY - 11}, ${stemX + 4} ${stemEndY - 15}`
                        }
                        fill="none"
                        stroke={fill}
                        strokeWidth="1.55"
                        strokeLinecap="round"
                      />
                    )}
                    {flagCount >= 2 && (
                      <path
                        d={
                          stemUp
                            ? `M ${stemX} ${stemEndY + 5.5} C ${stemX + 8} ${stemEndY + 9.5}, ${stemX + 9} ${stemEndY + 16.5}, ${stemX + 4} ${stemEndY + 20.5}`
                            : `M ${stemX} ${stemEndY - 5.5} C ${stemX + 8} ${stemEndY - 9.5}, ${stemX + 9} ${stemEndY - 16.5}, ${stemX + 4} ${stemEndY - 20.5}`
                        }
                        fill="none"
                        stroke={fill}
                        strokeWidth="1.55"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Optional note name hint */}
                    {showNoteHints && (
                      <text
                        x={x}
                        y={111}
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

      {/* Live Replay Control Strip (shown while rhythmic playback is running) */}
      {isReplaying && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C9A86A]/45 bg-[#12192A]/90 px-3.5 py-2 text-xs text-[#F3EDE2]">
          <span className="truncate text-[#E4CFA3]">
            Исполняется пьеса: «{round.piece}»…
          </span>
          <button
            type="button"
            onClick={() => {
              stopRhythmicReplay(true);
              setShowComposerOvation(true);
            }}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[#C9A86A]/45 px-3 font-medium text-[#C9A86A] hover:bg-[#C9A86A]/15"
          >
            <Square className="h-3 w-3 fill-current" />
            Стоп
          </button>
        </div>
      )}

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
      {isRoundFinished && !isReplaying && (
        <div className="space-y-2.5 rounded-xl border border-[#C9A86A]/55 bg-[#4A1624]/45 p-3.5 text-xs text-[#F3EDE2]">
          <div className="flex items-center gap-3">
            {!portraitFailed ? (
              <img
                src={portraitSrc}
                alt={praise.name}
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="h-12 w-12 shrink-0 rounded-xl border border-[#C9A86A]/65 object-cover shadow"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#C9A86A]/65 bg-[#12192A] text-[#C9A86A]">
                <Music2 className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-serif-display text-base font-semibold leading-tight text-[#E4CFA3]">
                {praise.headline}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#F3EDE2]/82">
                {round.congratulation}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startRhythmicReplay(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C9A86A]/45 bg-[#0F1624]/70 px-3 font-medium text-[#E4CFA3] hover:border-[#C9A86A]"
            >
              <Play className="h-3.5 w-3.5" />
              Послушать в ритме
            </button>
            <button
              type="button"
              onClick={() => setShowComposerOvation(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C9A86A]/35 px-3 font-medium text-[#F3EDE2]/85 hover:border-[#C9A86A]"
            >
              <Award className="h-3.5 w-3.5 text-[#C9A86A]" />
              Портрет
            </button>
            {roundIdx < orderedRounds.length - 1 ? (
              <button
                type="button"
                onClick={() => handleSelectRound(roundIdx + 1)}
                className="ml-auto inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-[#C9A86A] px-3 font-semibold text-[#0B101B]"
              >
                Дальше
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectRound(0)}
                className="ml-auto inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#C9A86A] px-3 font-medium text-[#C9A86A]"
              >
                К первой пьесе
              </button>
            )}
          </div>
        </div>
      )}

      {/* Flying Composer Portrait Ovation Modal */}
      {showComposerOvation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Поздравление от композитора: ${praise.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/78 p-4 backdrop-blur-sm"
          onClick={() => setShowComposerOvation(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-composer-fly-in relative w-full max-w-sm rounded-3xl border border-[#C9A86A]/65 bg-gradient-to-b from-[#172033] via-[#101626] to-[#0B101B] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
          >
            <button
              type="button"
              aria-label="Закрыть портрет"
              onClick={() => setShowComposerOvation(false)}
              className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-[#F3EDE2]/65 transition hover:bg-[#C9A86A]/15 hover:text-[#F3EDE2]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto mb-4 h-36 w-36 overflow-hidden rounded-2xl border-2 border-[#C9A86A]/80 bg-[#0B101B] shadow-[0_0_28px_rgba(201,168,106,0.3)]">
              {!portraitFailed ? (
                <img
                  src={portraitSrc}
                  alt={praise.name}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#C9A86A]">
                  <Music2 className="h-10 w-10" />
                  <span className="text-xs font-medium">{praise.name}</span>
                </div>
              )}
            </div>

            <p className="text-xs tracking-wide text-[#C9A86A]">
              {praise.name} · «{round.piece}»
            </p>
            <h4 className="mt-1.5 font-serif-display text-2xl leading-snug font-semibold text-[#F3EDE2] text-balance">
              {praise.headline}
            </h4>
            <p className="mt-2.5 text-sm leading-relaxed text-[#F3EDE2]/82">
              {praise.quote}
            </p>
            <p className="mt-2 text-xs italic leading-relaxed text-[#E4CFA3]/85">
              {round.congratulation}
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => startRhythmicReplay(false)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C9A86A]/50 px-3 text-xs font-medium text-[#E4CFA3] transition hover:bg-[#C9A86A]/15"
              >
                <Play className="h-3.5 w-3.5" />
                Ещё раз
              </button>
              {roundIdx < orderedRounds.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleSelectRound(roundIdx + 1)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#C9A86A] px-3 text-xs font-semibold text-[#0B101B] transition hover:bg-[#D7BA80]"
                >
                  Следующая пьеса
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowComposerOvation(false)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#C9A86A] px-3 text-xs font-semibold text-[#0B101B]"
                >
                  Спасибо!
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
