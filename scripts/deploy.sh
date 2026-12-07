#!/usr/bin/env bash
# Sync data from applied.json, build, and deploy to production on Vercel.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/sync.sh
npm run build >/dev/null
vercel deploy --prod --yes --scope el-gazolys-projects 2>&1 | tail -6
