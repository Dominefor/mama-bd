import {AUDIO_CONFIG, TRACKS} from '../data/content';
import type {NoteName, TrackItem} from '../types';
import {NOTE_FREQUENCIES} from './pianoLogic';
import {hasPublicAudio, resolveAssetUrl} from './mediaRegistry';

export interface PlayerSnapshot {
  currentTrackId: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  progressSec: number;
  durationSec: number;
  muted: boolean;
  bgmMuted: boolean;
  pianoSilence: boolean;
  bgmStarted: boolean;
}

type Listener = (snap: PlayerSnapshot) => void;

class OpusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private bgmElement: HTMLAudioElement | null = null;
  private preloadedBgmUrl: string | null = null;
  private trackCache = new Map<string, HTMLAudioElement>();
  private activeTrackElement: HTMLAudioElement | null = null;
  private tracksPreloadStarted = false;
  private playRequestId = 0;

  private snapshot: PlayerSnapshot = {
    currentTrackId: null,
    isPlaying: false,
    isLoading: false,
    progressSec: 0,
    durationSec: 180,
    muted: false,
    bgmMuted: false,
    pianoSilence: false,
    bgmStarted: false,
  };

  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn({...this.snapshot});
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    const copy = {...this.snapshot};
    this.listeners.forEach((fn) => fn(copy));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.snapshot.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private withReadyContext(fn: (ctx: AudioContext) => void): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          fn(ctx);
        })
        .catch(() => {});
    } else {
      fn(ctx);
    }
  }

  private getOrCreateTrackElement(track: TrackItem): HTMLAudioElement | null {
    if (typeof window === 'undefined' || !hasPublicAudio(track.audioPath)) {
      return null;
    }
    const existing = this.trackCache.get(track.id);
    if (existing) return existing;

    const audio = new Audio(resolveAssetUrl(track.audioPath));
    audio.preload = 'auto';
    audio.volume = this.snapshot.muted ? 0 : 0.88;

    audio.addEventListener('loadedmetadata', () => {
      if (
        this.activeTrackElement === audio &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        this.snapshot.durationSec = Math.round(audio.duration);
        this.emit();
      }
    });

    audio.addEventListener('canplay', () => {
      if (this.activeTrackElement === audio && this.snapshot.isLoading) {
        this.snapshot.isLoading = false;
        this.emit();
      }
    });

    audio.addEventListener('playing', () => {
      if (this.activeTrackElement === audio) {
        this.snapshot.isLoading = false;
        this.snapshot.isPlaying = true;
        this.emit();
      }
    });

    audio.addEventListener('waiting', () => {
      if (this.activeTrackElement === audio && this.snapshot.isPlaying) {
        this.snapshot.isLoading = true;
        this.emit();
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (this.activeTrackElement === audio) {
        this.snapshot.progressSec = audio.currentTime;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          this.snapshot.durationSec = Math.round(audio.duration);
        }
        this.emit();
      }
    });

    audio.addEventListener('ended', () => {
      if (this.activeTrackElement === audio) {
        this.snapshot.isPlaying = false;
        this.snapshot.isLoading = false;
        this.snapshot.progressSec = 0;
        this.emit();
        this.resumeBgmIfAllowed();
      }
    });

    audio.addEventListener('error', () => {
      if (this.activeTrackElement === audio) {
        this.snapshot.isPlaying = false;
        this.snapshot.isLoading = false;
        this.emit();
      }
    });

    this.trackCache.set(track.id, audio);
    return audio;
  }

  private getOrCreateBgmElement(): HTMLAudioElement | null {
    if (
      typeof window === 'undefined' ||
      !hasPublicAudio(AUDIO_CONFIG.bgmAmbient)
    ) {
      return null;
    }
    if (this.bgmElement) return this.bgmElement;

    const src =
      this.preloadedBgmUrl ?? resolveAssetUrl(AUDIO_CONFIG.bgmAmbient);
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = this.snapshot.muted ? 0 : 0.34;
    this.bgmElement = audio;
    return audio;
  }

  /**
   * Attaches a fully buffered Blob URL for the ambient BGM so playback begins in 0 ms.
   */
  setPreloadedBgmUrl(blobUrl: string): void {
    if (typeof window === 'undefined') return;
    this.preloadedBgmUrl = blobUrl;
    const bgm = this.getOrCreateBgmElement();
    if (bgm && bgm.src !== blobUrl) {
      const wasPlaying = !bgm.paused;
      bgm.src = blobUrl;
      bgm.load();
      if (wasPlaying && !this.snapshot.muted && !this.snapshot.isPlaying) {
        void bgm.play().catch(() => {});
      }
    } else if (bgm) {
      bgm.load();
    }
  }

  /**
   * Sequentially warms up Act 2 / Finale tracks one at a time AFTER critical startup assets finish.
   */
  async preloadTracksSequentially(): Promise<void> {
    if (typeof window === 'undefined' || this.tracksPreloadStarted) return;
    this.tracksPreloadStarted = true;

    for (const track of TRACKS) {
      const el = this.getOrCreateTrackElement(track);
      if (!el) continue;
      if (el.readyState >= 3) continue;

      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          el.removeEventListener('canplaythrough', finish);
          el.removeEventListener('loadeddata', finish);
          el.removeEventListener('error', finish);
          resolve();
        };
        el.addEventListener('canplaythrough', finish, {once: true});
        el.addEventListener('loadeddata', finish, {once: true});
        el.addEventListener('error', finish, {once: true});
        window.setTimeout(finish, 4500);
        el.load();
      });
    }
  }

  preloadAll(): void {
    const bgm = this.getOrCreateBgmElement();
    bgm?.load();
    void this.preloadTracksSequentially();
  }

  private pauseBgm(): void {
    if (this.bgmElement && !this.bgmElement.paused) {
      this.bgmElement.pause();
    }
  }

  private resumeBgmIfAllowed(): void {
    if (
      !this.snapshot.bgmStarted ||
      this.snapshot.muted ||
      this.snapshot.bgmMuted ||
      this.snapshot.pianoSilence ||
      this.snapshot.isPlaying
    ) {
      return;
    }
    const bgm = this.getOrCreateBgmElement();
    if (!bgm) return;
    bgm.volume = 0.34;
    if (bgm.paused) {
      void bgm.play().catch(() => {});
    }
  }

  /**
   * Attempts to start ambient BGM without a user tap (works where browser permits autoplay).
   */
  async tryAutoStartAmbient(): Promise<boolean> {
    if (
      this.snapshot.muted ||
      this.snapshot.bgmMuted ||
      this.snapshot.pianoSilence ||
      this.snapshot.isPlaying
    ) {
      return false;
    }
    const bgm = this.getOrCreateBgmElement();
    if (!bgm) return false;
    bgm.volume = 0.34;
    try {
      await bgm.play();
      this.snapshot.bgmStarted = true;
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Starts ambient audio synchronously inside a user gesture (instantaneous with preloaded Blob).
   */
  startAmbient(): void {
    this.ensureContext();

    if (this.snapshot.bgmStarted) {
      this.resumeBgmIfAllowed();
      return;
    }

    this.snapshot.bgmStarted = true;
    this.emit();
    this.resumeBgmIfAllowed();
  }

  playTrack(trackId: string): void {
    const track = TRACKS.find((t) => t.id === trackId);
    if (!track) return;

    this.ensureContext();
    this.snapshot.bgmStarted = true;

    // Always pause BGM immediately (important on iOS where .volume is read-only)
    this.pauseBgm();

    const isSameTrack = this.snapshot.currentTrackId === trackId;
    const targetAudio = this.getOrCreateTrackElement(track);

    // Pause any different currently active track without discarding its buffer
    if (this.activeTrackElement && this.activeTrackElement !== targetAudio) {
      this.activeTrackElement.pause();
      try {
        this.activeTrackElement.currentTime = 0;
      } catch {
        // Ignore if metadata isn't ready yet
      }
    }

    this.activeTrackElement = targetAudio;
    this.snapshot.currentTrackId = track.id;

    if (!targetAudio) {
      this.snapshot.isPlaying = false;
      this.snapshot.isLoading = false;
      this.emit();
      return;
    }

    if (!isSameTrack) {
      try {
        targetAudio.currentTime = 0;
      } catch {
        // Ignore if not yet seekable
      }
      this.snapshot.progressSec = 0;
      this.snapshot.durationSec =
        Number.isFinite(targetAudio.duration) && targetAudio.duration > 0
          ? Math.round(targetAudio.duration)
          : track.durationSec;
    }

    targetAudio.volume = this.snapshot.muted ? 0 : 0.88;
    this.snapshot.isPlaying = true;
    this.snapshot.isLoading = targetAudio.readyState < 3;
    this.emit();

    const reqId = ++this.playRequestId;
    void targetAudio
      .play()
      .then(() => {
        if (this.playRequestId !== reqId) return;
        this.snapshot.isLoading = false;
        this.snapshot.isPlaying = true;
        this.emit();
      })
      .catch(() => {
        if (this.playRequestId !== reqId) return;
        this.snapshot.isLoading = false;
        this.snapshot.isPlaying = false;
        this.emit();
      });
  }

  pauseTrack(): void {
    this.playRequestId += 1;
    if (!this.snapshot.isPlaying && !this.snapshot.isLoading) return;

    this.snapshot.isPlaying = false;
    this.snapshot.isLoading = false;
    if (this.activeTrackElement && !this.activeTrackElement.paused) {
      this.activeTrackElement.pause();
    }
    this.emit();
    this.resumeBgmIfAllowed();
  }

  toggleTrack(trackId?: string): void {
    const id = trackId ?? this.snapshot.currentTrackId ?? TRACKS[0].id;
    if (this.snapshot.currentTrackId === id && this.snapshot.isPlaying) {
      this.pauseTrack();
    } else {
      this.playTrack(id);
    }
  }

  seekTo(seconds: number): void {
    const clamped = Math.max(0, Math.min(seconds, this.snapshot.durationSec));
    this.snapshot.progressSec = clamped;
    if (
      this.activeTrackElement &&
      Number.isFinite(this.activeTrackElement.duration)
    ) {
      this.activeTrackElement.currentTime = clamped;
    }
    this.emit();
  }

  toggleMute(): boolean {
    const nextMuted = !this.snapshot.muted;
    this.snapshot.muted = nextMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        nextMuted ? 0 : 1,
        this.ctx.currentTime
      );
    }
    if (this.bgmElement) {
      this.bgmElement.volume = nextMuted ? 0 : 0.34;
      if (nextMuted) {
        this.bgmElement.pause();
      } else {
        this.resumeBgmIfAllowed();
      }
    }
    if (this.activeTrackElement) {
      this.activeTrackElement.volume = nextMuted ? 0 : 0.88;
    }
    this.emit();
    return nextMuted;
  }

  /**
   * Mutes or unmutes ONLY the ambient background music without silencing piano keys or UI sounds.
   */
  toggleBgmMute(): boolean {
    const nextBgmMuted = !this.snapshot.bgmMuted;
    this.snapshot.bgmMuted = nextBgmMuted;
    if (nextBgmMuted) {
      this.pauseBgm();
    } else {
      this.snapshot.bgmStarted = true;
      this.resumeBgmIfAllowed();
    }
    this.emit();
    return nextBgmMuted;
  }

  /**
   * Silences background music and any active track while playing piano, then resumes BGM upon exit.
   */
  setPianoSilence(silent: boolean): void {
    if (this.snapshot.pianoSilence === silent) return;
    this.snapshot.pianoSilence = silent;

    if (silent) {
      this.pauseBgm();
      if (this.snapshot.isPlaying || this.snapshot.isLoading) {
        this.pauseTrack();
      }
      this.emit();
    } else {
      this.emit();
      this.resumeBgmIfAllowed();
    }
  }

  private playWarmPianoTone(
    freq: number,
    duration: number,
    volume: number,
    destination: GainNode | null
  ): void {
    if (!destination || this.snapshot.muted) return;
    this.withReadyContext((ctx) => {
      const now = ctx.currentTime;
      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(freq * 4.5, 4200), now);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(freq * 1.4, 480),
        now + duration * 0.85
      );

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(volume, now + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(volume * 0.38, now + 0.22);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3, now);

      const g1 = ctx.createGain();
      g1.gain.value = 0.72;
      const g2 = ctx.createGain();
      g2.gain.value = 0.22;
      const g3 = ctx.createGain();
      g3.gain.value = 0.06;

      osc1.connect(g1);
      osc2.connect(g2);
      osc3.connect(g3);
      g1.connect(filter);
      g2.connect(filter);
      g3.connect(filter);

      filter.connect(noteGain);
      noteGain.connect(destination);

      osc1.start(now);
      osc2.start(now);
      osc3.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.stop(now + duration + 0.05);
      osc3.stop(now + duration + 0.05);
    });
  }

  playPianoNote(note: NoteName, sustainSec: number = 1.55): void {
    this.ensureContext();
    const freq = NOTE_FREQUENCIES[note];
    const safeDuration = Math.max(0.45, Math.min(2.8, sustainSec));
    this.playWarmPianoTone(freq, safeDuration, 0.38, this.sfxGain);
  }

  playVictoryChord(): void {
    this.ensureContext();
    const chord: NoteName[] = ['G4', 'B4', 'D5', 'G5'];
    chord.forEach((n, idx) => {
      window.setTimeout(() => {
        this.playWarmPianoTone(NOTE_FREQUENCIES[n], 2.2, 0.3, this.sfxGain);
      }, idx * 85);
    });
  }

  /**
   * Rich concert-hall applause with crowd bed + crisp rhythmic hand-clap transients.
   */
  playApplause(): void {
    if (this.snapshot.muted) return;
    this.withReadyContext((ctx) => {
      if (!this.sfxGain) return;

      // Temporarily duck active music slightly so ovation rings out clearly
      const playingEl = this.activeTrackElement;
      if (playingEl && !playingEl.paused) {
        playingEl.volume = 0.42;
        window.setTimeout(() => {
          if (this.activeTrackElement === playingEl && !this.snapshot.muted) {
            playingEl.volume = 0.88;
          }
        }, 3000);
      }

      const duration = 3.2;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Warm crowd roar bed
      let lp = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lp = lp * 0.72 + white * 0.28;
        const t = i / ctx.sampleRate;
        const swell =
          t < 0.25
            ? t / 0.25
            : Math.max(0, 1 - (t - 0.25) / (duration - 0.25));
        data[i] = lp * swell * 0.45;
      }

      // Layer 90+ distinct hand-clap bursts across the hall
      const clapCount = 96;
      for (let c = 0; c < clapCount; c++) {
        const startSec = Math.pow(Math.random(), 1.35) * 2.55;
        const startIdx = Math.floor(startSec * ctx.sampleRate);
        const clapLen = Math.floor((0.022 + Math.random() * 0.025) * ctx.sampleRate);
        const amp = (0.38 + Math.random() * 0.48) * (1 - startSec / 3.1);

        for (let k = 0; k < clapLen && startIdx + k < bufferSize; k++) {
          const env = Math.exp((-k / clapLen) * 5.2);
          data[startIdx + k] += (Math.random() * 2 - 1) * env * amp;
        }
      }

      // Soft peak limiting
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.tanh(data[i] * 1.15);
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const lowFilter = ctx.createBiquadFilter();
      lowFilter.type = 'highpass';
      lowFilter.frequency.value = 380;

      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = 1850;
      presence.Q.value = 0.8;
      presence.gain.value = 4.5;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.85, now + 0.12);
      gain.gain.setValueAtTime(0.78, now + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(lowFilter);
      lowFilter.connect(presence);
      presence.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
    });
  }

  /**
   * Soft tactile folded-paper unfold rustle (filtered noise bursts + crisp crease snap).
   */
  playPaperUnfold(): void {
    if (this.snapshot.muted) return;
    this.withReadyContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;

      const scheduleRustle = (
        offset: number,
        duration: number,
        centerFreq: number,
        q: number,
        peakGain: number
      ) => {
        const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        let prev = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          const hp = white - prev * 0.65;
          prev = white;
          const t = i / len;
          const env = Math.sin(Math.PI * t) * Math.pow(1 - t * 0.4, 1.2);
          data[i] = hp * env;
        }

        const src = ctx.createBufferSource();
        src.buffer = buffer;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(centerFreq, now + offset);
        bp.Q.value = q;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(peakGain, now + offset + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + offset + duration);

        src.connect(bp);
        bp.connect(gain);
        gain.connect(this.sfxGain!);
        src.start(now + offset);
      };

      // Two soft paper folds opening + gentle crisp settling snap
      scheduleRustle(0, 0.13, 2100, 1.2, 0.28);
      scheduleRustle(0.085, 0.18, 2850, 1.4, 0.34);
      scheduleRustle(0.21, 0.075, 1650, 1.8, 0.18);
    });
  }

  /**
   * Delicate Rachmaninoff-inspired celesta/piano arpeggio for the white lilac secret.
   */
  playLilacChime(): void {
    this.ensureContext();
    const freqs = [554.37, 659.25, 830.61, 987.77, 1108.73]; // C#5, E5, G#5, B5, C#6
    freqs.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playWarmPianoTone(freq, 2.4, 0.2, this.sfxGain);
      }, idx * 115);
    });
  }

  /**
   * Gentle crystalline pentatonic harmonic shimmer for tactile kaleidoscope drawing.
   */
  playCrystalHarmonic(freq: number): void {
    if (this.snapshot.muted) return;
    this.withReadyContext((ctx) => {
      if (!this.sfxGain) return;
      const safeFreq = Math.max(220, Math.min(1800, freq));
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.025, now + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);

      const oscMain = ctx.createOscillator();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(safeFreq, now);

      const oscOver = ctx.createOscillator();
      oscOver.type = 'triangle';
      oscOver.frequency.setValueAtTime(safeFreq * 2, now);

      const gOver = ctx.createGain();
      gOver.gain.value = 0.16;

      oscMain.connect(gain);
      oscOver.connect(gOver);
      gOver.connect(gain);
      gain.connect(this.sfxGain);

      oscMain.start(now);
      oscOver.start(now);
      oscMain.stop(now + 0.92);
      oscOver.stop(now + 0.92);
    });
  }

  getSnapshot(): PlayerSnapshot {
    return {...this.snapshot};
  }
}

export const audioEngine = new OpusAudioEngine();
