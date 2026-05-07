import { Header } from './components/Header'
import { UploadZone } from './components/UploadZone'
import { PhotoCanvas } from './components/PhotoCanvas'
import { Sidebar } from './components/Sidebar'
import { ExportPanel } from './components/ExportPanel'
import { Preview3D } from './components/Preview3D'
import { useStore } from './store/useStore'
import { exportGridfinitySTL } from './lib/export/stl-gridfinity'
import { exportSTL } from './lib/export/stl'

export default function App() {
  const { step, tools, calibration, exportSettings } = useStore()

  // Compute preview STL only on export step
  let previewStl = ''
  if (step === 'export' && tools.length > 0 && calibration) {
    try {
      if (exportSettings.mode === 'gridfinity') {
        previewStl = exportGridfinitySTL(tools, calibration, exportSettings).stl
      } else {
        previewStl = exportSTL(tools, calibration, exportSettings)
      }
    } catch {
      previewStl = ''
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Header />

      <div className="flex flex-1 min-h-0">
        {step === 'upload' ? (
          <UploadZone />
        ) : step === 'export' ? (
          <>
            {/* Left: 3D preview */}
            <div className="flex-1 min-w-0 bg-zinc-950">
              {previewStl
                ? <Preview3D stl={previewStl} />
                : <div className="flex items-center justify-center h-full text-zinc-600 text-sm">No preview</div>
              }
            </div>
            {/* Right: export panel + sidebar stacked */}
            <div className="flex flex-col w-80 flex-shrink-0 border-l border-zinc-800">
              <div className="flex-1 min-h-0 overflow-y-auto">
                <ExportPanel />
              </div>
            </div>
            <Sidebar />
          </>
        ) : (
          <>
            <div className="flex-1 min-w-0">
              <PhotoCanvas />
            </div>
            <Sidebar />
          </>
        )}
      </div>
    </div>
  )
}
