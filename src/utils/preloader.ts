import {
  AUDIO_CONFIG,
  COMPOSER_PRAISES,
  IMAGE_CONFIG,
  MEMORY_MASTER_EXTRA_PAIRS,
  MEMORY_PAIRS,
  POSTER_PUZZLES,
  QUIZ_QUESTIONS,
} from '../data/content';
import {audioEngine} from './audioEngine';
import {hasPublicAudio, hasPublicImage, resolveAssetUrl} from './mediaRegistry';

export interface PreloadState {
  percent: number;
  stageLabel: string;
  done: boolean;
}

const decodedImageUrls = new Set<string>();

export function isImagePreloaded(resolvedUrl: string): boolean {
  return decodedImageUrls.has(resolvedUrl);
}

function collectCriticalImageUrls(): string[] {
  const candidates = [
    IMAGE_CONFIG.frostBg.local,
    IMAGE_CONFIG.windowSpb.local,
    ...QUIZ_QUESTIONS.map((q) => q.localImage),
    ...MEMORY_PAIRS.map((m) => m.localImage),
    ...MEMORY_MASTER_EXTRA_PAIRS.map((m) => m.localImage),
    ...POSTER_PUZZLES.map((p) => p.localImage),
    ...Object.values(COMPOSER_PRAISES).map((c) => c.portraitLocal),
    IMAGE_CONFIG.finaleStage.local,
  ];

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const raw of candidates) {
    if (!raw) continue;
    const ok = raw.includes('/images/') ? hasPublicImage(raw) : true;
    if (!ok) continue;
    const resolved = resolveAssetUrl(raw);
    if (!seen.has(resolved)) {
      seen.add(resolved);
      unique.push(resolved);
    }
  }
  return unique;
}

function preloadSingleImage(url: string): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (decodedImageUrls.has(url)) return Promise.resolve();

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      resolve();
    };

    img.onload = () => {
      decodedImageUrls.add(url);
      if (typeof img.decode === 'function') {
        void img.decode().catch(() => {}).finally(done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = url;

    if (img.complete && img.naturalWidth > 0) {
      decodedImageUrls.add(url);
      done();
    }
  });
}

async function fetchBgmWithProgress(
  onFraction: (fraction: number) => void
): Promise<void> {
  if (typeof window === 'undefined' || !hasPublicAudio(AUDIO_CONFIG.bgmAmbient)) {
    onFraction(1);
    return;
  }

  const url = resolveAssetUrl(AUDIO_CONFIG.bgmAmbient);
  try {
    const response = await fetch(url);
    if (!response.ok) {
      onFraction(1);
      return;
    }

    const totalHeader = response.headers.get('content-length');
    const totalBytes = totalHeader ? Number(totalHeader) : 0;

    if (response.body && totalBytes > 0) {
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          onFraction(Math.min(0.98, received / totalBytes));
        }
      }

      const blobParts = chunks.map(
        (chunk) => chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer
      );
      const blob = new Blob(blobParts, {
        type: response.headers.get('content-type') || 'audio/mpeg',
      });
      const blobUrl = URL.createObjectURL(blob);
      audioEngine.setPreloadedBgmUrl(blobUrl);
      onFraction(1);
      return;
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    audioEngine.setPreloadedBgmUrl(blobUrl);
    onFraction(1);
  } catch {
    onFraction(1);
  }
}

let criticalPromise: Promise<void> | null = null;

/**
 * Priority Stage-1 preloader:
 * 1) Streams bgm_ambient.mp3 into memory (Blob URL) for 0ms instant playback
 * 2) Preloads & decodes all 25 lightweight .webp images (~1.6 MB total) so quiz & scenes appear instantaneously
 */
export function preloadCriticalAssets(
  onProgress: (state: PreloadState) => void
): Promise<void> {
  if (criticalPromise) return criticalPromise;

  criticalPromise = (async () => {
    const imageUrls = collectCriticalImageUrls();
    const totalImages = Math.max(1, imageUrls.length);

    let bgmFraction = 0;
    let loadedImages = 0;

    const emitState = (done = false) => {
      // Weight: BGM (3.9 MB) = 60%, all 25 images (1.6 MB) = 40%
      const combined = Math.round((bgmFraction * 0.6 + (loadedImages / totalImages) * 0.4) * 100);
      let stageLabel = 'Настраиваю фоновую музыку...';
      if (bgmFraction >= 0.95 && loadedImages < totalImages) {
        stageLabel = 'Проявляю петербургские снимки...';
      } else if (done || combined >= 99) {
        stageLabel = 'Всё готово к началу вечера';
      }
      onProgress({
        percent: done ? 100 : Math.min(99, combined),
        stageLabel,
        done,
      });
    };

    emitState(false);

    const bgmTask = fetchBgmWithProgress((frac) => {
      bgmFraction = frac;
      emitState(false);
    });

    const imagesTask = Promise.all(
      imageUrls.map((url) =>
        preloadSingleImage(url).then(() => {
          loadedImages += 1;
          emitState(false);
        })
      )
    );

    // Safety cap (12s) so ultra-slow networks never stall permanently
    const timeoutTask = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 12000);
    });

    await Promise.race([Promise.all([bgmTask, imagesTask]), timeoutTask]);
    emitState(true);
  })();

  return criticalPromise;
}

/**
 * Priority Stage-2 warm-up: sequentially buffers the 5 Act-2 / Finale tracks
 * in the background AFTER Stage 1 has completed.
 */
export function warmRemainingAssets(): void {
  void audioEngine.preloadTracksSequentially();
}
