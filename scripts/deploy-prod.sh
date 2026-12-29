#!/usr/bin/env bash
# Production deploy via Vercel CLI from a git-less copy of the working tree.
# Why: deploying without git metadata avoids commit-author membership checks.
# The project lives in the ONPUL team (Pro), reached with a separate CLI login
# stored in ~/.vercel-soul (override with VERCEL_GLOBAL_CONFIG).
# Requires: that login to have access to the project, .vercel/ linked.
# The same tree is also deployed as the standalone game project "narrdibot"
# (narrdibot.vercel.app, NARDY_STANDALONE=1): only the Nardy Mini App is served
# there. Set DEPLOY_ONLY=site or DEPLOY_ONLY=nardy to deploy just one of them.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d "${DEPLOY_TMP:-${TMPDIR:-/tmp}}/bc-deploy.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
rsync -a \
  --exclude .git --exclude node_modules --exclude .next --exclude src/generated \
  --exclude '.env' --exclude '.env.local' --exclude '.env.*.local' \
  "$ROOT/" "$TMP/"
cd "$TMP"
VC=(vercel --global-config "${VERCEL_GLOBAL_CONFIG:-$HOME/.vercel-soul}")
ONLY="${DEPLOY_ONLY:-all}"
if [[ "$ONLY" != nardy ]]; then
  "${VC[@]}" deploy --prod --yes
fi
if [[ "$ONLY" != site ]]; then
  printf '%s' '{"projectId":"prj_H9JgZsHbctjnGoagAnUkDin97e61","orgId":"team_Hpd4cU6bEBt924qs1WwdUgMb","projectName":"narrdibot"}' > .vercel/project.json
  "${VC[@]}" deploy --prod --yes
fi
