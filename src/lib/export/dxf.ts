import type { Calibration, ExportSettings, TracedTool } from '../../types'
import { applyOffset, scalePoints } from '../calibration'

export function exportDXF(tools: TracedTool[], cal: Calibration, settings: ExportSettings): string {
  const lines: string[] = []

  const header = [
    '0', 'SECTION',
    '2', 'HEADER',
    '9', '$ACADVER',
    '1', 'AC1009',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'ENTITIES',
  ]
  lines.push(...header)

  for (const tool of tools) {
    const real = scalePoints(tool.points, cal)
    const pts = applyOffset(real, settings.offset)
    const closed = [...pts, pts[0]]

    lines.push('0', 'POLYLINE')
    lines.push('8', '0')
    lines.push('66', '1')
    lines.push('70', '1')

    for (const p of closed) {
      lines.push('0', 'VERTEX')
      lines.push('8', '0')
      lines.push('10', p.x.toFixed(4))
      lines.push('20', p.y.toFixed(4))
      lines.push('30', '0.0')
    }

    lines.push('0', 'SEQEND')
  }

  lines.push('0', 'ENDSEC', '0', 'EOF')
  return lines.join('\n')
}

export function downloadDXF(content: string, filename = 'gridtrace.dxf') {
  const blob = new Blob([content], { type: 'application/dxf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
