import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bundlePublicConfig } from './public-build-config.mjs';
import { verifyProductionSource } from './production-source.mjs';

export async function verifyBuild(directory = 'dist', expectedVersion) {
  const info = JSON.parse(await readFile(resolve(directory, 'build-info.json'), 'utf8'));
  if (info.version !== expectedVersion || !/^assets\/[A-Za-z0-9_.-]+\.js$/.test(info.entry)) throw new Error('Deploy stopped: stale or invalid build metadata. Run a configured production build first.');
  const code = await readFile(resolve(directory, info.entry), 'utf8');
  if (createHash('sha256').update(code).digest('hex') !== info.sha256) throw new Error('Deploy stopped: build files do not match their verification metadata.');
  bundlePublicConfig(code);
  return { version: info.version, entry: info.entry, sourceCommit: info.sourceCommit, sourceDirty: info.sourceDirty };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
    const result = await verifyBuild('dist', pkg.version);
    if (process.argv.includes('--production')) verifyProductionSource(result);
    console.log(`Verified production build ${result.version}: public Supabase configuration present.`);
  } catch (error) {
    console.error(error.code === 'ENOENT' ? 'Deploy stopped: verified build is missing. Build with Supabase configuration before deploying.' : error.message);
    process.exitCode = 1;
  }
}
