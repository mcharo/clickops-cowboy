import { create } from 'zustand'
import type {
  ScenarioDefinition, ScenarioState, GameStatus,
  ChatMessage, VPC, Subnet, InternetGateway, RouteTable,
  NetworkAcl, SecurityGroup, CustomerGateway, VpnGateway,
  VpnConnection, IamUser, IamRole, IamPolicy,
  NetworkAclEntry, IpPermission, Route,
} from '../types'
import { EMPTY_STATE, checkAllConditions, isWon, mergeState } from '../engine/scenarioEngine'

interface GameStore {
  scenario: ScenarioDefinition | null
  state: ScenarioState
  status: GameStatus
  checkedConditions: boolean[]
  chatHistory: ChatMessage[]
  activeService: string
  activeSubPage: string

  loadScenario: (scenario: ScenarioDefinition) => void
  resetGame: () => void
  checkWin: () => void
  setActiveService: (service: string, subPage?: string) => void
  sendMessage: (text: string) => void
  addNpcMessage: (text: string) => void

  createVpc: (vpc: VPC) => void
  deleteVpc: (vpcId: string) => void
  createSubnet: (subnet: Subnet) => void
  deleteSubnet: (subnetId: string) => void
  createInternetGateway: (igw: InternetGateway) => void
  attachInternetGateway: (igwId: string, vpcId: string) => void
  detachInternetGateway: (igwId: string) => void
  createRouteTable: (rt: RouteTable) => void
  addRoute: (rtId: string, route: Route) => void
  deleteRoute: (rtId: string, destination: string) => void
  associateRouteTable: (rtId: string, subnetId: string) => void
  createNetworkAcl: (nacl: NetworkAcl) => void
  addNaclRule: (naclId: string, entry: NetworkAclEntry) => void
  deleteNaclRule: (naclId: string, ruleNumber: number, egress: boolean) => void
  createSecurityGroup: (sg: SecurityGroup) => void
  addSgInboundRule: (sgId: string, rule: IpPermission) => void
  addSgOutboundRule: (sgId: string, rule: IpPermission) => void
  deleteSgInboundRule: (sgId: string, index: number) => void
  deleteSgOutboundRule: (sgId: string, index: number) => void
  createCustomerGateway: (cgw: CustomerGateway) => void
  createVpnGateway: (vgw: VpnGateway) => void
  attachVpnGateway: (vgwId: string, vpcId: string) => void
  createVpnConnection: (vpn: VpnConnection) => void
  updateVpnTunnel: (vpnId: string, tunnelIndex: number, status: 'UP' | 'DOWN') => void
  createIamRole: (role: IamRole) => void
  updateRoleTrustPolicy: (roleName: string, statement: any) => void
  attachPolicyToRole: (roleName: string, policy: { PolicyName: string; PolicyArn: string }) => void
  detachPolicyFromRole: (roleName: string, policyArn: string) => void
}

function getDefaultSubPage(service: string): string {
  const defaults: Record<string, string> = {
    vpc: 'vpcs', ec2: 'instances', iam: 'roles',
  }
  return defaults[service] ?? service
}

export const useGameStore = create<GameStore>((set, get) => ({
  scenario: null,
  state: EMPTY_STATE,
  status: 'idle',
  checkedConditions: [],
  chatHistory: [],
  activeService: 'vpc',
  activeSubPage: 'vpcs',

  loadScenario: (scenario) => {
    set({
      scenario,
      state: mergeState(EMPTY_STATE, scenario.initial_state as ScenarioState),
      status: 'playing',
      chatHistory: [{ role: 'npc', text: scenario.npc.greeting, timestamp: Date.now() }],
      checkedConditions: scenario.win_conditions.map(() => false),
      activeService: scenario.services[0] ?? 'vpc',
      activeSubPage: getDefaultSubPage(scenario.services[0] ?? 'vpc'),
    })
  },

  resetGame: () => set({
    scenario: null, state: EMPTY_STATE, status: 'idle', chatHistory: [], checkedConditions: [],
  }),

  checkWin: () => {
    const { scenario, state } = get()
    if (!scenario) return
    const checked = checkAllConditions(scenario.win_conditions, state)
    set({ checkedConditions: checked, status: isWon(checked) ? 'won' : 'playing' })
  },

  setActiveService: (service, subPage) => set({
    activeService: service,
    activeSubPage: subPage ?? getDefaultSubPage(service),
  }),

  sendMessage: (text) => set(s => ({
    chatHistory: [...s.chatHistory, { role: 'user', text, timestamp: Date.now() }],
  })),

  addNpcMessage: (text) => set(s => ({
    chatHistory: [...s.chatHistory, { role: 'npc', text, timestamp: Date.now() }],
  })),

  // ── VPC ──────────────────────────────────────────────────────────────────
  createVpc: (vpc) => set(s => ({ state: { ...s.state, vpcs: [...s.state.vpcs, vpc] } })),
  deleteVpc: (id) => set(s => ({ state: { ...s.state, vpcs: s.state.vpcs.filter(v => v.VpcId !== id) } })),
  createSubnet: (subnet) => set(s => ({ state: { ...s.state, subnets: [...s.state.subnets, subnet] } })),
  deleteSubnet: (id) => set(s => ({ state: { ...s.state, subnets: s.state.subnets.filter(x => x.SubnetId !== id) } })),

  createInternetGateway: (igw) => set(s => ({ state: { ...s.state, internet_gateways: [...s.state.internet_gateways, igw] } })),
  attachInternetGateway: (igwId, vpcId) => set(s => ({
    state: {
      ...s.state,
      internet_gateways: s.state.internet_gateways.map(i =>
        i.InternetGatewayId === igwId ? { ...i, Attachments: [{ VpcId: vpcId, State: 'available' }] } : i
      ),
    },
  })),
  detachInternetGateway: (igwId) => set(s => ({
    state: {
      ...s.state,
      internet_gateways: s.state.internet_gateways.map(i =>
        i.InternetGatewayId === igwId ? { ...i, Attachments: [] } : i
      ),
    },
  })),

  createRouteTable: (rt) => set(s => ({ state: { ...s.state, route_tables: [...s.state.route_tables, rt] } })),
  addRoute: (rtId, route) => set(s => ({
    state: {
      ...s.state,
      route_tables: s.state.route_tables.map(rt =>
        rt.RouteTableId === rtId ? { ...rt, Routes: [...rt.Routes, route] } : rt
      ),
    },
  })),
  deleteRoute: (rtId, dest) => set(s => ({
    state: {
      ...s.state,
      route_tables: s.state.route_tables.map(rt =>
        rt.RouteTableId === rtId ? { ...rt, Routes: rt.Routes.filter(r => r.DestinationCidrBlock !== dest) } : rt
      ),
    },
  })),
  associateRouteTable: (rtId, subnetId) => set(s => ({
    state: {
      ...s.state,
      route_tables: s.state.route_tables.map(rt =>
        rt.RouteTableId === rtId
          ? { ...rt, Associations: [...rt.Associations, { RouteTableAssociationId: `rtbassoc-${Date.now()}`, SubnetId: subnetId, Main: false }] }
          : rt
      ),
    },
  })),

  createNetworkAcl: (nacl) => set(s => ({ state: { ...s.state, network_acls: [...s.state.network_acls, nacl] } })),
  addNaclRule: (naclId, entry) => set(s => ({
    state: {
      ...s.state,
      network_acls: s.state.network_acls.map(n =>
        n.NetworkAclId === naclId ? { ...n, Entries: [...n.Entries, entry] } : n
      ),
    },
  })),
  deleteNaclRule: (naclId, ruleNumber, egress) => set(s => ({
    state: {
      ...s.state,
      network_acls: s.state.network_acls.map(n =>
        n.NetworkAclId === naclId
          ? { ...n, Entries: n.Entries.filter(e => !(e.RuleNumber === ruleNumber && e.Egress === egress)) }
          : n
      ),
    },
  })),

  createSecurityGroup: (sg) => set(s => ({ state: { ...s.state, security_groups: [...s.state.security_groups, sg] } })),
  addSgInboundRule: (sgId, rule) => set(s => ({
    state: {
      ...s.state,
      security_groups: s.state.security_groups.map(g =>
        g.GroupId === sgId ? { ...g, IpPermissions: [...g.IpPermissions, rule] } : g
      ),
    },
  })),
  addSgOutboundRule: (sgId, rule) => set(s => ({
    state: {
      ...s.state,
      security_groups: s.state.security_groups.map(g =>
        g.GroupId === sgId ? { ...g, IpPermissionsEgress: [...g.IpPermissionsEgress, rule] } : g
      ),
    },
  })),
  deleteSgInboundRule: (sgId, idx) => set(s => ({
    state: {
      ...s.state,
      security_groups: s.state.security_groups.map(g =>
        g.GroupId === sgId ? { ...g, IpPermissions: g.IpPermissions.filter((_, i) => i !== idx) } : g
      ),
    },
  })),
  deleteSgOutboundRule: (sgId, idx) => set(s => ({
    state: {
      ...s.state,
      security_groups: s.state.security_groups.map(g =>
        g.GroupId === sgId ? { ...g, IpPermissionsEgress: g.IpPermissionsEgress.filter((_, i) => i !== idx) } : g
      ),
    },
  })),

  createCustomerGateway: (cgw) => set(s => ({ state: { ...s.state, customer_gateways: [...s.state.customer_gateways, cgw] } })),
  createVpnGateway: (vgw) => set(s => ({ state: { ...s.state, vpn_gateways: [...s.state.vpn_gateways, vgw] } })),
  attachVpnGateway: (vgwId, vpcId) => set(s => ({
    state: {
      ...s.state,
      vpn_gateways: s.state.vpn_gateways.map(v =>
        v.VpnGatewayId === vgwId ? { ...v, VpcAttachments: [{ VpcId: vpcId, State: 'attached' }] } : v
      ),
    },
  })),
  createVpnConnection: (vpn) => set(s => ({ state: { ...s.state, vpn_connections: [...s.state.vpn_connections, vpn] } })),
  updateVpnTunnel: (vpnId, idx, status) => set(s => ({
    state: {
      ...s.state,
      vpn_connections: s.state.vpn_connections.map(v =>
        v.VpnConnectionId === vpnId
          ? { ...v, VgwTelemetry: v.VgwTelemetry.map((t, i) => i === idx ? { ...t, Status: status } : t) }
          : v
      ),
    },
  })),

  // ── IAM ──────────────────────────────────────────────────────────────────
  createIamRole: (role) => set(s => ({ state: { ...s.state, iam_roles: [...s.state.iam_roles, role] } })),
  updateRoleTrustPolicy: (roleName, statement) => set(s => ({
    state: {
      ...s.state,
      iam_roles: s.state.iam_roles.map(r =>
        r.RoleName === roleName
          ? { ...r, AssumeRolePolicyDocument: { ...r.AssumeRolePolicyDocument, Statement: [statement] } }
          : r
      ),
    },
  })),
  attachPolicyToRole: (roleName, policy) => set(s => ({
    state: {
      ...s.state,
      iam_roles: s.state.iam_roles.map(r =>
        r.RoleName === roleName && !r.AttachedPolicies.find(p => p.PolicyArn === policy.PolicyArn)
          ? { ...r, AttachedPolicies: [...r.AttachedPolicies, policy] }
          : r
      ),
    },
  })),
  detachPolicyFromRole: (roleName, policyArn) => set(s => ({
    state: {
      ...s.state,
      iam_roles: s.state.iam_roles.map(r =>
        r.RoleName === roleName
          ? { ...r, AttachedPolicies: r.AttachedPolicies.filter(p => p.PolicyArn !== policyArn) }
          : r
      ),
    },
  })),
}))
