// 8 sunlit volcanic island circuits x 2 directions (Forward & Reverse) = 16 playable layouts.
// Waypoints form smooth closed loops with elevation, banking, and balanced lap lengths (55-85s for 3 laps).

export const TRACK_ATLAS = [
  {
    id: 'caldera-rim',
    name: 'Caldera Rim',
    cupId: 'spice-cup',
    biomeId: 'azure-caldera',
    roadHalfWidth: 8.8,
    laps: 3,
    difficulty: 'Classic',
    points: [
      [0, 1.5, 0], [82, 1.8, -14], [148, 5.2, 22], [176, 8.6, 88],
      [132, 6.2, 152], [58, 3.4, 168], [-22, 4.8, 134], [-96, 7.2, 148],
      [-154, 4.2, 92], [-146, 2.0, 18], [-84, 1.6, -12],
    ],
  },
  {
    id: 'clove-harbor',
    name: 'Clove Harbor',
    cupId: 'spice-cup',
    biomeId: 'coral-lagoon',
    roadHalfWidth: 9.0,
    laps: 3,
    difficulty: 'Fast',
    points: [
      [0, 1.4, 0], [95, 1.6, -8], [164, 3.8, 42], [156, 2.4, 118],
      [88, 4.5, 164], [12, 2.2, 132], [-58, 1.8, 168], [-138, 3.2, 128],
      [-164, 5.4, 48], [-104, 2.2, -16],
    ],
  },
  {
    id: 'nutmeg-ridge',
    name: 'Nutmeg Ridge',
    cupId: 'spice-cup',
    biomeId: 'terracotta-cliffs',
    roadHalfWidth: 8.5,
    laps: 3,
    difficulty: 'Technical',
    points: [
      [0, 2.0, 0], [78, 5.2, -26], [152, 10.4, 8], [184, 7.5, 86],
      [118, 4.2, 124], [140, 8.0, 192], [44, 9.2, 212], [-42, 4.6, 156],
      [-126, 6.8, 168], [-168, 3.6, 82], [-110, 2.2, 8],
    ],
  },
  {
    id: 'turmeric-bay',
    name: 'Turmeric Bay',
    cupId: 'spice-cup',
    biomeId: 'emerald-atoll',
    roadHalfWidth: 9.2,
    laps: 3,
    difficulty: 'Flowing',
    points: [
      [0, 1.4, 0], [92, 2.0, -20], [178, 4.0, 28], [166, 6.2, 114],
      [96, 3.0, 150], [28, 1.8, 194], [-64, 3.5, 178], [-146, 2.6, 118],
      [-136, 4.4, 36], [-72, 1.8, -14],
    ],
  },
  {
    id: 'saffron-spiral',
    name: 'Saffron Spiral',
    cupId: 'volcano-cup',
    biomeId: 'terracotta-cliffs',
    roadHalfWidth: 8.4,
    laps: 3,
    difficulty: 'Twist',
    points: [
      [0, 2.2, 0], [88, 4.6, -18], [162, 9.4, 36], [132, 11.2, 110],
      [62, 6.4, 86], [42, 4.8, 168], [-38, 8.4, 202], [-124, 6.2, 154],
      [-158, 3.8, 66], [-92, 2.4, -8],
    ],
  },
  {
    id: 'pandan-lagoon',
    name: 'Pandan Lagoon',
    cupId: 'volcano-cup',
    biomeId: 'emerald-atoll',
    roadHalfWidth: 9.0,
    laps: 3,
    difficulty: 'Sweeper',
    points: [
      [0, 1.4, 0], [104, 1.6, 6], [174, 3.2, 68], [134, 2.2, 146],
      [48, 3.6, 174], [-28, 1.6, 128], [-108, 2.8, 164], [-172, 4.0, 96],
      [-140, 2.0, 10], [-74, 1.4, -18],
    ],
  },
  {
    id: 'cinnamon-pass',
    name: 'Cinnamon Pass',
    cupId: 'volcano-cup',
    biomeId: 'azure-caldera',
    roadHalfWidth: 8.6,
    laps: 3,
    difficulty: 'Alpine',
    points: [
      [0, 2.4, 0], [84, 6.4, -22], [166, 12.2, 24], [192, 9.0, 108],
      [112, 5.2, 166], [24, 7.6, 144], [-58, 10.6, 186], [-146, 7.0, 134],
      [-162, 3.8, 46], [-92, 2.6, -12],
    ],
  },
  {
    id: 'obsidian-crown',
    name: 'Obsidian Crown',
    cupId: 'volcano-cup',
    biomeId: 'coral-lagoon',
    roadHalfWidth: 8.5,
    laps: 3,
    difficulty: 'Pro',
    points: [
      [0, 2.0, 0], [92, 3.4, -24], [176, 8.8, 16], [186, 11.4, 106],
      [108, 6.8, 138], [88, 4.4, 204], [-12, 7.4, 208], [-98, 9.6, 152],
      [-168, 5.8, 78], [-128, 2.4, -6],
    ],
  },
];

export function getTrackLayout(trackIndex, reversed = false) {
  const idx = ((trackIndex % TRACK_ATLAS.length) + TRACK_ATLAS.length) % TRACK_ATLAS.length;
  const base = TRACK_ATLAS[idx];
  const pts = reversed ? [base.points[0], ...base.points.slice(1).reverse()] : base.points;
  return {
    ...base,
    index: idx,
    reversed,
    layoutLabel: reversed ? `${base.name} (Reverse)` : base.name,
    points: pts,
  };
}
