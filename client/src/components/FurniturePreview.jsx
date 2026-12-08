import { useId } from 'react';

// A simple isometric drawing of the product, built from boxes.
// Each box is [x, y, z, dx, dy, dz] as fractions of length (x), width (y) and height (z),
// listed back-to-front so later boxes are drawn on top of earlier ones.
const SHAPES = {
  sofa: {
    boxes: [
      { box: [0, 0, 0, 1, 1, 0.42] },              // base
      { box: [0, 0, 0.42, 1, 0.24, 0.58] },        // backrest
      { box: [0, 0.24, 0.42, 0.1, 0.76, 0.26] },   // left arm
      { box: [0.1, 0.24, 0.42, 0.8, 0.76, 0.08] }, // seat cushion
      { box: [0.9, 0.24, 0.42, 0.1, 0.76, 0.26] }, // right arm
    ],
  },
  wardrobe: {
    boxes: [
      { box: [0.02, 0.02, 0, 0.96, 0.96, 0.04], shade: 0.3 }, // plinth
      { box: [0, 0, 0.04, 1, 1, 0.96] },                       // body
    ],
    lines: [
      [[0.5, 1, 0.04], [0.5, 1, 1]],      // door split
      [[0.46, 1, 0.5], [0.46, 1, 0.62]],  // handles
      [[0.54, 1, 0.5], [0.54, 1, 0.62]],
    ],
  },
  'study table': {
    boxes: [
      { box: [0.02, 0.02, 0, 0.04, 0.06, 0.94] },   // back legs
      { box: [0.94, 0.02, 0, 0.04, 0.06, 0.94] },
      { box: [0.02, 0.92, 0, 0.04, 0.06, 0.94] },   // front legs
      { box: [0.94, 0.92, 0, 0.04, 0.06, 0.94] },
      { box: [0.6, 0.08, 0.78, 0.32, 0.84, 0.16] }, // drawer unit
      { box: [0, 0, 0.94, 1, 1, 0.06] },            // table top
    ],
    lines: [[[0.64, 0.92, 0.86], [0.88, 0.92, 0.86]]],
  },
  bed: {
    boxes: [
      { box: [0, 0, 0, 0.05, 1, 1] },                                  // headboard
      { box: [0.05, 0, 0, 0.95, 1, 0.32] },                            // frame
      { box: [0.06, 0.02, 0.32, 0.92, 0.96, 0.2], color: '#F4F1EA' },   // mattress
      { box: [0.08, 0.08, 0.52, 0.14, 0.38, 0.08], color: '#FFFFFF' }, // pillows
      { box: [0.08, 0.54, 0.52, 0.14, 0.38, 0.08], color: '#FFFFFF' },
    ],
  },
};

const DEFAULT_SHAPE = { boxes: [{ box: [0, 0, 0, 1, 1, 1] }] };

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

// 3D point (mm) -> 2D isometric point
const project = ([x, y, z]) => [(x - y) * COS30, (x + y) * SIN30 - z];
const toPoints = (corners) => corners.map((c) => project(c).join(',')).join(' ');

function TexturePattern({ id, texture, unit }) {
  const color = texture?.baseColor || '#B0B0B0';
  const s = unit; // pattern tile size in mm
  switch (texture?.pattern) {
    case 'wood':
      return (
        <pattern id={id} patternUnits="userSpaceOnUse" width={s * 3} height={s}>
          <rect width={s * 3} height={s} fill={color} />
          <path d={`M0 ${s * 0.3} Q ${s * 1.5} ${s * 0.1} ${s * 3} ${s * 0.35}`} stroke="#000" strokeOpacity="0.18" fill="none" strokeWidth={s * 0.06} />
          <path d={`M0 ${s * 0.75} Q ${s * 1.5} ${s * 0.9} ${s * 3} ${s * 0.7}`} stroke="#000" strokeOpacity="0.12" fill="none" strokeWidth={s * 0.05} />
        </pattern>
      );
    case 'fabric':
      return (
        <pattern id={id} patternUnits="userSpaceOnUse" width={s / 2} height={s / 2}>
          <rect width={s / 2} height={s / 2} fill={color} />
          <path d={`M0 0 L${s / 2} ${s / 2} M${s / 2} 0 L0 ${s / 2}`} stroke="#fff" strokeOpacity="0.12" strokeWidth={s * 0.04} />
        </pattern>
      );
    case 'leather':
      return (
        <pattern id={id} patternUnits="userSpaceOnUse" width={s} height={s}>
          <rect width={s} height={s} fill={color} />
          <circle cx={s * 0.25} cy={s * 0.3} r={s * 0.06} fill="#000" fillOpacity="0.15" />
          <circle cx={s * 0.7} cy={s * 0.65} r={s * 0.05} fill="#fff" fillOpacity="0.12" />
        </pattern>
      );
    default:
      return (
        <pattern id={id} patternUnits="userSpaceOnUse" width={s} height={s}>
          <rect width={s} height={s} fill={color} />
        </pattern>
      );
  }
}

export default function FurniturePreview({ name, length, width, height, maxDimension, texture, size = 'large' }) {
  const patternId = useId().replace(/:/g, '') + '-texture';
  const shape = SHAPES[name.toLowerCase()] || DEFAULT_SHAPE;

  // Fixed reference size, so changing a dimension visibly changes the drawing.
  const ref = Math.max(length, width, height, maxDimension * 0.7);
  // Centre the product's footprint inside the reference space.
  const offX = (ref - length) / 2;
  const offY = (ref - width) / 2;
  const toMm = ([fx, fy, fz]) => [offX + fx * length, offY + fy * width, fz * height];

  const pad = ref * 0.08;
  const viewBox = [-ref * COS30 - pad, -ref - pad, 2 * ref * COS30 + 2 * pad, 2 * ref + 2 * pad].join(' ');

  return (
    <div className={`preview preview-${size}`}>
      <svg viewBox={viewBox} role="img" aria-label={`${name} preview`}>
        <defs>
          <TexturePattern id={patternId} texture={texture} unit={ref / 25} />
        </defs>
        {/* floor shadow */}
        <polygon
          points={toPoints([[offX, offY, 0], [offX + length, offY, 0], [offX + length, offY + width, 0], [offX, offY + width, 0]])}
          fill="#000"
          fillOpacity="0.08"
          transform={`translate(${ref * 0.03} ${ref * 0.03})`}
        />
        {shape.boxes.map(({ box, color, shade = 0 }, i) => {
          const [x, y, z, dx, dy, dz] = box;
          const [x0, y0, z0] = toMm([x, y, z]);
          const [x1, y1, z1] = toMm([x + dx, y + dy, z + dz]);
          const fill = color || `url(#${patternId})`;
          const faces = [
            { pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], light: 0.18 },  // top
            { pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], light: 0 },     // front
            { pts: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], light: -0.22 }, // side
          ];
          return (
            <g key={i}>
              {faces.map(({ pts, light }, j) => {
                const tone = light - shade;
                return (
                  <g key={j}>
                    <polygon points={toPoints(pts)} fill={fill} />
                    <polygon
                      points={toPoints(pts)}
                      fill={tone >= 0 ? '#fff' : '#000'}
                      fillOpacity={Math.abs(tone)}
                      stroke="#1d1d1f"
                      strokeOpacity="0.35"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
        {(shape.lines || []).map(([a, b], i) => {
          const [ax, ay] = project(toMm(a));
          const [bx, by] = project(toMm(b));
          return (
            <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke="#1d1d1f" strokeOpacity="0.5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          );
        })}
      </svg>
      {size === 'large' && (
        <p className="preview-caption">
          {length} × {width} × {height} mm · {texture?.name}
        </p>
      )}
    </div>
  );
}
