import {useCallback, useEffect, useState} from 'react';
import {ScrollText, Snowflake, Volume2, VolumeX} from 'lucide-react';
import {Act1Diary} from './components/Act1Diary';
import {Act2MusicBox} from './components/Act2MusicBox';
import {Act3Mystery} from './components/Act3Mystery';
import {FinaleBox} from './components/FinaleBox';
import {FrostIntro} from './components/FrostIntro';
import {MainFoyer} from './components/MainFoyer';
import {MiniPlayer} from './components/MiniPlayer';
import {PreloadCurtain} from './components/PreloadCurtain';
import {SettingsModal} from './components/SettingsModal';
import {SnowCanvas} from './components/SnowCanvas';
import {VaultTool} from './components/VaultTool';
import {WarmNoteModal} from './components/WarmNoteModal';
import {WelcomeScreen} from './components/WelcomeScreen';
import {
  WARM_NOTES,
  drawNextNoteFromDeck,
  loadPersistedNoteDeck,
  savePersistedNoteDeck,
} from './data/notes';
import type {AppProgress, AppSettings, ScreenId} from './types';
import {audioEngine, type PlayerSnapshot} from './utils/audioEngine';
import {
  clearQuizAnswers,
  loadProgress,
  resetProgress,
  saveProgress,
} from './utils/progress';

function isAutostartMode(): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
  );
}

function isVaultMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.has('vault') ||
    window.location.hash.toLowerCase().startsWith('#vault')
  );
}

function getInitialState(): {progress: AppProgress; screen: ScreenId} {
  const loaded = loadProgress();

  if (isAutostartMode()) {
    return {
      progress: {...loaded, introCleared: true, welcomeSeen: true},
      screen: 'foyer',
    };
  }

  return {
    progress: loaded,
    screen: !loaded.introCleared
      ? 'intro'
      : !loaded.welcomeSeen
        ? 'welcome'
        : 'foyer',
  };
}

export default function App() {
  const [initial] = useState(getInitialState);
  const [vaultMode, setVaultMode] = useState<boolean>(() => isVaultMode());
  const [assetsReady, setAssetsReady] = useState<boolean>(
    () => isAutostartMode() || isVaultMode()
  );
  const [progress, setProgress] = useState<AppProgress>(initial.progress);
  const [screen, setScreen] = useState<ScreenId>(initial.screen);
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [initialNoteDeck] = useState(() => loadPersistedNoteDeck());
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDeck, setNoteDeck] = useState<number[]>(initialNoteDeck.deck);
  const [noteCursor, setNoteCursor] = useState<number>(initialNoteDeck.cursor);
  const [currentNoteIdx, setCurrentNoteIdx] = useState<number | null>(
    initialNoteDeck.lastNoteIdx
  );
  const [noteKey, setNoteKey] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shuffleNonce, setShuffleNonce] = useState(0);
  const [player, setPlayer] = useState<PlayerSnapshot>(() =>
    audioEngine.getSnapshot()
  );

  useEffect(() => {
    if (isAutostartMode()) {
      void import('./utils/preloader').then(
        ({preloadCriticalAssets, warmRemainingAssets}) => {
          void preloadCriticalAssets(() => {}).then(() => warmRemainingAssets());
        }
      );
    }
    const onHashChange = () => {
      if (isVaultMode()) {
        setVaultMode(true);
        setAssetsReady(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    const unsub = audioEngine.subscribe(setPlayer);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      unsub();
    };
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleAssetsReady = useCallback(() => {
    setAssetsReady(true);
  }, []);

  const handleFirstTouch = useCallback(() => {
    audioEngine.startAmbient();
  }, []);

  const handleIntroComplete = useCallback(() => {
    setProgress((prev) => ({...prev, introCleared: true}));
    setScreen((prevScreen) => (prevScreen === 'intro' ? 'welcome' : prevScreen));
  }, []);

  const handleWelcomeContinue = useCallback(() => {
    audioEngine.startAmbient();
    setProgress((prev) => ({...prev, welcomeSeen: true}));
    setScreen('foyer');
  }, []);

  const handleQuizAnswer = useCallback(
    (questionId: number, optionIndex: number) => {
      audioEngine.startAmbient();
      setProgress((prev) => ({
        ...prev,
        quizAnswers: {...prev.quizAnswers, [questionId]: optionIndex},
      }));
    },
    []
  );

  const handleOpenHotspot = useCallback(
    (hotspotId: string, trackId: string) => {
      audioEngine.playTrack(trackId);
      setProgress((prev) => ({
        ...prev,
        musicBoxOpened: prev.musicBoxOpened.includes(hotspotId)
          ? prev.musicBoxOpened
          : [...prev.musicBoxOpened, hotspotId],
      }));
    },
    []
  );

  const handleCompleteAct3Game = useCallback(
    (game: 'memory' | 'piano' | 'puzzle') => {
      setProgress((prev) => ({
        ...prev,
        act3Completed: {...prev.act3Completed, [game]: true},
      }));
    },
    []
  );

  const handleEarlyUnlockFinale = useCallback(() => {
    setProgress((prev) => ({...prev, finaleEarlyUnlocked: true}));
    setScreen('finale');
  }, []);

  const handleOpenCurtain = useCallback(() => {
    audioEngine.playTrack('track5');
    setProgress((prev) => ({...prev, curtainOpened: true}));
  }, []);

  const drawNoteAndUnfold = useCallback(() => {
    audioEngine.startAmbient();
    audioEngine.playPaperUnfold();
    const next = drawNextNoteFromDeck(noteDeck, noteCursor, currentNoteIdx);
    setNoteDeck(next.deck);
    setNoteCursor(next.cursor);
    setCurrentNoteIdx(next.noteIndex);
    savePersistedNoteDeck({
      deck: next.deck,
      cursor: next.cursor,
      lastNoteIdx: next.noteIndex,
    });
    setNoteKey((k) => k + 1);
    setNoteModalOpen(true);
  }, [noteDeck, noteCursor, currentNoteIdx]);

  const handleReset = useCallback(() => {
    audioEngine.pauseTrack();
    const fresh = resetProgress();
    setProgress(fresh);
    setShuffleNonce((n) => n + 1);
    setScreen('intro');
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: {...prev.settings, ...patch},
    }));
    if (patch.shuffleQuiz || patch.shuffleMusic) {
      setShuffleNonce((n) => n + 1);
    }
  }, []);

  const handleReshuffleNow = useCallback(() => {
    setShuffleNonce((n) => n + 1);
  }, []);

  const handleResetQuizAnswers = useCallback(() => {
    setProgress((prev) => clearQuizAnswers(prev));
    setShuffleNonce((n) => n + 1);
  }, []);

  const handleExitVault = useCallback(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('vault');
      if (url.hash.toLowerCase().startsWith('#vault')) {
        url.hash = '';
      }
      window.history.replaceState({}, '', url.toString());
    }
    setVaultMode(false);
    setAssetsReady(isAutostartMode());
  }, []);

  return (
    <div
      data-screen={vaultMode ? 'vault' : assetsReady ? screen : 'preload'}
      className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,_#18253D_0%,_#0B101B_58%,_#1B0B13_100%)] sm:p-4"
    >
      {/* Desktop Outer December Snowfall */}
      <SnowCanvas
        enabled={snowEnabled}
        density="ambient"
        className="pointer-events-none fixed inset-0 z-10 hidden h-full w-full sm:block"
      />

      {/* Centered Mobile Philharmonic Program Shell (max-w-[440px] on desktop) */}
      <main className="relative z-20 flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-[#0B101B]/94 shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:h-[min(860px,calc(100dvh-32px))] sm:rounded-[30px] sm:border sm:border-[#C9A86A]/35">
        {/* Mobile & Card-Interior Snowfall Overlay (always visible on phones too) */}
        <SnowCanvas
          enabled={snowEnabled}
          density="overlay"
          className="pointer-events-none absolute inset-0 z-[25] h-full w-full"
        />

        {vaultMode ? (
          <VaultTool onExit={handleExitVault} />
        ) : !assetsReady ? (
          <PreloadCurtain onReady={handleAssetsReady} />
        ) : (
          <>
            {/* Global Top Sound, Snow & Always-Visible Warm Note Controls */}
            {screen === 'intro' ? (
              <div className="pt-safe pointer-events-none absolute top-2 right-2 left-2 z-30 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={drawNoteAndUnfold}
                  aria-label="Открыть тёплую записку"
                  className="pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[#C9A86A]/45 bg-[#0B101B]/55 px-3 text-xs font-medium whitespace-nowrap text-[#C9A86A] backdrop-blur-sm transition hover:bg-[#0B101B]/75"
                >
                  <ScrollText className="h-3.5 w-3.5 shrink-0" />
                  Записка
                </button>
                <button
                  type="button"
                  onClick={() => setSnowEnabled((s) => !s)}
                  aria-label={snowEnabled ? 'Выключить снег' : 'Включить снег'}
                  aria-pressed={snowEnabled}
                  className="pointer-events-auto flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#0B101B]/35 text-[#F3EDE2] backdrop-blur-sm transition hover:bg-[#0B101B]/55"
                >
                  <Snowflake className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => audioEngine.toggleMute()}
                  aria-label={player.muted ? 'Включить звук' : 'Выключить звук'}
                  aria-pressed={!player.muted}
                  className="pointer-events-auto flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#0B101B]/35 text-[#F3EDE2] backdrop-blur-sm transition hover:bg-[#0B101B]/55"
                >
                  {player.muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            ) : (
              <div className="pt-safe flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[#C9A86A]/15 bg-[#0D1320]/95 px-3">
                <button
                  type="button"
                  onClick={() => setScreen('foyer')}
                  className="font-serif-display min-h-[44px] shrink-0 px-1 text-base font-semibold tracking-wide whitespace-nowrap text-[#C9A86A]"
                >
                  Опус 62
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={drawNoteAndUnfold}
                    aria-label="Открыть тёплую записку"
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[#C9A86A]/40 bg-[#C9A86A]/10 px-3 text-xs font-medium whitespace-nowrap text-[#C9A86A] transition hover:border-[#C9A86A] hover:bg-[#C9A86A]/18 active:scale-[0.97]"
                  >
                    <ScrollText className="h-3.5 w-3.5 shrink-0" />
                    Записка
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnowEnabled((s) => !s)}
                    aria-label={snowEnabled ? 'Выключить снег' : 'Включить снег'}
                    aria-pressed={snowEnabled}
                    className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition ${
                      snowEnabled
                        ? 'text-[#C9A86A]'
                        : 'text-[#F3EDE2]/45 hover:text-[#F3EDE2]'
                    }`}
                  >
                    <Snowflake className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => audioEngine.toggleMute()}
                    aria-label={player.muted ? 'Включить звук' : 'Выключить звук'}
                    aria-pressed={!player.muted}
                    className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition ${
                      player.muted
                        ? 'text-[#F3EDE2]/45'
                        : 'text-[#C9A86A]'
                    }`}
                  >
                    {player.muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Active Screen */}
            {screen === 'intro' && (
              <FrostIntro
                onComplete={handleIntroComplete}
                onFirstTouch={handleFirstTouch}
              />
            )}

            {screen === 'welcome' && (
              <WelcomeScreen onContinue={handleWelcomeContinue} />
            )}

            {screen === 'foyer' && (
              <MainFoyer
                progress={progress}
                onNavigate={setScreen}
                onEarlyUnlockFinale={handleEarlyUnlockFinale}
                onOpenSettings={() => setSettingsOpen(true)}
                onReset={handleReset}
              />
            )}

            {screen === 'act1' && (
              <Act1Diary
                answers={progress.quizAnswers}
                shuffleQuiz={progress.settings.shuffleQuiz}
                shuffleNonce={shuffleNonce}
                onAnswer={handleQuizAnswer}
                onOpenSettings={() => setSettingsOpen(true)}
                onBack={() => setScreen('foyer')}
              />
            )}

            {screen === 'act2' && (
              <Act2MusicBox
                openedIds={progress.musicBoxOpened}
                onOpenHotspot={handleOpenHotspot}
                onDrawNote={drawNoteAndUnfold}
                onBack={() => setScreen('foyer')}
              />
            )}

            {screen === 'act3' && (
              <Act3Mystery
                progress={progress}
                shuffleNonce={shuffleNonce}
                onCompleteGame={handleCompleteAct3Game}
                onOpenSettings={() => setSettingsOpen(true)}
                onBack={() => setScreen('foyer')}
              />
            )}

            {screen === 'finale' && (
              <FinaleBox
                curtainOpened={progress.curtainOpened}
                onOpenCurtain={handleOpenCurtain}
                onBack={() => setScreen('foyer')}
              />
            )}

            {/* Docked Gilded Mini-Player (appears after passing FrostIntro) */}
            {screen !== 'intro' && (
              <MiniPlayer
                player={player}
                onTogglePlay={(id) => audioEngine.toggleTrack(id)}
                onSelectTrack={(id) => audioEngine.playTrack(id)}
                onSeek={(sec) => audioEngine.seekTo(sec)}
                onToggleBgmMute={() => audioEngine.toggleBgmMute()}
              />
            )}

            <WarmNoteModal
              open={noteModalOpen && currentNoteIdx !== null}
              noteText={
                currentNoteIdx !== null ? WARM_NOTES[currentNoteIdx] : ''
              }
              noteKey={noteKey}
              seenNumber={Math.max(1, noteCursor)}
              totalNotes={WARM_NOTES.length}
              onDrawNext={drawNoteAndUnfold}
              onClose={() => setNoteModalOpen(false)}
            />

            <SettingsModal
              open={settingsOpen}
              settings={progress.settings}
              answeredQuizCount={Object.keys(progress.quizAnswers).length}
              onUpdateSettings={handleUpdateSettings}
              onReshuffleNow={handleReshuffleNow}
              onResetQuizAnswers={handleResetQuizAnswers}
              onClose={() => setSettingsOpen(false)}
            />
          </>
        )}
      </main>
    </div>
  );
}
