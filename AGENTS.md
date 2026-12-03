# Production release safety

- Production is `colorteam-activities` at `colorteam.gritspace.cc`. Multiple worktrees in this workspace refer to that SAME Worker. A deployment from any of them overwrites the live site.
- Never deploy a feature branch, an old checkout, or uncommitted source. Merge the PR first, fetch `origin/main`, use a clean checkout of that exact commit, and rebuild with the public Supabase configuration.
- Run `node --dns-result-order=ipv4first tools/cloudflare-settings.mjs build` on the configured maintainer machine, then `npx wrangler deploy`. On CI, provide the required build-time variables explicitly.
- Do not bypass the custom build check with `--no-build`, use an alternate Wrangler config to evade it, deploy stale `dist`, or copy artifacts from a different revision.
- Before deploying, check current remote main and deployment history. Coordinate if another task is releasing this Worker. Do not redeploy repeatedly to fix what might be another task overwriting production.
- Preserve December duty dates, previous reports, and current ZERO WASTE/shirt links. Never alter Supabase data or permissions to fix missing frontend configuration.
- After release verify `/api/health`, `/build-info.json`, actual frontend configuration, and the public cleanliness page. A healthy Worker alone does not prove its frontend can access Supabase.
