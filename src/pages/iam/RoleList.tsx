import { useState } from 'react'
import { Shield, Plus, Trash2, Edit2, Check, X } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import type { PolicyStatement } from '../../types'

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-4">
      <div className="bg-white rounded shadow-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
        <div className="panel-header sticky top-0 bg-white"><span>{title}</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

const COMMON_SERVICE_PRINCIPALS = [
  { label: 'EC2', value: 'ec2.amazonaws.com' },
  { label: 'Lambda', value: 'lambda.amazonaws.com' },
  { label: 'ECS Tasks', value: 'ecs-tasks.amazonaws.com' },
  { label: 'API Gateway', value: 'apigateway.amazonaws.com' },
  { label: 'CloudFormation', value: 'cloudformation.amazonaws.com' },
  { label: 'CodeBuild', value: 'codebuild.amazonaws.com' },
]

const COMMON_POLICIES = [
  { name: 'AmazonS3ReadOnlyAccess', arn: 'arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess' },
  { name: 'AmazonS3FullAccess', arn: 'arn:aws:iam::aws:policy/AmazonS3FullAccess' },
  { name: 'CloudWatchLogsFullAccess', arn: 'arn:aws:iam::aws:policy/CloudWatchLogsFullAccess' },
  { name: 'AWSLambdaBasicExecutionRole', arn: 'arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole' },
  { name: 'AmazonEC2FullAccess', arn: 'arn:aws:iam::aws:policy/AmazonEC2FullAccess' },
  { name: 'AWSCodeDeployDeployerAccess', arn: 'arn:aws:iam::aws:policy/AWSCodeDeployDeployerAccess' },
]

export function RoleList() {
  const { state, updateRoleTrustPolicy, attachPolicyToRole, detachPolicyFromRole } = useGameStore()
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<'trust' | 'permissions' | 'details'>('trust')
  const [showEditTrust, setShowEditTrust] = useState(false)
  const [showAttachPolicy, setShowAttachPolicy] = useState(false)
  const [trustPrincipalType, setTrustPrincipalType] = useState<'service' | 'aws'>('service')
  const [trustPrincipal, setTrustPrincipal] = useState('')
  const [policyToAttach, setPolicyToAttach] = useState('')

  const selectedRole = state.iam_roles.find(r => r.RoleName === selectedName)
    ?? state.iam_roles[0]

  function handleUpdateTrust() {
    if (!selectedRole || !trustPrincipal) return
    const statement: PolicyStatement = {
      Effect: 'Allow',
      Principal: trustPrincipalType === 'service'
        ? { Service: trustPrincipal }
        : { AWS: trustPrincipal },
      Action: 'sts:AssumeRole',
    }
    updateRoleTrustPolicy(selectedRole.RoleName, statement)
    setShowEditTrust(false)
  }

  function openEditTrust() {
    if (!selectedRole) return
    const stmt = selectedRole.AssumeRolePolicyDocument.Statement[0]
    if (stmt?.Principal?.Service) {
      setTrustPrincipalType('service')
      setTrustPrincipal(Array.isArray(stmt.Principal.Service) ? stmt.Principal.Service[0] : stmt.Principal.Service)
    } else if (stmt?.Principal?.AWS) {
      setTrustPrincipalType('aws')
      setTrustPrincipal(Array.isArray(stmt.Principal.AWS) ? stmt.Principal.AWS[0] : stmt.Principal.AWS)
    }
    setShowEditTrust(true)
  }

  function handleAttachPolicy() {
    if (!selectedRole || !policyToAttach) return
    const found = COMMON_POLICIES.find(p => p.arn === policyToAttach)
      ?? state.iam_policies.find(p => p.Arn === policyToAttach)
    if (found) {
      const policyName = 'name' in found ? found.name : (found as any).PolicyName
      const policyArn = 'arn' in found ? found.arn : (found as any).Arn
      attachPolicyToRole(selectedRole.RoleName, { PolicyName: policyName, PolicyArn: policyArn })
    }
    setShowAttachPolicy(false)
    setPolicyToAttach('')
  }

  function getPrincipalDisplay(role: typeof state.iam_roles[0]): string {
    const stmt = role.AssumeRolePolicyDocument.Statement[0]
    if (!stmt?.Principal) return 'Unknown'
    if (stmt.Principal.Service) {
      const svc = Array.isArray(stmt.Principal.Service) ? stmt.Principal.Service[0] : stmt.Principal.Service
      return svc
    }
    if (stmt.Principal.AWS) {
      const aws = Array.isArray(stmt.Principal.AWS) ? stmt.Principal.AWS[0] : stmt.Principal.AWS
      return aws
    }
    return 'Unknown'
  }

  function isPrincipalCorrect(role: typeof state.iam_roles[0]): boolean | null {
    const principal = getPrincipalDisplay(role)
    if (role.RoleName.toLowerCase().includes('lambda')) {
      return principal === 'lambda.amazonaws.com'
    }
    if (role.RoleName.toLowerCase().includes('deploy') || role.RoleName.toLowerCase().includes('ec2')) {
      return principal === 'ec2.amazonaws.com'
    }
    return null
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <h1 className="text-lg font-medium">Roles</h1>
        <p className="text-xs text-gray-500 mt-1">
          IAM roles define what actions a trusted entity can perform and which AWS resources they can access.
        </p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Role list */}
        <div className="w-80 border-r border-gray-200 overflow-auto bg-white">
          {state.iam_roles.map(role => {
            const correct = isPrincipalCorrect(role)
            return (
              <div key={role.RoleName}
                onClick={() => setSelectedName(role.RoleName)}
                className={`px-4 py-3 cursor-pointer border-b border-gray-100 transition-colors ${
                  selectedRole?.RoleName === role.RoleName ? 'bg-blue-50 border-l-2 border-l-aws-blue' : 'hover:bg-gray-50'
                }`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-xs flex items-center gap-1.5">
                      <Shield size={12} className="text-aws-blue" />
                      {role.RoleName}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      Trusted by: <span className="font-mono">{getPrincipalDisplay(role)}</span>
                    </div>
                  </div>
                  {correct === false && (
                    <div title="Trust policy may be misconfigured">
                      <X size={14} className="text-aws-red shrink-0" />
                    </div>
                  )}
                  {correct === true && (
                    <Check size={14} className="text-aws-green shrink-0" />
                  )}
                </div>
              </div>
            )
          })}
          {state.iam_roles.length === 0 && (
            <div className="p-4 text-xs text-gray-400">No roles found</div>
          )}
        </div>

        {/* Role detail */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedRole ? (
            <>
              <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between">
                <div className="flex gap-0">
                  {(['trust', 'permissions', 'details'] as const).map(tab => (
                    <button key={tab} onClick={() => setDetailTab(tab)}
                      className={`px-3 py-1 text-xs border-b-2 transition-colors mr-2 ${
                        detailTab === tab ? 'border-aws-blue text-aws-blue font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}>
                      {tab === 'trust' ? 'Trust Relationships' : tab === 'permissions' ? 'Permissions' : 'Details'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-auto p-4">
                {detailTab === 'trust' && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium">Trust Policy</h3>
                      <button onClick={openEditTrust} className="aws-btn-secondary flex items-center gap-1 text-xs">
                        <Edit2 size={12} /> Edit Trust Policy
                      </button>
                    </div>

                    <div className="bg-gray-800 rounded p-4 font-mono text-xs text-gray-200 mb-4">
                      <pre>{JSON.stringify(selectedRole.AssumeRolePolicyDocument, null, 2)}</pre>
                    </div>

                    <div>
                      <h4 className="text-xs font-medium text-gray-600 mb-2">Trusted entities</h4>
                      {selectedRole.AssumeRolePolicyDocument.Statement.map((stmt, i) => (
                        <div key={i} className="border border-gray-200 rounded p-3 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <div><span className="text-gray-500">Principal:</span><br />
                              <span className="font-mono">
                                {stmt.Principal?.Service ?? stmt.Principal?.AWS ?? 'Unknown'}
                              </span>
                            </div>
                            <div><span className="text-gray-500">Action:</span><br />
                              <span className="font-mono">{Array.isArray(stmt.Action) ? stmt.Action.join(', ') : stmt.Action}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {detailTab === 'permissions' && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium">Attached Policies</h3>
                      <button onClick={() => setShowAttachPolicy(true)} className="aws-btn-primary flex items-center gap-1 text-xs">
                        <Plus size={12} /> Attach Policy
                      </button>
                    </div>
                    <table className="aws-table">
                      <thead><tr><th>Policy name</th><th>Type</th><th></th></tr></thead>
                      <tbody>
                        {selectedRole.AttachedPolicies.map((p, i) => (
                          <tr key={i}>
                            <td>
                              <div className="text-xs font-medium">{p.PolicyName}</div>
                              <div className="text-xs text-gray-400 font-mono">{p.PolicyArn}</div>
                            </td>
                            <td className="text-xs">{p.PolicyArn.includes('::aws:policy') ? 'AWS managed' : 'Customer managed'}</td>
                            <td>
                              <button onClick={() => detachPolicyFromRole(selectedRole.RoleName, p.PolicyArn)}
                                className="text-aws-red hover:text-red-700 text-xs">
                                Detach
                              </button>
                            </td>
                          </tr>
                        ))}
                        {selectedRole.AttachedPolicies.length === 0 && (
                          <tr><td colSpan={3} className="text-center py-4 text-gray-400 text-xs">No policies attached</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {detailTab === 'details' && (
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div><span className="text-gray-500">Role name:</span><br />{selectedRole.RoleName}</div>
                    <div><span className="text-gray-500">Role ID:</span><br /><span className="font-mono">{selectedRole.RoleId}</span></div>
                    <div className="col-span-2"><span className="text-gray-500">ARN:</span><br /><span className="font-mono break-all">{selectedRole.Arn}</span></div>
                    {selectedRole.Description && (
                      <div className="col-span-2"><span className="text-gray-500">Description:</span><br />{selectedRole.Description}</div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select a role to view its configuration
            </div>
          )}
        </div>
      </div>

      {/* Edit Trust Policy Modal */}
      {showEditTrust && selectedRole && (
        <Modal title={`Edit Trust Policy — ${selectedRole.RoleName}`} onClose={() => setShowEditTrust(false)}>
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded p-3 text-xs text-blue-800">
              <strong>Trust Policy</strong> defines which principals are allowed to assume this role using <code>sts:AssumeRole</code>.
              Make sure the principal matches the service that actually needs to use this role.
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Principal type</label>
              <div className="flex gap-3">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input type="radio" checked={trustPrincipalType === 'service'} onChange={() => setTrustPrincipalType('service')} />
                  AWS Service
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input type="radio" checked={trustPrincipalType === 'aws'} onChange={() => setTrustPrincipalType('aws')} />
                  AWS Account / IAM entity
                </label>
              </div>
            </div>
            {trustPrincipalType === 'service' && (
              <div>
                <label className="block text-xs font-medium mb-2">Service principal</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {COMMON_SERVICE_PRINCIPALS.map(p => (
                    <button key={p.value} onClick={() => setTrustPrincipal(p.value)}
                      className={`text-xs px-2.5 py-1 rounded border transition-colors ${
                        trustPrincipal === p.value ? 'bg-aws-blue text-white border-aws-blue' : 'border-gray-300 hover:bg-gray-50'
                      }`}>
                      {p.label}
                    </button>
                  ))}
                </div>
                <input className="aws-input font-mono" value={trustPrincipal}
                  onChange={e => setTrustPrincipal(e.target.value)}
                  placeholder="e.g. ec2.amazonaws.com" />
              </div>
            )}
            {trustPrincipalType === 'aws' && (
              <div>
                <label className="block text-xs font-medium mb-1">AWS Principal (ARN)</label>
                <input className="aws-input font-mono" value={trustPrincipal}
                  onChange={e => setTrustPrincipal(e.target.value)}
                  placeholder="arn:aws:iam::123456789012:root" />
              </div>
            )}

            <div className="bg-gray-800 rounded p-3 font-mono text-xs text-gray-200">
              <pre>{JSON.stringify({
                Version: '2012-10-17',
                Statement: [{
                  Effect: 'Allow',
                  Principal: trustPrincipalType === 'service'
                    ? { Service: trustPrincipal || 'select a service...' }
                    : { AWS: trustPrincipal || 'arn:aws:iam::...' },
                  Action: 'sts:AssumeRole',
                }]
              }, null, 2)}</pre>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowEditTrust(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleUpdateTrust} disabled={!trustPrincipal}
                className="aws-btn-primary disabled:opacity-50">Save Changes</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Attach Policy Modal */}
      {showAttachPolicy && selectedRole && (
        <Modal title="Attach Policy" onClose={() => setShowAttachPolicy(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-2">AWS Managed Policies</label>
              <div className="space-y-1.5">
                {COMMON_POLICIES.map(p => (
                  <label key={p.arn} className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer">
                    <input type="radio" checked={policyToAttach === p.arn} onChange={() => setPolicyToAttach(p.arn)} />
                    <div>
                      <div className="text-xs font-medium">{p.name}</div>
                      <div className="text-xs text-gray-400 font-mono">{p.arn}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            {state.iam_policies.length > 0 && (
              <div>
                <label className="block text-xs font-medium mb-2">Customer Managed Policies</label>
                <div className="space-y-1.5">
                  {state.iam_policies.map(p => (
                    <label key={p.Arn} className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer">
                      <input type="radio" checked={policyToAttach === p.Arn} onChange={() => setPolicyToAttach(p.Arn)} />
                      <div>
                        <div className="text-xs font-medium">{p.PolicyName}</div>
                        <div className="text-xs text-gray-400 font-mono">{p.Arn}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAttachPolicy(false)} className="aws-btn-secondary">Cancel</button>
              <button onClick={handleAttachPolicy} disabled={!policyToAttach}
                className="aws-btn-primary disabled:opacity-50">Attach Policy</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
