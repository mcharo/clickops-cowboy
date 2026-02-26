// ─── Core Resource Types ──────────────────────────────────────────────────────

export interface Tag {
  Key: string
  Value: string
}

export interface VPC {
  VpcId: string
  CidrBlock: string
  State: 'available' | 'pending'
  IsDefault: boolean
  Tags: Tag[]
}

export interface Subnet {
  SubnetId: string
  VpcId: string
  CidrBlock: string
  AvailabilityZone: string
  MapPublicIpOnLaunch: boolean
  State: 'available' | 'pending'
  Tags: Tag[]
}

export interface InternetGateway {
  InternetGatewayId: string
  Attachments: Array<{ VpcId: string; State: string }>
  Tags: Tag[]
}

export interface RouteTable {
  RouteTableId: string
  VpcId: string
  Routes: Route[]
  Associations: RouteTableAssociation[]
  Tags: Tag[]
}

export interface Route {
  DestinationCidrBlock: string
  GatewayId?: string
  NatGatewayId?: string
  VpcPeeringConnectionId?: string
  VpnGatewayId?: string
  InstanceId?: string
  State: 'active' | 'blackhole'
}

export interface RouteTableAssociation {
  RouteTableAssociationId: string
  SubnetId?: string
  Main: boolean
}

export interface NetworkAcl {
  NetworkAclId: string
  VpcId: string
  IsDefault: boolean
  Entries: NetworkAclEntry[]
  Associations: Array<{ SubnetId: string }>
  Tags: Tag[]
}

export interface NetworkAclEntry {
  RuleNumber: number
  Protocol: string
  RuleAction: 'allow' | 'deny'
  Egress: boolean
  CidrBlock: string
  PortRange?: { From: number; To: number }
}

export interface SecurityGroup {
  GroupId: string
  GroupName: string
  VpcId: string
  Description: string
  IpPermissions: IpPermission[]
  IpPermissionsEgress: IpPermission[]
  Tags: Tag[]
}

export interface IpPermission {
  IpProtocol: string
  FromPort?: number
  ToPort?: number
  IpRanges: Array<{ CidrIp: string; Description?: string }>
  UserIdGroupPairs: Array<{ GroupId: string; Description?: string }>
}

export interface CustomerGateway {
  CustomerGatewayId: string
  BgpAsn: string
  IpAddress: string
  Type: string
  State: string
  Tags: Tag[]
}

export interface VpnGateway {
  VpnGatewayId: string
  Type: string
  State: string
  VpcAttachments: Array<{ VpcId: string; State: string }>
  Tags: Tag[]
}

export interface VpnConnection {
  VpnConnectionId: string
  CustomerGatewayId: string
  VpnGatewayId: string
  Type: string
  State: 'available' | 'pending' | 'deleting' | 'deleted'
  Routes: Array<{ DestinationCidrBlock: string; State: string }>
  VgwTelemetry: Array<{ OutsideIpAddress: string; Status: 'UP' | 'DOWN'; AcceptedRouteCount: number }>
  Tags: Tag[]
  Options: { StaticRoutesOnly: boolean }
}

// ─── EC2 Types ────────────────────────────────────────────────────────────────

export interface Instance {
  InstanceId: string
  InstanceType: string
  State: { Name: 'running' | 'stopped' | 'pending' | 'terminated' }
  PublicIpAddress?: string
  PrivateIpAddress: string
  SubnetId: string
  VpcId: string
  SecurityGroups: Array<{ GroupId: string; GroupName: string }>
  KeyName?: string
  ImageId: string
  Tags: Tag[]
  IamInstanceProfile?: { Arn: string }
}

export interface KeyPair {
  KeyPairId: string
  KeyName: string
  KeyType: string
  Tags: Tag[]
}

// ─── IAM Types ────────────────────────────────────────────────────────────────

export interface IamUser {
  UserId: string
  UserName: string
  Arn: string
  AttachedPolicies: Array<{ PolicyName: string; PolicyArn: string }>
  Groups: string[]
  Tags: Tag[]
}

export interface IamRole {
  RoleId: string
  RoleName: string
  Arn: string
  Description?: string
  AssumeRolePolicyDocument: TrustPolicy
  AttachedPolicies: Array<{ PolicyName: string; PolicyArn: string }>
  Tags: Tag[]
}

export interface TrustPolicy {
  Version: string
  Statement: PolicyStatement[]
}

export interface PolicyStatement {
  Effect: 'Allow' | 'Deny'
  Principal?: { Service?: string | string[]; AWS?: string | string[]; Federated?: string }
  Action: string | string[]
  Resource?: string | string[]
  Condition?: Record<string, Record<string, string>>
}

export interface IamPolicy {
  PolicyId: string
  PolicyName: string
  Arn: string
  Description?: string
  Document: TrustPolicy
}

// ─── Scenario / Engine Types ──────────────────────────────────────────────────

export type ResourceType =
  | 'vpc' | 'subnet' | 'internet_gateway' | 'route_table' | 'network_acl'
  | 'security_group' | 'customer_gateway' | 'vpn_gateway' | 'vpn_connection'
  | 'instance' | 'key_pair'
  | 'iam_user' | 'iam_role' | 'iam_policy'

export type WinConditionType =
  | 'resource_exists'
  | 'resource_property'
  | 'route_exists'
  | 'nacl_rule_exists'
  | 'sg_rule_exists'
  | 'vpn_tunnel_up'
  | 'iam_policy_attached'
  | 'trust_relationship'

export interface WinCondition {
  type: WinConditionType
  description: string
  resource_type?: ResourceType
  resource_id?: string
  property?: string
  value?: unknown
  // For route checks
  route_table_id?: string
  destination?: string
  target_type?: string
  // For NACL checks
  nacl_id?: string
  rule_number?: number
  direction?: 'inbound' | 'outbound'
  action?: 'allow' | 'deny'
  // For SG checks
  sg_id?: string
  port?: number
  protocol?: string
  cidr?: string
}

export interface NpcMessage {
  trigger: 'greeting' | 'hint' | string
  text: string
  /** If true this NPC message contains deliberate misinformation */
  misleading?: boolean
}

export interface NpcConfig {
  name: string
  role: string
  avatar: 'dave' | 'sarah' | 'raj' | 'alex'
  personality: 'helpful' | 'confident_but_wrong' | 'clueless' | 'evasive'
  greeting: string
  messages: NpcMessage[]
}

export interface ScenarioState {
  vpcs: VPC[]
  subnets: Subnet[]
  internet_gateways: InternetGateway[]
  route_tables: RouteTable[]
  network_acls: NetworkAcl[]
  security_groups: SecurityGroup[]
  customer_gateways: CustomerGateway[]
  vpn_gateways: VpnGateway[]
  vpn_connections: VpnConnection[]
  instances: Instance[]
  key_pairs: KeyPair[]
  iam_users: IamUser[]
  iam_roles: IamRole[]
  iam_policies: IamPolicy[]
}

export interface ScenarioDefinition {
  id: string
  title: string
  difficulty: 'easy' | 'medium' | 'hard'
  category: 'setup' | 'troubleshoot'
  description: string
  objective: string
  services: string[]
  npc: NpcConfig
  initial_state: Partial<ScenarioState>
  win_conditions: WinCondition[]
  hints: string[]
}

export type GameStatus = 'playing' | 'won' | 'idle'

export interface GameState {
  scenario: ScenarioDefinition | null
  state: ScenarioState
  status: GameStatus
  checkedConditions: boolean[]
  chatHistory: ChatMessage[]
}

export interface ChatMessage {
  role: 'user' | 'npc'
  text: string
  timestamp: number
}
