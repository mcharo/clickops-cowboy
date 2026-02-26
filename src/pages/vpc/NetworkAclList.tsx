import { useState } from 'react'
import { Plus, Trash2, AlertTriangle } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { NetworkAclEntry } from '../../types'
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

export function NetworkAclList() {
  const { state, addNaclRule, deleteNaclRule } = useGameStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [direction, setDirection] = useState<'inbound' | 'outbound'>('inbound')
  const [showAddRule, setShowAddRule] = useState(false)
  const [newRule, setNewRule] = useState({
    ruleNumber: '200',
    protocol: '-1',
    action: 'allow',
    cidr: '0.0.0.0/0',
    fromPort: '',
    toPort: '',
  })

  const selectedNacl = state.network_acls.find(n => n.NetworkAclId === selectedId)
    ?? state.network_acls[0]

  const entries = selectedNacl
    ? selectedNacl.Entries
        .filter(e => (direction === 'inbound' ? !e.Egress : e.Egress))
        .sort((a, b) => a.RuleNumber - b.RuleNumber)
    : []

  // Detect problematic rules (deny rules that might block traffic)
  function isDangerousDeny(entry: NetworkAclEntry): boolean {
    return entry.RuleAction === 'deny' && entry.RuleNumber < 32767
  }

  function handleAddRule() {
    if (!selectedNacl) return
    const entry: NetworkAclEntry = {
      RuleNumber: parseInt(newRule.ruleNumber),
      Protocol: newRule.protocol,
      RuleAction: newRule.action as 'allow' | 'deny',
      Egress: direction === 'outbound',
      CidrBlock: newRule.cidr,
      ...(newRule.protocol !== '-1' && newRule.fromPort
        ? { PortRange: { From: parseInt(newRule.fromPort), To: parseInt(newRule.toPort || newRule.fromPort) } }
        : {}),
    }
    addNaclRule(selectedNacl.NetworkAclId, entry)
    setShowAddRule(false)
    setNewRule({ ruleNumber: '200', protocol: '-1', action: 'allow', cidr: '0.0.0.0/0', fromPort: '', toPort: '' })
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Network ACLs</h1>
        </div>
        <p className="text-xs text-gray-500">
          Network ACLs act as a stateless firewall for your subnets. Rules are evaluated in order — lowest rule number first.
        </p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* NACL list */}
        <div className="w-72 border-r border-gray-200 overflow-auto bg-white">
          {state.network_acls.map(nacl => (
            <div
              key={nacl.NetworkAclId}
              onClick={() => setSelectedId(nacl.NetworkAclId)}
              className={`px-4 py-3 cursor-pointer border-b border-gray-100 transition-colors ${
                selectedNacl?.NetworkAclId === nacl.NetworkAclId ? 'bg-blue-50 border-l-2 border-l-aws-blue' : 'hover:bg-gray-50'
              }`}
            >
              <div className="font-medium text-xs">{nameTag(nacl.Tags) || nacl.NetworkAclId}</div>
              <div className="resource-id text-xs mt-0.5">{nacl.NetworkAclId}</div>
              <div className="text-xs text-gray-500 mt-0.5">
                {nacl.Associations.length} subnet{nacl.Associations.length !== 1 ? 's' : ''}
                {nacl.IsDefault && ' · Default'}
              </div>
              {/* Warning if any deny rules */}
              {nacl.Entries.some(isDangerousDeny) && (
                <div className="flex items-center gap-1 mt-1 text-xs text-amber-600">
                  <AlertTriangle size={10} />
                  <span>Has explicit DENY rules</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Rules panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedNacl ? (
            <>
              <div className="px-4 py-3 bg-white border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex rounded border border-gray-300 overflow-hidden">
                      <button
                        onClick={() => setDirection('inbound')}
                        className={`px-3 py-1 text-xs ${direction === 'inbound' ? 'bg-aws-blue text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                      >
                        Inbound rules
                      </button>
                      <button
                        onClick={() => setDirection('outbound')}
                        className={`px-3 py-1 text-xs border-l border-gray-300 ${direction === 'outbound' ? 'bg-aws-blue text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                      >
                        Outbound rules
                      </button>
                    </div>
                    <span className="text-xs text-gray-500 font-mono">{selectedNacl.NetworkAclId}</span>
                  </div>
                  <button onClick={() => setShowAddRule(true)} className="aws-btn-primary flex items-center gap-1 text-xs">
                    <Plus size={12} /> Add Rule
                  </button>
                </div>

                {/* Stateless reminder */}
                <div className="mt-2 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded p-2">
                  <AlertTriangle size={12} className="text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700">
                    <strong>NACLs are stateless.</strong> Rules are processed in numerical order (lowest first).
                    A DENY rule with a lower number than your ALLOW will block that traffic.
                    Return traffic requires explicit outbound rules.
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-auto">
                <table className="aws-table">
                  <thead>
                    <tr>
                      <th>Rule #</th>
                      <th>Type</th>
                      <th>Protocol</th>
                      <th>Port range</th>
                      <th>Source/Dest</th>
                      <th>Allow/Deny</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry, i) => (
                      <tr key={i} className={isDangerousDeny(entry) ? 'bg-red-50' : ''}>
                        <td className="font-mono text-xs">
                          {entry.RuleNumber === 32767 ? '* (default)' : entry.RuleNumber}
                        </td>
                        <td className="text-xs">
                          {entry.Protocol === '-1' ? 'All traffic' :
                           entry.PortRange?.From === 80 ? 'HTTP' :
                           entry.PortRange?.From === 443 ? 'HTTPS' :
                           entry.PortRange?.From === 22 ? 'SSH' :
                           'Custom TCP'}
                        </td>
                        <td className="text-xs">{protocolLabel(entry.Protocol)}</td>
                        <td className="font-mono text-xs">
                          {entry.Protocol === '-1' ? 'All' :
                           entry.PortRange ? `${entry.PortRange.From}${entry.PortRange.From !== entry.PortRange.To ? `-${entry.PortRange.To}` : ''}` : 'All'}
                        </td>
                        <td className="font-mono text-xs">{entry.CidrBlock}</td>
                        <td>
                          <span className={`font-medium text-xs ${entry.RuleAction === 'allow' ? 'text-aws-green' : 'text-aws-red flex items-center gap-1'}`}>
                            {entry.RuleAction === 'deny' && <AlertTriangle size={10} />}
                            {entry.RuleAction.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          {entry.RuleNumber !== 32767 && (
                            <button
                              onClick={() => deleteNaclRule(selectedNacl.NetworkAclId, entry.RuleNumber, entry.Egress)}
                              className="text-aws-red hover:text-red-700 p-1"
                              title="Delete rule"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {entries.length === 0 && (
                      <tr><td colSpan={7} className="text-center py-6 text-gray-400 text-xs">No rules</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select a Network ACL to view its rules
            </div>
          )}
        </div>
      </div>

      {showAddRule && selectedNacl && (
        <Modal title={`Add ${direction === 'inbound' ? 'Inbound' : 'Outbound'} Rule`} onClose={() => setShowAddRule(false)}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Rule number <span className="text-red-500">*</span></label>
                <input className="aws-input font-mono" type="number" min="1" max="32766"
                  value={newRule.ruleNumber} onChange={e => setNewRule(r => ({ ...r, ruleNumber: e.target.value }))} />
                <p className="text-xs text-gray-400 mt-0.5">Lower numbers have higher priority</p>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Allow / Deny</label>
                <select className="aws-select" value={newRule.action}
                  onChange={e => setNewRule(r => ({ ...r, action: e.target.value }))}>
                  <option value="allow">Allow</option>
                  <option value="deny">Deny</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Protocol</label>
              <select className="aws-select" value={newRule.protocol}
                onChange={e => setNewRule(r => ({ ...r, protocol: e.target.value }))}>
                <option value="-1">All traffic</option>
                <option value="6">TCP</option>
                <option value="17">UDP</option>
                <option value="1">ICMP</option>
              </select>
            </div>
            {newRule.protocol !== '-1' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Port range (from)</label>
                  <input className="aws-input font-mono" type="number" placeholder="e.g. 443"
                    value={newRule.fromPort} onChange={e => setNewRule(r => ({ ...r, fromPort: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Port range (to)</label>
                  <input className="aws-input font-mono" type="number" placeholder="same as from"
                    value={newRule.toPort} onChange={e => setNewRule(r => ({ ...r, toPort: e.target.value }))} />
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">Source/Destination CIDR</label>
              <input className="aws-input font-mono" placeholder="0.0.0.0/0"
                value={newRule.cidr} onChange={e => setNewRule(r => ({ ...r, cidr: e.target.value }))} />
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
