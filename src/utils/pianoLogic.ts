import type {NoteName} from '../types';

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

// --- 3x3 Swap Poster Puzzle Logic ---

export function isPuzzleSolved(board: number[]): boolean {
  return board.length === 9 && board.every((val, idx) => val === idx);
}

export function createShuffledPuzzle(rng: () => number = Math.random): number[] {
  const board = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }
  // Guarantee never initially solved
  if (isPuzzleSolved(board)) {
    [board[0], board[8]] = [board[8], board[0]];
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
