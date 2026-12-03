import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLACK_KEYS,
  WHITE_KEYS,
  checkMemoryPairMatch,
  createShuffledMemoryDeck,
  createShuffledPuzzle,
  evaluatePianoHit,
  formatRussianNoteHint,
  getStaffStep,
  isPuzzleSolved,
  shouldShowAccidentalOnNote,
  swapPuzzleTiles,
} from './pianoLogic';
import fs from 'node:fs';
import path from 'node:path';
import {MEMORY_PAIRS, PIANO_ROUNDS, QUIZ_QUESTIONS, IMAGE_CONFIG} from '../data/content';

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

test('all piano rounds are extended melodies and every note exists on the keyboard', () => {
  const playableNotes = new Set([
    ...WHITE_KEYS.map((k) => k.note),
    ...BLACK_KEYS.map((k) => k.note),
  ]);
  for (const round of PIANO_ROUNDS) {
    assert.ok(
      round.sequence.length >= 20,
      `${round.id} should have at least 20 notes, got ${round.sequence.length}`
    );
    for (const note of round.sequence) {
      assert.ok(
        playableNotes.has(note),
        `Note ${note} in ${round.id} must exist on keyboard`
      );
    }
  }
});

test('all memory pairs and quiz/scene assets resolve to real non-empty files in public/', () => {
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

  assert.equal(QUIZ_QUESTIONS.length, 15);
  for (const q of QUIZ_QUESTIONS) {
    assertPublicFile(q.localImage);
  }

  assert.equal(MEMORY_PAIRS.length, 6);
  for (const pair of MEMORY_PAIRS) {
    assertPublicFile(pair.localImage);
    assert.ok(
      pair.fallbackImage.startsWith('/src/assets/images/'),
      `Memory pair ${pair.id} must have bundled fallbackImage`
    );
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

test('3x3 puzzle shuffles away from solved state and swaps cleanly', () => {
  const solved = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  assert.equal(isPuzzleSolved(solved), true);

  const board = createShuffledPuzzle(() => 0.99);
  assert.equal(board.length, 9);
  assert.equal(isPuzzleSolved(board), false);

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


