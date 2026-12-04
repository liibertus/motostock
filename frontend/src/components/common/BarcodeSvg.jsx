const CODE39_MAP = {
  0: "nnnwwnwnn",
  1: "wnnwnnnnw",
  2: "nnwwnnnnw",
  3: "wnwwnnnnn",
  4: "nnnwwnnnw",
  5: "wnnwwnnnn",
  6: "nnwwwnnnn",
  7: "nnnwnnwnw",
  8: "wnnwnnwnn",
  9: "nnwwnnwnn",
  A: "wnnnnwnnw",
  B: "nnwnnwnnw",
  C: "wnwnnwnnn",
  D: "nnnnwwnnw",
  E: "wnnnwwnnn",
  F: "nnwnwwnnn",
  G: "nnnnnwwnw",
  H: "wnnnnwwnn",
  I: "nnwnnwwnn",
  J: "nnnnwwwnn",
  K: "wnnnnnnww",
  L: "nnwnnnnww",
  M: "wnwnnnnwn",
  N: "nnnnwnnww",
  O: "wnnnwnnwn",
  P: "nnwnwnnwn",
  Q: "nnnnnnwww",
  R: "wnnnnnwwn",
  S: "nnwnnnwwn",
  T: "nnnnwnwwn",
  U: "wwnnnnnnw",
  V: "nwwnnnnnw",
  W: "wwwnnnnnn",
  X: "nwnnwnnnw",
  Y: "wwnnwnnnn",
  Z: "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  "*": "nwnnwnwnn",
};

export default function BarcodeSvg({
  value = "",
  height = 44,
  showText = true,
  className = "",
}) {
  const clean = `*${String(value || "")
    .toUpperCase()
    .replace(/[^0-9A-Z.\- ]/g, "")}*`;

  const bars = [];
  let x = 0;

  for (let cIdx = 0; cIdx < clean.length; cIdx++) {
    const pattern = CODE39_MAP[clean[cIdx]] || CODE39_MAP["-"];
    for (let i = 0; i < pattern.length; i++) {
      const width = pattern[i] === "w" ? 3 : 1;
      if (i % 2 === 0) {
        bars.push({ x, width });
      }
      x += width;
    }
    x += 1; // inter-character narrow space
  }

  const totalWidth = Math.max(1, x);

  return (
    <div className={`inline-flex flex-col items-center bg-white ${className}`}>
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full max-w-[240px]"
        style={{ height: `${height}px` }}
        role="img"
        aria-label={`Barcode ${value}`}
      >
        <rect x="0" y="0" width={totalWidth} height={height} fill="#FFFFFF" />
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={0}
            width={bar.width}
            height={height}
            fill="#04132B"
          />
        ))}
      </svg>
      {showText && (
        <span className="mt-1 font-mono text-[10px] font-bold tracking-[0.22em] text-[#04132B]">
          {String(value || "").toUpperCase()}
        </span>
      )}
    </div>
  );
}
