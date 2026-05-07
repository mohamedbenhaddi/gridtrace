#!/usr/bin/env bash
set -e

REPO="https://github.com/mohamedbenhaddi/gridtrace.git"
DIR="gridtrace"

# ── Checks ────────────────────────────────────────────────────────────────────
command -v git    >/dev/null 2>&1 || { echo "❌  git is required"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌  docker is required"; exit 1; }

# ── Clone ─────────────────────────────────────────────────────────────────────
if [ -d "$DIR/.git" ]; then
  echo "📦  Repo already cloned — pulling latest..."
  git -C "$DIR" pull
else
  echo "📦  Cloning $REPO..."
  git clone "$REPO" "$DIR"
fi

cd "$DIR"

# ── Build & run ───────────────────────────────────────────────────────────────
echo "🐳  Building image and starting container..."
docker compose up --build -d

echo ""
echo "✅  gridtrace is running at http://localhost:5173"
echo "    Stop with: docker compose down"
