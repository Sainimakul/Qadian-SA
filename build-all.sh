#!/bin/bash
# Build all 4 constituencies into separate output folders.
# Each constituency gets its own .next-<name>/ directory.
# Run this once before starting pm2, or when you update the codebase.
#
# Usage:
#   ./build-all.sh              ← build all 4
#   ./build-all.sh qadian       ← rebuild only Qadian
#   ./build-all.sh ajnala majitha ← rebuild only those two

set -e

cd "$(dirname "$0")"

VALID=("qadian" "ajnala" "majitha" "tarntaran")

if [ $# -gt 0 ]; then
  TARGETS=("$@")
else
  TARGETS=("${VALID[@]}")
fi

for CONSTITUENCY in "${TARGETS[@]}"; do
  if [[ ! " ${VALID[*]} " =~ " ${CONSTITUENCY} " ]]; then
    echo "❌  Unknown constituency: $CONSTITUENCY"
    echo "    Valid: ${VALID[*]}"
    exit 1
  fi

  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "→ Building: $CONSTITUENCY"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  # Copy constituency-specific env so NEXT_PUBLIC_API_URL is correct
  ENV_FILE=".env.$CONSTITUENCY"
  if [ ! -f "$ENV_FILE" ]; then
    echo "❌  Missing env file: $ENV_FILE"
    exit 1
  fi
  cp "$ENV_FILE" .env.local

  npm run build
  echo "✓  Done → .next-$CONSTITUENCY/"
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✓  All builds complete."
echo ""
echo "  To start all 4 on pm2:"
echo "    pm2 start ecosystem.config.js"
echo ""
echo "  To start one:"
echo "    pm2 start ecosystem.config.js --only qadian"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
