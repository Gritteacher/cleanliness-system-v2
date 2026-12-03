import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { EXPECTED_SUPABASE_URL, validatePublicBuildConfig, bundlePublicConfig } from '../tools/public-build-config.mjs';
import { verifyBuild } from '../tools/verify-build.mjs';
const jwt = (patch = {}) => `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from(JSON.stringify({ role: 'anon', ref: 'nefjjpfbhljknbxeqrfd', exp: 4102444800, ...patch })).toString('base64url')}.testsignature`;
const config = key => ({ VITE_SUPABASE_URL: EXPECTED_SUPABASE_URL, VITE_SUPABASE_ANON_KEY: key });
test('production build requires both variables and the correct project', () => {
  for (const env of [{}, { VITE_SUPABASE_URL: EXPECTED_SUPABASE_URL }, { VITE_SUPABASE_ANON_KEY: jwt() }, { ...config(jwt()), VITE_SUPABASE_URL: 'https://other.supabase.co' }]) assert.throws(() => validatePublicBuildConfig(env), /Build stopped/);
});
test('only public matching keys are allowed; privileged, malformed and expired keys fail closed without printing the key', () => {
  for (const key of [jwt({ role: 'service_role' }), jwt({ ref: 'other' }), jwt({ exp: 1 }), 'sb_secret_never_expose', 'broken']) {
    assert.throws(() => validatePublicBuildConfig(config(key)), error => error.message.includes('Build stopped') && !error.message.includes(key));
  }
  assert.equal(validatePublicBuildConfig(config(jwt())).key, jwt());
  assert.equal(validatePublicBuildConfig(config('sb_publishable_test')).key, 'sb_publishable_test');
});
test('deploy verification checks compiled configuration, not merely environment variables', () => {
  assert.throws(() => bundlePublicConfig('const client=null;'), /Deploy stopped/);
  assert.throws(() => bundlePublicConfig(jwt()), /Deploy stopped/);
  assert.throws(() => bundlePublicConfig(EXPECTED_SUPABASE_URL + jwt({ role: 'service_role' })), /Deploy stopped/);
  assert.equal(bundlePublicConfig(EXPECTED_SUPABASE_URL + jwt()).url, EXPECTED_SUPABASE_URL);
});
test('artifact verification rejects missing metadata, stale versions, changed bytes and unconfigured bundles', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'colorteam-build-guard-'));
  try {
    await assert.rejects(verifyBuild(dir, 'test'));
    await mkdir(join(dir, 'assets'));
    let code = `const url="${EXPECTED_SUPABASE_URL}", key="${jwt()}";`;
    const write = async () => {
      await writeFile(join(dir, 'assets/index-test.js'), code);
      await writeFile(join(dir, 'build-info.json'), JSON.stringify({ version: 'test', entry: 'assets/index-test.js', sha256: createHash('sha256').update(code).digest('hex') }));
    };
    await write();
    assert.equal((await verifyBuild(dir, 'test')).version, 'test');
    await assert.rejects(verifyBuild(dir, 'stale'), /stale/);
    await writeFile(join(dir, 'assets/index-test.js'), 'modified');
    await assert.rejects(verifyBuild(dir, 'test'), /do not match/);
    code = 'const client=null;'; await write();
    await assert.rejects(verifyBuild(dir, 'test'), /no valid public/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
