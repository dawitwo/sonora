const BARS = Array.from({ length: 56 }, (_, i) => ({
  h: Math.round(28 + 62 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21))),
  d: `${((i * 97) % 1600) / 1000}s`,
}));

/** Decorative animated waveform. Static when the visitor prefers reduced motion. */
export default function Waveform() {
  return (
    <div className="wave" aria-hidden="true">
      {BARS.map((b, i) => (
        <i key={i} style={{ "--h": b.h, "--d": b.d } as React.CSSProperties} />
      ))}
    </div>
  );
}
