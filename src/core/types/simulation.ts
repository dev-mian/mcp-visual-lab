import type { JsonRpcMessage } from './jsonrpc';
import type {
  ControlActor,
  DiagramNodeId,
  McpPrimitiveType,
  TransportType,
} from './mcp';

export const SCENARIO_IDS = [
  'mxn',
  'handshake',
  'tool-call',
  'primitives',
  'error-transport',
] as const;

export type ScenarioId = (typeof SCENARIO_IDS)[number];

export type PacketKind =
  | 'request'
  | 'response'
  | 'notification'
  | 'internal'
  | 'external'
  | 'error';

export type MxNMode = 'without-mcp' | 'with-mcp';

export interface JsonRpcPayloadView {
  readonly kind: 'jsonrpc';
  readonly badgeLabel: string;
  readonly message: JsonRpcMessage;
}

export interface NonProtocolPayloadView {
  readonly kind: 'non-protocol';
  readonly badgeLabel: 'Internal Host Event' | 'External System Query' | 'Architecture Comparison';
  readonly subtitle: string;
  readonly data: Readonly<Record<string, unknown>>;
}

export type PayloadView = JsonRpcPayloadView | NonProtocolPayloadView;

export interface TransportStepNotes {
  readonly stdio: string;
  readonly 'streamable-http': string;
}

export interface SimulationStep {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly technicalDetail?: string;
  readonly fromNode: DiagramNodeId;
  readonly toNode: DiagramNodeId;
  readonly packetLabel: string;
  readonly packetKind: PacketKind;
  readonly controlActor: ControlActor;
  readonly controlSecondaryActor?: ControlActor;
  readonly controlReason: string;
  readonly usesMcpTransport: boolean;
  readonly transportNotes: TransportStepNotes;
  readonly payload: PayloadView;
}

export interface SimulationParams {
  readonly mxnMode: MxNMode;
  readonly activeHostIds: readonly string[];
  readonly activeSourceIds: readonly string[];
  readonly orderId: string;
  readonly includeItems: boolean;
  readonly selectedPrimitive: McpPrimitiveType;
}

export interface ScenarioDefinition {
  readonly id: ScenarioId;
  readonly number: 1 | 2 | 3 | 4 | 5;
  readonly shortTitle: string;
  readonly title: string;
  readonly objective: string;
  readonly buildSteps: (
    params: SimulationParams,
    transport: TransportType,
  ) => readonly SimulationStep[];
}

export interface SimulationState {
  readonly scenarioId: ScenarioId;
  readonly stepIndex: number;
  readonly transport: TransportType;
  readonly isPlaying: boolean;
  readonly playIntervalMs: number;
  readonly params: SimulationParams;
}

export interface SimulationSnapshot {
  readonly state: SimulationState;
  readonly scenario: ScenarioDefinition;
  readonly steps: readonly SimulationStep[];
  readonly currentStep: SimulationStep;
  readonly totalSteps: number;
  readonly canGoPrev: boolean;
  readonly canGoNext: boolean;
}
