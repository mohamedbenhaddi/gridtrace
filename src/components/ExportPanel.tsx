import { Download, FileCode2, Box, PenLine } from 'lucide-react'
import { useStore } from '../store/useStore'
import { exportSVG, downloadSVG } from '../lib/export/svg'
import { exportDXF, downloadDXF } from '../lib/export/dxf'
import { exportSTL, downloadSTL } from '../lib/export/stl'
import { exportGridfinitySTL, downloadGridfinitySTL } from '../lib/export/stl-gridfinity'

export function ExportPanel() {
  const { tools, calibration, exportSettings } = useStore()
  const isGridfinity = exportSettings.mode === 'gridfinity'

  if (!calibration || tools.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-500 text-sm">
        No tools traced yet.
      </div>
    )
  }

  const handleSVG = () => downloadSVG(exportSVG(tools, calibration, exportSettings))
  const handleDXF = () => downloadDXF(exportDXF(tools, calibration, exportSettings))
  const handleSTL = () => downloadSTL(exportSTL(tools, calibration, exportSettings))

  const handleGridfinitySTL = () => {
    const result = exportGridfinitySTL(tools, calibration, exportSettings)
    const name = `gridtrace_${result.binUnitsX}x${result.binUnitsY}x${result.binUnitsZ}.stl`
    downloadGridfinitySTL(result.stl, name)
  }

  const gridfinityInfo = isGridfinity
    ? (() => {
        const r = exportGridfinitySTL(tools, calibration, exportSettings)
        return `${r.binUnitsX}×${r.binUnitsY}×${r.binUnitsZ} units · ${r.binW.toFixed(0)}×${r.binD.toFixed(0)}×${r.binH.toFixed(0)} mm`
      })()
    : null

  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-1">Ready to export</h2>
        <p className="text-zinc-400 text-sm">
          {tools.length} tool{tools.length > 1 ? 's' : ''} traced ·{' '}
          <span className="capitalize">{exportSettings.mode}</span> mode
          {gridfinityInfo && ` · Bin ${gridfinityInfo}`}
          {!isGridfinity && ` · ${exportSettings.depth}mm depth`}
        </p>
      </div>

      {isGridfinity ? (
        <>
          {/* Gridfinity: direct STL download */}
          <div className="w-full max-w-lg">
            <button
              onClick={handleGridfinitySTL}
              className="w-full flex items-center gap-4 bg-green-500/10 hover:bg-green-500/20 border border-green-500 rounded-2xl p-5 transition-all group"
            >
              <Box className="w-8 h-8 text-green-400 flex-shrink-0" />
              <div className="text-left flex-1">
                <p className="text-white font-bold">Gridfinity Bin — STL</p>
                <p className="text-zinc-400 text-sm mt-0.5">
                  Bin {gridfinityInfo} · tool pocket subtracted · ready to slice
                </p>
              </div>
              <Download className="w-5 h-5 text-green-400" />
            </button>
          </div>

          {/* Secondary 2D exports */}
          <div className="grid grid-cols-2 gap-3 w-full max-w-lg">
            <ExportCard icon={<PenLine className="w-5 h-5" />} label="SVG" desc="2D contour outline" onClick={handleSVG} small />
            <ExportCard icon={<FileCode2 className="w-5 h-5" />} label="DXF" desc="2D CAD outline" onClick={handleDXF} small />
          </div>
        </>
      ) : (
        /* Foam mode: STL, SVG, DXF */
        <div className="grid grid-cols-3 gap-4 w-full max-w-lg">
          <ExportCard icon={<PenLine className="w-6 h-6" />} label="SVG" desc="Cricut, Glowforge, laser" onClick={handleSVG} />
          <ExportCard icon={<FileCode2 className="w-6 h-6" />} label="DXF" desc="2D CAD — laser / CNC" onClick={handleDXF} />
          <ExportCard icon={<Box className="w-6 h-6" />} label="STL" desc="3D-printable foam mold" onClick={handleSTL} />
        </div>
      )}

      <div className="flex flex-col gap-2 w-full max-w-lg bg-zinc-800 rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-white mb-1">Tool summary</h3>
        {tools.map((t) => (
          <div key={t.id} className="flex items-center gap-2 text-sm">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: t.color }} />
            <span className="text-zinc-300">{t.name}</span>
            <span className="text-zinc-600 ml-auto">{t.points.length} pts</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ExportCard({ icon, label, desc, onClick, small }: {
  icon: React.ReactNode; label: string; desc: string; onClick: () => void; small?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-green-500 rounded-2xl transition-all group ${small ? 'p-3' : 'p-4'}`}
    >
      <div className="text-zinc-400 group-hover:text-green-400 transition-colors">{icon}</div>
      <div>
        <p className={`text-white font-bold ${small ? 'text-xs' : 'text-sm'}`}>{label}</p>
        <p className="text-zinc-500 text-xs mt-0.5">{desc}</p>
      </div>
      <Download className="w-4 h-4 text-zinc-600 group-hover:text-green-400 transition-colors" />
    </button>
  )
}
