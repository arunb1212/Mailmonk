#!/usr/bin/env bash
set -euo pipefail

# Pull latest code, rebuild, and reload MailMonk with PM2 on Oracle VPS.
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

git pull --ff-only
npm ci
NODE_OPTIONS="--max-old-space-size=1536" npm run build || NODE_OPTIONS="--max-old-space-size=1536" npm run build
pm2 reload mailmonk || pm2 start deploy/ecosystem.config.cjs
pm2 save
