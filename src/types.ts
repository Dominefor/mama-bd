export type ScreenId =
  | 'intro'
  | 'welcome'
  | 'foyer'
  | 'act1'
  | 'act2'
  | 'act3'
  | 'finale';

export type Act3Tab = 'memory' | 'piano' | 'ear' | 'puzzle' | 'kaleidoscope';

export type KeyId = 'act1' | 'act2' | 'act3';

export interface QuizQuestion {
  id: number;
  roman: string;
  location: string;
  era: string;
  title: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  fact: string;
  imageKey: string;
  localImage: string;
  fallbackImage: string;
  engravingMotif: 'bridge' | 'palace' | 'music' | 'vyborg' | 'cathedral';
}

export interface TrackItem {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  audioPath: string;
  durationLabel: string;
  durationSec: number;
  tempoBpm: number;
  notes: number[];
  librettoTitle: string;
  libretto: string[];
}

export interface MusicBoxHotspot {
  id: string;
  trackId: string;
  label: string;
  itemTitle: string;
  xPercent: number;
  yPercent: number;
  dedication: string;
}

export type NoteName =
  | 'E4'
  | 'F4'
  | 'F#4'
  | 'G4'
  | 'G#4'
  | 'A4'
  | 'A#4'
  | 'B4'
  | 'C5'
  | 'C#5'
  | 'D5'
  | 'D#5'
  | 'E5'
  | 'F5'
  | 'F#5'
  | 'G5';

export type NoteDuration = '1' | '2.' | '2' | '4.' | '4' | '8.' | '8' | '16';

export type ComposerKey =
  | 'bach'
  | 'tchaikovsky'
  | 'beethoven'
  | 'mozart'
  | 'chopin'
  | 'rachmaninoff'
  | 'schubert'
  | 'grieg'
  | 'debussy'
  | 'liszt'
  | 'schumann'
  | 'vivaldi'
  | 'glinka'
  | 'rimsky'
  | 'prokofiev'
  | 'brahms'
  | 'mendelssohn'
  | 'strauss';

export interface ComposerPraise {
  key: ComposerKey;
  name: string;
  portraitLocal: string;
  portraitFallback: string;
  headline: string;
  quote: string;
}

export interface PianoRound {
  id: string;
  composerKey: ComposerKey;
  composer: string;
  piece: string;
  tonality: string;
  keySignature: Array<'F#' | 'C#'>;
  timeSignature: [number, number];
  tempoBpm: number;
  pickupBeats?: number;
  sequence: NoteName[];
  durations: NoteDuration[];
  congratulation: string;
}

export interface MemoryCardPair {
  id: string;
  title: string;
  subtitle: string;
  localImage: string;
  fallbackImage: string;
  motif: QuizQuestion['engravingMotif'];
}

export interface PosterPuzzleItem {
  id: string;
  title: string;
  subtitle: string;
  difficultyLabel: string;
  gridSize: number;
  localImage: string;
  fallbackImage: string;
}

export interface AppSettings {
  shuffleQuiz: boolean;
  shuffleMusic: boolean;
}

export interface AppProgress {
  introCleared: boolean;
  welcomeSeen: boolean;
  quizAnswers: Record<number, number>;
  musicBoxOpened: string[];
  act3Completed: {
    memory: boolean;
    piano: boolean;
    puzzle: boolean;
  };
  finaleEarlyUnlocked: boolean;
  curtainOpened: boolean;
  bravoCount: number;
  settings: AppSettings;
}
