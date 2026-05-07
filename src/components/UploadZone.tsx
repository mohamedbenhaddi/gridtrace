import { useCallback, useRef } from 'react'
import { Upload, Camera } from 'lucide-react'
import { useStore } from '../store/useStore'

export function UploadZone() {
  const loadImage = useStore((s) => s.loadImage)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => loadImage(url, img.naturalWidth, img.naturalHeight)
    img.src = url
  }, [loadImage])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-8 p-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Photo → 3D in seconds</h1>
        <p className="text-zinc-400 max-w-md">
          Place your tools on a sheet of A4 paper, take a top-down photo, and we'll generate foam insert or Gridfinity STL files from the contours.
        </p>
      </div>

      <div
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        className="w-full max-w-lg h-64 border-2 border-dashed border-zinc-600 rounded-2xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-green-500 hover:bg-zinc-800/50 transition-all group"
      >
        <Upload className="w-10 h-10 text-zinc-500 group-hover:text-green-400 transition-colors" />
        <div className="text-center">
          <p className="text-zinc-300 font-medium">Drop your photo here</p>
          <p className="text-zinc-500 text-sm">or click to browse</p>
        </div>
        <p className="text-xs text-zinc-600">JPG, PNG, WEBP</p>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onInputChange} />
      </div>

      <div className="flex gap-6 text-sm text-zinc-500">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-green-400" />
          <span>Shoot top-down with A4 paper as reference</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 max-w-lg w-full">
        {[
          { n: '1', t: 'Photo', d: 'Place tools on A4 paper & shoot from above' },
          { n: '2', t: 'Calibrate', d: 'Click the 4 corners of the paper' },
          { n: '3', t: 'Trace & Export', d: 'Draw contours, export STL / SVG / DXF' },
        ].map(({ n, t, d }) => (
          <div key={n} className="bg-zinc-800 rounded-xl p-4">
            <div className="w-7 h-7 rounded-full bg-green-500/20 text-green-400 text-sm font-bold flex items-center justify-center mb-2">{n}</div>
            <p className="text-white text-sm font-medium mb-1">{t}</p>
            <p className="text-zinc-500 text-xs">{d}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
