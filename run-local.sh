#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v python3 >/dev/null 2>&1 || { echo 'Python 3 is required.'; exit 1; }
echo 'Dream Town Merge is available at http://localhost:8080'
python3 -m http.server 8080 --bind 0.0.0.0
