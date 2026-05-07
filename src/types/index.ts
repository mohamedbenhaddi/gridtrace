export interface Point {
  x: number
  y: number
}

export type AppStep = 'upload' | 'calibrate' | 'trace' | 'export'

export type PaperSize = 'A4' | 'Letter'

export type ExportMode = 'foam' | 'gridfinity'

export interface Calibration {
  corners: [Point, Point, Point, Point] // TL, TR, BR, BL in image px
  paperSize: PaperSize
  scaleX: number // mm per image pixel (horizontal)
  scaleY: number // mm per image pixel (vertical)
}

export interface TracedTool {
  id: string
  name: string
  color: string
  points: Point[] // contour in image pixel coords
  symmetric: boolean
  rotation: number // degrees
}

export interface ExportSettings {
  mode: ExportMode
  depth: number    // mm — extrusion depth for 3D
  offset: number   // mm — outward offset around contour
  gridfinityGrid: number // mm — gridfinity unit size (default 42)
}
