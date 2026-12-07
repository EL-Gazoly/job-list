#!/usr/bin/env bash
# Hourly: fetch new jobs, upload everything to Postgres. The site reads the DB, so no redeploy is needed.
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$PATH"
cd "$(dirname "$0")/.."
echo "== $(date '+%F %T')"
python3 -I "$HOME/.hermes/skills/job-hunt/scripts/fetch-jobs.py" 2>&1 | head -1
node scripts/sync-appwrite.mjs 2>&1 | tail -2
