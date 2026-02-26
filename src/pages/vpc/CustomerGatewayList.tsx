import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { CustomerGateway } from '../../types'
import { genId, nameTag, ipValid } from '../../utils'

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4">
      <div className="bg-white rounded shadow-xl w-full max-w-md">
        <div className="panel-header">
          <span>{title}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

export function CustomerGatewayList() {
  const { state, createCustomerGateway } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', ip: '', bgpAsn: '65000', type: 'ipsec.1' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate() {
    const e: Record<string, string> = {}
    if (!form.ip) e.ip = 'IP address is required'
    else if (!ipValid(form.ip)) e.ip = 'Enter a valid IPv4 address'
    const asn = parseInt(form.bgpAsn)
    if (isNaN(asn) || asn < 1 || asn > 65535) e.bgpAsn = 'BGP ASN must be between 1 and 65535'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleCreate() {
    if (!validate()) return
    const cgw: CustomerGateway = {
      CustomerGatewayId: genId('cgw'),
      BgpAsn: form.bgpAsn,
      IpAddress: form.ip,
      Type: form.type,
      State: 'available',
      Tags: form.name ? [{ Key: 'Name', Value: form.name }] : [],
    }
    createCustomerGateway(cgw)
    setShowCreate(false)
    setForm({ name: '', ip: '', bgpAsn: '65000', type: 'ipsec.1' })
    setErrors({})
  }

  const selectedCgw = state.customer_gateways.find(c => c.CustomerGatewayId === selected)

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Customer Gateways</h1>
          <button onClick={() => setShowCreate(true)} className="aws-btn-primary flex items-center gap-1.5 text-xs">
            <Plus size={12} /> Create Customer Gateway
          </button>
        </div>
        <p className="text-xs text-gray-500">
          A customer gateway is a resource in AWS that represents the customer gateway device in your on-premises network.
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
              <th>IP Address</th>
              <th>BGP ASN</th>
            </tr>
          </thead>
          <tbody>
            {state.customer_gateways.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No customer gateways</td></tr>
            )}
            {state.customer_gateways.map(cgw => (
              <tr
                key={cgw.CustomerGatewayId}
                className={selected === cgw.CustomerGatewayId ? 'selected' : ''}
                onClick={() => setSelected(s => s === cgw.CustomerGatewayId ? null : cgw.CustomerGatewayId)}
              >
                <td><input type="radio" readOnly checked={selected === cgw.CustomerGatewayId} /></td>
                <td className="font-medium">{nameTag(cgw.Tags)}</td>
                <td><span className="resource-id">{cgw.CustomerGatewayId}</span></td>
                <td><span className="status-available">● {cgw.State}</span></td>
                <td>{cgw.Type}</td>
                <td className="font-mono text-xs">{cgw.IpAddress}</td>
                <td className="font-mono text-xs">{cgw.BgpAsn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedCgw && (
        <div className="border-t border-gray-200 bg-white p-4">
          <h3 className="font-medium text-sm mb-3">{nameTag(selectedCgw.Tags) || selectedCgw.CustomerGatewayId}</h3>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div><span className="text-gray-500">Gateway ID:</span><br /><span className="resource-id">{selectedCgw.CustomerGatewayId}</span></div>
            <div><span className="text-gray-500">IP Address:</span><br /><span className="font-mono">{selectedCgw.IpAddress}</span></div>
            <div><span className="text-gray-500">BGP ASN:</span><br /><span className="font-mono">{selectedCgw.BgpAsn}</span></div>
          </div>
        </div>
      )}

      {showCreate && (
        <Modal title="Create Customer Gateway" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
              <strong>Tip:</strong> Make sure you get the correct public IP and BGP ASN from the customer's network engineer.
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Name tag</label>
              <input className="aws-input" placeholder="e.g. AcmeCorp-CGW" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Routing <span className="text-red-500">*</span></label>
              <select className="aws-select" value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                <option value="ipsec.1">IPSec (Static)</option>
                <option value="ipsec.1-bgp">IPSec (Dynamic / BGP)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">IP Address <span className="text-red-500">*</span></label>
              <input className="aws-input font-mono" placeholder="e.g. 203.0.113.47" value={form.ip}
                onChange={e => setForm(f => ({ ...f, ip: e.target.value }))} />
              {errors.ip && <p className="text-xs text-red-500 mt-1">{errors.ip}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">BGP ASN</label>
              <input className="aws-input font-mono" placeholder="e.g. 65000" value={form.bgpAsn}
                onChange={e => setForm(f => ({ ...f, bgpAsn: e.target.value }))} />
              {errors.bgpAsn && <p className="text-xs text-red-500 mt-1">{errors.bgpAsn}</p>}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleCreate} className="aws-btn-primary">Create Customer Gateway</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
