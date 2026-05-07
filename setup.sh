#!/usr/bin/env bash
set -e

# ── Checks ────────────────────────────────────────────────────────────────────
command -v git    >/dev/null 2>&1 || { echo "❌  git is required"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌  docker is required"; exit 1; }

# ── Pull ──────────────────────────────────────────────────────────────────────
echo "📦  Pulling latest changes..."
git pull

# ── Build & run ───────────────────────────────────────────────────────────────
echo "🐳  Rebuilding and restarting container..."
docker compose up --build -d

echo ""
echo "✅  gridtrace is running at http://localhost:5173"
echo "    Stop with: docker compose down"
