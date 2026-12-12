import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLACK_KEYS,
  WHITE_KEYS,
  buildOrderedDeck,
  checkMemoryPairMatch,
  computeStaffLayout,
  createEarQuizQuestion,
  createEarQuizQuestionForRound,
  createShuffledMemoryDeck,
  createShuffledPuzzle,
  evaluatePianoHit,
  formatRussianNoteHint,
  getDurationSixteenths,
  getKaleidoscopeSymmetryPoints,
  getMeasureCapacitySixteenths,
  getStaffStep,
  isPuzzleSolved,
  pickKaleidoscopeNoteFreq,
  shouldShowAccidentalOnNote,
  shuffleItems,
  swapPuzzleTiles,
} from './pianoLogic';
import fs from 'node:fs';
import path from 'node:path';
import {
  COMPOSER_PRAISES,
  IMAGE_CONFIG,
  MEMORY_MASTER_EXTRA_PAIRS,
  MEMORY_PAIRS,
  PIANO_ROUNDS,
  POSTER_PUZZLES,
  QUIZ_QUESTIONS,
} from '../data/content';

test('staff steps map E4 to bottom line (0) and F5 to top line (8)', () => {
  assert.equal(getStaffStep('E4'), 0);
  assert.equal(getStaffStep('G4'), 2);
  assert.equal(getStaffStep('B4'), 4);
  assert.equal(getStaffStep('D5'), 6);
  assert.equal(getStaffStep('F5'), 8);
  assert.equal(getStaffStep('F#5'), 8);
});

test('key signature hides redundant sharps in Bach G major and Tchaikovsky B minor', () => {
  assert.equal(shouldShowAccidentalOnNote('F#5', ['F#']), false);
  assert.equal(shouldShowAccidentalOnNote('F#5', ['F#', 'C#']), false);
  assert.equal(shouldShowAccidentalOnNote('C#5', ['F#', 'C#']), false);
  assert.equal(shouldShowAccidentalOnNote('D#5', []), true);
});

test('Russian note hints format solfege names accurately', () => {
  assert.equal(formatRussianNoteHint('G4'), 'соль');
  assert.equal(formatRussianNoteHint('F#5'), 'фа♯');
  assert.equal(formatRussianNoteHint('D#5'), 'ре♯');
});

test('piano sequence evaluation advances on match and detects completion', () => {
  const bachSeq = PIANO_ROUNDS[0].sequence;
  let step = 0;

  const wrong = evaluatePianoHit('E4', bachSeq, step);
  assert.equal(wrong.matched, false);
  assert.equal(wrong.nextStep, 0);

  for (let i = 0; i < bachSeq.length; i++) {
    const res = evaluatePianoHit(bachSeq[i], bachSeq, step);
    assert.equal(res.matched, true);
    step = res.nextStep;
    assert.equal(res.completed, i === bachSeq.length - 1);
  }
});

test('all piano rounds are extended melodies, have balanced measure durations, and every note exists on the keyboard', () => {
  const playableNotes = new Set([
    ...WHITE_KEYS.map((k) => k.note),
    ...BLACK_KEYS.map((k) => k.note),
  ]);
  for (const round of PIANO_ROUNDS) {
    assert.ok(
      round.sequence.length >= 20,
      `${round.id} should have at least 20 notes, got ${round.sequence.length}`
    );
    assert.equal(
      round.durations.length,
      round.sequence.length,
      `${round.id} durations length must match sequence length`
    );
    assert.ok(COMPOSER_PRAISES[round.composerKey], `Missing composer praise for ${round.id}`);

    const cap = getMeasureCapacitySixteenths(round.timeSignature);
    const pickup16 = Math.round((round.pickupBeats ?? 0) * 4);
    const leadingRest = pickup16 > 0 && pickup16 < cap ? cap - pickup16 : 0;
    const total =
      leadingRest +
      round.durations.reduce((acc, d) => acc + getDurationSixteenths(d), 0);
    assert.equal(
      total % cap,
      0,
      `${round.id} measure duration sum (${total}) must divide evenly into ${round.timeSignature.join('/')}`
    );

    const layout = computeStaffLayout(
      round.sequence,
      round.durations,
      round.timeSignature,
      round.pickupBeats ?? 0
    );
    assert.equal(layout.noteXs.length, round.sequence.length);
    assert.equal(layout.barlineXs.length, total / cap - 1);

    for (const note of round.sequence) {
      assert.ok(
        playableNotes.has(note),
        `Note ${note} in ${round.id} must exist on keyboard`
      );
    }
  }
});

test('all memory pairs, composer portraits, and quiz/scene assets resolve to real non-empty files in public/', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const assertPublicFile = (relPath: string) => {
    const full = path.join(publicDir, relPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(full), `Missing asset on disk: ${relPath}`);
    assert.ok(fs.statSync(full).size > 0, `Empty asset on disk: ${relPath}`);
  };

  assertPublicFile(IMAGE_CONFIG.frostBg.local);
  assertPublicFile(IMAGE_CONFIG.windowSpb.local);
  assertPublicFile(IMAGE_CONFIG.posterPuzzle.local);
  assertPublicFile(IMAGE_CONFIG.finaleStage.local);

  assert.equal(QUIZ_QUESTIONS.length, 145);
  const quizIds = new Set(QUIZ_QUESTIONS.map((q) => q.id));
  assert.equal(quizIds.size, 145);
  QUIZ_QUESTIONS.forEach((q, idx) => {
    assert.equal(q.id, idx + 1, `Expected contiguous quiz id ${idx + 1}, got ${q.id}`);
    assert.equal(q.options.length, 4, `Quiz ${q.id} must have 4 options`);
    assert.ok(
      q.correctIndex >= 0 && q.correctIndex < 4,
      `Quiz ${q.id} correctIndex out of range`
    );
    if (q.localImage) {
      assertPublicFile(q.localImage);
    }
  });

  assert.equal(MEMORY_PAIRS.length, 6);
  assert.equal(MEMORY_MASTER_EXTRA_PAIRS.length, 2);
  for (const pair of [...MEMORY_PAIRS, ...MEMORY_MASTER_EXTRA_PAIRS]) {
    assertPublicFile(pair.localImage);
    assert.ok(
      pair.fallbackImage.startsWith('/src/assets/images/'),
      `Memory pair ${pair.id} must have bundled fallbackImage`
    );
  }
  assert.equal(PIANO_ROUNDS.length, 50);
  const pianoIds = new Set(PIANO_ROUNDS.map((r) => r.id));
  assert.equal(pianoIds.size, 50, 'All 50 piano round IDs must be unique');
  const griegMorning = PIANO_ROUNDS.find((r) => r.id === 'grieg_morning');
  assert.ok(griegMorning, 'Expected grieg_morning in PIANO_ROUNDS');
  const griegLayout = computeStaffLayout(
    griegMorning.sequence,
    griegMorning.durations,
    griegMorning.timeSignature,
    griegMorning.pickupBeats ?? 0
  );
  assert.equal(griegLayout.beamGroups[0]?.noteIndices.length, 3);

  assert.equal(Object.keys(COMPOSER_PRAISES).length, 18);
  for (const praise of Object.values(COMPOSER_PRAISES)) {
    assertPublicFile(praise.portraitLocal);
  }
  assert.equal(POSTER_PUZZLES.length, 5);
  for (let i = 0; i < POSTER_PUZZLES.length; i++) {
    assertPublicFile(POSTER_PUZZLES[i].localImage);
    if (i > 0) {
      assert.ok(POSTER_PUZZLES[i].gridSize >= POSTER_PUZZLES[i - 1].gridSize);
    }
  }
});

test('memory deck creates 12 tiles in 6 pairs and detects matches', () => {
  const deck = createShuffledMemoryDeck(['a', 'b', 'c', 'd', 'e', 'f'], () => 0.42);
  assert.equal(deck.length, 12);
  const idxA1 = deck.findIndex((t) => t.pairId === 'c');
  const idxA2 = deck.findIndex((t, idx) => t.pairId === 'c' && idx !== idxA1);
  const idxOther = deck.findIndex((t) => t.pairId !== 'c');
  assert.equal(checkMemoryPairMatch(deck, idxA1, idxA2), true);
  assert.equal(checkMemoryPairMatch(deck, idxA1, idxOther), false);
  assert.equal(checkMemoryPairMatch(deck, idxA1, idxA1), false);
});

test('N×N puzzle shuffles away from solved state and swaps cleanly', () => {
  const solved = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  assert.equal(isPuzzleSolved(solved), true);

  for (const size of [9, 16, 25, 36]) {
    const board = createShuffledPuzzle(() => 0.99, size);
    assert.equal(board.length, size);
    assert.equal(isPuzzleSolved(board), false);
  }

  const swapped = swapPuzzleTiles(solved, 0, 1);
  assert.deepEqual(swapped, [1, 0, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(isPuzzleSolved(swapped), false);
  assert.equal(isPuzzleSolved(swapPuzzleTiles(swapped, 0, 1)), true);
});

test('resolveAssetUrl builds relative URLs compatible with GitHub Pages subpaths', async () => {
  const {resolveAssetUrl} = await import('./assetUrl');
  assert.equal(
    resolveAssetUrl('/images/01_novosaratovka.webp', './'),
    './images/01_novosaratovka.webp'
  );
  assert.equal(
    resolveAssetUrl('/audio/bgm_ambient.mp3', '/mama-bd/'),
    '/mama-bd/audio/bgm_ambient.mp3'
  );
  assert.equal(
    resolveAssetUrl('blob:https://example.com/abc', './'),
    'blob:https://example.com/abc'
  );
});

test('certificateVault encrypts and decrypts binary PDF payloads with AES-256-GCM and rejects wrong codes', async () => {
  const {decryptCertificateBytes, encryptCertificateBytes} = await import(
    './certificateVault'
  );
  const samplePdf = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj');
  const encrypted = await encryptCertificateBytes(
    samplePdf,
    'application/pdf',
    'mariinsky.pdf',
    '0912'
  );

  // Encrypted blob must not leak plaintext header or filename
  const rawText = new TextDecoder('latin1').decode(encrypted);
  assert.equal(rawText.includes('%PDF-1.4'), false);
  assert.equal(rawText.includes('mariinsky.pdf'), false);

  const decrypted = await decryptCertificateBytes(encrypted, '0912');
  assert.equal(decrypted.kind, 'pdf');
  assert.equal(decrypted.mimeType, 'application/pdf');
  assert.equal(decrypted.filename, 'mariinsky.pdf');
  assert.deepEqual(decrypted.bytes, samplePdf);

  await assert.rejects(
    () => decryptCertificateBytes(encrypted, 'wrong-code'),
    /Код не подошёл/
  );
});

test('warm notes deck has 40 unique notes and cycles without immediate repeats', async () => {
  const {
    WARM_NOTES,
    createShuffledNoteOrder,
    drawNextNoteFromDeck,
    getTimeOfDayGreeting,
  } = await import('../data/notes');

  assert.equal(WARM_NOTES.length, 40);
  const unique = new Set(WARM_NOTES.map((n) => n.trim()));
  assert.equal(unique.size, 40);
  for (const note of WARM_NOTES) {
    assert.ok(note.trim().length > 20);
  }

  let deck = createShuffledNoteOrder(WARM_NOTES.length, () => 0.37);
  let cursor = 0;
  let lastIdx: number | null = null;
  const firstCycle = new Set<number>();

  for (let i = 0; i < WARM_NOTES.length; i++) {
    const draw = drawNextNoteFromDeck(deck, cursor, lastIdx, () => 0.37);
    deck = draw.deck;
    cursor = draw.cursor;
    firstCycle.add(draw.noteIndex);
    lastIdx = draw.noteIndex;
  }
  assert.equal(firstCycle.size, 40);

  // Reshuffle transition must not repeat the immediate previous note
  const nextCycleDraw = drawNextNoteFromDeck(deck, cursor, lastIdx, () => 0.37);
  assert.notEqual(nextCycleDraw.noteIndex, lastIdx);

  assert.equal(getTimeOfDayGreeting(8).period, 'morning');
  assert.equal(getTimeOfDayGreeting(14).period, 'day');
  assert.equal(getTimeOfDayGreeting(20).period, 'evening');
  assert.equal(getTimeOfDayGreeting(2).period, 'night');
  assert.equal(getTimeOfDayGreeting(23).period, 'night');

  const {loadPersistedNoteDeck, savePersistedNoteDeck} = await import('../data/notes');
  const map = new Map<string, string>();
  const memStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
  savePersistedNoteDeck({deck, cursor: 17, lastNoteIdx: deck[16]}, memStorage);
  const restored = loadPersistedNoteDeck(memStorage);
  assert.deepEqual(restored.deck, deck);
  assert.equal(restored.cursor, 17);
  assert.equal(restored.lastNoteIdx, deck[16]);
});

test('master memory deck builds 16 tiles across 8 unique pairs', () => {
  const allPairIds = [...MEMORY_PAIRS, ...MEMORY_MASTER_EXTRA_PAIRS].map(
    (p) => p.id
  );
  assert.equal(allPairIds.length, 8);
  const deck = createShuffledMemoryDeck(allPairIds, () => 0.29);
  assert.equal(deck.length, 16);
  const uniquePairs = new Set(deck.map((t) => t.pairId));
  assert.equal(uniquePairs.size, 8);
});

test('ear quiz generator builds 4 distinct choices including target and avoids recent repeats', () => {
  const recent = PIANO_ROUNDS.slice(0, 10).map((r) => r.id);
  const q = createEarQuizQuestion(PIANO_ROUNDS, recent, () => 0.33);
  assert.equal(recent.includes(q.round.id), false);
  assert.equal(q.choices.length, 4);
  const ids = new Set(q.choices.map((c) => c.id));
  assert.equal(ids.size, 4);
  assert.equal(ids.has(q.round.id), true);
});

test('frost kaleidoscope computes dihedral symmetry points and pentatonic frequencies', () => {
  const pts8 = getKaleidoscopeSymmetryPoints(30, 12, 8);
  const pts12 = getKaleidoscopeSymmetryPoints(30, 12, 12);
  assert.equal(pts8.length, 16);
  assert.equal(pts12.length, 24);
  // First point equals input (rotation 0), second equals mirror reflection across X-axis
  assert.ok(Math.abs(pts8[0][0] - 30) < 1e-6 && Math.abs(pts8[0][1] - 12) < 1e-6);
  assert.ok(Math.abs(pts8[1][0] - 30) < 1e-6 && Math.abs(pts8[1][1] + 12) < 1e-6);

  const lowFreq = pickKaleidoscopeNoteFreq(0, 0);
  const highFreq = pickKaleidoscopeNoteFreq(1, 0.99);
  assert.ok(lowFreq >= 300 && highFreq > lowFreq && highFreq <= 1100);
});

test('buildOrderedDeck preserves order when disabled, shuffles without losing elements when enabled, and targeted ear quiz builds 4 unique choices', () => {
  const sequentialQuiz = buildOrderedDeck(QUIZ_QUESTIONS, false);
  assert.deepEqual(
    sequentialQuiz.map((q) => q.id),
    QUIZ_QUESTIONS.map((q) => q.id)
  );

  const shuffledQuiz = buildOrderedDeck(QUIZ_QUESTIONS, true, () => 0.37);
  assert.equal(shuffledQuiz.length, QUIZ_QUESTIONS.length);
  assert.notDeepEqual(
    shuffledQuiz.map((q) => q.id),
    QUIZ_QUESTIONS.map((q) => q.id)
  );
  assert.equal(new Set(shuffledQuiz.map((q) => q.id)).size, QUIZ_QUESTIONS.length);

  const shuffledMusic = shuffleItems(PIANO_ROUNDS, () => 0.41);
  assert.equal(shuffledMusic.length, PIANO_ROUNDS.length);
  assert.equal(new Set(shuffledMusic.map((r) => r.id)).size, PIANO_ROUNDS.length);

  const target = shuffledMusic[0];
  const targetedEar = createEarQuizQuestionForRound(
    PIANO_ROUNDS,
    target,
    () => 0.25
  );
  assert.equal(targetedEar.round.id, target.id);
  assert.equal(targetedEar.choices.length, 4);
  assert.equal(new Set(targetedEar.choices.map((c) => c.id)).size, 4);
  assert.equal(
    targetedEar.choices.some((c) => c.id === target.id),
    true
  );
});


