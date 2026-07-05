#!/usr/bin/env bash
# Deploy the game to Cloudflare Pages.
# Bundles only what players need — no dev tools, no research reference material.
set -euo pipefail

cd "$(dirname "$0")/.."

rm -rf dist
mkdir -p dist
cp index.html README.md dist/
cp -r css src dist/

# the live site: https://ultimaiii.pages.dev/
npx --yes wrangler pages deploy dist --project-name="${1:-ultimaiii}" --branch=main --commit-dirty=true
