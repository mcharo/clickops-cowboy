import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { IpPermission } from '../../types'
import { nameTag, protocolLabel } from '../../utils'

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

const COMMON_PORTS = [
  { label: 'HTTP', port: '80', proto: 'tcp' },
  { label: 'HTTPS', port: '443', proto: 'tcp' },
  { label: 'SSH', port: '22', proto: 'tcp' },
  { label: 'RDP', port: '3389', proto: 'tcp' },
  { label: 'MySQL/Aurora', port: '3306', proto: 'tcp' },
  { label: 'All traffic', port: '', proto: '-1' },
]

export function SecurityGroupList() {
  const { state, addSgInboundRule, addSgOutboundRule, deleteSgInboundRule, deleteSgOutboundRule } = useGameStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [direction, setDirection] = useState<'inbound' | 'outbound'>('inbound')
  const [showAddRule, setShowAddRule] = useState(false)
  const [newRule, setNewRule] = useState({ type: 'HTTPS', proto: 'tcp', fromPort: '443', toPort: '443', cidr: '0.0.0.0/0', desc: '' })

  const selectedSg = state.security_groups.find(s => s.GroupId === selectedId)
    ?? state.security_groups[0]

  const rules = selectedSg
    ? (direction === 'inbound' ? selectedSg.IpPermissions : selectedSg.IpPermissionsEgress)
    : []

  function applyTemplate(template: typeof COMMON_PORTS[0]) {
    setNewRule(r => ({
      ...r,
      type: template.label,
      proto: template.proto,
      fromPort: template.port,
      toPort: template.port,
    }))
  }

  function handleAddRule() {
    if (!selectedSg) return
    const rule: IpPermission = {
      IpProtocol: newRule.proto,
      ...(newRule.proto !== '-1' ? { FromPort: parseInt(newRule.fromPort), ToPort: parseInt(newRule.toPort || newRule.fromPort) } : {}),
      IpRanges: [{ CidrIp: newRule.cidr, Description: newRule.desc }],
      UserIdGroupPairs: [],
    }
    if (direction === 'inbound') addSgInboundRule(selectedSg.GroupId, rule)
    else addSgOutboundRule(selectedSg.GroupId, rule)
    setShowAddRule(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Security Groups</h1>
        </div>
        <p className="text-xs text-gray-500">
          Security groups act as a stateful virtual firewall for your instances. Unlike NACLs, return traffic is automatically allowed.
        </p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* SG list */}
        <div className="w-72 border-r border-gray-200 overflow-auto bg-white">
          {state.security_groups.map(sg => (
            <div
              key={sg.GroupId}
              onClick={() => setSelectedId(sg.GroupId)}
              className={`px-4 py-3 cursor-pointer border-b border-gray-100 transition-colors ${
                selectedSg?.GroupId === sg.GroupId ? 'bg-blue-50 border-l-2 border-l-aws-blue' : 'hover:bg-gray-50'
              }`}
            >
              <div className="font-medium text-xs">{sg.GroupName}</div>
              <div className="resource-id text-xs mt-0.5">{sg.GroupId}</div>
              <div className="text-xs text-gray-500 mt-0.5">{nameTag(sg.Tags)}</div>
            </div>
          ))}
        </div>

        {/* Rules panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedSg ? (
            <>
              <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex rounded border border-gray-300 overflow-hidden">
                    <button onClick={() => setDirection('inbound')}
                      className={`px-3 py-1 text-xs ${direction === 'inbound' ? 'bg-aws-blue text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                      Inbound rules
                    </button>
                    <button onClick={() => setDirection('outbound')}
                      className={`px-3 py-1 text-xs border-l border-gray-300 ${direction === 'outbound' ? 'bg-aws-blue text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                      Outbound rules
                    </button>
                  </div>
                  <span className="text-xs font-medium">{selectedSg.GroupName}</span>
                </div>
                <button onClick={() => setShowAddRule(true)} className="aws-btn-primary flex items-center gap-1 text-xs">
                  <Plus size={12} /> Add Rule
                </button>
              </div>

              <div className="flex-1 overflow-auto">
                <table className="aws-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Protocol</th>
                      <th>Port range</th>
                      <th>Source</th>
                      <th>Description</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rules.map((rule, i) => (
                      <tr key={i}>
                        <td className="text-xs">
                          {rule.IpProtocol === '-1' ? 'All traffic' :
                           rule.FromPort === 80 ? 'HTTP' :
                           rule.FromPort === 443 ? 'HTTPS' :
                           rule.FromPort === 22 ? 'SSH' : 'Custom'}
                        </td>
                        <td className="text-xs">{protocolLabel(rule.IpProtocol)}</td>
                        <td className="font-mono text-xs">
                          {rule.IpProtocol === '-1' ? 'All' :
                           rule.FromPort === rule.ToPort ? rule.FromPort :
                           `${rule.FromPort}-${rule.ToPort}`}
                        </td>
                        <td className="font-mono text-xs">
                          {rule.IpRanges.map(r => r.CidrIp).join(', ')}
                        </td>
                        <td className="text-xs text-gray-500">
                          {rule.IpRanges[0]?.Description ?? '—'}
                        </td>
                        <td>
                          <button
                            onClick={() => direction === 'inbound'
                              ? deleteSgInboundRule(selectedSg.GroupId, i)
                              : deleteSgOutboundRule(selectedSg.GroupId, i)}
                            className="text-aws-red hover:text-red-700 p-1"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {rules.length === 0 && (
                      <tr><td colSpan={6} className="text-center py-6 text-gray-400 text-xs">No rules</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select a Security Group to view its rules
            </div>
          )}
        </div>
      </div>

      {showAddRule && selectedSg && (
        <Modal title={`Add ${direction === 'inbound' ? 'Inbound' : 'Outbound'} Rule`} onClose={() => setShowAddRule(false)}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {COMMON_PORTS.map(t => (
                <button key={t.label} onClick={() => applyTemplate(t)}
                  className={`text-xs px-2 py-1 rounded border transition-colors ${
                    newRule.type === t.label ? 'bg-aws-blue text-white border-aws-blue' : 'border-gray-300 hover:bg-gray-50'
                  }`}>
                  {t.label}
                </button>
              ))}
            </div>
            {newRule.proto !== '-1' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Port range (from)</label>
                  <input className="aws-input font-mono" value={newRule.fromPort}
                    onChange={e => setNewRule(r => ({ ...r, fromPort: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Port range (to)</label>
                  <input className="aws-input font-mono" value={newRule.toPort}
                    onChange={e => setNewRule(r => ({ ...r, toPort: e.target.value }))} />
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">Source CIDR</label>
              <input className="aws-input font-mono" placeholder="0.0.0.0/0" value={newRule.cidr}
                onChange={e => setNewRule(r => ({ ...r, cidr: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Description</label>
              <input className="aws-input" placeholder="Optional description" value={newRule.desc}
                onChange={e => setNewRule(r => ({ ...r, desc: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAddRule(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleAddRule} className="aws-btn-primary">Add Rule</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
