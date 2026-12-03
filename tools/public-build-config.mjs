export const EXPECTED_SUPABASE_URL = 'https://nefjjpfbhljknbxeqrfd.supabase.co';

export function validatePublicBuildConfig(env) {
  const url = env.VITE_SUPABASE_URL?.replace(/\/+$/, '');
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Build stopped: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required. No deployment was produced.');
  if (url !== EXPECTED_SUPABASE_URL) throw new Error('Build stopped: Supabase URL does not match this project.');
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return { url, key };
  let claims;
  try { claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()); } catch { /* Fail closed below. */ }
  if (!/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key) || claims?.role !== 'anon' || claims?.ref !== 'nefjjpfbhljknbxeqrfd' || !Number.isFinite(claims?.exp) || claims.exp * 1000 <= Date.now()) {
    throw new Error('Build stopped: only a valid public publishable/anon key for this project is allowed. Never use a secret/service_role key.');
  }
  return { url, key };
}

export function bundlePublicConfig(code) {
  const keys = code.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+|sb_publishable_[A-Za-z0-9_-]+/g) || [];
  for (const key of keys) {
    try {
      const config = validatePublicBuildConfig({ VITE_SUPABASE_URL: code.includes(EXPECTED_SUPABASE_URL) ? EXPECTED_SUPABASE_URL : '', VITE_SUPABASE_ANON_KEY: key });
      return config;
    } catch { /* SDK strings are not necessarily the configured key. */ }
  }
  throw new Error('Deploy stopped: built website has no valid public Supabase configuration. Rebuild with the required VITE_ variables.');
}
