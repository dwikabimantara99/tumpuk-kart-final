// Rank-conditioned comeback item catalog: 9 original archipelago items tuned by live race rank (1..8).

export const ITEM_CATALOG = {
  spice_mine: { id: 'spice_mine', name: 'Pepper Mine', kind: 'hazard', badgeHex: '#e63946', desc: 'Drops a smoking chili trap behind your kart' },
  prism_shield: { id: 'prism_shield', name: 'Coral Shield', kind: 'defense', badgeHex: '#00b4d8', desc: 'Absorbs one incoming hit or corner topple' },
  spark_cell: { id: 'spark_cell', name: 'Clove Surge', kind: 'boost', badgeHex: '#ff9f1c', desc: 'Instant turbo kick and +1 spice crate' },
  chili_dart: { id: 'chili_dart', name: 'Chili Dart', kind: 'homing', badgeHex: '#ff4d6d', desc: 'Telegraphed homing bolt that triggers 1x SPIN!' },
  ricochet_nut: { id: 'ricochet_nut', name: 'Ricochet Nut', kind: 'ricochet', badgeHex: '#f77f00', desc: 'Wall-bouncing coconut orb along track edges' },
  twin_surge: { id: 'twin_surge', name: 'Twin Surge', kind: 'boost2', badgeHex: '#ffd166', desc: 'Double burst boost to clear off-road shortcuts' },
  storm_ring: { id: 'storm_ring', name: 'Storm Ring', kind: 'aoe', badgeHex: '#d904ff', desc: 'Comeback shockwave spinning nearby rivals 1x' },
  slip_tether: { id: 'slip_tether', name: 'Slip Tether', kind: 'comeback', badgeHex: '#06d6a0', desc: 'Pulls draft speed from leaders ahead +2 crates' },
  apex_overdrive: { id: 'apex_overdrive', name: 'Apex Overdrive', kind: 'overdrive', badgeHex: '#ffbe0b', desc: 'Full off-road turbo + invincible stack lock' },
};

export const COMEBACK_TABLE = [
  // Rank 1-2: defensive & tactical
  { minRank: 1, maxRank: 2, weights: [['spice_mine', 38], ['prism_shield', 37], ['spark_cell', 25]] },
  // Rank 3-5: offensive telegraphed & mid-pack surge
  { minRank: 3, maxRank: 5, weights: [['chili_dart', 30], ['ricochet_nut', 20], ['twin_surge', 26], ['prism_shield', 12], ['storm_ring', 12]] },
  // Rank 6-8: strong comeback tools
  { minRank: 6, maxRank: 8, weights: [['apex_overdrive', 34], ['storm_ring', 28], ['slip_tether', 24], ['twin_surge', 14]] },
];

export function rollComebackItem(rank, randFn) {
  const clamped = Math.max(1, Math.min(8, rank));
  const band = COMEBACK_TABLE.find((b) => clamped >= b.minRank && clamped <= b.maxRank) || COMEBACK_TABLE[1];
  let total = 0;
  for (const [, w] of band.weights) total += w;
  let roll = randFn() * total;
  for (const [id, w] of band.weights) {
    roll -= w;
    if (roll <= 0) return ITEM_CATALOG[id];
  }
  return ITEM_CATALOG[band.weights[0][0]];
}

export function getItemById(id) {
  return ITEM_CATALOG[id] || null;
}
