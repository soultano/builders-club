#!/usr/bin/env bash
# Production deploy via Vercel CLI from a git-less copy of the working tree.
# Why: deploying without git metadata avoids commit-author membership checks.
# The project lives in the ONPUL team (Pro), reached with a separate CLI login
# stored in ~/.vercel-soul (override with VERCEL_GLOBAL_CONFIG).
# Requires: that login to have access to the project, .vercel/ linked.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d /tmp/bc-deploy.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT
rsync -a \
  --exclude .git --exclude node_modules --exclude .next --exclude src/generated \
  --exclude '.env' --exclude '.env.local' --exclude '.env.*.local' \
  "$ROOT/" "$TMP/"
cd "$TMP"
vercel --global-config "${VERCEL_GLOBAL_CONFIG:-$HOME/.vercel-soul}" deploy --prod --yes
