// Live race standings sorter, leader time-gap estimation, and finish podium rows.

import { formatGapSeconds, formatRaceClock } from './lapFinish.js';
import { awardRaceMedal } from '../tracks/cups.js';

export function updateStandings(karts) {
  const ordered = [...karts].sort((a, b) => {
    if (a.lap.finished && b.lap.finished) return a.lap.finishTime - b.lap.finishTime;
    if (a.lap.finished) return -1;
    if (b.lap.finished) return 1;
    return b.lap.progressMeters - a.lap.progressMeters;
  });

  const leader = ordered[0];
  for (let i = 0; i < ordered.length; i += 1) {
    const k = ordered[i];
    k.rank = i + 1;
    if (i === 0) {
      k.gapToLeaderSec = 0;
    } else if (k.lap.finished && leader.lap.finished) {
      k.gapToLeaderSec = Math.max(0.01, k.lap.finishTime - leader.lap.finishTime);
    } else {
      const metersBehind = Math.max(0, leader.lap.progressMeters - k.lap.progressMeters);
      k.gapToLeaderSec = metersBehind / Math.max(22, k.speed || 35);
    }
  }
  return ordered;
}

export function buildFinishRows(orderedKarts, raceTimeSec) {
  const leaderTime = orderedKarts[0].lap.finished ? orderedKarts[0].lap.finishTime : raceTimeSec;
  return orderedKarts.map((k, idx) => {
    const timeSec = k.lap.finished ? k.lap.finishTime : leaderTime + Math.max(0.09, k.gapToLeaderSec);
    const delta = idx === 0 ? 0 : Math.max(0.01, timeSec - leaderTime);
    const medalInfo = awardRaceMedal(idx + 1);
    return {
      rank: idx + 1,
      name: k.name,
      uiColor: k.uiColor,
      isPlayer: k.isPlayer,
      timeText: formatRaceClock(timeSec),
      gapText: idx === 0 ? formatRaceClock(timeSec) : formatGapSeconds(delta),
      crates: k.tower.crates,
      medal: medalInfo.medal,
      points: medalInfo.points,
    };
  });
}
