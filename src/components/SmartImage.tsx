import {useEffect, useRef, useState} from 'react';
import {hasPublicImage, resolveAssetUrl} from '../utils/mediaRegistry';
import {isImagePreloaded} from '../utils/preloader';
import type {QuizQuestion} from '../types';
import {CornerVignettes} from './CornerVignettes';

interface SmartImageProps {
  localSrc?: string;
  fallbackSrc?: string;
  alt: string;
  caption?: string;
  roman?: string;
  motif?: QuizQuestion['engravingMotif'];
  className?: string;
  imgClassName?: string;
}

function EngravingMotifSvg({
  motif = 'music',
}: {
  motif?: QuizQuestion['engravingMotif'];
}) {
  if (motif === 'bridge') {
    return (
      <svg
        viewBox="0 0 120 64"
        className="h-12 w-24 text-[#C9A86A]/75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <path d="M8 50 H112" />
        <path d="M36 50 L36 14 L42 50 M84 50 L84 14 L78 50" />
        <path d="M36 16 L12 48 M36 22 L22 48 M36 28 L52 48 M84 16 L108 48 M84 22 L98 48 M84 28 L68 48" />
        <path d="M18 57 Q40 53 60 57 T102 57" strokeOpacity="0.5" />
      </svg>
    );
  }
  if (motif === 'palace' || motif === 'cathedral') {
    return (
      <svg
        viewBox="0 0 120 64"
        className="h-12 w-24 text-[#C9A86A]/75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <path d="M16 52 H104" />
        <path d="M26 26 L60 12 L94 26 Z" />
        <path d="M32 26 V52 M46 26 V52 M60 26 V52 M74 26 V52 M88 26 V52" />
        <path d="M22 52 V28 M98 52 V28" strokeOpacity="0.6" />
      </svg>
    );
  }
  if (motif === 'vyborg') {
    return (
      <svg
        viewBox="0 0 120 64"
        className="h-12 w-24 text-[#C9A86A]/75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <path d="M10 52 H110" />
        <rect x="46" y="18" width="28" height="34" />
        <path d="M44 18 Q60 6 76 18" />
        <path d="M20 52 Q30 36 46 44 M74 44 Q90 34 102 52" strokeOpacity="0.7" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 120 64"
      className="h-12 w-24 text-[#C9A86A]/75"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <path d="M44 48 C34 40 36 22 46 16 M76 48 C86 40 84 22 74 16" />
      <path d="M44 48 H76 M52 18 V48 M60 16 V48 M68 18 V48" />
      <path d="M40 54 H80" strokeOpacity="0.5" />
    </svg>
  );
}

export function SmartImage({
  localSrc,
  fallbackSrc,
  alt,
  caption,
  roman,
  motif = 'music',
  className = '',
  imgClassName = 'h-full w-full object-cover',
}: SmartImageProps) {
  const resolveCandidate = (src?: string) => {
    if (!src) return null;
    if (src.includes('/images/') && !src.includes('/src/assets/') && !hasPublicImage(src)) {
      return null;
    }
    return resolveAssetUrl(src);
  };

  const resolvedLocal = localSrc && hasPublicImage(localSrc) ? resolveAssetUrl(localSrc) : null;
  const resolvedFallback = resolveCandidate(fallbackSrc);
  const preferredInitial = resolvedLocal ?? resolvedFallback;

  const [currentSrc, setCurrentSrc] = useState<string | null>(preferredInitial);
  const [loaded, setLoaded] = useState<boolean>(() =>
    Boolean(preferredInitial && isImagePreloaded(preferredInitial))
  );
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const preferred = resolvedLocal ?? resolvedFallback;
    setCurrentSrc(preferred);
    setLoaded(Boolean(preferred && isImagePreloaded(preferred)));
  }, [resolvedLocal, resolvedFallback]);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [currentSrc]);

  const handleError = () => {
    if (
      currentSrc &&
      resolvedLocal &&
      currentSrc === resolvedLocal &&
      resolvedFallback &&
      resolvedFallback !== resolvedLocal
    ) {
      setCurrentSrc(resolvedFallback);
      setLoaded(isImagePreloaded(resolvedFallback));
    } else {
      setCurrentSrc(null);
      setLoaded(false);
    }
  };

  if (!currentSrc) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden border border-[#C9A86A]/35 bg-gradient-to-br from-[#141D32] via-[#0B101B] to-[#27111B] p-6 text-center shadow-inner ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,_rgba(201,168,106,0.16)_0%,_transparent_70%)]"
        />
        <CornerVignettes insetClass="inset-2.5" />
        <div className="pointer-events-none absolute inset-2 rounded-xl border border-[#C9A86A]/18" />
        <div className="relative z-10 flex flex-col items-center">
          {roman && (
            <span className="font-serif-display mb-1.5 text-xs tracking-[0.28em] text-[#C9A86A]/85 uppercase">
              Лист {roman}
            </span>
          )}
          <EngravingMotifSvg motif={motif} />
          <p className="font-serif-display mt-2 max-w-[26ch] text-base leading-snug text-[#F3EDE2]/90 italic">
            {caption || alt}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0F1625] ${className}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#141E33] via-[#0E1524] to-[#21121B]"
        />
      )}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={alt}
        decoding="async"
        fetchPriority="high"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`${imgClassName} transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

