import { useState } from 'react'
import { Plus, ChevronDown, ChevronRight } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { VpnConnection } from '../../types'
import { genId, nameTag } from '../../utils'

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4">
      <div className="bg-white rounded shadow-xl w-full max-w-lg">
        <div className="panel-header"><span>{title}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

export function VpnConnectionList() {
  const { state, createVpnConnection, addRoute } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [detailTab, setDetailTab] = useState<'details' | 'routes' | 'tunnels'>('details')
  const [form, setForm] = useState({
    name: '',
    cgwId: '',
    vgwId: '',
    routing: 'static',
    staticRoute: '',
  })
  const [showAddRoute, setShowAddRoute] = useState(false)
  const [newRoute, setNewRoute] = useState('')

  const selectedVpn = state.vpn_connections.find(v => v.VpnConnectionId === selected)

  function handleCreate() {
    if (!form.cgwId || !form.vgwId) return
    const vpn: VpnConnection = {
      VpnConnectionId: genId('vpn'),
      CustomerGatewayId: form.cgwId,
      VpnGatewayId: form.vgwId,
      Type: 'ipsec.1',
      State: 'available',
      Routes: form.staticRoute ? [{ DestinationCidrBlock: form.staticRoute, State: 'available' }] : [],
      VgwTelemetry: [
        { OutsideIpAddress: '52.0.0.1', Status: 'DOWN', AcceptedRouteCount: 0 },
        { OutsideIpAddress: '52.0.0.2', Status: 'DOWN', AcceptedRouteCount: 0 },
      ],
      Tags: form.name ? [{ Key: 'Name', Value: form.name }] : [],
      Options: { StaticRoutesOnly: form.routing === 'static' },
    }
    createVpnConnection(vpn)
    setShowCreate(false)
    setForm({ name: '', cgwId: '', vgwId: '', routing: 'static', staticRoute: '' })
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Site-to-Site VPN Connections</h1>
          <button onClick={() => setShowCreate(true)} className="aws-btn-primary flex items-center gap-1.5 text-xs">
            <Plus size={12} /> Create VPN Connection
          </button>
        </div>
        <p className="text-xs text-gray-500">
          A VPN connection links your VPC to your on-premises network.
        </p>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="aws-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>VPN ID</th>
              <th>State</th>
              <th>Virtual Private Gateway</th>
              <th>Customer Gateway</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {state.vpn_connections.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No VPN connections</td></tr>
            )}
            {state.vpn_connections.map(vpn => (
              <tr key={vpn.VpnConnectionId}
                className={selected === vpn.VpnConnectionId ? 'selected' : ''}
                onClick={() => setSelected(s => s === vpn.VpnConnectionId ? null : vpn.VpnConnectionId)}>
                <td><input type="radio" readOnly checked={selected === vpn.VpnConnectionId} /></td>
                <td className="font-medium">{nameTag(vpn.Tags)}</td>
                <td><span className="resource-id">{vpn.VpnConnectionId}</span></td>
                <td><span className={`status-${vpn.State}`}>● {vpn.State}</span></td>
                <td><span className="resource-id">{vpn.VpnGatewayId}</span></td>
                <td><span className="resource-id">{vpn.CustomerGatewayId}</span></td>
                <td>{vpn.Type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail panel */}
      {selectedVpn && (
        <div className="border-t border-gray-200 bg-white" style={{ height: '280px', overflow: 'auto' }}>
          <div className="flex border-b border-gray-200">
            {(['details', 'routes', 'tunnels'] as const).map(tab => (
              <button key={tab} onClick={() => setDetailTab(tab)}
                className={`px-4 py-2 text-xs capitalize font-medium border-b-2 transition-colors ${
                  detailTab === tab ? 'border-aws-blue text-aws-blue' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                {tab === 'tunnels' ? 'Tunnel Details' : tab === 'routes' ? 'Static Routes' : 'Details'}
              </button>
            ))}
          </div>

          <div className="p-4">
            {detailTab === 'details' && (
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div><span className="text-gray-500">VPN ID:</span><br /><span className="resource-id">{selectedVpn.VpnConnectionId}</span></div>
                <div><span className="text-gray-500">State:</span><br />{selectedVpn.State}</div>
                <div><span className="text-gray-500">Routing:</span><br />{selectedVpn.Options.StaticRoutesOnly ? 'Static' : 'Dynamic (BGP)'}</div>
                <div><span className="text-gray-500">VGW:</span><br /><span className="resource-id">{selectedVpn.VpnGatewayId}</span></div>
                <div><span className="text-gray-500">CGW:</span><br /><span className="resource-id">{selectedVpn.CustomerGatewayId}</span></div>
              </div>
            )}

            {detailTab === 'routes' && (
              <div>
                <div className="flex justify-between mb-3">
                  <span className="text-xs text-gray-600">Static routes for your on-premises network</span>
                  <button onClick={() => setShowAddRoute(true)} className="aws-btn-secondary text-xs py-1">
                    Add Route
                  </button>
                </div>
                <table className="aws-table">
                  <thead><tr><th>Destination CIDR</th><th>Status</th></tr></thead>
                  <tbody>
                    {selectedVpn.Routes.length === 0 && (
                      <tr><td colSpan={2} className="text-center py-4 text-gray-400 text-xs">No static routes</td></tr>
                    )}
                    {selectedVpn.Routes.map((r, i) => (
                      <tr key={i}>
                        <td className="font-mono text-xs">{r.DestinationCidrBlock}</td>
                        <td><span className="status-available">● {r.State}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {detailTab === 'tunnels' && (
              <div>
                <p className="text-xs text-gray-500 mb-3">
                  Each VPN connection has two tunnels for redundancy.
                </p>
                <table className="aws-table">
                  <thead>
                    <tr>
                      <th>Outside IP Address</th>
                      <th>Status</th>
                      <th>Accepted Routes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedVpn.VgwTelemetry.map((t, i) => (
                      <tr key={i}>
                        <td className="font-mono text-xs">{t.OutsideIpAddress}</td>
                        <td>
                          <span className={t.Status === 'UP' ? 'status-available' : 'status-down'}>
                            ● {t.Status}
                          </span>
                        </td>
                        <td>{t.AcceptedRouteCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <Modal title="Create VPN Connection" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Name tag</label>
              <input className="aws-input" placeholder="e.g. AcmeCorp-VPN" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target gateway type</label>
              <select className="aws-select">
                <option>Virtual Private Gateway</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Virtual Private Gateway <span className="text-red-500">*</span></label>
              <select className="aws-select" value={form.vgwId} onChange={e => setForm(f => ({ ...f, vgwId: e.target.value }))}>
                <option value="">Select a VGW</option>
                {state.vpn_gateways.map(vgw => (
                  <option key={vgw.VpnGatewayId} value={vgw.VpnGatewayId}>
                    {nameTag(vgw.Tags) || vgw.VpnGatewayId}
                  </option>
                ))}
              </select>
              {state.vpn_gateways.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">⚠ Create a Virtual Private Gateway first</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Customer Gateway <span className="text-red-500">*</span></label>
              <select className="aws-select" value={form.cgwId} onChange={e => setForm(f => ({ ...f, cgwId: e.target.value }))}>
                <option value="">Select a CGW</option>
                {state.customer_gateways.map(cgw => (
                  <option key={cgw.CustomerGatewayId} value={cgw.CustomerGatewayId}>
                    {nameTag(cgw.Tags) || cgw.CustomerGatewayId} — {cgw.IpAddress}
                  </option>
                ))}
              </select>
              {state.customer_gateways.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">⚠ Create a Customer Gateway first</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Routing options</label>
              <select className="aws-select" value={form.routing} onChange={e => setForm(f => ({ ...f, routing: e.target.value }))}>
                <option value="static">Static</option>
                <option value="dynamic">Dynamic (BGP)</option>
              </select>
            </div>
            {form.routing === 'static' && (
              <div>
                <label className="block text-xs font-medium mb-1">Static IP Prefix (on-premises CIDR)</label>
                <input className="aws-input font-mono" placeholder="e.g. 192.168.0.0/16" value={form.staticRoute}
                  onChange={e => setForm(f => ({ ...f, staticRoute: e.target.value }))} />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleCreate} disabled={!form.cgwId || !form.vgwId} className="aws-btn-primary disabled:opacity-50">
                Create VPN Connection
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add route modal */}
      {showAddRoute && selectedVpn && (
        <Modal title="Add Static Route" onClose={() => setShowAddRoute(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">IP Prefix (CIDR) <span className="text-red-500">*</span></label>
              <input className="aws-input font-mono" placeholder="e.g. 192.168.0.0/16" value={newRoute}
                onChange={e => setNewRoute(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAddRoute(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={() => {
                if (newRoute) {
                  // mutate directly via store is tricky for nested vpn routes; use a simple approach
                  useGameStore.setState(s => ({
                    state: {
                      ...s.state,
                      vpn_connections: s.state.vpn_connections.map(v =>
                        v.VpnConnectionId === selectedVpn.VpnConnectionId
                          ? { ...v, Routes: [...v.Routes, { DestinationCidrBlock: newRoute, State: 'available' }] }
                          : v
                      ),
                    },
                  }))
                  setShowAddRoute(false)
                  setNewRoute('')
                }
              }} className="aws-btn-primary">Add Route</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
