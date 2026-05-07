# gridtrace

**Photo → contour → 3D file** — open-source alternative to tooltrace.ai

Place your tools on a sheet of A4 paper, photograph them from above, and generate foam insert cutfiles or Gridfinity STL bins in seconds.

## Features

- **Photo calibration** — click 4 corners of A4/Letter paper to set real-world scale
- **Polygon tracing** — click to draw contours around each tool
- **Auto-detect** — click on a tool to auto-trace its outline (flood-fill segmentation)
- **Export formats** — SVG (laser cutters), DXF (CNC/CAD), STL (foam mold), Gridfinity STL
- **3D preview** — real-time in-browser preview with orbit controls
- **100% client-side** — no server, no API keys, works offline

## Quick start (server / Linux)

```bash
curl -fsSL https://raw.githubusercontent.com/mohamedbenhaddi/gridtrace/main/setup.sh | bash
```

Then open [http://localhost:5173](http://localhost:5173)

> The script clones the repo, builds the Docker image, and starts the container.  
> If already cloned, it pulls the latest changes and rebuilds.

Stop the container:
```bash
cd gridtrace && docker compose down
```

## Quick start (Windows PowerShell)

```powershell
irm https://raw.githubusercontent.com/mohamedbenhaddi/gridtrace/main/setup.ps1 | iex
```

## Development

```bash
git clone https://github.com/mohamedbenhaddi/gridtrace.git
cd gridtrace
docker compose up --build
```

Open [http://localhost:5173](http://localhost:5173)

## Workflow

1. **Upload** — drag & drop a top-down photo of tools on A4 paper
2. **Calibrate** — click the 4 corners of the paper to set the scale
3. **Trace** — draw polygon contours manually, or use **Auto** mode (click directly on a tool)
4. **Export** — download SVG, DXF, STL, or Gridfinity bin STL with live 3D preview

## License

MIT
