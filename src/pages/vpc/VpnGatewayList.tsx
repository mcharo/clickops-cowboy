import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { VpnGateway } from '../../types'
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

export function VpnGatewayList() {
  const { state, createVpnGateway, attachVpnGateway } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showAttach, setShowAttach] = useState(false)
  const [form, setForm] = useState({ name: '', asn: '64512' })
  const [attachVpcId, setAttachVpcId] = useState('')

  const selectedVgw = state.vpn_gateways.find(v => v.VpnGatewayId === selected)

  function handleCreate() {
    const vgw: VpnGateway = {
      VpnGatewayId: genId('vgw'),
      Type: 'ipsec.1',
      State: 'available',
      VpcAttachments: [],
      Tags: form.name ? [{ Key: 'Name', Value: form.name }] : [],
    }
    createVpnGateway(vgw)
    setShowCreate(false)
    setForm({ name: '', asn: '64512' })
  }

  function handleAttach() {
    if (selected && attachVpcId) {
      attachVpnGateway(selected, attachVpcId)
      setShowAttach(false)
      setAttachVpcId('')
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Virtual Private Gateways</h1>
          <div className="flex gap-2">
            {selected && (
              <button onClick={() => setShowAttach(true)} className="aws-btn-secondary text-xs">
                Attach to VPC
              </button>
            )}
            <button onClick={() => setShowCreate(true)} className="aws-btn-primary flex items-center gap-1.5 text-xs">
              <Plus size={12} /> Create Virtual Private Gateway
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          A virtual private gateway is the AWS side of a Site-to-Site VPN connection.
        </p>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="aws-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>Gateway ID</th>
              <th>State</th>
              <th>Type</th>
              <th>ASN</th>
              <th>VPC</th>
            </tr>
          </thead>
          <tbody>
            {state.vpn_gateways.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No virtual private gateways</td></tr>
            )}
            {state.vpn_gateways.map(vgw => {
              const attached = vgw.VpcAttachments[0]
              return (
                <tr key={vgw.VpnGatewayId}
                  className={selected === vgw.VpnGatewayId ? 'selected' : ''}
                  onClick={() => setSelected(s => s === vgw.VpnGatewayId ? null : vgw.VpnGatewayId)}>
                  <td><input type="radio" readOnly checked={selected === vgw.VpnGatewayId} /></td>
                  <td className="font-medium">{nameTag(vgw.Tags)}</td>
                  <td><span className="resource-id">{vgw.VpnGatewayId}</span></td>
                  <td><span className="status-available">● {vgw.State}</span></td>
                  <td>{vgw.Type}</td>
                  <td className="font-mono text-xs">Amazon default ASN</td>
                  <td className="font-mono text-xs">{attached ? attached.VpcId : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {selectedVgw && (
        <div className="border-t border-gray-200 bg-white p-4 text-xs">
          <h3 className="font-medium mb-3">{nameTag(selectedVgw.Tags) || selectedVgw.VpnGatewayId}</h3>
          <div className="grid grid-cols-3 gap-4">
            <div><span className="text-gray-500">Gateway ID:</span><br /><span className="resource-id">{selectedVgw.VpnGatewayId}</span></div>
            <div><span className="text-gray-500">State:</span><br />{selectedVgw.State}</div>
            <div><span className="text-gray-500">Attached VPC:</span><br />{selectedVgw.VpcAttachments[0]?.VpcId ?? '—'}</div>
          </div>
        </div>
      )}

      {showCreate && (
        <Modal title="Create Virtual Private Gateway" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Name tag</label>
              <input className="aws-input" placeholder="e.g. AcmeCorp-VGW" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">ASN</label>
              <select className="aws-select" value={form.asn} onChange={e => setForm(f => ({ ...f, asn: e.target.value }))}>
                <option value="64512">Amazon default ASN (64512)</option>
                <option value="custom">Custom ASN</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleCreate} className="aws-btn-primary">Create Virtual Private Gateway</button>
            </div>
          </div>
        </Modal>
      )}

      {showAttach && (
        <Modal title="Attach to VPC" onClose={() => setShowAttach(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">VPC <span className="text-red-500">*</span></label>
              <select className="aws-select" value={attachVpcId} onChange={e => setAttachVpcId(e.target.value)}>
                <option value="">Select a VPC</option>
                {state.vpcs.map(vpc => (
                  <option key={vpc.VpcId} value={vpc.VpcId}>
                    {nameTag(vpc.Tags) || vpc.VpcId} ({vpc.CidrBlock})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAttach(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleAttach} className="aws-btn-primary" disabled={!attachVpcId}>Attach</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
