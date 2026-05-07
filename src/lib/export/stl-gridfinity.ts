/**
 * Gridfinity bin STL generator — bin MINUS tool pocket.
 *
 * Coordinate system: x=right, y=image-down, z=print-height.
 * Winding convention (image coords, y-down):
 *   positive shoelace = CW on screen = CCW in math (y-up) = +Z normal for flat face
 *   negative shoelace = CCW on screen = CW in math (y-up) = -Z normal for flat face
 *
 * For the bridge (polygon-with-hole → ring face):
 *   outer  must be CCW_math = positive shoelace
 *   hole   must be CW_math  = negative shoelace
 *   hole traversed FORWARD (its natural CW_math direction)
 */

import type { Calibration, ExportSettings, TracedTool } from '../../types'
import type { Point } from '../../types'
import { applyOffset, computeBoundingBox, normalizePoints, scalePoints } from '../calibration'

const GF = {
  GRID:           42,
  TOL:            0.5,
  H_UNIT:         7,
  BASE_H:         4.75,
  BASE_BOT_THICK: 2.6,   // height of the wide lower section of each foot
  BASE_FILLET:    1.6,   // inset of narrow upper section per side
  FLOOR:          2.25,
  WALL:           1.9,
  CORNER_R:       3.75,
  CORNER_SEG:     8,
}

// ── Vec3 ─────────────────────────────────────────────────────────────────────
type Vec3 = [number, number, number]

function sub3(a: Vec3, b: Vec3): Vec3 { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]] }
function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
}
function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(...v) || 1; return [v[0]/l, v[1]/l, v[2]/l]
}
function triNormal(v1: Vec3, v2: Vec3, v3: Vec3): Vec3 {
  return norm3(cross3(sub3(v2,v1), sub3(v3,v1)))
}

// ── STL ──────────────────────────────────────────────────────────────────────
function facet(v1: Vec3, v2: Vec3, v3: Vec3): string {
  const n = triNormal(v1, v2, v3)
  return [
    `facet normal ${n[0].toFixed(6)} ${n[1].toFixed(6)} ${n[2].toFixed(6)}`,
    '  outer loop',
    `    vertex ${v1[0].toFixed(4)} ${v1[1].toFixed(4)} ${v1[2].toFixed(4)}`,
    `    vertex ${v2[0].toFixed(4)} ${v2[1].toFixed(4)} ${v2[2].toFixed(4)}`,
    `    vertex ${v3[0].toFixed(4)} ${v3[1].toFixed(4)} ${v3[2].toFixed(4)}`,
    '  endloop\nendfacet',
  ].join('\n')
}

// ── 2D polygon utils ─────────────────────────────────────────────────────────
function shoelace(pts: Point[]): number {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const j = (i+1) % pts.length
    a += pts[i].x * pts[j].y - pts[j].x * pts[i].y
  }
  return a / 2
}

// CCW in math (y-up) = positive shoelace in image coords
function ensureCCW(pts: Point[]): Point[] {
  return shoelace(pts) < 0 ? [...pts].reverse() : pts
}
// CW in math (y-up) = negative shoelace in image coords
function ensureCW(pts: Point[]): Point[] {
  return shoelace(pts) > 0 ? [...pts].reverse() : pts
}

// Rounded rectangle polygon — walks BL→BR→TR→TL (CW on screen, positive shoelace)
function roundedRect(w: number, d: number, r: number, segs: number): Point[] {
  const corners = [
    { cx: r,   cy: r,   a0: Math.PI,       a1: 1.5*Math.PI },
    { cx: w-r, cy: r,   a0: 1.5*Math.PI,   a1: 2*Math.PI   },
    { cx: w-r, cy: d-r, a0: 0,             a1: .5*Math.PI  },
    { cx: r,   cy: d-r, a0: .5*Math.PI,    a1: Math.PI     },
  ]
  const pts: Point[] = []
  for (const { cx, cy, a0, a1 } of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1-a0)*i/segs
      pts.push({ x: cx + r*Math.cos(a), y: cy + r*Math.sin(a) })
    }
  }
  return pts  // already CW on screen (positive shoelace) = CCW in math ✓
}

// ── Ear-clipping triangulator ─────────────────────────────────────────────────
// Works for any simple polygon; auto-detects winding.
function earClip(pts: Point[]): [number, number, number][] {
  const n = pts.length
  if (n < 3) return []
  const tris: [number, number, number][] = []
  const idx = Array.from({length: n}, (_, i) => i)
  const wind = shoelace(pts) > 0 ? 1 : -1  // +1 = CCW_math(=CW screen), -1 = CW_math
  let iter = 0
  while (idx.length > 3 && iter++ < n * n) {
    let found = false
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i-1+idx.length)%idx.length]
      const b = idx[i]
      const c = idx[(i+1)%idx.length]
      const pa = pts[a], pb = pts[b], pc = pts[c]
      const cross2 = (pb.x-pa.x)*(pc.y-pa.y) - (pb.y-pa.y)*(pc.x-pa.x)
      if (cross2 * wind <= 0) continue          // concave vertex
      let inside = false
      for (const v of idx) {
        if (v === a || v === b || v === c) continue
        if (ptInTriStrict(pts[v], pa, pb, pc)) { inside = true; break }
      }
      if (!inside) { tris.push([a, b, c]); idx.splice(i, 1); found = true; break }
    }
    if (!found) break
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]])
  return tris
}

// Strict point-in-triangle (excludes boundary/vertices — critical for bridge duplicates)
function ptInTriStrict(p: Point, a: Point, b: Point, c: Point): boolean {
  const s1 = sign2(p,a,b), s2 = sign2(p,b,c), s3 = sign2(p,c,a)
  if (s1 === 0 || s2 === 0 || s3 === 0) return false   // on edge/vertex → exclude
  return !((s1<0||s2<0||s3<0) && (s1>0||s2>0||s3>0))
}
function sign2(p: Point, a: Point, b: Point): number {
  return (p.x-b.x)*(a.y-b.y) - (a.x-b.x)*(p.y-b.y)
}

// ── Face generators ───────────────────────────────────────────────────────────

// Flat face at z; normalDir +1=+Z, -1=-Z. Auto-flips triangles.
function flatFace(pts: Point[], z: number, normalDir: 1|-1): string[] {
  return earClip(pts).map(([a,b,c]) => {
    const v1: Vec3 = [pts[a].x, pts[a].y, z]
    const v2: Vec3 = [pts[b].x, pts[b].y, z]
    const v3: Vec3 = [pts[c].x, pts[c].y, z]
    const n = triNormal(v1, v2, v3)
    return n[2]*normalDir < 0 ? facet(v3,v2,v1) : facet(v1,v2,v3)
  })
}

// Outer walls — normals pointing outward from polygon.
function outerWalls(pts: Point[], z0: number, z1: number): string[] {
  const out: string[] = []
  const wind = shoelace(pts)
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[i], p1 = pts[(i+1)%pts.length]
    const a: Vec3 = [p0.x,p0.y,z0], b: Vec3 = [p1.x,p1.y,z0]
    const c: Vec3 = [p1.x,p1.y,z1], d: Vec3 = [p0.x,p0.y,z1]
    const dx = p1.x-p0.x, dy = p1.y-p0.y
    // outward = right-perp for CCW_math (wind>0): (dy,-dx)
    const outX = wind>0 ? dy : -dy
    const n = triNormal(a,b,c)
    const correct = n[0]*outX >= 0  // check x component matches
    if (correct) { out.push(facet(a,b,c), facet(a,c,d)) }
    else          { out.push(facet(c,b,a), facet(d,c,a)) }
  }
  return out
}

// Inner walls — normals pointing inward (pocket walls).
function innerWalls(pts: Point[], z0: number, z1: number): string[] {
  const out: string[] = []
  const wind = shoelace(pts)
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[i], p1 = pts[(i+1)%pts.length]
    const a: Vec3 = [p0.x,p0.y,z0], b: Vec3 = [p1.x,p1.y,z0]
    const c: Vec3 = [p1.x,p1.y,z1], d: Vec3 = [p0.x,p0.y,z1]
    const dx = p1.x-p0.x, dy = p1.y-p0.y
    // inward = left-perp for CCW_math (wind>0): (-dy,dx)
    const inX = wind>0 ? -dy : dy
    const n = triNormal(a,b,c)
    const correct = n[0]*inX >= 0
    if (correct) { out.push(facet(a,b,c), facet(a,c,d)) }
    else          { out.push(facet(c,b,a), facet(d,c,a)) }
  }
  return out
}

/**
 * Ring face (top of bin with tool pocket cut out).
 *
 * outer: CCW_math (positive shoelace) — the bin outline
 * hole:  CW_math  (negative shoelace) — the tool shape
 *
 * Bridge algorithm (with duplicates for correct area):
 *   combined = [outer[oi]..outer[oi-1], outer[oi], hole[hi]..hole[hi-1], hole[hi]]
 *   hole traversed FORWARD (CW_math direction)
 *   combined shoelace = outer_area − hole_area > 0 ✓
 */
function ringFace(outer: Point[], hole: Point[], z: number, normalDir: 1|-1): string[] {
  // Find closest pair
  let minD = Infinity, oi = 0, hi = 0
  for (let i = 0; i < outer.length; i++) {
    for (let j = 0; j < hole.length; j++) {
      const d = Math.hypot(outer[i].x-hole[j].x, outer[i].y-hole[j].y)
      if (d < minD) { minD = d; oi = i; hi = j }
    }
  }

  const combined: Point[] = []
  // Outer: oi → oi-1 → oi  (includes duplicate of oi at end)
  for (let i = 0; i <= outer.length; i++) combined.push(outer[(oi+i)%outer.length])
  // Hole:  hi → hi+1 → ... → hi  FORWARD (CW_math), duplicate at end
  for (let i = 0; i <= hole.length; i++) combined.push(hole[(hi+i)%hole.length])

  return flatFace(combined, z, normalDir)
}

// ── Gridfinity base feet ──────────────────────────────────────────────────────

function roundedRectAt(ox: number, oy: number, w: number, d: number, r: number, segs: number): Point[] {
  return roundedRect(w, d, r, segs).map(p => ({ x: p.x + ox, y: p.y + oy }))
}

/**
 * Per-cell stepped base geometry (replaces the flat bottom face).
 *
 * Each Gridfinity grid cell gets a two-section "foot":
 *   z=0 .. BASE_BOT_THICK : full cell width  (the wide lower block)
 *   ledge at BASE_BOT_THICK                  : ring face facing +Z
 *   z=BASE_BOT_THICK .. BASE_H : inset width (the narrow upper block)
 *   cap at BASE_H                            : ring face facing -Z (connects to body walls)
 *
 * Body outer walls are generated separately from BASE_H upward.
 */
function generateBaseFeet(unitsX: number, unitsY: number, binW: number, binD: number): string[] {
  const faces: string[] = []
  const INSET = GF.BASE_FILLET
  const r1 = Math.max(0.5, GF.CORNER_R - INSET)

  for (let gy = 0; gy < unitsY; gy++) {
    for (let gx = 0; gx < unitsX; gx++) {
      const x0 = gx * GF.GRID
      const y0 = gy * GF.GRID
      const cw = Math.min(GF.GRID, binW - x0)
      const cd = Math.min(GF.GRID, binD - y0)
      if (cw <= 0 || cd <= 0) continue

      const fullPts  = ensureCCW(roundedRectAt(x0, y0, cw, cd, GF.CORNER_R, GF.CORNER_SEG))
      const nw = cw - 2 * INSET, nd = cd - 2 * INSET
      if (nw <= 0 || nd <= 0) continue
      const narrowPts = ensureCCW(roundedRectAt(x0 + INSET, y0 + INSET, nw, nd, r1, GF.CORNER_SEG))
      const narrowCW  = ensureCW([...narrowPts])

      // Bottom face of foot (facing -Z)
      faces.push(...flatFace(fullPts, 0, -1))
      // Wide section walls
      faces.push(...outerWalls(fullPts, 0, GF.BASE_BOT_THICK))
      // Ledge: ring between wide and narrow, facing +Z
      faces.push(...ringFace(fullPts, narrowCW, GF.BASE_BOT_THICK, 1))
      // Narrow section walls
      faces.push(...outerWalls(narrowPts, GF.BASE_BOT_THICK, GF.BASE_H))
      // Cap: ring at BASE_H facing -Z (underside of step back to full body width)
      faces.push(...ringFace(fullPts, ensureCW([...narrowPts]), GF.BASE_H, -1))
    }
  }
  return faces
}

// ── Export ────────────────────────────────────────────────────────────────────
export interface GridfinitySTLResult {
  stl: string
  binUnitsX: number; binUnitsY: number; binUnitsZ: number
  binW: number; binD: number; binH: number
}

export function exportGridfinitySTL(
  tools: TracedTool[],
  cal: Calibration,
  settings: ExportSettings,
): GridfinitySTLResult {
  const allPts = tools.flatMap(t => applyOffset(scalePoints(t.points, cal), settings.offset))
  const bb = computeBoundingBox(allPts)

  const margin = GF.WALL * 2 + 6
  const unitsX = Math.max(1, Math.ceil((bb.width  + margin) / GF.GRID))
  const unitsY = Math.max(1, Math.ceil((bb.height + margin) / GF.GRID))

  const pocketDepth = settings.depth
  const unitsZ = Math.max(2, Math.ceil((pocketDepth + GF.BASE_H + GF.FLOOR) / GF.H_UNIT))

  const binW = unitsX * GF.GRID - GF.TOL
  const binD = unitsY * GF.GRID - GF.TOL
  const binH = unitsZ * GF.H_UNIT
  const pocketFloorZ = binH - pocketDepth

  // Outer polygon: CCW_math (positive shoelace) — roundedRect already produces this
  const outerPoly = ensureCCW(roundedRect(binW, binD, GF.CORNER_R, GF.CORNER_SEG))

  const faces: string[] = []

  for (const tool of tools) {
    const real = scalePoints(tool.points, cal)
    const withOff = applyOffset(real, settings.offset)
    const norm = normalizePoints(withOff)
    const tBB = computeBoundingBox(norm)
    const shiftX = (binW - tBB.width)  / 2 - tBB.minX
    const shiftY = (binD - tBB.height) / 2 - tBB.minY
    const centered = norm.map(p => ({ x: p.x+shiftX, y: p.y+shiftY }))

    // Hole must be CW_math (negative shoelace) for bridge
    const holePoly = ensureCW(centered)

    // Gridfinity base feet (replaces flat bottom, one stepped foot per grid cell)
    faces.push(...generateBaseFeet(unitsX, unitsY, binW, binD))

    // Body outer walls (only above the base section)
    faces.push(...outerWalls(outerPoly, GF.BASE_H, binH))

    // Top ring face (normal +Z): outer minus tool hole
    faces.push(...ringFace(outerPoly, holePoly, binH, 1))

    // Pocket inner walls (pocket opens from top downward)
    faces.push(...innerWalls(holePoly, pocketFloorZ, binH))

    // Pocket floor (normal +Z)
    faces.push(...flatFace(holePoly, pocketFloorZ, 1))
  }

  const stl = ['solid gridtrace', ...faces, 'endsolid gridtrace'].join('\n')
  return { stl, binUnitsX: unitsX, binUnitsY: unitsY, binUnitsZ: unitsZ, binW, binD, binH }
}

export function downloadGridfinitySTL(content: string, filename = 'gridtrace_gridfinity.stl') {
  const blob = new Blob([content], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
