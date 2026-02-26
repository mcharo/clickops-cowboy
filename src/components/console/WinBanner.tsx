import { CheckCircle, Trophy, ArrowRight } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { useNavigate } from 'react-router-dom'

export function WinBanner() {
  const { status, scenario, checkedConditions, resetGame } = useGameStore()
  const navigate = useNavigate()

  if (status !== 'won') return null

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full p-8 text-center">
        <div className="flex justify-center mb-4">
          <Trophy size={64} className="text-aws-orange" />
        </div>
        <h2 className="text-2xl font-bold text-aws-text mb-2">Mission Complete!</h2>
        <p className="text-gray-500 mb-6">
          You successfully completed: <strong>{scenario?.title}</strong>
        </p>

        <div className="text-left bg-aws-gray rounded p-4 mb-6 space-y-2">
          <p className="text-xs font-medium text-gray-600 mb-2">Completed objectives:</p>
          {scenario?.win_conditions.map((cond, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              <CheckCircle size={14} className="text-aws-green shrink-0 mt-0.5" />
              <span className="text-aws-text">{cond.description}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3 justify-center">
          <button
            onClick={() => { resetGame(); navigate('/') }}
            className="aws-btn-secondary"
          >
            Back to Levels
          </button>
          <button
            onClick={() => { resetGame(); navigate('/') }}
            className="aws-btn-primary flex items-center gap-2"
          >
            Next Challenge
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
