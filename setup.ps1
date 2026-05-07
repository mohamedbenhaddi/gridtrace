$ErrorActionPreference = "Stop"

$Repo = "https://github.com/mohamedbenhaddi/gridtrace.git"
$Dir  = "gridtrace"

# ── Checks ────────────────────────────────────────────────────────────────────
if (-not (Get-Command git    -ErrorAction SilentlyContinue)) { Write-Error "git is required"; exit 1 }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Write-Error "docker is required"; exit 1 }

# ── Clone ─────────────────────────────────────────────────────────────────────
if (Test-Path "$Dir\.git") {
    Write-Host "📦  Repo already cloned — pulling latest..."
    git -C $Dir pull
} else {
    Write-Host "📦  Cloning $Repo..."
    git clone $Repo $Dir
}

Set-Location $Dir

# ── Build & run ───────────────────────────────────────────────────────────────
Write-Host "🐳  Building image and starting container..."
docker compose up --build -d

Write-Host ""
Write-Host "✅  gridtrace is running at http://localhost:5173"
Write-Host "    Stop with: docker compose down"
