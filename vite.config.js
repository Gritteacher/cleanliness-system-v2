import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validatePublicBuildConfig, bundlePublicConfig } from './tools/public-build-config.mjs';
import { localSourceRevision } from './tools/production-source.mjs';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') validatePublicBuildConfig(loadEnv(mode, process.cwd(), 'VITE_'));
  return { plugins: [react(), {
    name: 'verified-public-supabase-build', apply: 'build',
    async writeBundle(output, bundle) {
      const entry = Object.values(bundle).find(item => item.type === 'chunk' && item.isEntry);
      if (!entry) throw new Error('Production entry missing');
      const code = await readFile(resolve(output.dir, entry.fileName), 'utf8');
      bundlePublicConfig(code);
      const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
      await writeFile(resolve(output.dir, 'build-info.json'), JSON.stringify({ version, entry: entry.fileName, sha256: createHash('sha256').update(code).digest('hex'), ...localSourceRevision() }));
    }
  }] };
});
