#!/usr/bin/env bash
# Copies ~/agent-workspace/career/applied.json into the site's data file (single source of truth).
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -I - <<'PY'
import json, os
src = os.path.expanduser("~/agent-workspace/career/applied.json")
apps = json.load(open(src))
out = [dict(id=i + 1, **{k: a.get(k, "") for k in ("company", "role", "region", "status", "date", "link", "ask", "notes")}) for i, a in enumerate(apps) if a.get("status") != "deleted"]
json.dump(out, open("src/data/applications.json", "w"), indent=1, ensure_ascii=False)
print(f"synced {len(out)} applications")
PY
