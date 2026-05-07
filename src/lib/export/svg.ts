import type { Calibration, ExportSettings, TracedTool } from '../../types'
import { applyOffset, normalizePoints, scalePoints } from '../calibration'

export function exportSVG(tools: TracedTool[], cal: Calibration, settings: ExportSettings): string {
  const allRealPoints = tools.flatMap((t) => {
    const real = scalePoints(t.points, cal)
    return applyOffset(real, settings.offset)
  })

  const xs = allRealPoints.map((p) => p.x)
  const ys = allRealPoints.map((p) => p.y)
  const padding = 5
  const minX = Math.min(...xs) - padding
  const minY = Math.min(...ys) - padding
  const maxX = Math.max(...xs) + padding
  const maxY = Math.max(...ys) + padding
  const vbW = maxX - minX
  const vbH = maxY - minY

  const paths = tools.map((tool) => {
    const real = scalePoints(tool.points, cal)
    const offset = applyOffset(real, settings.offset)
    const norm = normalizePoints(offset)
    const d = norm
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(3)},${p.y.toFixed(3)}`)
      .join(' ') + ' Z'
    return `  <path d="${d}" fill="${tool.color}33" stroke="${tool.color}" stroke-width="0.5" />`
  })

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg"`,
    `     viewBox="${minX.toFixed(2)} ${minY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}"`,
    `     width="${vbW.toFixed(2)}mm" height="${vbH.toFixed(2)}mm">`,
    `  <title>Gridtrace export</title>`,
    ...paths,
    `</svg>`,
  ].join('\n')
}

export function downloadSVG(content: string, filename = 'gridtrace.svg') {
  const blob = new Blob([content], { type: 'image/svg+xml' })
  triggerDownload(blob, filename)
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
