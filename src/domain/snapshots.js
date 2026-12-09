// Istantanee automatiche dello stato: una al giorno, con le ultime N conservate.
// La lista è ordinata dalla più recente alla più vecchia.
export const SNAPSHOT_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const MAX_SNAPSHOTS = 14;

export const shouldSnapshot = (list, now) => list.length === 0 || now - list[0].at >= SNAPSHOT_INTERVAL_MS;

export const addSnapshot = (list, state, now) =>
  [{ at: now, movements: state.transactions.length, state }, ...list].slice(0, MAX_SNAPSHOTS);
