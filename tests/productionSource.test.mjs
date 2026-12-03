import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertProductionRevision } from '../tools/production-source.mjs';
const good = { head: 'latest-main', remoteMain: 'latest-main', builtCommit: 'latest-main', dirty: false, builtDirty: false };
test('only a clean build of the exact live remote main revision can be released', () => {
  assert.doesNotThrow(() => assertProductionRevision(good));
});
test('old copies, unmerged feature branches, stale artifacts and dirty builds cannot overwrite production', () => {
  for (const patch of [{ head: 'old-copy' }, { head: 'feature-branch', builtCommit: 'feature-branch' }, { builtCommit: 'old-artifact' }, { dirty: true }, { builtDirty: true }, { builtDirty: undefined }, { remoteMain: '' }]) {
    assert.throws(() => assertProductionRevision({ ...good, ...patch }), /Deploy stopped/);
  }
});
