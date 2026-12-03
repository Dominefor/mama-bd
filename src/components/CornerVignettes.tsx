interface CornerVignettesProps {
  tone?: 'gold' | 'sepia';
  insetClass?: string;
}

function CornerMark({
  className,
  stroke,
}: {
  className: string;
  stroke: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      className={`pointer-events-none absolute h-6 w-6 ${className}`}
    >
      <path
        d="M2 22V6C2 3.79086 3.79086 2 6 2H22"
        stroke={stroke}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M6.5 14.5C6.5 9.5 9.5 6.5 14.5 6.5"
        stroke={stroke}
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <circle cx="6.5" cy="6.5" r="1.35" fill={stroke} fillOpacity="0.75" />
    </svg>
  );
}

export function CornerVignettes({
  tone = 'gold',
  insetClass = 'inset-2',
}: CornerVignettesProps) {
  const stroke = tone === 'sepia' ? '#7B5E38' : '#C9A86A';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${insetClass} z-10 overflow-hidden`}
    >
      <CornerMark className="top-0 left-0 opacity-65" stroke={stroke} />
      <CornerMark
        className="top-0 right-0 scale-x-[-1] opacity-65"
        stroke={stroke}
      />
      <CornerMark
        className="bottom-0 left-0 scale-y-[-1] opacity-65"
        stroke={stroke}
      />
      <CornerMark
        className="right-0 bottom-0 scale-x-[-1] scale-y-[-1] opacity-65"
        stroke={stroke}
      />
    </div>
  );
}
