import type { ScenarioDefinition, ScenarioId } from '../types/simulation';
import { scenario1MxN } from './scenario1MxN';
import { scenario2Handshake } from './scenario2Handshake';
import { scenario3ToolCall } from './scenario3ToolCall';
import { scenario4Primitives } from './scenario4Primitives';
import { scenario5ErrorAndTransport } from './scenario5ErrorAndTransport';

export const SCENARIOS: readonly ScenarioDefinition[] = [
  scenario1MxN,
  scenario2Handshake,
  scenario3ToolCall,
  scenario4Primitives,
  scenario5ErrorAndTransport,
] as const;

export function getScenarioById(id: ScenarioId): ScenarioDefinition {
  const found = SCENARIOS.find((scenario) => scenario.id === id);
  if (!found) {
    throw new Error(`Escenario desconocido: ${id}`);
  }
  return found;
}

export {
  MXN_HOSTS,
  MXN_SOURCES,
  calculateMxNMetrics,
  type MxNMetrics,
  type MxNNodeItem,
} from './scenario1MxN';
export {
  ORDER_PRESETS,
  resolveOrderRecord,
  type OrderRecord,
} from './scenario3ToolCall';
export {
  PRIMITIVE_COMPARISON,
  getPrimitiveForStepIndex,
  getStepIndexForPrimitive,
  type PrimitiveComparisonItem,
} from './scenario4Primitives';
