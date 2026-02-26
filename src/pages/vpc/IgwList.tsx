import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { InternetGateway } from '../../types'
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

export function IgwList() {
  const { state, createInternetGateway, attachInternetGateway, detachInternetGateway } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showAttach, setShowAttach] = useState(false)
  const [name, setName] = useState('')
  const [attachVpcId, setAttachVpcId] = useState('')

  const selectedIgw = state.internet_gateways.find(i => i.InternetGatewayId === selected)

  function handleCreate() {
    const igw: InternetGateway = {
      InternetGatewayId: genId('igw'),
      Attachments: [],
      Tags: name ? [{ Key: 'Name', Value: name }] : [],
    }
    createInternetGateway(igw)
    setShowCreate(false)
    setName('')
  }

  function handleAttach() {
    if (selected && attachVpcId) {
      attachInternetGateway(selected, attachVpcId)
      setShowAttach(false)
      setAttachVpcId('')
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Internet Gateways</h1>
          <div className="flex gap-2">
            {selectedIgw && !selectedIgw.Attachments.length && (
              <button onClick={() => setShowAttach(true)} className="aws-btn-secondary text-xs">Attach to VPC</button>
            )}
            {selectedIgw && selectedIgw.Attachments.length > 0 && (
              <button onClick={() => detachInternetGateway(selectedIgw.InternetGatewayId)} className="aws-btn-secondary text-xs">
                Detach from VPC
              </button>
            )}
            <button onClick={() => setShowCreate(true)} className="aws-btn-primary flex items-center gap-1.5 text-xs">
              <Plus size={12} /> Create Internet Gateway
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500">An internet gateway enables communication between your VPC and the internet.</p>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="aws-table">
          <thead>
            <tr><th></th><th>Name</th><th>Internet Gateway ID</th><th>State</th><th>VPC ID</th></tr>
          </thead>
          <tbody>
            {state.internet_gateways.length === 0 && (
              <tr><td colSpan={5} className="text-center py-8 text-gray-400">No internet gateways</td></tr>
            )}
            {state.internet_gateways.map(igw => {
              const attachment = igw.Attachments[0]
              return (
                <tr key={igw.InternetGatewayId}
                  className={selected === igw.InternetGatewayId ? 'selected' : ''}
                  onClick={() => setSelected(s => s === igw.InternetGatewayId ? null : igw.InternetGatewayId)}>
                  <td><input type="radio" readOnly checked={selected === igw.InternetGatewayId} /></td>
                  <td className="font-medium">{nameTag(igw.Tags)}</td>
                  <td><span className="resource-id">{igw.InternetGatewayId}</span></td>
                  <td>
                    <span className={attachment ? 'status-available' : 'status-stopped'}>
                      ● {attachment ? 'attached' : 'detached'}
                    </span>
                  </td>
                  <td><span className="resource-id">{attachment?.VpcId ?? '—'}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {showCreate && (
        <Modal title="Create Internet Gateway" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Name tag</label>
              <input className="aws-input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. MyIGW" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowCreate(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleCreate} className="aws-btn-primary">Create Internet Gateway</button>
            </div>
          </div>
        </Modal>
      )}
      {showAttach && (
        <Modal title="Attach to VPC" onClose={() => setShowAttach(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">VPC</label>
              <select className="aws-select" value={attachVpcId} onChange={e => setAttachVpcId(e.target.value)}>
                <option value="">Select VPC</option>
                {state.vpcs.map(v => <option key={v.VpcId} value={v.VpcId}>{nameTag(v.Tags) || v.VpcId}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAttach(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleAttach} disabled={!attachVpcId} className="aws-btn-primary disabled:opacity-50">Attach</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
