// 3-lap progressive checkpoint tracker, anti-skip validation, and photo-finish gap/time formatter.

export const LAP_RULES = {
  checkpointCount: 10,
  minCheckpointsForLap: 7,
  defaultLaps: 3,
};

export function createLapTracker(totalLaps = LAP_RULES.defaultLaps) {
  return {
    lap: 1,
    totalLaps,
    maxCheckpoint: 0,
    checkpointsHit: 0,
    lapStartTime: 0,
    lapTimes: [],
    finished: false,
    finishTime: 0,
    progressMeters: 0,
  };
}

export function updateLapProgress(tracker, prevS, currS, trackLength, raceTimeSec) {
  if (tracker.finished) return { lapCompleted: false, raceFinished: false };

  const segLen = trackLength / LAP_RULES.checkpointCount;
  const cp = Math.floor(((currS % trackLength) + trackLength) % trackLength / segLen);
  if (cp > tracker.maxCheckpoint && cp <= tracker.maxCheckpoint + 3) {
    tracker.maxCheckpoint = cp;
    tracker.checkpointsHit += 1;
  }

  let lapCompleted = false;
  let raceFinished = false;
  const crossedStart = prevS > trackLength * 0.78 && currS < trackLength * 0.22;

  if (crossedStart && tracker.checkpointsHit >= LAP_RULES.minCheckpointsForLap) {
    const lapSec = Math.max(10, raceTimeSec - tracker.lapStartTime);
    tracker.lapTimes.push(lapSec);
    tracker.lapStartTime = raceTimeSec;
    tracker.maxCheckpoint = 0;
    tracker.checkpointsHit = 0;
    lapCompleted = true;

    if (tracker.lap >= tracker.totalLaps) {
      tracker.finished = true;
      tracker.finishTime = raceTimeSec;
      raceFinished = true;
    } else {
      tracker.lap += 1;
    }
  }

  const effectiveS = tracker.finished
    ? trackLength + (raceTimeSec - tracker.finishTime) * 40
    : currS;
  tracker.progressMeters = (tracker.lap - 1) * trackLength + effectiveS;
  return { lapCompleted, raceFinished };
}

export function formatRaceClock(sec) {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const rem = clamped - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  return `${mins}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function formatGapSeconds(deltaSec) {
  if (deltaSec <= 0.005) return 'WIN';
  return `+${deltaSec.toFixed(2)}s`;
}
