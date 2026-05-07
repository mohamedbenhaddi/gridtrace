import type { Calibration, Point } from '../types'

export function imageToReal(p: Point, cal: Calibration): Point {
  return { x: p.x * cal.scaleX, y: p.y * cal.scaleY }
}

export function scalePoints(points: Point[], cal: Calibration): Point[] {
  return points.map((p) => imageToReal(p, cal))
}

export function computeBoundingBox(points: Point[]): {
  minX: number; minY: number; maxX: number; maxY: number
  width: number; height: number
} {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const maxX = Math.max(...xs)
  const maxY = Math.max(...ys)
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
}

export function normalizePoints(points: Point[]): Point[] {
  const bb = computeBoundingBox(points)
  return points.map((p) => ({ x: p.x - bb.minX, y: p.y - bb.minY }))
}

export function applyOffset(points: Point[], offsetMm: number): Point[] {
  if (offsetMm === 0) return points
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length
  return points.map((p) => {
    const dx = p.x - cx
    const dy = p.y - cy
    const len = Math.hypot(dx, dy) || 1
    return { x: p.x + (dx / len) * offsetMm, y: p.y + (dy / len) * offsetMm }
  })
}
