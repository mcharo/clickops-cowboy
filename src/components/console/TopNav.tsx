import { CloudLightning, Search, Bell, HelpCircle, ChevronDown, Menu } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'

export function TopNav() {
  const { scenario, setActiveService, activeService } = useGameStore()

  const navServices = scenario?.services ?? []

  const serviceLabels: Record<string, string> = {
    vpc: 'VPC',
    ec2: 'EC2',
    iam: 'IAM',
  }

  return (
    <header className="bg-aws-navy text-white flex items-center h-12 px-4 gap-4 z-50 shadow-lg">
      {/* Logo */}
      <div className="flex items-center gap-2 mr-4 shrink-0">
        <CloudLightning size={20} className="text-aws-orange" />
        <span className="font-bold text-sm tracking-wide">
          <span className="text-aws-orange">ClickOps</span>
          <span className="text-white"> Cowboy</span>
        </span>
      </div>

      {/* Service nav tabs */}
      <nav className="flex items-center gap-1 flex-1">
        {navServices.map(svc => (
          <button
            key={svc}
            onClick={() => setActiveService(svc)}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              activeService === svc
                ? 'bg-white/20 text-white'
                : 'text-gray-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {serviceLabels[svc] ?? svc.toUpperCase()}
          </button>
        ))}
      </nav>

      {/* Scenario info */}
      {scenario && (
        <div className="hidden md:flex items-center gap-2 text-xs text-gray-400 shrink-0">
          <span className="text-aws-orange font-medium">{scenario.title}</span>
          <span className={`px-1.5 py-0.5 rounded text-xs ${
            scenario.difficulty === 'easy' ? 'bg-green-700' :
            scenario.difficulty === 'medium' ? 'bg-yellow-700' :
            'bg-red-800'
          }`}>
            {scenario.difficulty}
          </span>
        </div>
      )}

      {/* Right icons */}
      <div className="flex items-center gap-3 text-gray-400 shrink-0">
        <HelpCircle size={16} className="cursor-pointer hover:text-white" />
        <Bell size={16} className="cursor-pointer hover:text-white" />
        <div className="flex items-center gap-1 cursor-pointer hover:text-white text-xs">
          <span>us-east-1</span>
          <ChevronDown size={12} />
        </div>
      </div>
    </header>
  )
}
