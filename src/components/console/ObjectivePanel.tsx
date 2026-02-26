import { CheckCircle, Circle, ChevronDown, ChevronUp, Lightbulb, Target } from 'lucide-react'
import { useState } from 'react'
import { useGameStore } from '../../store/gameStore'

export function ObjectivePanel() {
  const { scenario, checkedConditions, checkWin } = useGameStore()
  const [showHints, setShowHints] = useState(false)
  const [revealedHints, setRevealedHints] = useState<number[]>([])

  if (!scenario) return null

  const completedCount = checkedConditions.filter(Boolean).length
  const total = scenario.win_conditions.length

  function revealHint(i: number) {
    if (!revealedHints.includes(i)) setRevealedHints(prev => [...prev, i])
  }

  return (
    <div className="border-t border-gray-200 bg-white">
      {/* Objective bar */}
      <div className="px-4 py-2 flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          <Target size={14} className="text-aws-blue" />
          <span className="font-medium">Objectives:</span>
          <span className={`font-mono text-xs px-2 py-0.5 rounded ${
            completedCount === total ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
          }`}>
            {completedCount}/{total}
          </span>
        </div>

        <div className="flex-1 flex items-center gap-2 flex-wrap">
          {scenario.win_conditions.map((cond, i) => (
            <div key={i} className="flex items-center gap-1 text-xs text-gray-600">
              {checkedConditions[i]
                ? <CheckCircle size={12} className="text-aws-green" />
                : <Circle size={12} className="text-gray-300" />
              }
              <span className={checkedConditions[i] ? 'line-through text-gray-400' : ''}>
                {cond.description}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowHints(h => !h)}
            className="flex items-center gap-1 text-xs text-aws-blue hover:underline"
          >
            <Lightbulb size={12} />
            Hints
            {showHints ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
          </button>
          <button onClick={checkWin} className="aws-btn-primary text-xs py-1 px-3">
            Check Progress
          </button>
        </div>
      </div>

      {/* Hints panel */}
      {showHints && (
        <div className="px-4 pb-3 border-t border-gray-100 bg-yellow-50">
          <p className="text-xs text-gray-500 py-2">Click to reveal hints one at a time:</p>
          <div className="space-y-1.5">
            {scenario.hints.map((hint, i) => (
              <div key={i}>
                {revealedHints.includes(i) ? (
                  <div className="flex items-start gap-2 text-xs">
                    <Lightbulb size={12} className="text-yellow-500 shrink-0 mt-0.5" />
                    <span>{hint}</span>
                  </div>
                ) : (
                  <button
                    onClick={() => revealHint(i)}
                    className="text-xs text-aws-blue hover:underline"
                  >
                    Reveal hint {i + 1}...
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
