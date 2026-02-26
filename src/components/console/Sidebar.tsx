import { useGameStore } from '../../store/gameStore'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'

interface SubItem {
  id: string
  label: string
}

interface ServiceSection {
  service: string
  label: string
  items: SubItem[]
}

const SERVICE_NAV: ServiceSection[] = [
  {
    service: 'vpc',
    label: 'VPC',
    items: [
      { id: 'vpcs', label: 'Your VPCs' },
      { id: 'subnets', label: 'Subnets' },
      { id: 'igws', label: 'Internet Gateways' },
      { id: 'route-tables', label: 'Route Tables' },
      { id: 'network-acls', label: 'Network ACLs' },
      { id: 'security-groups', label: 'Security Groups' },
      { id: 'customer-gateways', label: 'Customer Gateways' },
      { id: 'vpn-gateways', label: 'Virtual Private Gateways' },
      { id: 'vpn-connections', label: 'Site-to-Site VPN Connections' },
    ],
  },
  {
    service: 'ec2',
    label: 'EC2',
    items: [
      { id: 'instances', label: 'Instances' },
      { id: 'security-groups-ec2', label: 'Security Groups' },
      { id: 'key-pairs', label: 'Key Pairs' },
    ],
  },
  {
    service: 'iam',
    label: 'IAM',
    items: [
      { id: 'users', label: 'Users' },
      { id: 'roles', label: 'Roles' },
      { id: 'policies', label: 'Policies' },
    ],
  },
]

export function Sidebar() {
  const { activeService, activeSubPage, setActiveService, scenario } = useGameStore()
  const [expanded, setExpanded] = useState<string[]>([activeService])

  const availableServices = scenario?.services ?? Object.keys(SERVICE_NAV.reduce((a, s) => ({ ...a, [s.service]: true }), {}))

  const visibleSections = SERVICE_NAV.filter(s => availableServices.includes(s.service))

  function toggleSection(service: string) {
    setExpanded(prev =>
      prev.includes(service) ? prev.filter(s => s !== service) : [...prev, service]
    )
  }

  return (
    <aside className="w-56 bg-aws-navy-light text-gray-200 flex flex-col shrink-0 overflow-y-auto">
      {visibleSections.map(section => {
        const isExpanded = expanded.includes(section.service)
        const isActive = activeService === section.service

        return (
          <div key={section.service}>
            <button
              onClick={() => {
                toggleSection(section.service)
                setActiveService(section.service)
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-aws-navy text-white' : 'hover:bg-aws-navy/50 text-gray-300'
              }`}
            >
              <span>{section.label}</span>
              <ChevronRight
                size={14}
                className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              />
            </button>

            {isExpanded && (
              <div className="bg-aws-navy/40">
                {section.items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => setActiveService(section.service, item.id)}
                    className={`w-full text-left pl-7 pr-4 py-2 text-xs transition-colors ${
                      activeSubPage === item.id && isActive
                        ? 'text-aws-orange border-l-2 border-aws-orange bg-aws-navy/60'
                        : 'text-gray-400 hover:text-gray-200 hover:bg-aws-navy/40'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </aside>
  )
}
