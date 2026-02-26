import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { Subnet } from '../../types'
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

export function SubnetList() {
  const { state, createSubnet } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', vpcId: '', cidr: '10.0.1.0/24', az: 'us-east-1a' })

  function handleCreate() {
    const subnet: Subnet = {
      SubnetId: genId('subnet'),
      VpcId: form.vpcId,
      CidrBlock: form.cidr,
      AvailabilityZone: form.az,
      MapPublicIpOnLaunch: false,
      State: 'available',
      Tags: form.name ? [{ Key: 'Name', Value: form.name }] : [],
    }
    createSubnet(subnet)
    setShowCreate(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-medium">Subnets</h1>
          <button onClick={() => setShowCreate(true)} className="aws-btn-primary flex items-center gap-1.5 text-xs">
            <Plus size={12} /> Create Subnet
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="aws-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>Subnet ID</th>
              <th>State</th>
              <th>VPC</th>
              <th>IPv4 CIDR</th>
              <th>AZ</th>
              <th>Auto-assign IP</th>
            </tr>
          </thead>
          <tbody>
            {state.subnets.length === 0 && (
              <tr><td colSpan={8} className="text-center py-8 text-gray-400">No subnets</td></tr>
            )}
            {state.subnets.map(subnet => (
              <tr key={subnet.SubnetId}
                className={selected === subnet.SubnetId ? 'selected' : ''}
                onClick={() => setSelected(s => s === subnet.SubnetId ? null : subnet.SubnetId)}>
                <td><input type="radio" readOnly checked={selected === subnet.SubnetId} /></td>
                <td className="font-medium">{nameTag(subnet.Tags)}</td>
                <td><span className="resource-id">{subnet.SubnetId}</span></td>
                <td><span className="status-available">● {subnet.State}</span></td>
                <td><span className="resource-id">{subnet.VpcId}</span></td>
                <td className="font-mono text-xs">{subnet.CidrBlock}</td>
                <td className="text-xs">{subnet.AvailabilityZone}</td>
                <td>{subnet.MapPublicIpOnLaunch ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showCreate && (
        <Modal title="Create Subnet" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">VPC <span className="text-red-500">*</span></label>
              <select className="aws-select" value={form.vpcId} onChange={e => setForm(f => ({ ...f, vpcId: e.target.value }))}>
                <option value="">Select VPC</option>
                {state.vpcs.map(v => <option key={v.VpcId} value={v.VpcId}>{nameTag(v.Tags) || v.VpcId}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Name tag</label>
              <input className="aws-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Availability Zone</label>
              <select className="aws-select" value={form.az} onChange={e => setForm(f => ({ ...f, az: e.target.value }))}>
                {['us-east-1a','us-east-1b','us-east-1c'].map(az => <option key={az}>{az}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">IPv4 CIDR block <span className="text-red-500">*</span></label>
              <input className="aws-input font-mono" value={form.cidr} onChange={e => setForm(f => ({ ...f, cidr: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleCreate} disabled={!form.vpcId} className="aws-btn-primary disabled:opacity-50">Create Subnet</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
