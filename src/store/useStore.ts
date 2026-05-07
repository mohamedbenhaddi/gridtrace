import { create } from 'zustand'
import type { AppStep, Calibration, ExportSettings, PaperSize, Point, TracedTool } from '../types'

const TOOL_COLORS = [
  '#22c55e', '#3b82f6', '#f59e0b', '#ef4444',
  '#8b5cf6', '#06b6d4', '#f97316', '#ec4899',
]

interface AppState {
  step: AppStep

  // Image
  imageUrl: string | null
  imageSize: { width: number; height: number } | null

  // Calibration
  calibration: Calibration | null
  paperCorners: Point[]
  paperSize: PaperSize

  // Tools
  tools: TracedTool[]
  activeToolId: string | null
  currentPoints: Point[]
  isDrawing: boolean

  // Export
  exportSettings: ExportSettings

  // Tracing mode
  tracingMode: 'manual' | 'auto'

  // Actions
  setStep: (step: AppStep) => void
  setTracingMode: (m: 'manual' | 'auto') => void
  addToolDirect: (points: Point[]) => string
  loadImage: (url: string, width: number, height: number) => void
  addPaperCorner: (p: Point) => void
  resetCalibration: () => void
  setPaperSize: (s: PaperSize) => void
  confirmCalibration: () => void
  addCurrentPoint: (p: Point) => void
  closeCurrentTool: () => void
  cancelDrawing: () => void
  removeTool: (id: string) => void
  setActiveTool: (id: string | null) => void
  updateTool: (id: string, patch: Partial<TracedTool>) => void
  setExportSettings: (patch: Partial<ExportSettings>) => void
  reset: () => void
}

const defaultExportSettings: ExportSettings = {
  mode: 'foam',
  depth: 20,
  offset: 1,
  gridfinityGrid: 42,
}

export const useStore = create<AppState>((set, get) => ({
  step: 'upload',
  imageUrl: null,
  imageSize: null,
  calibration: null,
  paperCorners: [],
  paperSize: 'A4',
  tools: [],
  activeToolId: null,
  currentPoints: [],
  isDrawing: false,
  exportSettings: defaultExportSettings,
  tracingMode: 'manual' as 'manual' | 'auto',

  setStep: (step) => set({ step }),

  setTracingMode: (m) => set({ tracingMode: m }),

  addToolDirect: (points) => {
    const { tools } = get()
    const id = crypto.randomUUID()
    const color = TOOL_COLORS[tools.length % TOOL_COLORS.length]
    const newTool: TracedTool = { id, name: `Tool ${tools.length + 1}`, color, points, symmetric: false, rotation: 0 }
    set({ tools: [...tools, newTool], activeToolId: id })
    return id
  },

  loadImage: (url, width, height) =>
    set({ imageUrl: url, imageSize: { width, height }, step: 'calibrate' }),

  addPaperCorner: (p) => {
    const corners = [...get().paperCorners, p]
    if (corners.length <= 4) set({ paperCorners: corners })
  },

  resetCalibration: () => set({ paperCorners: [], calibration: null }),

  setPaperSize: (paperSize) => set({ paperSize }),

  confirmCalibration: () => {
    const { paperCorners, paperSize } = get()
    if (paperCorners.length < 4) return

    const [tl, tr, br, bl] = paperCorners as [Point, Point, Point, Point]
    const realW = paperSize === 'A4' ? 210 : 216  // mm (landscape width)
    const realH = paperSize === 'A4' ? 297 : 279  // mm (landscape height)

    const topW = Math.hypot(tr.x - tl.x, tr.y - tl.y)
    const botW = Math.hypot(br.x - bl.x, br.y - bl.y)
    const leftH = Math.hypot(bl.x - tl.x, bl.y - tl.y)
    const rightH = Math.hypot(br.x - tr.x, br.y - tr.y)

    const avgW = (topW + botW) / 2
    const avgH = (leftH + rightH) / 2

    set({
      calibration: {
        corners: [tl, tr, br, bl],
        paperSize,
        scaleX: realW / avgW,
        scaleY: realH / avgH,
      },
      step: 'trace',
    })
  },

  addCurrentPoint: (p) => {
    const { currentPoints, isDrawing } = get()
    if (!isDrawing && currentPoints.length === 0) {
      set({ isDrawing: true, currentPoints: [p] })
    } else {
      // Close if clicking near first point
      if (currentPoints.length >= 3) {
        const first = currentPoints[0]
        const dist = Math.hypot(p.x - first.x, p.y - first.y)
        if (dist < 12) {
          get().closeCurrentTool()
          return
        }
      }
      set({ currentPoints: [...currentPoints, p] })
    }
  },

  closeCurrentTool: () => {
    const { currentPoints, tools } = get()
    if (currentPoints.length < 3) return
    const id = crypto.randomUUID()
    const color = TOOL_COLORS[tools.length % TOOL_COLORS.length]
    const newTool: TracedTool = {
      id,
      name: `Tool ${tools.length + 1}`,
      color,
      points: currentPoints,
      symmetric: false,
      rotation: 0,
    }
    set({ tools: [...tools, newTool], currentPoints: [], isDrawing: false, activeToolId: id })
  },

  cancelDrawing: () => set({ currentPoints: [], isDrawing: false }),

  removeTool: (id) =>
    set((s) => ({ tools: s.tools.filter((t) => t.id !== id) })),

  setActiveTool: (id) => set({ activeToolId: id }),

  updateTool: (id, patch) =>
    set((s) => ({
      tools: s.tools.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })),

  setExportSettings: (patch) =>
    set((s) => ({ exportSettings: { ...s.exportSettings, ...patch } })),

  reset: () =>
    set({
      step: 'upload',
      imageUrl: null,
      imageSize: null,
      calibration: null,
      paperCorners: [],
      tools: [],
      activeToolId: null,
      currentPoints: [],
      isDrawing: false,
    }),
}))
