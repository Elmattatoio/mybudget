import { describe, expect, it } from 'vitest';
import { MAX_SNAPSHOTS, addSnapshot, shouldSnapshot, SNAPSHOT_INTERVAL_MS } from './snapshots.js';

const state = { transactions: [{ id: 1 }, { id: 2 }] };

describe('istantanee', () => {
  it('ne fa una se non ci sono o se l\'ultima ha più di un giorno', () => {
    expect(shouldSnapshot([], 1000)).toBe(true);
    const list = [{ at: 1000 }];
    expect(shouldSnapshot(list, 1000 + SNAPSHOT_INTERVAL_MS - 1)).toBe(false);
    expect(shouldSnapshot(list, 1000 + SNAPSHOT_INTERVAL_MS)).toBe(true);
  });

  it('conserva solo le ultime N, la più recente per prima', () => {
    let list = [];
    for (let i = 0; i < MAX_SNAPSHOTS + 3; i += 1) list = addSnapshot(list, state, i);
    expect(list).toHaveLength(MAX_SNAPSHOTS);
    expect(list[0].at).toBe(MAX_SNAPSHOTS + 2);
    expect(list[0].movements).toBe(2);
  });
});
