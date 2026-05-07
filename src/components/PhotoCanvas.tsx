import { useCallback, useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore'
import type { Point } from '../types'
import { segmentFromClick } from '../lib/segmentation'

interface Transform {
  scale: number
  offsetX: number
  offsetY: number
}

function canvasToImage(cx: number, cy: number, t: Transform): Point {
  return { x: (cx - t.offsetX) / t.scale, y: (cy - t.offsetY) / t.scale }
}

function imageToCanvas(ix: number, iy: number, t: Transform): Point {
  return { x: ix * t.scale + t.offsetX, y: iy * t.scale + t.offsetY }
}

export function PhotoCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [transform, setTransform] = useState<Transform>({ scale: 1, offsetX: 0, offsetY: 0 })
  const [hoverPt, setHoverPt] = useState<Point | null>(null)

  const {
    step, imageUrl, imageSize,
    paperCorners, calibration,
    tools, currentPoints, activeToolId,
    tracingMode,
    addPaperCorner, addCurrentPoint, closeCurrentTool, addToolDirect,
  } = useStore()

  const [segmenting, setSegmenting] = useState(false)

  // Load and draw image; also cache raw ImageData for segmentation
  const imgRef = useRef<HTMLImageElement | null>(null)
  const imageDataRef = useRef<ImageData | null>(null)

  useEffect(() => {
    if (!imageUrl) return
    const img = new Image()
    img.src = imageUrl
    img.onload = () => {
      imgRef.current = img
      // Render at native resolution to capture raw pixel data
      const oc = document.createElement('canvas')
      oc.width = img.naturalWidth
      oc.height = img.naturalHeight
      const ctx = oc.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      imageDataRef.current = ctx.getImageData(0, 0, oc.width, oc.height)
    }
  }, [imageUrl])

  // Compute transform to fit image in canvas
  useEffect(() => {
    if (!imageSize || !containerRef.current) return
    const { width: cw, height: ch } = containerRef.current.getBoundingClientRect()
    const scale = Math.min(cw / imageSize.width, ch / imageSize.height) * 0.95
    const offsetX = (cw - imageSize.width * scale) / 2
    const offsetY = (ch - imageSize.height * scale) / 2
    setTransform({ scale, offsetX, offsetY })
  }, [imageSize, imageUrl])

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const t = transform
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw image
    if (imgRef.current && imageSize) {
      ctx.drawImage(
        imgRef.current,
        t.offsetX, t.offsetY,
        imageSize.width * t.scale,
        imageSize.height * t.scale
      )
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(
        imgRef.current,
        t.offsetX, t.offsetY,
        imageSize.width * t.scale,
        imageSize.height * t.scale
      )
    }

    // Draw calibration corners
    if (step === 'calibrate') {
      for (let i = 0; i < paperCorners.length; i++) {
        const cp = imageToCanvas(paperCorners[i].x, paperCorners[i].y, t)
        ctx.beginPath()
        ctx.arc(cp.x, cp.y, 8, 0, Math.PI * 2)
        ctx.fillStyle = '#22c55e'
        ctx.fill()
        ctx.fillStyle = 'white'
        ctx.font = 'bold 10px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(i + 1), cp.x, cp.y)
      }

      // Draw paper outline if 4 corners
      if (paperCorners.length === 4) {
        ctx.beginPath()
        paperCorners.forEach((c, i) => {
          const cp = imageToCanvas(c.x, c.y, t)
          if (i === 0) ctx.moveTo(cp.x, cp.y)
          else ctx.lineTo(cp.x, cp.y)
        })
        ctx.closePath()
        ctx.strokeStyle = '#22c55e'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = 'rgba(34,197,94,0.08)'
        ctx.fill()
      }
    }

    // Draw calibrated paper outline in trace mode
    if ((step === 'trace' || step === 'export') && calibration) {
      ctx.beginPath()
      calibration.corners.forEach((c, i) => {
        const cp = imageToCanvas(c.x, c.y, t)
        if (i === 0) ctx.moveTo(cp.x, cp.y)
        else ctx.lineTo(cp.x, cp.y)
      })
      ctx.closePath()
      ctx.strokeStyle = 'rgba(34,197,94,0.4)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    // Draw completed tools
    for (const tool of tools) {
      const isActive = tool.id === activeToolId
      ctx.beginPath()
      tool.points.forEach((p, i) => {
        const cp = imageToCanvas(p.x, p.y, t)
        if (i === 0) ctx.moveTo(cp.x, cp.y)
        else ctx.lineTo(cp.x, cp.y)
      })
      ctx.closePath()
      ctx.fillStyle = tool.color + '33'
      ctx.fill()
      ctx.strokeStyle = tool.color
      ctx.lineWidth = isActive ? 2.5 : 1.5
      ctx.stroke()

      // Vertex handles
      if (isActive) {
        for (const p of tool.points) {
          const cp = imageToCanvas(p.x, p.y, t)
          ctx.beginPath()
          ctx.arc(cp.x, cp.y, 4, 0, Math.PI * 2)
          ctx.fillStyle = tool.color
          ctx.fill()
        }
      }
    }

    // Draw in-progress polygon
    if (currentPoints.length > 0) {
      ctx.beginPath()
      currentPoints.forEach((p, i) => {
        const cp = imageToCanvas(p.x, p.y, t)
        if (i === 0) ctx.moveTo(cp.x, cp.y)
        else ctx.lineTo(cp.x, cp.y)
      })
      if (hoverPt) {
        ctx.lineTo(hoverPt.x, hoverPt.y)
      }
      ctx.strokeStyle = 'white'
      ctx.lineWidth = 1.5
      ctx.setLineDash([5, 4])
      ctx.stroke()
      ctx.setLineDash([])

      // Points
      for (let i = 0; i < currentPoints.length; i++) {
        const cp = imageToCanvas(currentPoints[i].x, currentPoints[i].y, t)
        const isFirst = i === 0
        const nearFirst = hoverPt && isFirst &&
          Math.hypot(hoverPt.x - cp.x, hoverPt.y - cp.y) < 12
        ctx.beginPath()
        ctx.arc(cp.x, cp.y, isFirst ? 6 : 4, 0, Math.PI * 2)
        ctx.fillStyle = nearFirst ? '#22c55e' : 'white'
        ctx.fill()
      }
    }

    // Hover cursor in calibrate
    if (step === 'calibrate' && hoverPt && paperCorners.length < 4) {
      ctx.beginPath()
      ctx.arc(hoverPt.x, hoverPt.y, 6, 0, Math.PI * 2)
      ctx.strokeStyle = '#22c55e'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }, [transform, step, paperCorners, calibration, tools, currentPoints, activeToolId, hoverPt, imageSize])

  // Handle canvas resize
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ro = new ResizeObserver(() => {
      canvas.width = container.clientWidth
      canvas.height = container.clientHeight
    })
    ro.observe(container)
    canvas.width = container.clientWidth
    canvas.height = container.clientHeight
    return () => ro.disconnect()
  }, [])

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const cx = e.clientX - rect.left
    const cy = e.clientY - rect.top
    const imgPt = canvasToImage(cx, cy, transform)

    if (step === 'calibrate' && paperCorners.length < 4) {
      addPaperCorner(imgPt)
    } else if (step === 'trace') {
      if (tracingMode === 'auto') {
        const idata = imageDataRef.current
        if (!idata || segmenting) return
        setSegmenting(true)
        // Run async so the UI can update the cursor before heavy computation
        setTimeout(() => {
          try {
            const pts = segmentFromClick(idata, imgPt.x, imgPt.y)
            if (pts && pts.length >= 3) addToolDirect(pts)
          } finally {
            setSegmenting(false)
          }
        }, 0)
      } else {
        addCurrentPoint(imgPt)
      }
    }
  }, [step, paperCorners.length, transform, tracingMode, segmenting, addPaperCorner, addCurrentPoint, addToolDirect])

  const handleDoubleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (step === 'trace' && currentPoints.length >= 3) {
      closeCurrentTool()
    }
  }, [step, currentPoints.length, closeCurrentTool])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const cx = e.clientX - rect.left
    const cy = e.clientY - rect.top
    if (step === 'calibrate') {
      setHoverPt({ x: cx, y: cy })
    } else if (step === 'trace') {
      setHoverPt({ x: cx, y: cy })
    } else {
      setHoverPt(null)
    }
  }, [step])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') useStore.getState().cancelDrawing()
    if (e.key === 'Enter' && currentPoints.length >= 3) closeCurrentTool()
  }, [currentPoints.length, closeCurrentTool])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const cursorStyle =
    step === 'calibrate' ? 'crosshair' :
    step === 'trace' && tracingMode === 'auto' ? (segmenting ? 'wait' : 'cell') :
    step === 'trace' ? 'crosshair' : 'default'

  return (
    <div ref={containerRef} className="relative w-full h-full bg-zinc-950">
      <canvas
        ref={canvasRef}
        style={{ cursor: cursorStyle }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverPt(null)}
        className="absolute inset-0"
      />

      {/* Instruction overlay */}
      {step === 'calibrate' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-zinc-900/90 text-white text-sm px-4 py-2 rounded-full border border-zinc-700">
          {paperCorners.length < 4
            ? `Click corner ${paperCorners.length + 1} of 4 on the paper`
            : 'All 4 corners set — confirm in the sidebar'}
        </div>
      )}
      {step === 'trace' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-zinc-900/90 text-white text-sm px-4 py-2 rounded-full border border-zinc-700">
          {tracingMode === 'auto'
            ? (segmenting ? 'Detecting…' : 'Click on a tool to auto-trace its outline')
            : currentPoints.length === 0
              ? 'Click to start drawing a contour'
              : `${currentPoints.length} pts — click near start or Enter to close · Esc to cancel`}
        </div>
      )}
    </div>
  )
}
