import type { Calibration, ExportSettings, TracedTool } from '../../types'
import { applyOffset, normalizePoints, scalePoints } from '../calibration'
import type { Point } from '../../types'

type Vec3 = [number, number, number]

function triangulate(polygon: Point[]): [number, number, number][] {
  // Ear-clipping triangulation for simple polygons
  const pts = [...polygon]
  const tris: [number, number, number][] = []
  const indices = pts.map((_, i) => i)

  let iter = 0
  while (indices.length > 3 && iter < indices.length * indices.length) {
    iter++
    for (let i = 0; i < indices.length; i++) {
      const a = indices[(i - 1 + indices.length) % indices.length]
      const b = indices[i]
      const c = indices[(i + 1) % indices.length]
      if (isEar(pts, a, b, c, indices)) {
        tris.push([a, b, c])
        indices.splice(i, 1)
        break
      }
    }
  }
  if (indices.length === 3) tris.push([indices[0], indices[1], indices[2]])
  return tris
}

function isEar(pts: Point[], a: number, b: number, c: number, indices: number[]): boolean {
  const pa = pts[a], pb = pts[b], pc = pts[c]
  const cross = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x)
  if (cross >= 0) return false
  for (const idx of indices) {
    if (idx === a || idx === b || idx === c) continue
    if (pointInTriangle(pts[idx], pa, pb, pc)) return false
  }
  return true
}

function pointInTriangle(p: Point, a: Point, b: Point, c: Point): boolean {
  const d1 = sign(p, a, b), d2 = sign(p, b, c), d3 = sign(p, c, a)
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0
  return !(hasNeg && hasPos)
}

function sign(p: Point, a: Point, b: Point): number {
  return (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y)
}

function normal(v1: Vec3, v2: Vec3, v3: Vec3): Vec3 {
  const ax = v2[0] - v1[0], ay = v2[1] - v1[1], az = v2[2] - v1[2]
  const bx = v3[0] - v1[0], by = v3[1] - v1[1], bz = v3[2] - v1[2]
  const nx = ay * bz - az * by
  const ny = az * bx - ax * bz
  const nz = ax * by - ay * bx
  const len = Math.hypot(nx, ny, nz) || 1
  return [nx / len, ny / len, nz / len]
}

function writeFacet(n: Vec3, v1: Vec3, v2: Vec3, v3: Vec3): string {
  return [
    `facet normal ${n[0].toFixed(6)} ${n[1].toFixed(6)} ${n[2].toFixed(6)}`,
    '  outer loop',
    `    vertex ${v1[0].toFixed(6)} ${v1[1].toFixed(6)} ${v1[2].toFixed(6)}`,
    `    vertex ${v2[0].toFixed(6)} ${v2[1].toFixed(6)} ${v2[2].toFixed(6)}`,
    `    vertex ${v3[0].toFixed(6)} ${v3[1].toFixed(6)} ${v3[2].toFixed(6)}`,
    '  endloop',
    'endfacet',
  ].join('\n')
}

export function exportSTL(tools: TracedTool[], cal: Calibration, settings: ExportSettings): string {
  const facets: string[] = []
  const depth = settings.depth

  for (const tool of tools) {
    const real = scalePoints(tool.points, cal)
    const pts2d = normalizePoints(applyOffset(real, settings.offset))

    // Top face (z = depth)
    const topTris = triangulate(pts2d)
    for (const [a, b, c] of topTris) {
      const v1: Vec3 = [pts2d[a].x, pts2d[a].y, depth]
      const v2: Vec3 = [pts2d[b].x, pts2d[b].y, depth]
      const v3: Vec3 = [pts2d[c].x, pts2d[c].y, depth]
      facets.push(writeFacet(normal(v1, v2, v3), v1, v2, v3))
    }

    // Bottom face (z = 0) — reversed winding
    for (const [a, b, c] of topTris) {
      const v1: Vec3 = [pts2d[a].x, pts2d[a].y, 0]
      const v2: Vec3 = [pts2d[c].x, pts2d[c].y, 0]
      const v3: Vec3 = [pts2d[b].x, pts2d[b].y, 0]
      facets.push(writeFacet(normal(v1, v2, v3), v1, v2, v3))
    }

    // Side walls
    for (let i = 0; i < pts2d.length; i++) {
      const a = pts2d[i]
      const b = pts2d[(i + 1) % pts2d.length]
      const v0: Vec3 = [a.x, a.y, 0]
      const v1: Vec3 = [b.x, b.y, 0]
      const v2: Vec3 = [b.x, b.y, depth]
      const v3: Vec3 = [a.x, a.y, depth]
      facets.push(writeFacet(normal(v0, v1, v2), v0, v1, v2))
      facets.push(writeFacet(normal(v0, v2, v3), v0, v2, v3))
    }
  }

  return [`solid gridtrace`, ...facets, `endsolid gridtrace`].join('\n')
}

export function downloadSTL(content: string, filename = 'gridtrace.stl') {
  const blob = new Blob([content], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
