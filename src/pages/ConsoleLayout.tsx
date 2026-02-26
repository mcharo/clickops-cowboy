import { useGameStore } from '../store/gameStore'
import { TopNav } from '../components/console/TopNav'
import { Sidebar } from '../components/console/Sidebar'
import { ChatPanel } from '../components/chat/ChatPanel'
import { WinBanner } from '../components/console/WinBanner'
import { ObjectivePanel } from '../components/console/ObjectivePanel'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'

// VPC pages
import { VpcList } from './vpc/VpcList'
import { SubnetList } from './vpc/SubnetList'
import { NetworkAclList } from './vpc/NetworkAclList'
import { SecurityGroupList } from './vpc/SecurityGroupList'
import { RouteTableList } from './vpc/RouteTableList'
import { CustomerGatewayList } from './vpc/CustomerGatewayList'
import { VpnGatewayList } from './vpc/VpnGatewayList'
import { VpnConnectionList } from './vpc/VpnConnectionList'

// EC2 pages
import { InstanceList } from './ec2/InstanceList'

// IAM pages
import { RoleList } from './iam/RoleList'

// IGW page (simple)
import { IgwList } from './vpc/IgwList'

function PageContent() {
  const { activeSubPage, activeService } = useGameStore()

  // VPC sub-pages
  if (activeService === 'vpc') {
    switch (activeSubPage) {
      case 'vpcs': return <VpcList />
      case 'subnets': return <SubnetList />
      case 'igws': return <IgwList />
      case 'route-tables': return <RouteTableList />
      case 'network-acls': return <NetworkAclList />
      case 'security-groups': return <SecurityGroupList />
      case 'customer-gateways': return <CustomerGatewayList />
      case 'vpn-gateways': return <VpnGatewayList />
      case 'vpn-connections': return <VpnConnectionList />
      default: return <VpcList />
    }
  }

  // EC2 sub-pages
  if (activeService === 'ec2') {
    switch (activeSubPage) {
      case 'instances': return <InstanceList />
      case 'security-groups-ec2': return <SecurityGroupList />
      default: return <InstanceList />
    }
  }

  // IAM sub-pages
  if (activeService === 'iam') {
    switch (activeSubPage) {
      case 'roles': return <RoleList />
      default: return <RoleList />
    }
  }

  return <div className="p-6 text-gray-400">Select a service from the sidebar</div>
}

export function ConsoleLayout() {
  const { scenario, status } = useGameStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (!scenario) {
      navigate('/')
    }
  }, [scenario, navigate])

  if (!scenario) return null

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <TopNav />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-hidden bg-aws-gray">
          {/* Breadcrumb */}
          <div className="px-6 py-2 bg-white border-b border-gray-200 text-xs text-gray-500 flex items-center gap-1">
            <span className="text-aws-blue cursor-pointer hover:underline">Console Home</span>
            <span>›</span>
            <span className="capitalize">{scenario.services[0]?.toUpperCase()}</span>
          </div>

          {/* Page content */}
          <div className="flex-1 overflow-hidden">
            <PageContent />
          </div>
        </main>

        <ChatPanel />
      </div>

      <ObjectivePanel />
      <WinBanner />
    </div>
  )
}
