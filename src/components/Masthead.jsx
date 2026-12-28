/**
 * The moon over the sea, from the line that the Chinese name of the page comes from:
 * 海上生明月，天涯共此時. The waves are rows of bars, like the lanes of a timeline, and the
 * red line marks one moment across all of them.
 */

const WIDTH = 1800;
const CENTER = WIDTH / 2;
const HORIZON = 176;
const PIGMENTS = ['#d09a34', '#a03c28', '#40b096', '#33609f', '#a0a63f', '#7d3669'];

// Nearer waves are thicker, longer and further apart
const ROWS = [
  { y: 181, thickness: 1, length: 26 },
  { y: 186, thickness: 1.5, length: 38 },
  { y: 192.5, thickness: 2, length: 54 },
  { y: 200, thickness: 3, length: 74 },
  { y: 209, thickness: 4, length: 98 },
  { y: 220, thickness: 5.5, length: 128 },
];

// Irregular, but the same on every visit
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const random = createRandom(1921);
const WAVES = ROWS.flatMap(({ y, thickness, length }, row) => {
  const waves = [];
  let x = -random() * length;
  while (x < WIDTH) {
    const width = length * (0.35 + random() * 1.3);
    // Colors gather in the light of the moon
    const distance = Math.abs(x + width / 2 - CENTER) / CENTER;
    const isColored = row > 0 && random() > 0.35 + distance * 1.1;
    waves.push({
      key: `${row}-${waves.length}`,
      x,
      y,
      width,
      height: thickness,
      fill: isColored ? PIGMENTS[Math.floor(random() * PIGMENTS.length)] : 'var(--line)',
      opacity: isColored ? 0.8 : 0.75,
    });
    x += width + length * (0.06 + random() * 0.22);
  }
  return waves;
});

function Masthead() {
  return (
    <svg className="masthead" width={WIDTH} height="230" viewBox={`0 0 ${WIDTH} 230`} aria-hidden="true">
      <defs>
        <linearGradient id="masthead-fade">
          <stop offset="0.04" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.32" stopColor="#fff" />
          <stop offset="0.68" stopColor="#fff" />
          <stop offset="0.96" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="masthead-glow">
          <stop offset="0.35" stopColor="#fffaec" />
          <stop offset="1" stopColor="#fffaec" stopOpacity="0" />
        </radialGradient>
        <mask id="masthead-edges"><rect width={WIDTH} height="230" fill="url(#masthead-fade)" /></mask>
        <clipPath id="masthead-sky"><rect width={WIDTH} height={HORIZON} /></clipPath>
      </defs>

      <g clipPath="url(#masthead-sky)">
        <g className="masthead-moon">
          <circle cx={CENTER} cy="100" r="230" fill="url(#masthead-glow)" />
          {[102, 118, 138].map((radius, i) => (
            <circle key={radius} cx={CENTER} cy="100" r={radius} fill="none" stroke="var(--line)" opacity={0.55 - i * 0.16} />
          ))}
          <circle cx={CENTER} cy="100" r="88" fill="#fffaec" stroke="var(--line)" strokeWidth="1.5" />
        </g>
      </g>

      <g mask="url(#masthead-edges)">
        <rect y={HORIZON} width={WIDTH} height="1" fill="var(--rule)" />
        {WAVES.map(({ key, ...wave }) => <rect key={key} rx={wave.height / 2} {...wave} />)}
      </g>
      <path d={`M${CENTER} ${HORIZON - 5}V229`} stroke="var(--accent)" strokeWidth="2" />
      <circle cx={CENTER} cy={HORIZON - 5} r="3.5" fill="var(--accent)" />
    </svg>
  );
}

export default Masthead;
