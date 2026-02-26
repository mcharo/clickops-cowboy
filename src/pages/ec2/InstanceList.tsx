import { useState } from 'react'
import { Monitor } from 'lucide-react'
import { useGameStore } from '../../store/gameStore'
import { nameTag } from '../../utils'

export function InstanceList() {
  const { state } = useGameStore()
  const [selected, setSelected] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<'details' | 'security' | 'networking'>('details')

  const selectedInstance = state.instances.find(i => i.InstanceId === selected)

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-medium">Instances</h1>
        </div>
        <p className="text-xs text-gray-500">
          Amazon EC2 provides resizable compute capacity in the cloud.
        </p>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="aws-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>Instance ID</th>
              <th>Instance state</th>
              <th>Instance type</th>
              <th>Status checks</th>
              <th>Public IPv4</th>
              <th>Private IPv4</th>
              <th>VPC ID</th>
            </tr>
          </thead>
          <tbody>
            {state.instances.length === 0 && (
              <tr><td colSpan={9} className="text-center py-8 text-gray-400">No instances</td></tr>
            )}
            {state.instances.map(inst => (
              <tr key={inst.InstanceId}
                className={selected === inst.InstanceId ? 'selected' : ''}
                onClick={() => setSelected(s => s === inst.InstanceId ? null : inst.InstanceId)}>
                <td><input type="radio" readOnly checked={selected === inst.InstanceId} /></td>
                <td className="font-medium">{nameTag(inst.Tags)}</td>
                <td><span className="resource-id">{inst.InstanceId}</span></td>
                <td>
                  <span className={`status-${inst.State.Name}`}>
                    ● {inst.State.Name}
                  </span>
                </td>
                <td className="font-mono text-xs">{inst.InstanceType}</td>
                <td>
                  {inst.State.Name === 'running'
                    ? <span className="text-xs text-aws-green">2/2 checks passed</span>
                    : <span className="text-xs text-gray-400">—</span>}
                </td>
                <td className="font-mono text-xs">{inst.PublicIpAddress ?? '—'}</td>
                <td className="font-mono text-xs">{inst.PrivateIpAddress}</td>
                <td><span className="resource-id">{inst.VpcId}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedInstance && (
        <div className="border-t border-gray-200 bg-white" style={{ height: '260px', overflow: 'auto' }}>
          <div className="flex border-b border-gray-200">
            {(['details', 'security', 'networking'] as const).map(tab => (
              <button key={tab} onClick={() => setDetailTab(tab)}
                className={`px-4 py-2 text-xs capitalize font-medium border-b-2 transition-colors ${
                  detailTab === tab ? 'border-aws-blue text-aws-blue' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                {tab === 'details' ? 'Details' : tab === 'security' ? 'Security' : 'Networking'}
              </button>
            ))}
          </div>
          <div className="p-4">
            {detailTab === 'details' && (
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div><span className="text-gray-500">Instance ID:</span><br /><span className="resource-id">{selectedInstance.InstanceId}</span></div>
                <div><span className="text-gray-500">State:</span><br /><span className={`status-${selectedInstance.State.Name}`}>● {selectedInstance.State.Name}</span></div>
                <div><span className="text-gray-500">Type:</span><br /><span className="font-mono">{selectedInstance.InstanceType}</span></div>
                <div><span className="text-gray-500">AMI:</span><br /><span className="font-mono">{selectedInstance.ImageId}</span></div>
                <div><span className="text-gray-500">Key pair:</span><br /><span>{selectedInstance.KeyName ?? '—'}</span></div>
                <div><span className="text-gray-500">IAM role:</span><br /><span className="font-mono">{selectedInstance.IamInstanceProfile?.Arn ?? '—'}</span></div>
              </div>
            )}
            {detailTab === 'security' && (
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-500">Security groups:</span>
                  <div className="mt-1 space-y-1">
                    {selectedInstance.SecurityGroups.map(sg => (
                      <div key={sg.GroupId}>
                        <span className="resource-id">{sg.GroupId}</span>
                        <span className="text-gray-500 ml-2">({sg.GroupName})</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-gray-500">IAM instance profile:</span>
                  <div className="mt-1 font-mono">{selectedInstance.IamInstanceProfile?.Arn ?? 'None'}</div>
                </div>
              </div>
            )}
            {detailTab === 'networking' && (
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div><span className="text-gray-500">VPC ID:</span><br /><span className="resource-id">{selectedInstance.VpcId}</span></div>
                <div><span className="text-gray-500">Subnet ID:</span><br /><span className="resource-id">{selectedInstance.SubnetId}</span></div>
                <div><span className="text-gray-500">Private IP:</span><br /><span className="font-mono">{selectedInstance.PrivateIpAddress}</span></div>
                <div><span className="text-gray-500">Public IP:</span><br /><span className="font-mono">{selectedInstance.PublicIpAddress ?? '—'}</span></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
