import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { Route } from '../../types'
import { genId, nameTag } from '../../utils'

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4">
      <div className="bg-white rounded shadow-xl w-full max-w-md">
        <div className="panel-header"><span>{title}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

function targetLabel(route: Route): string {
  if (route.GatewayId === 'local') return 'local'
  if (route.GatewayId?.startsWith('igw-')) return route.GatewayId
  if (route.GatewayId?.startsWith('vgw-')) return route.GatewayId
  if (route.NatGatewayId) return route.NatGatewayId
  if (route.VpnGatewayId) return route.VpnGatewayId
  return route.GatewayId ?? '—'
}

export function RouteTableList() {
  const { state, addRoute, deleteRoute } = useGameStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [tab, setTab] = useState<'routes' | 'subnet-associations'>('routes')
  const [showAddRoute, setShowAddRoute] = useState(false)
  const [newRoute, setNewRoute] = useState({ dest: '', targetType: 'igw', targetId: '' })

  const selectedRt = state.route_tables.find(r => r.RouteTableId === selectedId)
    ?? state.route_tables[0]

  const targets = {
    igw: state.internet_gateways,
    vgw: state.vpn_gateways,
  }

  function handleAddRoute() {
    if (!selectedRt || !newRoute.dest || !newRoute.targetId) return
    const route: Route = {
      DestinationCidrBlock: newRoute.dest,
      GatewayId: newRoute.targetType === 'igw' ? newRoute.targetId :
                 newRoute.targetType === 'vgw' ? newRoute.targetId : undefined,
      VpnGatewayId: newRoute.targetType === 'vgw' ? newRoute.targetId : undefined,
      State: 'active',
    }
    addRoute(selectedRt.RouteTableId, route)
    setShowAddRoute(false)
    setNewRoute({ dest: '', targetType: 'igw', targetId: '' })
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <h1 className="text-lg font-medium">Route Tables</h1>
        <p className="text-xs text-gray-500 mt-1">Route tables control where network traffic from your subnets or gateway is directed.</p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* RT list */}
        <div className="w-72 border-r border-gray-200 overflow-auto bg-white">
          {state.route_tables.map(rt => (
            <div key={rt.RouteTableId}
              onClick={() => setSelectedId(rt.RouteTableId)}
              className={`px-4 py-3 cursor-pointer border-b border-gray-100 transition-colors ${
                selectedRt?.RouteTableId === rt.RouteTableId ? 'bg-blue-50 border-l-2 border-l-aws-blue' : 'hover:bg-gray-50'
              }`}>
              <div className="font-medium text-xs">{nameTag(rt.Tags) || rt.RouteTableId}</div>
              <div className="resource-id text-xs mt-0.5">{rt.RouteTableId}</div>
              <div className="text-xs text-gray-500 mt-0.5">{rt.Routes.length} routes</div>
            </div>
          ))}
        </div>

        {/* Routes panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedRt ? (
            <>
              <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
                <div className="flex gap-0">
                  {(['routes', 'subnet-associations'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)}
                      className={`px-3 py-1 text-xs capitalize border-b-2 transition-colors mr-2 ${
                        tab === t ? 'border-aws-blue text-aws-blue font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}>
                      {t === 'routes' ? 'Routes' : 'Subnet Associations'}
                    </button>
                  ))}
                </div>
                {tab === 'routes' && (
                  <button onClick={() => setShowAddRoute(true)} className="aws-btn-primary flex items-center gap-1 text-xs">
                    <Plus size={12} /> Add Route
                  </button>
                )}
              </div>
              <div className="flex-1 overflow-auto">
                {tab === 'routes' && (
                  <table className="aws-table">
                    <thead><tr><th>Destination</th><th>Target</th><th>Status</th><th></th></tr></thead>
                    <tbody>
                      {selectedRt.Routes.map((route, i) => (
                        <tr key={i}>
                          <td className="font-mono text-xs">{route.DestinationCidrBlock}</td>
                          <td className="font-mono text-xs">{targetLabel(route)}</td>
                          <td><span className={`status-${route.State}`}>● {route.State}</span></td>
                          <td>
                            {route.GatewayId !== 'local' && (
                              <button onClick={() => deleteRoute(selectedRt.RouteTableId, route.DestinationCidrBlock)}
                                className="text-aws-red hover:text-red-700 p-1"><Trash2 size={12} /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {tab === 'subnet-associations' && (
                  <table className="aws-table">
                    <thead><tr><th>Subnet ID</th><th>IPv4 CIDR</th><th>Main</th></tr></thead>
                    <tbody>
                      {selectedRt.Associations.map((assoc, i) => {
                        const subnet = state.subnets.find(s => s.SubnetId === assoc.SubnetId)
                        return (
                          <tr key={i}>
                            <td><span className="resource-id">{assoc.SubnetId ?? '—'}</span></td>
                            <td className="font-mono text-xs">{subnet?.CidrBlock ?? '—'}</td>
                            <td>{assoc.Main ? 'Yes' : 'No'}</td>
                          </tr>
                        )
                      })}
                      {selectedRt.Associations.length === 0 && (
                        <tr><td colSpan={3} className="text-center py-6 text-gray-400 text-xs">No subnet associations</td></tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select a Route Table to view its routes
            </div>
          )}
        </div>
      </div>

      {showAddRoute && selectedRt && (
        <Modal title="Add Route" onClose={() => setShowAddRoute(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Destination <span className="text-red-500">*</span></label>
              <input className="aws-input font-mono" placeholder="e.g. 0.0.0.0/0 or 192.168.0.0/16"
                value={newRoute.dest} onChange={e => setNewRoute(r => ({ ...r, dest: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target type</label>
              <select className="aws-select" value={newRoute.targetType}
                onChange={e => setNewRoute(r => ({ ...r, targetType: e.target.value, targetId: '' }))}>
                <option value="igw">Internet Gateway</option>
                <option value="vgw">Virtual Private Gateway</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target <span className="text-red-500">*</span></label>
              <select className="aws-select" value={newRoute.targetId}
                onChange={e => setNewRoute(r => ({ ...r, targetId: e.target.value }))}>
                <option value="">Select target</option>
                {newRoute.targetType === 'igw' && state.internet_gateways.map(igw => (
                  <option key={igw.InternetGatewayId} value={igw.InternetGatewayId}>
                    {nameTag(igw.Tags) || igw.InternetGatewayId}
                  </option>
                ))}
                {newRoute.targetType === 'vgw' && state.vpn_gateways.map(vgw => (
                  <option key={vgw.VpnGatewayId} value={vgw.VpnGatewayId}>
                    {nameTag(vgw.Tags) || vgw.VpnGatewayId}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAddRoute(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleAddRoute} disabled={!newRoute.dest || !newRoute.targetId}
                className="aws-btn-primary disabled:opacity-50">Add Route</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
