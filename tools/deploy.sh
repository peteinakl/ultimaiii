#!/usr/bin/env bash
# Deploy the game to Cloudflare Pages.
# Bundles only what players need — no dev tools, no research reference material.
set -euo pipefail

cd "$(dirname "$0")/.."

rm -rf dist
mkdir -p dist
cp index.html README.md dist/
cp -r css src dist/

npx --yes wrangler pages deploy dist --project-name="${1:-exodus-tribute}" --branch=main --commit-dirty=true
