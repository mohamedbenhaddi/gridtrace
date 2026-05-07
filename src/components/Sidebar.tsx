import { Trash2, Repeat2, RotateCw, ChevronRight, Wand2, Pencil } from 'lucide-react'
import { useStore } from '../store/useStore'

export function Sidebar() {
  const {
    step,
    paperCorners, paperSize, setPaperSize, confirmCalibration, resetCalibration,
    tools, activeToolId, setActiveTool, removeTool, updateTool,
    tracingMode, setTracingMode,
    exportSettings, setExportSettings,
    setStep,
  } = useStore()

  if (step === 'upload') return null

  return (
    <aside className="w-72 flex-shrink-0 bg-zinc-900 border-l border-zinc-800 flex flex-col overflow-y-auto">

      {/* CALIBRATE */}
      {step === 'calibrate' && (
        <div className="p-4 flex flex-col gap-4">
          <h2 className="text-white font-semibold text-sm uppercase tracking-wider">Calibration</h2>

          <div>
            <label className="text-zinc-400 text-xs mb-2 block">Paper size</label>
            <div className="flex gap-2">
              {(['A4', 'Letter'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setPaperSize(s)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    paperSize === s
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-zinc-800 rounded-xl p-3">
            <div className="text-zinc-400 text-xs mb-2">Corners clicked</div>
            <div className="grid grid-cols-4 gap-1">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className={`h-8 rounded flex items-center justify-center text-xs font-bold border ${
                    paperCorners.length >= n
                      ? 'bg-green-500/20 border-green-500 text-green-400'
                      : 'bg-zinc-700 border-zinc-700 text-zinc-600'
                  }`}
                >
                  {n}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={confirmCalibration}
            disabled={paperCorners.length < 4}
            className="w-full py-2.5 rounded-xl bg-green-500 hover:bg-green-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors flex items-center justify-center gap-1"
          >
            Confirm calibration <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={resetCalibration}
            className="w-full py-2 rounded-xl border border-zinc-700 text-zinc-400 hover:text-white text-sm transition-colors"
          >
            Reset corners
          </button>
        </div>
      )}

      {/* TRACE */}
      {step === 'trace' && (
        <div className="p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm uppercase tracking-wider">Tools</h2>
            <span className="text-xs text-zinc-500">{tools.length} traced</span>
          </div>

          {/* Tracing mode toggle */}
          <div className="flex gap-1 bg-zinc-800 rounded-lg p-1">
            <button
              onClick={() => setTracingMode('manual')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tracingMode === 'manual' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Pencil className="w-3 h-3" /> Manual
            </button>
            <button
              onClick={() => setTracingMode('auto')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tracingMode === 'auto' ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Wand2 className="w-3 h-3" /> Auto
            </button>
          </div>

          {tools.length === 0 && (
            <p className="text-zinc-500 text-xs">Click on the canvas to draw contours around your tools.</p>
          )}

          <div className="flex flex-col gap-2">
            {tools.map((tool) => (
              <div
                key={tool.id}
                onClick={() => setActiveTool(tool.id === activeToolId ? null : tool.id)}
                className={`rounded-xl border p-3 cursor-pointer transition-all ${
                  tool.id === activeToolId
                    ? 'border-green-500 bg-green-500/10'
                    : 'border-zinc-700 hover:border-zinc-600 bg-zinc-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tool.color }} />
                    <input
                      value={tool.name}
                      onChange={(e) => updateTool(tool.id, { name: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-transparent text-white text-sm font-medium outline-none w-24"
                    />
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeTool(tool.id) }}
                    className="text-zinc-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {tool.id === activeToolId && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); updateTool(tool.id, { symmetric: !tool.symmetric }) }}
                      className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg border transition-colors ${
                        tool.symmetric ? 'border-green-500 text-green-400 bg-green-500/10' : 'border-zinc-700 text-zinc-400'
                      }`}
                    >
                      <Repeat2 className="w-3 h-3" /> Symmetry
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); updateTool(tool.id, { rotation: (tool.rotation + 90) % 360 }) }}
                      className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg border border-zinc-700 text-zinc-400 hover:text-white transition-colors"
                    >
                      <RotateCw className="w-3 h-3" /> Rotate
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {tools.length > 0 && (
            <button
              onClick={() => setStep('export')}
              className="w-full py-2.5 rounded-xl bg-green-500 hover:bg-green-400 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-1 mt-auto"
            >
              Go to export <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* EXPORT */}
      {step === 'export' && (
        <div className="p-4 flex flex-col gap-4">
          <h2 className="text-white font-semibold text-sm uppercase tracking-wider">Export Settings</h2>

          <div>
            <label className="text-zinc-400 text-xs mb-2 block">Mode</label>
            <div className="flex gap-2">
              {(['foam', 'gridfinity'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setExportSettings({ mode: m })}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border capitalize transition-colors ${
                    exportSettings.mode === m
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <SliderField
            label="Extrusion depth"
            value={exportSettings.depth}
            min={5} max={80} step={1} unit="mm"
            onChange={(v) => setExportSettings({ depth: v })}
          />

          <SliderField
            label="Contour offset"
            value={exportSettings.offset}
            min={0} max={10} step={0.5} unit="mm"
            onChange={(v) => setExportSettings({ offset: v })}
          />

          {exportSettings.mode === 'gridfinity' && (
            <SliderField
              label="Grid unit"
              value={exportSettings.gridfinityGrid}
              min={21} max={84} step={21} unit="mm"
              onChange={(v) => setExportSettings({ gridfinityGrid: v })}
            />
          )}

          <button
            onClick={() => setStep('trace')}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors text-left"
          >
            ← Back to tracing
          </button>
        </div>
      )}
    </aside>
  )
}

function SliderField({
  label, value, min, max, step, unit, onChange,
}: {
  label: string; value: number; min: number; max: number; step: number; unit: string
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-zinc-400">{label}</span>
        <span className="text-white font-medium">{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-green-500"
      />
    </div>
  )
}
