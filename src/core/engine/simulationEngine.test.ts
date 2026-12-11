import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  getSimulationSnapshot,
  goToStep,
  nextStep,
  prevStep,
  resetScenario,
  selectPrimitive,
  setParams,
  setScenario,
  setTransport,
  simulationReducer,
  toggleMxNHost,
  toggleMxNSource,
  togglePlaying,
} from './simulationEngine';
import { isJsonRpcRequest, isJsonRpcSuccessResponse } from '../types/jsonrpc';

describe('simulationEngine', () => {
  it('navega con nextStep y prevStep respetando los límites inferiores y superiores', () => {
    let state = createInitialState({ scenarioId: 'handshake' });
    expect(state.stepIndex).toBe(0);

    // No debe quedar en índice negativo
    state = prevStep(state);
    expect(state.stepIndex).toBe(0);

    // Handshake tiene 3 pasos (índices 0, 1, 2)
    state = nextStep(state);
    expect(state.stepIndex).toBe(1);

    state = nextStep(state);
    expect(state.stepIndex).toBe(2);

    // No debe desbordar el límite superior
    state = nextStep(state);
    expect(state.stepIndex).toBe(2);

    state = prevStep(state);
    expect(state.stepIndex).toBe(1);
  });

  it('reinicia el paso a 0 y detiene la reproducción al cambiar de escenario', () => {
    let state = createInitialState({ scenarioId: 'handshake' });
    state = nextStep(state);
    state = togglePlaying(state);
    expect(state.stepIndex).toBe(1);
    expect(state.isPlaying).toBe(true);

    const switched = setScenario(state, 'tool-call');
    expect(switched.scenarioId).toBe('tool-call');
    expect(switched.stepIndex).toBe(0);
    expect(switched.isPlaying).toBe(false);
    // Inmutabilidad: el estado previo no se muta
    expect(state.scenarioId).toBe('handshake');
    expect(state.stepIndex).toBe(1);
  });

  it('preserva el escenario y el paso actual al cambiar el transporte stdio <-> streamable-http', () => {
    let state = createInitialState({ scenarioId: 'tool-call', transport: 'stdio' });
    state = goToStep(state, 3);
    expect(state.stepIndex).toBe(3);

    const remote = setTransport(state, 'streamable-http');
    expect(remote.transport).toBe('streamable-http');
    expect(remote.scenarioId).toBe('tool-call');
    expect(remote.stepIndex).toBe(3);

    const backToLocal = setTransport(remote, 'stdio');
    expect(backToLocal.transport).toBe('stdio');
    expect(backToLocal.scenarioId).toBe('tool-call');
    expect(backToLocal.stepIndex).toBe(3);
  });

  it('regenera payloads del Escenario 3 en tiempo real al actualizar parámetros manteniendo el paso actual', () => {
    let state = createInitialState({ scenarioId: 'tool-call' });
    // Paso 4 (índice 3) = tools/call
    state = goToStep(state, 3);

    const updated = setParams(state, {
      orderId: 'ORD-2026-9910',
      includeItems: false,
    });

    expect(updated.stepIndex).toBe(3);
    expect(updated.scenarioId).toBe('tool-call');

    const callSnapshot = getSimulationSnapshot(updated);
    expect(callSnapshot.currentStep.payload.kind).toBe('jsonrpc');
    if (
      callSnapshot.currentStep.payload.kind === 'jsonrpc' &&
      isJsonRpcRequest(callSnapshot.currentStep.payload.message)
    ) {
      const params = callSnapshot.currentStep.payload.message.params;
      expect(params?.['name']).toBe('get_order_status');
      expect(params?.['arguments']).toEqual({
        orderId: 'ORD-2026-9910',
        includeItems: false,
      });
    } else {
      throw new Error('Se esperaba un JsonRpcRequest en el paso 4 del Escenario 3');
    }

    // Paso 6 (índice 5) = result sin campo items cuando includeItems es false
    const responseState = goToStep(updated, 5);
    const responseSnapshot = getSimulationSnapshot(responseState);
    if (
      responseSnapshot.currentStep.payload.kind === 'jsonrpc' &&
      isJsonRpcSuccessResponse(responseSnapshot.currentStep.payload.message)
    ) {
      const content = responseSnapshot.currentStep.payload.message.result['content'] as Array<{
        type: string;
        text: string;
      }>;
      const parsed = JSON.parse(content[0]?.text ?? '{}') as Record<string, unknown>;
      expect(parsed['orderId']).toBe('ORD-2026-9910');
      expect(parsed['status']).toBe('PROCESSING');
      expect(parsed['items']).toBeUndefined();
    } else {
      throw new Error('Se esperaba un JsonRpcSuccessResponse en el paso 6 del Escenario 3');
    }
  });

  it('detiene auto-play al llegar al último paso y reinicia desde 0 al volver a pulsar play', () => {
    let state = createInitialState({ scenarioId: 'handshake' });
    state = goToStep(state, 1);
    state = togglePlaying(state);
    expect(state.isPlaying).toBe(true);

    // Avanza al último paso (índice 2) -> detiene auto-play automáticamente
    state = nextStep(state);
    expect(state.stepIndex).toBe(2);
    expect(state.isPlaying).toBe(false);

    // Pulsar play en el último paso vuelve a 0 y activa reproducción
    state = togglePlaying(state);
    expect(state.stepIndex).toBe(0);
    expect(state.isPlaying).toBe(true);
  });

  it('gestiona resetScenario, selectPrimitive y toggles de hosts/sources sin vaciar el último elemento', () => {
    let state = createInitialState({ scenarioId: 'primitives' });
    state = selectPrimitive(state, 'resources');
    expect(state.stepIndex).toBe(2);
    expect(state.params.selectedPrimitive).toBe('resources');

    state = selectPrimitive(state, 'prompts');
    expect(state.stepIndex).toBe(4);

    state = resetScenario(state);
    expect(state.stepIndex).toBe(0);
    expect(state.params.selectedPrimitive).toBe('tools');

    // Toggles en Escenario 1: siempre mantiene al menos 1 host y 1 source
    let mxn = createInitialState({ scenarioId: 'mxn' });
    mxn = toggleMxNHost(mxn, 'claude-desktop');
    mxn = toggleMxNHost(mxn, 'ide-kilo');
    mxn = toggleMxNHost(mxn, 'internal-chat');
    expect(mxn.params.activeHostIds).toEqual(['ci-agent']);
    // Intentar desactivar el último no lo elimina
    mxn = toggleMxNHost(mxn, 'ci-agent');
    expect(mxn.params.activeHostIds).toEqual(['ci-agent']);

    mxn = toggleMxNSource(mxn, 'slack');
    expect(mxn.params.activeSourceIds).toHaveLength(3);

    // Reducer cubre las acciones declaradas
    const reduced = simulationReducer(mxn, { type: 'NEXT_STEP' });
    expect(reduced.stepIndex).toBe(1);
  });
});
