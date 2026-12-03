import { execFileSync } from 'node:child_process';

export function assertProductionRevision({ head, remoteMain, builtCommit, dirty, builtDirty }) {
  if (!head || !remoteMain || head !== remoteMain || builtCommit !== head || dirty || builtDirty !== false) {
    throw new Error('Deploy stopped: production requires a clean checkout and build of the latest origin/main commit. Merge the PR, fetch main, and rebuild. Do not deploy from an old worktree or bypass this check.');
  }
}

export function localSourceRevision() {
  const git = args => execFileSync('git', args, { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  return { sourceCommit: git(['rev-parse', 'HEAD']), sourceDirty: Boolean(git(['status', '--porcelain', '--untracked-files=no'])) };
}

export function verifyProductionSource(build) {
  const local = localSourceRevision();
  let remoteMain;
  try { remoteMain = execFileSync('git', ['ls-remote', 'origin', 'refs/heads/main'], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }).trim().split(/\s+/)[0]; }
  catch { throw new Error('Deploy stopped: cannot verify latest origin/main. Retry when GitHub is reachable.'); }
  assertProductionRevision({ head: local.sourceCommit, dirty: local.sourceDirty, remoteMain, builtCommit: build.sourceCommit, builtDirty: build.sourceDirty });
}
