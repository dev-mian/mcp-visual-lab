import { describe, expect, it } from 'vitest';
import {
  SCENARIOS,
  calculateMxNMetrics,
  getScenarioById,
} from './index';
import { createDefaultParams } from '../engine/simulationEngine';
import {
  DIAGRAM_NODE_IDS,
  MCP_PROTOCOL_VERSION,
  TRANSPORT_TYPES,
  type DiagramNodeId,
} from '../types/mcp';
import {
  isJsonRpcErrorResponse,
  isJsonRpcNotification,
  isJsonRpcRequest,
  isJsonRpcSuccessResponse,
} from '../types/jsonrpc';
import { getGlossaryEntry } from '../tooltips/jsonRpcGlossary';

const validNodeSet = new Set<DiagramNodeId>(DIAGRAM_NODE_IDS);

describe('Integridad de los 5 escenarios MCP', () => {
  it('registra exactamente 5 escenarios numerados del 1 al 5', () => {
    expect(SCENARIOS).toHaveLength(5);
    expect(SCENARIOS.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
  });

  it('cada escenario genera al menos 1 paso válido con nodos y notas de transporte válidas', () => {
    const defaultParams = createDefaultParams();

    for (const transport of TRANSPORT_TYPES) {
      for (const scenario of SCENARIOS) {
        const steps = scenario.buildSteps(defaultParams, transport);
        expect(steps.length).toBeGreaterThanOrEqual(1);

        for (const step of steps) {
          expect(validNodeSet.has(step.fromNode)).toBe(true);
          expect(validNodeSet.has(step.toNode)).toBe(true);
          expect(step.title.trim().length).toBeGreaterThan(0);
          expect(step.summary.trim().length).toBeGreaterThan(0);
          expect(step.transportNotes.stdio.trim().length).toBeGreaterThan(0);
          expect(
            step.transportNotes['streamable-http'].trim().length,
          ).toBeGreaterThan(0);
        }
      }
    }
  });

  it('todos los mensajes JSON-RPC cumplen estrictamente el contrato JSON-RPC 2.0', () => {
    const defaultParams = createDefaultParams();

    for (const scenario of SCENARIOS) {
      const steps = scenario.buildSteps(defaultParams, 'stdio');

      for (const step of steps) {
        if (step.payload.kind !== 'jsonrpc') {
          continue;
        }

        const msg = step.payload.message;
        expect(msg.jsonrpc).toBe('2.0');

        if (isJsonRpcNotification(msg)) {
          expect('id' in msg).toBe(false);
          expect(typeof msg.method).toBe('string');
          expect(msg.method.length).toBeGreaterThan(0);
        } else if (isJsonRpcRequest(msg)) {
          expect(
            typeof msg.id === 'number' || typeof msg.id === 'string',
          ).toBe(true);
          expect(typeof msg.method).toBe('string');
          expect(msg.method.length).toBeGreaterThan(0);
        } else if (isJsonRpcSuccessResponse(msg)) {
          expect(
            typeof msg.id === 'number' || typeof msg.id === 'string',
          ).toBe(true);
          expect(msg.result).toBeDefined();
          expect('error' in msg).toBe(false);
        } else if (isJsonRpcErrorResponse(msg)) {
          expect(msg.error).toBeDefined();
          expect('result' in msg).toBe(false);
        } else {
          throw new Error(`Mensaje JSON-RPC inválido en paso ${step.id}`);
        }
      }
    }
  });

  it('Escenario 1 calcula correctamente M×N vs M+N', () => {
    const metrics = calculateMxNMetrics(4, 4);
    expect(metrics.withoutMcpConnections).toBe(16);
    expect(metrics.withMcpConnections).toBe(8);
    expect(metrics.savedConnections).toBe(8);

    const small = calculateMxNMetrics(3, 2);
    expect(small.withoutMcpConnections).toBe(6);
    expect(small.withMcpConnections).toBe(5);
  });

  it('Escenario 2 negocia la versión 2025-03-26 y cierra con notifications/initialized sin id', () => {
    const scenario = getScenarioById('handshake');
    const steps = scenario.buildSteps(createDefaultParams(), 'stdio');
    expect(steps).toHaveLength(3);

    const initStep = steps[0];
    const notifStep = steps[2];

    expect(initStep?.payload.kind).toBe('jsonrpc');
    if (
      initStep?.payload.kind === 'jsonrpc' &&
      isJsonRpcRequest(initStep.payload.message)
    ) {
      expect(initStep.payload.message.method).toBe('initialize');
      expect(initStep.payload.message.params?.['protocolVersion']).toBe(
        MCP_PROTOCOL_VERSION,
      );
    }

    expect(notifStep?.payload.kind).toBe('jsonrpc');
    if (notifStep?.payload.kind === 'jsonrpc') {
      expect(isJsonRpcNotification(notifStep.payload.message)).toBe(true);
      if (isJsonRpcNotification(notifStep.payload.message)) {
        expect(notifStep.payload.message.method).toBe(
          'notifications/initialized',
        );
        expect('id' in notifStep.payload.message).toBe(false);
      }
    }
  });

  it('Escenario 4 incluye tools/call, resources/read y prompts/get', () => {
    const scenario = getScenarioById('primitives');
    const steps = scenario.buildSteps(createDefaultParams(), 'stdio');
    const methods = steps
      .map((step) =>
        step.payload.kind === 'jsonrpc' && isJsonRpcRequest(step.payload.message)
          ? step.payload.message.method
          : null,
      )
      .filter((m): m is string => m !== null);

    expect(methods).toEqual(['tools/call', 'resources/read', 'prompts/get']);
  });

  it('Escenario 5 incluye result.isError === true en el paso de error y result.isError === false en recuperación', () => {
    const scenario = getScenarioById('error-transport');
    const steps = scenario.buildSteps(createDefaultParams(), 'streamable-http');
    expect(steps).toHaveLength(4);

    const errorStep = steps[1];
    const recoveryStep = steps[3];

    if (
      errorStep?.payload.kind === 'jsonrpc' &&
      isJsonRpcSuccessResponse(errorStep.payload.message)
    ) {
      expect(errorStep.payload.message.result['isError']).toBe(true);
    } else {
      throw new Error('Paso de error en Escenario 5 debe ser JsonRpcSuccessResponse');
    }

    if (
      recoveryStep?.payload.kind === 'jsonrpc' &&
      isJsonRpcSuccessResponse(recoveryStep.payload.message)
    ) {
      expect(recoveryStep.payload.message.result['isError']).toBe(false);
    } else {
      throw new Error(
        'Paso de recuperación en Escenario 5 debe ser JsonRpcSuccessResponse',
      );
    }
  });

  it('el glosario cubre todas las claves estándar de JSON-RPC 2.0 y MCP', () => {
    const requiredKeys = [
      'jsonrpc',
      'id',
      'method',
      'params',
      'result',
      'error',
      'isError',
      'protocolVersion',
      'capabilities',
      'content',
    ];

    for (const key of requiredKeys) {
      const entry = getGlossaryEntry(key);
      expect(entry, `Falta tooltip para "${key}"`).toBeDefined();
      expect(entry?.description.length).toBeGreaterThan(15);
    }
  });
});
