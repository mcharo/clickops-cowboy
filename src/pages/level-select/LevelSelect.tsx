import { useNavigate } from 'react-router-dom'
import { CloudLightning, Shield, Network, Wifi, ChevronRight, Lock, Star, Wrench } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { loadAllScenarios } from '../../scenarios/loader'
import type { ScenarioDefinition } from '../../types'

const CATEGORY_ICONS = {
  setup: Wifi,
  troubleshoot: Wrench,
}

const DIFFICULTY_COLORS = {
  easy: 'bg-green-100 text-green-700 border-green-200',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  hard: 'bg-red-100 text-red-700 border-red-200',
}

const SERVICE_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  vpc: Network,
  ec2: CloudLightning,
  iam: Shield,
}

export function LevelSelect() {
  const navigate = useNavigate()
  const { loadScenario } = useGameStore()

  const scenarios = loadAllScenarios()

  function startScenario(scenario: ScenarioDefinition) {
    loadScenario(scenario)
    navigate('/console')
  }

  return (
    <div className="min-h-screen bg-aws-navy flex flex-col">
      {/* Hero */}
      <div className="bg-gradient-to-b from-aws-navy to-aws-navy-light px-8 py-12 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <CloudLightning size={40} className="text-aws-orange" />
          <h1 className="text-4xl font-bold text-white">
            <span className="text-aws-orange">ClickOps</span> Cowboy
          </h1>
        </div>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Simulate AWS console operations. Configure cloud resources, troubleshoot production incidents,
          and navigate engineers who are <em className="text-aws-orange">confidently wrong</em>.
        </p>
      </div>

      {/* Scenarios */}
      <div className="flex-1 px-8 py-10 max-w-5xl mx-auto w-full">
        <h2 className="text-lg font-medium text-gray-300 mb-6">Choose a Scenario</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {scenarios.map((scenario, index) => {
            const CategoryIcon = CATEGORY_ICONS[scenario.category]
            return (
              <div
                key={scenario.id}
                className="bg-white rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow group cursor-pointer"
                onClick={() => startScenario(scenario)}
              >
                {/* Card header */}
                <div className={`px-5 py-4 ${
                  scenario.category === 'troubleshoot' ? 'bg-red-50' : 'bg-blue-50'
                }`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <CategoryIcon size={18} className={scenario.category === 'troubleshoot' ? 'text-aws-red' : 'text-aws-blue'} />
                      <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        {scenario.category}
                      </span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded border font-medium ${DIFFICULTY_COLORS[scenario.difficulty]}`}>
                      {scenario.difficulty}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-aws-text mt-2 leading-tight">
                    {scenario.title}
                  </h3>
                </div>

                {/* Card body */}
                <div className="px-5 py-4">
                  <p className="text-xs text-gray-600 leading-relaxed mb-4">
                    {scenario.description.trim().slice(0, 150)}...
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {scenario.services.map(svc => {
                        const Icon = SERVICE_ICONS[svc] ?? CloudLightning
                        return (
                          <span key={svc} className="flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                            <Icon size={10} />
                            {svc.toUpperCase()}
                          </span>
                        )
                      })}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-aws-blue font-medium group-hover:gap-2 transition-all">
                      Start
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </div>

                {/* NPC preview */}
                <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex items-center gap-2">
                  <span className="text-base">
                    {scenario.npc.avatar === 'dave' ? '👨‍💻' :
                     scenario.npc.avatar === 'sarah' ? '👩‍💻' :
                     scenario.npc.avatar === 'raj' ? '🧑‍💻' : '👤'}
                  </span>
                  <div>
                    <div className="text-xs font-medium">{scenario.npc.name}</div>
                    <div className="text-xs text-gray-500">{scenario.npc.role}</div>
                  </div>
                  {scenario.npc.personality === 'confident_but_wrong' && (
                    <span className="ml-auto text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                      🎭 misleading
                    </span>
                  )}
                </div>
              </div>
            )
          })}

          {/* Locked placeholder */}
          <div className="bg-white/10 rounded-lg overflow-hidden border border-white/10 opacity-50">
            <div className="px-5 py-4 bg-white/5">
              <div className="flex items-center gap-2 mb-2">
                <Lock size={14} className="text-gray-500" />
                <span className="text-xs font-medium uppercase tracking-wide text-gray-600">Coming soon</span>
              </div>
              <h3 className="text-base font-semibold text-gray-500">RDS Multi-AZ Failover</h3>
            </div>
            <div className="px-5 py-4">
              <p className="text-xs text-gray-600">Configure a highly available RDS setup and simulate a failover event.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center py-6 text-xs text-gray-600 border-t border-white/10">
        ClickOps Cowboy — Learn AWS by doing, not reading
      </div>
    </div>
  )
}
