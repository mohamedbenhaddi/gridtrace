# gridtrace

**Photo → contour → 3D file** — open-source alternative to tooltrace.ai

Place your tools on a sheet of A4 paper, photograph them from above, and generate foam insert cutfiles or Gridfinity STL bins in seconds.

## Features

- **Photo calibration** — click 4 corners of A4/Letter paper to set real-world scale
- **Polygon tracing** — click to draw contours around each tool
- **Export formats** — SVG (laser cutters), DXF (CNC/CAD), STL (3D printing)
- **100% client-side** — no server, no API keys, works offline

## Quick start (Docker)

```bash
git clone https://github.com/your-org/gridtrace
cd gridtrace
docker compose up
```

Open [http://localhost:5173](http://localhost:5173)

## Workflow

1. **Upload** — drag & drop a top-down photo of tools on A4 paper
2. **Calibrate** — click the 4 corners of the paper to set the scale
3. **Trace** — draw polygon contours around each tool
4. **Export** — download SVG, DXF, or STL

## Development (local)

```bash
npm install
npm run dev
```

## License

MIT
