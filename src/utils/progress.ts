import type {AppProgress, AppSettings, KeyId} from '../types';

export const PROGRESS_STORAGE_KEY = 'marina_opus62_progress_v1';

export const ACT1_MIN_QUESTIONS_FOR_KEY = 5;
export const ACT2_TOTAL_HOTSPOTS = 5;

export function createDefaultSettings(): AppSettings {
  return {
    shuffleQuiz: false,
    shuffleMusic: false,
  };
}

export function createInitialProgress(): AppProgress {
  return {
    introCleared: false,
    welcomeSeen: false,
    quizAnswers: {},
    musicBoxOpened: [],
    act3Completed: {
      memory: false,
      piano: false,
      puzzle: false,
    },
    finaleEarlyUnlocked: false,
    curtainOpened: false,
    bravoCount: 0,
    settings: createDefaultSettings(),
  };
}

export function loadProgress(storage?: Pick<Storage, 'getItem'>): AppProgress {
  const base = createInitialProgress();
  try {
    const store =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return base;
    const raw = store.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppProgress>;
    return {
      introCleared: Boolean(parsed.introCleared),
      welcomeSeen: Boolean(parsed.welcomeSeen),
      quizAnswers:
        parsed.quizAnswers && typeof parsed.quizAnswers === 'object'
          ? parsed.quizAnswers
          : {},
      musicBoxOpened: Array.isArray(parsed.musicBoxOpened)
        ? parsed.musicBoxOpened.filter((x): x is string => typeof x === 'string')
        : [],
      act3Completed: {
        memory: Boolean(parsed.act3Completed?.memory),
        piano: Boolean(parsed.act3Completed?.piano),
        puzzle: Boolean(parsed.act3Completed?.puzzle),
      },
      finaleEarlyUnlocked: Boolean(parsed.finaleEarlyUnlocked),
      curtainOpened: Boolean(parsed.curtainOpened),
      bravoCount:
        typeof parsed.bravoCount === 'number' && parsed.bravoCount >= 0
          ? parsed.bravoCount
          : 0,
      settings: {
        shuffleQuiz: Boolean(parsed.settings?.shuffleQuiz),
        shuffleMusic: Boolean(parsed.settings?.shuffleMusic),
      },
    };
  } catch {
    return base;
  }
}

export function saveProgress(
  progress: AppProgress,
  storage?: Pick<Storage, 'setItem'>
): void {
  try {
    const store =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function resetProgress(
  storage?: Pick<Storage, 'removeItem'>
): AppProgress {
  try {
    const store =
      storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return createInitialProgress();
}

export function clearQuizAnswers(progress: AppProgress): AppProgress {
  return {
    ...progress,
    quizAnswers: {},
  };
}

export function isAct1Complete(progress: AppProgress): boolean {
  return Object.keys(progress.quizAnswers).length >= ACT1_MIN_QUESTIONS_FOR_KEY;
}

export function isAct2Complete(progress: AppProgress): boolean {
  return new Set(progress.musicBoxOpened).size >= ACT2_TOTAL_HOTSPOTS;
}

export function isAct3Complete(progress: AppProgress): boolean {
  const {memory, piano, puzzle} = progress.act3Completed;
  return memory && piano && puzzle;
}

export function getEarnedKeys(progress: AppProgress): Record<KeyId, boolean> {
  return {
    act1: isAct1Complete(progress),
    act2: isAct2Complete(progress),
    act3: isAct3Complete(progress),
  };
}

export function countEarnedKeys(progress: AppProgress): number {
  const keys = getEarnedKeys(progress);
  return (keys.act1 ? 1 : 0) + (keys.act2 ? 1 : 0) + (keys.act3 ? 1 : 0);
}

export function hasExploredAnySection(progress: AppProgress): boolean {
  return (
    Object.keys(progress.quizAnswers).length > 0 ||
    progress.musicBoxOpened.length > 0 ||
    progress.act3Completed.memory ||
    progress.act3Completed.piano ||
    progress.act3Completed.puzzle
  );
}

export function canEnterFinale(progress: AppProgress): boolean {
  return countEarnedKeys(progress) === 3 || progress.finaleEarlyUnlocked;
}
