import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canEnterFinale,
  clearQuizAnswers,
  countEarnedKeys,
  createInitialProgress,
  getEarnedKeys,
  hasExploredAnySection,
  isAct1Complete,
  isAct2Complete,
  isAct3Complete,
  loadProgress,
  resetProgress,
  saveProgress,
} from './progress';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

test('initial progress has 0 keys and locked finale', () => {
  const p = createInitialProgress();
  assert.equal(countEarnedKeys(p), 0);
  assert.equal(isAct1Complete(p), false);
  assert.equal(isAct2Complete(p), false);
  assert.equal(isAct3Complete(p), false);
  assert.equal(canEnterFinale(p), false);
  assert.equal(hasExploredAnySection(p), false);
});

test('act1 key unlocks after 5 answered questions', () => {
  const p = createInitialProgress();
  p.quizAnswers = {1: 1, 2: 1, 3: 1, 4: 1};
  assert.equal(isAct1Complete(p), false);
  p.quizAnswers[5] = 1;
  assert.equal(isAct1Complete(p), true);
  assert.equal(countEarnedKeys(p), 1);
  assert.equal(hasExploredAnySection(p), true);
});

test('act2 key unlocks after all 5 unique hotspots are opened', () => {
  const p = createInitialProgress();
  p.musicBoxOpened = ['teacup', 'notebook', 'teacup', 'ticket', 'opera_glasses'];
  assert.equal(isAct2Complete(p), false);
  p.musicBoxOpened.push('invitation');
  assert.equal(isAct2Complete(p), true);
});

test('act3 key unlocks only when all 3 mini-games are finished', () => {
  const p = createInitialProgress();
  p.act3Completed.memory = true;
  p.act3Completed.piano = true;
  assert.equal(isAct3Complete(p), false);
  p.act3Completed.puzzle = true;
  assert.equal(isAct3Complete(p), true);
});

test('finale unlocks with 3 keys or early unlock flag', () => {
  const p = createInitialProgress();
  p.finaleEarlyUnlocked = true;
  assert.equal(canEnterFinale(p), true);

  const p2 = createInitialProgress();
  p2.quizAnswers = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
  p2.musicBoxOpened = ['teacup', 'notebook', 'ticket', 'opera_glasses', 'invitation'];
  p2.act3Completed = {memory: true, piano: true, puzzle: true};
  assert.deepEqual(getEarnedKeys(p2), {act1: true, act2: true, act3: true});
  assert.equal(countEarnedKeys(p2), 3);
  assert.equal(canEnterFinale(p2), true);
});

test('save, load, and reset progress round-trips via storage', () => {
  const store = createMemoryStorage();
  const p = createInitialProgress();
  p.introCleared = true;
  p.welcomeSeen = true;
  p.quizAnswers = {1: 1, 2: 0};
  p.bravoCount = 3;
  saveProgress(p, store);

  const loaded = loadProgress(store);
  assert.equal(loaded.introCleared, true);
  assert.equal(loaded.welcomeSeen, true);
  assert.deepEqual(loaded.quizAnswers, {1: 1, 2: 0});
  assert.equal(loaded.bravoCount, 3);

  const cleared = resetProgress(store);
  assert.equal(cleared.introCleared, false);
  assert.equal(cleared.welcomeSeen, false);
  assert.equal(loadProgress(store).bravoCount, 0);
});

test('settings persist cleanly and clearQuizAnswers resets only quiz answers', () => {
  const store = createMemoryStorage();
  const p = createInitialProgress();
  p.introCleared = true;
  p.welcomeSeen = true;
  p.quizAnswers = {1: 1, 2: 2, 5: 0};
  p.musicBoxOpened = ['teacup'];
  p.act3Completed.piano = true;
  p.settings = {shuffleQuiz: true, shuffleMusic: true};
  saveProgress(p, store);

  const loaded = loadProgress(store);
  assert.deepEqual(loaded.settings, {shuffleQuiz: true, shuffleMusic: true});

  const resetQuizOnly = clearQuizAnswers(loaded);
  assert.deepEqual(resetQuizOnly.quizAnswers, {});
  assert.equal(isAct1Complete(resetQuizOnly), false);
  assert.deepEqual(resetQuizOnly.musicBoxOpened, ['teacup']);
  assert.equal(resetQuizOnly.act3Completed.piano, true);
  assert.deepEqual(resetQuizOnly.settings, {
    shuffleQuiz: true,
    shuffleMusic: true,
  });
});
