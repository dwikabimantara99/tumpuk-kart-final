// Grand Prix Cup Series: 2 Cups x 8 tracks x 2 ways = 16 layouts, 3 medal tiers each = 48 medals.

export const CUP_SERIES = [
  {
    id: 'spice-cup',
    name: 'SPICE CUP',
    badgeHex: '#ff9f1c',
    trackIndices: [0, 1, 2, 3],
    summary: '4 coastal spice tracks (Forward & Reverse)',
  },
  {
    id: 'volcano-cup',
    name: 'VOLCANO CUP',
    badgeHex: '#e63946',
    trackIndices: [4, 5, 6, 7],
    summary: '4 volcanic ridge tracks (Forward & Reverse)',
  },
];

export const MEDAL_TIERS = [
  { rankMax: 1, medal: 'GOLD', points: 15, colorHex: '#ffd166' },
  { rankMax: 2, medal: 'SILVER', points: 12, colorHex: '#e2e8f0' },
  { rankMax: 3, medal: 'BRONZE', points: 10, colorHex: '#f4a261' },
];

export const CUP_TOTALS = {
  tracks: 8,
  ways: 2,
  layouts: 16,
  cups: 2,
  racers: 8,
  medals: 48,
};

export function getCupByTrackIndex(trackIndex) {
  return CUP_SERIES.find((c) => c.trackIndices.includes(trackIndex)) || CUP_SERIES[0];
}

export function awardRaceMedal(finishRank) {
  const tier = MEDAL_TIERS.find((m) => finishRank <= m.rankMax);
  if (tier) return tier;
  return { rankMax: 8, medal: 'FINISHER', points: Math.max(1, 9 - finishRank), colorHex: '#94a3b8' };
}
