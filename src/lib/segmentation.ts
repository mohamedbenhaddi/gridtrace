import type { Point } from '../types'

function rgb(data: Uint8ClampedArray, x: number, y: number, w: number): [number, number, number] {
  const i = (y * w + x) * 4
  return [data[i], data[i + 1], data[i + 2]]
}

function dist3(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)
}

function estimateBackground(data: Uint8ClampedArray, w: number, h: number): [number, number, number] {
  const samples: [number, number, number][] = []
  const step = Math.max(1, Math.floor(Math.min(w, h) / 30))
  for (let x = 0; x < w; x += step) { samples.push(rgb(data, x, 0, w)); samples.push(rgb(data, x, h - 1, w)) }
  for (let y = 0; y < h; y += step) { samples.push(rgb(data, 0, y, w)); samples.push(rgb(data, w - 1, y, w)) }
  const rs = samples.map(s => s[0]).sort((a, b) => a - b)
  const gs = samples.map(s => s[1]).sort((a, b) => a - b)
  const bs = samples.map(s => s[2]).sort((a, b) => a - b)
  const m = Math.floor(samples.length / 2)
  return [rs[m], gs[m], bs[m]]
}

/**
 * BFS flood fill — accepts only pixels that differ from background by more than bgThresh.
 * Uses 8-connectivity to bridge thin gaps between tool parts.
 */
function floodFill(
  data: Uint8ClampedArray, w: number, h: number,
  sx: number, sy: number,
  bg: [number, number, number],
  bgThresh: number,
): Uint8Array {
  const mask = new Uint8Array(w * h)
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return mask

  // Start pixel must itself be foreground
  if (dist3(rgb(data, sx, sy, w), bg) <= bgThresh) return mask

  const stack: number[] = [sy * w + sx]
  mask[sy * w + sx] = 1

  // 8-connectivity for better coverage across thin gaps
  const dxs = [1, -1, 0, 0, 1, -1, 1, -1]
  const dys = [0, 0, 1, -1, 1, -1, -1, 1]

  while (stack.length > 0) {
    const idx = stack.pop()!
    const x = idx % w, y = (idx / w) | 0
    for (let d = 0; d < 8; d++) {
      const nx = x + dxs[d], ny = y + dys[d]
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue
      const nidx = ny * w + nx
      if (mask[nidx]) continue
      if (dist3(rgb(data, nx, ny, w), bg) > bgThresh) {
        mask[nidx] = 1
        stack.push(nidx)
      }
    }
  }
  return mask
}

// Small morphological dilation to close tiny gaps in the mask
function dilate(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const out = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx, ny = y + dy
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) out[ny * w + nx] = 1
        }
      }
    }
  }
  return out
}

// Extract polygon by tracing left+right silhouette per row
function maskToPolygon(mask: Uint8Array, w: number, h: number): Point[] {
  const left: Point[] = [], right: Point[] = []
  for (let y = 0; y < h; y++) {
    let l = -1, r = -1
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (l < 0) l = x; r = x }
    if (l < 0) continue
    left.push({ x: l, y })
    if (l !== r) right.push({ x: r, y })
  }
  return [...left, ...right.reverse()]
}

// Ramer–Douglas–Peucker simplification
function rdp(pts: Point[], eps: number): Point[] {
  if (pts.length < 3) return pts
  let maxD = 0, idx = 0
  const p0 = pts[0], pn = pts[pts.length - 1]
  const dx = pn.x - p0.x, dy = pn.y - p0.y
  const len = Math.hypot(dx, dy)
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len > 0
      ? Math.abs(dy * (pts[i].x - p0.x) - dx * (pts[i].y - p0.y)) / len
      : Math.hypot(pts[i].x - p0.x, pts[i].y - p0.y)
    if (d > maxD) { maxD = d; idx = i }
  }
  if (maxD > eps) return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)]
  return [p0, pn]
}

export function segmentFromClick(
  imageData: ImageData,
  clickX: number,
  clickY: number,
): Point[] | null {
  const { data, width: w, height: h } = imageData
  const ix = Math.round(clickX), iy = Math.round(clickY)
  if (ix < 0 || ix >= w || iy < 0 || iy >= h) return null

  const bg = estimateBackground(data, w, h)
  const seedColor = rgb(data, ix, iy, w)
  const seedBgDist = dist3(seedColor, bg)

  // Click is on background — nothing to segment
  if (seedBgDist < 15) return null

  // Threshold: accept pixels that are at least 35% as different from bg as the seed pixel.
  // Clamped so thin/light tools still work but the whole background can't leak in.
  const bgThresh = Math.min(Math.max(12, seedBgDist * 0.35), 60)

  const mask = floodFill(data, w, h, ix, iy, bg, bgThresh)

  let count = 0
  for (let i = 0; i < mask.length; i++) if (mask[i]) count++

  // Too small (noise) or suspiciously large (whole page selected)
  if (count < 80 || count > w * h * 0.35) return null

  // Small dilation to close thin cracks without expanding much
  const closed = dilate(mask, w, h, 2)

  const polygon = maskToPolygon(closed, w, h)
  if (polygon.length < 6) return null

  const eps = Math.max(2, Math.min(w, h) / 150)
  const simplified = rdp(polygon, eps)
  if (simplified.length < 3) return null

  return simplified
}
