#!/bin/bash
# Usage: ./switch-constituency.sh [qadian|ajnala|majitha|tarntaran]
# Rebuilds the given constituency and restarts its pm2 process.
# Each constituency has its own .next-<name>/ build folder — all 4 can
# run simultaneously via pm2 on different ports.

CONSTITUENCY=${1:-qadian}
VALID=("qadian" "ajnala" "majitha" "tarntaran")

if [[ ! " ${VALID[*]} " =~ " ${CONSTITUENCY} " ]]; then
  echo "❌  Unknown constituency: $CONSTITUENCY"
  echo "    Valid: ${VALID[*]}"
  exit 1
fi

cd "$(dirname "$0")"

echo "→ Building $CONSTITUENCY into .next-$CONSTITUENCY/ ..."
NEXT_PUBLIC_CONSTITUENCY_ID=$CONSTITUENCY npm run build
echo "✓  Build complete → .next-$CONSTITUENCY/"

echo "→ Restarting pm2 process: $CONSTITUENCY"
pm2 restart "$CONSTITUENCY" 2>/dev/null || pm2 start ecosystem.config.js --only "$CONSTITUENCY"

echo "✓  Done. $CONSTITUENCY is live."
