#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

echo '== JavaScript syntax =='
node --check app.mjs
node --check game.mjs
node --check online.mjs

echo '== Automated tests =='
node --test tests/*.test.mjs

if [ -d .git ]; then
  echo '== Git whitespace check =='
  git diff --check
fi

if [ -f package.json ]; then
  if node -e "const p=require('./package.json'); process.exit(p.scripts?.check ? 0 : 1)"; then
    echo '== npm run check =='
    npm run check
  fi
  if node -e "const p=require('./package.json'); process.exit(p.scripts?.test ? 0 : 1)"; then
    echo '== npm test =='
    npm test
  fi
fi

echo 'All available Ghazamaza 3.2.1 source checks passed.'
