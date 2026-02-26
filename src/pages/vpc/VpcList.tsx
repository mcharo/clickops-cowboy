import { useState } from 'react'
import { Plus, Trash2, RefreshCw } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { VPC } from '../../types'
import { nameTag, genId } from '../../utils'

export function VpcList() {
  const { state, createVpc, deleteVpc } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', cidr: '10.0.0.0/16' })

  const selectedVpc = state.vpcs.find(v => v.VpcId === selected)

  function handleCreate() {
    const vpc: VPC = {
      VpcId: genId('vpc'),
      CidrBlock: form.cidr,
      State: 'available',
      IsDefault: false,
      Tags: form.name ? [{ Key: 'Name', Value: form.name }] : [],
    }
    createVpc(vpc)
    setShowCreate(false)
    setForm({ name: '', cidr: '10.0.0.0/16' })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Your VPCs</h1>
          <div className="flex gap-2">
            <button className="aws-btn-secondary flex items-center gap-1.5 text-xs">
              <RefreshCw size={12} /> Refresh
            </button>
            <button onClick={() => setShowCreate(true)} className="aws-btn-primary flex items-center gap-1.5 text-xs">
              <Plus size={12} /> Create VPC
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          A VPC is an isolated portion of the AWS Cloud in which you can launch AWS resources.
        </p>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="aws-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>VPC ID</th>
              <th>State</th>
              <th>IPv4 CIDR</th>
              <th>Default</th>
              <th>Tenancy</th>
            </tr>
          </thead>
          <tbody>
            {state.vpcs.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No VPCs found</td></tr>
            )}
            {state.vpcs.map(vpc => (
              <tr
                key={vpc.VpcId}
                className={selected === vpc.VpcId ? 'selected' : ''}
                onClick={() => setSelected(vpc.VpcId === selected ? null : vpc.VpcId)}
              >
                <td>
                  <input type="radio" readOnly checked={selected === vpc.VpcId} className="cursor-pointer" />
                </td>
                <td className="font-medium">{nameTag(vpc.Tags)}</td>
                <td><span className="resource-id">{vpc.VpcId}</span></td>
                <td>
                  <span className={`status-${vpc.State}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />
                    {vpc.State}
                  </span>
                </td>
                <td className="font-mono text-xs">{vpc.CidrBlock}</td>
                <td>{vpc.IsDefault ? 'Yes' : 'No'}</td>
                <td>Default</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail panel */}
      {selectedVpc && (
        <div className="border-t border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-sm">
              {nameTag(selectedVpc.Tags) || selectedVpc.VpcId}
            </h3>
            <button
              onClick={() => { deleteVpc(selectedVpc.VpcId); setSelected(null) }}
              className="aws-btn-danger flex items-center gap-1 text-xs"
            >
              <Trash2 size={12} /> Delete VPC
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div><span className="text-gray-500">VPC ID:</span><br /><span className="resource-id">{selectedVpc.VpcId}</span></div>
            <div><span className="text-gray-500">State:</span><br /><span>{selectedVpc.State}</span></div>
            <div><span className="text-gray-500">IPv4 CIDR:</span><br /><span className="font-mono">{selectedVpc.CidrBlock}</span></div>
            <div><span className="text-gray-500">Default VPC:</span><br /><span>{selectedVpc.IsDefault ? 'Yes' : 'No'}</span></div>
          </div>
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <Modal title="Create VPC" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Name tag</label>
              <input
                className="aws-input"
                placeholder="e.g. MyVPC"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">IPv4 CIDR block <span className="text-red-500">*</span></label>
              <input
                className="aws-input font-mono"
                placeholder="10.0.0.0/16"
                value={form.cidr}
                onChange={e => setForm(f => ({ ...f, cidr: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleCreate} className="aws-btn-primary">Create VPC</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4">
      <div className="bg-white rounded shadow-xl w-full max-w-md">
        <div className="panel-header">
          <span>{title}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><span>✕</span></button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}
