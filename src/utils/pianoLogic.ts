import type {NoteDuration, NoteName, PianoRound} from '../types';

export interface WhiteKeyDef {
  note: NoteName;
  label: string;
}

export interface BlackKeyDef {
  note: NoteName;
  label: string;
  /** Position in white-key widths from left edge of keyboard */
  offsetWhiteKeys: number;
}

export const WHITE_KEYS: WhiteKeyDef[] = [
  {note: 'E4', label: 'E4'},
  {note: 'F4', label: 'F4'},
  {note: 'G4', label: 'G4'},
  {note: 'A4', label: 'A4'},
  {note: 'B4', label: 'B4'},
  {note: 'C5', label: 'C5'},
  {note: 'D5', label: 'D5'},
  {note: 'E5', label: 'E5'},
  {note: 'F5', label: 'F5'},
  {note: 'G5', label: 'G5'},
];

export const BLACK_KEYS: BlackKeyDef[] = [
  {note: 'F#4', label: 'F♯4', offsetWhiteKeys: 1.68},
  {note: 'G#4', label: 'G♯4', offsetWhiteKeys: 2.68},
  {note: 'A#4', label: 'A♯4', offsetWhiteKeys: 3.68},
  {note: 'C#5', label: 'C♯5', offsetWhiteKeys: 5.68},
  {note: 'D#5', label: 'D♯5', offsetWhiteKeys: 6.68},
  {note: 'F#5', label: 'F♯5', offsetWhiteKeys: 8.68},
];

export const NOTE_FREQUENCIES: Record<NoteName, number> = {
  E4: 329.63,
  F4: 349.23,
  'F#4': 369.99,
  G4: 392.0,
  'G#4': 415.3,
  A4: 440.0,
  'A#4': 466.16,
  B4: 493.88,
  C5: 523.25,
  'C#5': 554.37,
  D5: 587.33,
  'D#5': 622.25,
  E5: 659.25,
  F5: 698.46,
  'F#5': 739.99,
  G5: 783.99,
};

/**
 * Diatonic steps above bottom line of treble clef (E4 = 0, F4 = 1, G4 = 2 ... G5 = 9).
 * Standard treble clef lines sit at steps: 0 (E4), 2 (G4), 4 (B4), 6 (D5), 8 (F5).
 */
export function getStaffStep(note: NoteName): number {
  const map: Record<NoteName, number> = {
    E4: 0,
    F4: 1,
    'F#4': 1,
    G4: 2,
    'G#4': 2,
    A4: 3,
    'A#4': 3,
    B4: 4,
    C5: 5,
    'C#5': 5,
    D5: 6,
    'D#5': 6,
    E5: 7,
    F5: 8,
    'F#5': 8,
    G5: 9,
  };
  return map[note];
}

export function isSharpNote(note: NoteName): boolean {
  return note.includes('#');
}

export function shouldShowAccidentalOnNote(
  note: NoteName,
  keySignature: Array<'F#' | 'C#'>
): boolean {
  if (!isSharpNote(note)) return false;
  const letter = note[0];
  if (letter === 'F' && keySignature.includes('F#')) return false;
  if (letter === 'C' && keySignature.includes('C#')) return false;
  return true;
}

export function formatRussianNoteHint(note: NoteName): string {
  const names: Record<string, string> = {
    E: 'ми',
    F: 'фа',
    G: 'соль',
    A: 'ля',
    B: 'си',
    C: 'до',
    D: 'ре',
  };
  const base = names[note[0]] ?? note[0];
  return note.includes('#') ? `${base}♯` : base;
}

export function evaluatePianoHit(
  playedNote: NoteName,
  sequence: NoteName[],
  currentStep: number
): {matched: boolean; nextStep: number; completed: boolean} {
  if (currentStep >= sequence.length) {
    return {matched: false, nextStep: currentStep, completed: true};
  }
  if (playedNote === sequence[currentStep]) {
    const nextStep = currentStep + 1;
    return {
      matched: true,
      nextStep,
      completed: nextStep >= sequence.length,
    };
  }
  return {matched: false, nextStep: currentStep, completed: false};
}

// --- Musical Rhythm, Measure Barlines & Beaming Engraving ---

export function getDurationSixteenths(duration: NoteDuration): number {
  switch (duration) {
    case '1':
      return 16;
    case '2.':
      return 12;
    case '2':
      return 8;
    case '4.':
      return 6;
    case '4':
      return 4;
    case '8.':
      return 3;
    case '8':
      return 2;
    case '16':
      return 1;
  }
}

export function getDurationBeats(duration: NoteDuration): number {
  return getDurationSixteenths(duration) / 4;
}

export function getDurationMs(duration: NoteDuration, tempoBpm: number): number {
  const safeTempo = Math.max(30, tempoBpm);
  return Math.round((60000 / safeTempo) * getDurationBeats(duration));
}

export function getMeasureCapacitySixteenths(
  timeSignature: [number, number]
): number {
  const [numerator, denominator] = timeSignature;
  return Math.round(numerator * (16 / denominator));
}

export function getBeatUnitSixteenths(
  timeSignature: [number, number]
): number {
  const [numerator, denominator] = timeSignature;
  if (denominator === 8) {
    return numerator === 6 || numerator === 9 || numerator === 12 ? 6 : 2;
  }
  return 4;
}

export function isHollowNoteHead(duration: NoteDuration): boolean {
  return duration === '1' || duration === '2.' || duration === '2';
}

export function hasNoteStem(duration: NoteDuration): boolean {
  return duration !== '1';
}

export function hasNoteDot(duration: NoteDuration): boolean {
  return duration === '2.' || duration === '4.' || duration === '8.';
}

export function getFlagCount(duration: NoteDuration): 0 | 1 | 2 {
  if (duration === '16') return 2;
  if (duration === '8' || duration === '8.') return 1;
  return 0;
}

export interface StaffBeamGroup {
  noteIndices: number[];
  stemUp: boolean;
  beamTipStep: number;
}

export interface StaffLayout {
  noteXs: number[];
  barlineXs: number[];
  doubleBarX: number;
  beamGroups: StaffBeamGroup[];
  noteBeamGroupIdx: Array<number | null>;
}

export function computeStaffLayout(
  sequence: NoteName[],
  durations: NoteDuration[],
  timeSignature: [number, number],
  pickupBeats: number = 0,
  startX: number = 0,
  noteStepPx: number = 36
): StaffLayout {
  const measureCap = getMeasureCapacitySixteenths(timeSignature);
  const beatUnit = getBeatUnitSixteenths(timeSignature);
  const pickup16 = Math.round(pickupBeats * 4);

  let measureIdx = 0;
  let barAcc =
    pickup16 > 0 && pickup16 < measureCap ? measureCap - pickup16 : 0;
  let cursorX = startX;

  const noteXs: number[] = [];
  const barlineXs: number[] = [];
  let doubleBarX = startX + Math.round(noteStepPx * 0.65);

  const noteBeats: Array<{
    idx: number;
    measureIdx: number;
    beatKey: string;
    beamable: boolean;
  }> = [];

  for (let i = 0; i < sequence.length; i++) {
    const dur = durations[i] ?? '4';
    const dur16 = getDurationSixteenths(dur);
    noteXs.push(cursorX);

    const startBeat = Math.floor(barAcc / beatUnit);
    const endBeat = Math.floor((barAcc + dur16 - 1) / beatUnit);
    const beamable =
      (dur === '8' || dur === '16') && startBeat === endBeat;

    noteBeats.push({
      idx: i,
      measureIdx,
      beatKey: `${measureIdx}-${startBeat}`,
      beamable,
    });

    barAcc += dur16;

    if (barAcc >= measureCap) {
      barAcc %= measureCap;
      measureIdx += 1;
      if (i < sequence.length - 1) {
        barlineXs.push(cursorX + Math.round(noteStepPx * 0.54));
        cursorX += noteStepPx + 14;
      } else {
        doubleBarX = cursorX + Math.round(noteStepPx * 0.68);
      }
    } else {
      cursorX += noteStepPx;
      if (i === sequence.length - 1) {
        doubleBarX = cursorX - Math.round(noteStepPx * 0.34);
      }
    }
  }

  // Group consecutive beamable notes sharing the exact same measure & beat
  const beamGroups: StaffBeamGroup[] = [];
  const noteBeamGroupIdx: Array<number | null> = Array.from(
    {length: sequence.length},
    () => null
  );

  let run: number[] = [];
  let runBeatKey = '';

  const flushRun = () => {
    if (run.length >= 2) {
      const steps = run.map((idx) => getStaffStep(sequence[idx]));
      const avgStep = steps.reduce((a, b) => a + b, 0) / steps.length;
      const stemUp = avgStep < 4;
      const beamTipStep = stemUp
        ? Math.max(...steps) + 4.4
        : Math.min(...steps) - 4.4;
      const gIdx = beamGroups.length;
      beamGroups.push({
        noteIndices: [...run],
        stemUp,
        beamTipStep,
      });
      for (const idx of run) {
        noteBeamGroupIdx[idx] = gIdx;
      }
    }
    run = [];
    runBeatKey = '';
  };

  for (const info of noteBeats) {
    if (!info.beamable) {
      flushRun();
      continue;
    }
    if (run.length === 0 || info.beatKey === runBeatKey) {
      run.push(info.idx);
      runBeatKey = info.beatKey;
    } else {
      flushRun();
      run.push(info.idx);
      runBeatKey = info.beatKey;
    }
  }
  flushRun();

  return {
    noteXs,
    barlineXs,
    doubleBarX,
    beamGroups,
    noteBeamGroupIdx,
  };
}

// --- Memory 3x4 Game Logic ---

export interface MemoryTile {
  uid: string;
  pairId: string;
}

export function createShuffledMemoryDeck(
  pairIds: string[],
  rng: () => number = Math.random
): MemoryTile[] {
  const doubled: MemoryTile[] = pairIds.flatMap((pairId) => [
    {uid: `${pairId}-a`, pairId},
    {uid: `${pairId}-b`, pairId},
  ]);
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export function checkMemoryPairMatch(
  tiles: MemoryTile[],
  firstIdx: number,
  secondIdx: number
): boolean {
  if (firstIdx === secondIdx) return false;
  const a = tiles[firstIdx];
  const b = tiles[secondIdx];
  if (!a || !b) return false;
  return a.pairId === b.pairId;
}

// --- N x N Swap Poster Puzzle Logic ---

export function isPuzzleSolved(board: number[]): boolean {
  return board.length >= 4 && board.every((val, idx) => val === idx);
}

export function createShuffledPuzzle(
  rng: () => number = Math.random,
  tileCount: number = 9
): number[] {
  const safeCount = Math.max(4, tileCount);
  const board = Array.from({length: safeCount}, (_, idx) => idx);
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }
  // Guarantee never initially solved
  if (isPuzzleSolved(board)) {
    [board[0], board[board.length - 1]] = [board[board.length - 1], board[0]];
  }
  return board;
}

export function swapPuzzleTiles(
  board: number[],
  indexA: number,
  indexB: number
): number[] {
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= board.length ||
    indexB >= board.length
  ) {
    return board;
  }
  const next = [...board];
  [next[indexA], next[indexB]] = [next[indexB], next[indexA]];
  return next;
}

// --- Ordering & Shuffle Helpers ---

export function shuffleItems<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildOrderedDeck<T>(
  items: readonly T[],
  shuffle: boolean,
  rng: () => number = Math.random
): T[] {
  return shuffle ? shuffleItems(items, rng) : [...items];
}

// --- Ear Quiz Logic ---

export interface EarQuizQuestion {
  round: PianoRound;
  choices: PianoRound[];
}

export function createEarQuizQuestionForRound(
  rounds: PianoRound[],
  target: PianoRound,
  rng: () => number = Math.random
): EarQuizQuestion {
  const otherPool = rounds.filter((r) => r.id !== target.id);
  const shuffledOthers = shuffleItems(otherPool, rng);
  const choices = shuffleItems(
    [target, ...shuffledOthers.slice(0, Math.min(3, shuffledOthers.length))],
    rng
  );
  return {round: target, choices};
}

export function createEarQuizQuestion(
  rounds: PianoRound[],
  recentIds: string[] = [],
  rng: () => number = Math.random
): EarQuizQuestion {
  if (rounds.length === 0) {
    throw new Error('PIANO_ROUNDS cannot be empty');
  }

  const recentSet = new Set(recentIds);
  const unplayedPool = rounds.filter((r) => !recentSet.has(r.id));
  const pool = unplayedPool.length > 0 ? unplayedPool : rounds;
  const target = pool[Math.floor(rng() * pool.length)];

  return createEarQuizQuestionForRound(rounds, target, rng);
}

// --- Frost Kaleidoscope Radial Symmetry & Pentatonic Helpers ---

export function getKaleidoscopeSymmetryPoints(
  dx: number,
  dy: number,
  axes: 8 | 12
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (let i = 0; i < axes; i++) {
    const theta = (i * 2 * Math.PI) / axes;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    // Primary rotation
    points.push([dx * cos - dy * sin, dx * sin + dy * cos]);
    // Mirror reflection across axis (dx, -dy) rotated by theta
    points.push([dx * cos + dy * sin, dx * sin - dy * cos]);
  }
  return points;
}

const KALEIDOSCOPE_PENTATONIC_HZ = [
  329.63, // E4
  392.0, // G4
  440.0, // A4
  493.88, // B4
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  987.77, // B5
];

export function pickKaleidoscopeNoteFreq(
  distNorm: number,
  angleNorm: number
): number {
  const clampedDist = Math.max(0, Math.min(1, distNorm));
  const clampedAngle = ((angleNorm % 1) + 1) % 1;
  const combined = clampedDist * 0.72 + clampedAngle * 0.28;
  const idx = Math.min(
    KALEIDOSCOPE_PENTATONIC_HZ.length - 1,
    Math.floor(combined * KALEIDOSCOPE_PENTATONIC_HZ.length)
  );
  return KALEIDOSCOPE_PENTATONIC_HZ[idx];
}
