import type { ScenarioState, WinCondition, GameState, ScenarioDefinition, ChatMessage, NpcMessage } from '../types'

export const EMPTY_STATE: ScenarioState = {
  vpcs: [],
  subnets: [],
  internet_gateways: [],
  route_tables: [],
  network_acls: [],
  security_groups: [],
  customer_gateways: [],
  vpn_gateways: [],
  vpn_connections: [],
  instances: [],
  key_pairs: [],
  iam_users: [],
  iam_roles: [],
  iam_policies: [],
}

export function mergeState(base: ScenarioState, partial: Partial<ScenarioState>): ScenarioState {
  return { ...base, ...partial }
}

export function checkWinCondition(cond: WinCondition, state: ScenarioState): boolean {
  try {
    switch (cond.type) {
      case 'resource_exists': {
        const list = getResourceList(cond.resource_type!, state)
        if (cond.resource_id) return list.some((r: any) => r[getIdField(cond.resource_type!)] === cond.resource_id)
        return list.length > 0
      }
      case 'resource_property': {
        const list = getResourceList(cond.resource_type!, state)
        const resource = cond.resource_id
          ? list.find((r: any) => r[getIdField(cond.resource_type!)] === cond.resource_id)
          : list[0]
        if (!resource) return false
        return getNestedProperty(resource, cond.property!) === cond.value
      }
      case 'route_exists': {
        const rt = state.route_tables.find(r => r.RouteTableId === cond.route_table_id)
        if (!rt) return false
        return rt.Routes.some(r => {
          const destMatch = !cond.destination || r.DestinationCidrBlock === cond.destination
          const targetMatch = !cond.target_type || hasTarget(r, cond.target_type)
          return destMatch && targetMatch && r.State === 'active'
        })
      }
      case 'nacl_rule_exists': {
        const nacl = state.network_acls.find(n => n.NetworkAclId === cond.nacl_id)
        if (!nacl) return false
        return nacl.Entries.some(e => {
          const dirMatch = cond.direction === 'inbound' ? !e.Egress : e.Egress
          const portMatch = !cond.port || (e.PortRange && e.PortRange.From <= cond.port! && e.PortRange.To >= cond.port!)
          const actionMatch = !cond.action || e.RuleAction === cond.action
          return dirMatch && portMatch && actionMatch
        })
      }
      case 'sg_rule_exists': {
        const sg = state.security_groups.find(s => s.GroupId === cond.sg_id)
        if (!sg) return false
        const perms = sg.IpPermissions
        return perms.some(p => {
          const protoMatch = !cond.protocol || p.IpProtocol === cond.protocol || p.IpProtocol === '-1'
          const portMatch = !cond.port || (p.FromPort !== undefined && p.FromPort <= cond.port! && p.ToPort! >= cond.port!)
          const cidrMatch = !cond.cidr || p.IpRanges.some(r => r.CidrIp === cond.cidr)
          return protoMatch && portMatch && cidrMatch
        })
      }
      case 'vpn_tunnel_up': {
        const vpn = cond.resource_id
          ? state.vpn_connections.find(v => v.VpnConnectionId === cond.resource_id)
          : state.vpn_connections[0]
        if (!vpn) return false
        return vpn.VgwTelemetry.some(t => t.Status === 'UP')
      }
      case 'iam_policy_attached': {
        const role = state.iam_roles.find(r => r.RoleName === cond.resource_id)
        if (!role) return false
        return role.AttachedPolicies.some(p => p.PolicyName === cond.value || p.PolicyArn === cond.value)
      }
      case 'trust_relationship': {
        const role = state.iam_roles.find(r => r.RoleName === cond.resource_id)
        if (!role) return false
        return role.AssumeRolePolicyDocument.Statement.some(s =>
          s.Effect === 'Allow' && matchesPrincipal(s.Principal, cond.value as string)
        )
      }
      default:
        return false
    }
  } catch {
    return false
  }
}

function getResourceList(type: string, state: ScenarioState): any[] {
  const map: Record<string, keyof ScenarioState> = {
    vpc: 'vpcs',
    subnet: 'subnets',
    internet_gateway: 'internet_gateways',
    route_table: 'route_tables',
    network_acl: 'network_acls',
    security_group: 'security_groups',
    customer_gateway: 'customer_gateways',
    vpn_gateway: 'vpn_gateways',
    vpn_connection: 'vpn_connections',
    instance: 'instances',
    key_pair: 'key_pairs',
    iam_user: 'iam_users',
    iam_role: 'iam_roles',
    iam_policy: 'iam_policies',
  }
  return (state[map[type]] as any[]) ?? []
}

function getIdField(type: string): string {
  const map: Record<string, string> = {
    vpc: 'VpcId', subnet: 'SubnetId', internet_gateway: 'InternetGatewayId',
    route_table: 'RouteTableId', network_acl: 'NetworkAclId', security_group: 'GroupId',
    customer_gateway: 'CustomerGatewayId', vpn_gateway: 'VpnGatewayId',
    vpn_connection: 'VpnConnectionId', instance: 'InstanceId', key_pair: 'KeyPairId',
    iam_user: 'UserId', iam_role: 'RoleId', iam_policy: 'PolicyId',
  }
  return map[type] ?? 'id'
}

function getNestedProperty(obj: any, path: string): any {
  return path.split('.').reduce((acc, key) => acc?.[key], obj)
}

function hasTarget(route: any, targetType: string): boolean {
  switch (targetType) {
    case 'igw': return !!route.GatewayId?.startsWith('igw-')
    case 'nat': return !!route.NatGatewayId
    case 'vgw': return !!route.VpnGatewayId || !!route.GatewayId?.startsWith('vgw-')
    case 'local': return route.GatewayId === 'local'
    default: return false
  }
}

function matchesPrincipal(principal: any, value: string): boolean {
  if (!principal) return false
  const allPrincipals = [
    ...(Array.isArray(principal.Service) ? principal.Service : principal.Service ? [principal.Service] : []),
    ...(Array.isArray(principal.AWS) ? principal.AWS : principal.AWS ? [principal.AWS] : []),
  ]
  return allPrincipals.some(p => p.includes(value) || value.includes(p))
}

export function checkAllConditions(conditions: WinCondition[], state: ScenarioState): boolean[] {
  return conditions.map(c => checkWinCondition(c, state))
}

export function isWon(checked: boolean[]): boolean {
  return checked.length > 0 && checked.every(Boolean)
}

// ─── NPC Chat Engine ─────────────────────────────────────────────────────────

export function getNpcResponse(
  userText: string,
  scenario: ScenarioDefinition,
  history: ChatMessage[]
): string {
  const { npc } = scenario
  const lower = userText.toLowerCase()

  // Try keyword matches in scenario messages
  for (const msg of npc.messages) {
    if (msg.trigger === 'greeting') continue
    const keywords = msg.trigger.split('|').map(k => k.trim().toLowerCase())
    if (keywords.some(k => lower.includes(k))) {
      return msg.text
    }
  }

  // Personality-based fallbacks
  return getPersonalityFallback(npc.personality, lower, scenario)
}

function getPersonalityFallback(personality: string, _input: string, scenario: ScenarioDefinition): string {
  const fallbacks: Record<string, string[]> = {
    confident_but_wrong: [
      "Yeah I already checked that, it's definitely configured correctly on our end.",
      "That's not the issue. Our team set this up ages ago and it's been working fine in staging.",
      "I'm 100% sure our BGP ASN is correct. We've used 65000 for years.",
      "The firewall is open, I opened it myself last week.",
      "Our on-prem router is definitely accepting the tunnel. It's probably something on your side.",
    ],
    helpful: [
      "Let me check that for you... one moment.",
      "Good question. Our network team should have that documented.",
      "I think that's set up correctly but let me verify.",
    ],
    clueless: [
      "I'm not sure, I just handle the applications side.",
      "You'd have to ask the networking team about that.",
      "I was told it was configured but I don't have the details.",
    ],
    evasive: [
      "I'd have to check with my manager before sharing that.",
      "We've had some changes recently and I'm not sure of the current state.",
      "Can we circle back on that? I'm in a meeting right now.",
    ],
  }

  const options = fallbacks[personality] ?? fallbacks.helpful
  return options[Math.floor(Math.random() * options.length)]
}
