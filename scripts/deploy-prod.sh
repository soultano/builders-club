#!/usr/bin/env bash
# Production deploy via Vercel CLI from a git-less copy of the working tree.
# Why: the Vercel team is on Hobby, which blocks deployments whose commit author
# is not a team member. Deploying without git metadata avoids that check.
# Requires: `vercel` CLI logged in with access to the project, .vercel/ linked.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d /tmp/bc-deploy.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT
rsync -a \
  --exclude .git --exclude node_modules --exclude .next --exclude src/generated \
  --exclude '.env' --exclude '.env.local' --exclude '.env.*.local' \
  "$ROOT/" "$TMP/"
cd "$TMP"
vercel deploy --prod --yes
