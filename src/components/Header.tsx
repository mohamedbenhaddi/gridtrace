import { Scan } from 'lucide-react'
import { useStore } from '../store/useStore'

const STEPS = [
  { id: 'upload', label: 'Upload' },
  { id: 'calibrate', label: 'Calibrate' },
  { id: 'trace', label: 'Trace' },
  { id: 'export', label: 'Export' },
] as const

export function Header() {
  const step = useStore((s) => s.step)
  const reset = useStore((s) => s.reset)

  return (
    <header className="flex items-center justify-between px-6 py-3 bg-zinc-900 border-b border-zinc-800">
      <button onClick={reset} className="flex items-center gap-2 text-white font-bold text-lg hover:text-green-400 transition-colors">
        <Scan className="w-5 h-5 text-green-400" />
        gridtrace
      </button>

      <nav className="flex items-center gap-1">
        {STEPS.map((s, i) => {
          const stepIndex = STEPS.findIndex((x) => x.id === step)
          const isDone = i < stepIndex
          const isActive = s.id === step
          return (
            <div key={s.id} className="flex items-center">
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                isActive ? 'bg-green-500 text-white' :
                isDone ? 'text-green-400' : 'text-zinc-500'
              }`}>
                <span className={`w-4 h-4 rounded-full text-xs flex items-center justify-center border ${
                  isActive ? 'border-white bg-white text-green-600' :
                  isDone ? 'border-green-400 text-green-400' : 'border-zinc-600 text-zinc-600'
                }`}>{i + 1}</span>
                {s.label}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-6 h-px mx-1 ${isDone ? 'bg-green-400' : 'bg-zinc-700'}`} />
              )}
            </div>
          )
        })}
      </nav>

      <a
        href="https://github.com/your-org/gridtrace"
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
      >
        Open Source
      </a>
    </header>
  )
}
