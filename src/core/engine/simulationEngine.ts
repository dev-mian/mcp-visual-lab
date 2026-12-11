import {
  MXN_HOSTS,
  MXN_SOURCES,
  getPrimitiveForStepIndex,
  getScenarioById,
  getStepIndexForPrimitive,
} from '../scenarios';
import type { McpPrimitiveType, TransportType } from '../types/mcp';
import type {
  ScenarioId,
  SimulationParams,
  SimulationSnapshot,
  SimulationState,
} from '../types/simulation';

export const DEFAULT_PLAY_INTERVAL_MS = 3500;

export function createDefaultParams(): SimulationParams {
  return {
    mxnMode: 'without-mcp',
    activeHostIds: MXN_HOSTS.map((host) => host.id),
    activeSourceIds: MXN_SOURCES.map((source) => source.id),
    orderId: 'ORD-2026-4821',
    includeItems: true,
    selectedPrimitive: 'tools',
  };
}

export function createInitialState(
  overrides?: Partial<SimulationState>,
): SimulationState {
  const defaultState: SimulationState = {
    scenarioId: 'mxn',
    stepIndex: 0,
    transport: 'stdio',
    isPlaying: false,
    playIntervalMs: DEFAULT_PLAY_INTERVAL_MS,
    params: createDefaultParams(),
  };

  if (!overrides) {
    return defaultState;
  }

  return {
    ...defaultState,
    ...overrides,
    params: {
      ...defaultState.params,
      ...overrides.params,
    },
  };
}

function getStepCount(state: SimulationState): number {
  const scenario = getScenarioById(state.scenarioId);
  return scenario.buildSteps(state.params, state.transport).length;
}

function clampStepIndex(index: number, totalSteps: number): number {
  if (totalSteps <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(index, totalSteps - 1));
}

function syncParamsForStep(
  scenarioId: ScenarioId,
  stepIndex: number,
  params: SimulationParams,
): SimulationParams {
  if (scenarioId === 'primitives') {
    return {
      ...params,
      selectedPrimitive: getPrimitiveForStepIndex(stepIndex),
    };
  }
  if (scenarioId === 'mxn') {
    return {
      ...params,
      mxnMode: stepIndex === 0 ? 'without-mcp' : 'with-mcp',
    };
  }
  return params;
}

export function nextStep(state: SimulationState): SimulationState {
  const totalSteps = getStepCount(state);
  const lastIndex = Math.max(0, totalSteps - 1);

  if (state.stepIndex >= lastIndex) {
    return state.isPlaying ? { ...state, isPlaying: false } : state;
  }

  const nextIndex = state.stepIndex + 1;
  const reachedEnd = nextIndex >= lastIndex;

  return {
    ...state,
    stepIndex: nextIndex,
    isPlaying: reachedEnd ? false : state.isPlaying,
    params: syncParamsForStep(state.scenarioId, nextIndex, state.params),
  };
}

export function prevStep(state: SimulationState): SimulationState {
  if (state.stepIndex <= 0) {
    return state;
  }

  const prevIndex = state.stepIndex - 1;
  return {
    ...state,
    stepIndex: prevIndex,
    params: syncParamsForStep(state.scenarioId, prevIndex, state.params),
  };
}

export function goToStep(
  state: SimulationState,
  targetIndex: number,
): SimulationState {
  const totalSteps = getStepCount(state);
  const clamped = clampStepIndex(targetIndex, totalSteps);
  if (clamped === state.stepIndex) {
    return state;
  }

  return {
    ...state,
    stepIndex: clamped,
    params: syncParamsForStep(state.scenarioId, clamped, state.params),
  };
}

export function resetScenario(state: SimulationState): SimulationState {
  return {
    ...state,
    stepIndex: 0,
    isPlaying: false,
    params: syncParamsForStep(state.scenarioId, 0, state.params),
  };
}

export function setScenario(
  state: SimulationState,
  scenarioId: ScenarioId,
): SimulationState {
  if (scenarioId === state.scenarioId) {
    return state;
  }

  return {
    ...state,
    scenarioId,
    stepIndex: 0,
    isPlaying: false,
    params: syncParamsForStep(scenarioId, 0, state.params),
  };
}

export function setTransport(
  state: SimulationState,
  transport: TransportType,
): SimulationState {
  if (transport === state.transport) {
    return state;
  }

  return {
    ...state,
    transport,
  };
}

export function setParams(
  state: SimulationState,
  partialParams: Partial<SimulationParams>,
): SimulationState {
  const nextParams: SimulationParams = {
    ...state.params,
    ...partialParams,
  };

  const nextState: SimulationState = {
    ...state,
    params: nextParams,
  };

  const totalSteps = getStepCount(nextState);
  const clampedStep = clampStepIndex(state.stepIndex, totalSteps);

  return clampedStep === state.stepIndex
    ? nextState
    : { ...nextState, stepIndex: clampedStep };
}

export function selectPrimitive(
  state: SimulationState,
  primitive: McpPrimitiveType,
): SimulationState {
  const targetStep =
    state.scenarioId === 'primitives'
      ? getStepIndexForPrimitive(primitive)
      : state.stepIndex;

  return {
    ...state,
    stepIndex: targetStep,
    isPlaying: false,
    params: {
      ...state.params,
      selectedPrimitive: primitive,
    },
  };
}

export function toggleMxNHost(
  state: SimulationState,
  hostId: string,
): SimulationState {
  const exists = state.params.activeHostIds.includes(hostId);
  if (exists && state.params.activeHostIds.length <= 1) {
    return state;
  }
  const activeHostIds = exists
    ? state.params.activeHostIds.filter((id) => id !== hostId)
    : [...state.params.activeHostIds, hostId];

  return setParams(state, { activeHostIds });
}

export function toggleMxNSource(
  state: SimulationState,
  sourceId: string,
): SimulationState {
  const exists = state.params.activeSourceIds.includes(sourceId);
  if (exists && state.params.activeSourceIds.length <= 1) {
    return state;
  }
  const activeSourceIds = exists
    ? state.params.activeSourceIds.filter((id) => id !== sourceId)
    : [...state.params.activeSourceIds, sourceId];

  return setParams(state, { activeSourceIds });
}

export function setPlaying(
  state: SimulationState,
  isPlaying: boolean,
): SimulationState {
  if (isPlaying === state.isPlaying) {
    return state;
  }
  return {
    ...state,
    isPlaying,
  };
}

export function togglePlaying(state: SimulationState): SimulationState {
  if (state.isPlaying) {
    return { ...state, isPlaying: false };
  }

  const totalSteps = getStepCount(state);
  const atLastStep = state.stepIndex >= Math.max(0, totalSteps - 1);

  const nextIndex = atLastStep ? 0 : state.stepIndex;

  return {
    ...state,
    stepIndex: nextIndex,
    isPlaying: true,
    params: atLastStep
      ? syncParamsForStep(state.scenarioId, 0, state.params)
      : state.params,
  };
}

export function getSimulationSnapshot(
  state: SimulationState,
): SimulationSnapshot {
  const scenario = getScenarioById(state.scenarioId);
  const steps = scenario.buildSteps(state.params, state.transport);
  const safeIndex = clampStepIndex(state.stepIndex, steps.length);
  const currentStep = steps[safeIndex];

  if (!currentStep) {
    throw new Error(
      `El escenario "${scenario.id}" no devolvió pasos válidos para el índice ${safeIndex}.`,
    );
  }

  return {
    state: safeIndex === state.stepIndex ? state : { ...state, stepIndex: safeIndex },
    scenario,
    steps,
    currentStep,
    totalSteps: steps.length,
    canGoPrev: safeIndex > 0,
    canGoNext: safeIndex < steps.length - 1,
  };
}

export type SimulationAction =
  | { readonly type: 'NEXT_STEP' }
  | { readonly type: 'PREV_STEP' }
  | { readonly type: 'GO_TO_STEP'; readonly stepIndex: number }
  | { readonly type: 'RESET_SCENARIO' }
  | { readonly type: 'SET_SCENARIO'; readonly scenarioId: ScenarioId }
  | { readonly type: 'SET_TRANSPORT'; readonly transport: TransportType }
  | { readonly type: 'SET_PARAMS'; readonly params: Partial<SimulationParams> }
  | { readonly type: 'SELECT_PRIMITIVE'; readonly primitive: McpPrimitiveType }
  | { readonly type: 'TOGGLE_MXN_HOST'; readonly hostId: string }
  | { readonly type: 'TOGGLE_MXN_SOURCE'; readonly sourceId: string }
  | { readonly type: 'SET_PLAYING'; readonly isPlaying: boolean }
  | { readonly type: 'TOGGLE_PLAYING' };

export function simulationReducer(
  state: SimulationState,
  action: SimulationAction,
): SimulationState {
  switch (action.type) {
    case 'NEXT_STEP':
      return nextStep(state);
    case 'PREV_STEP':
      return prevStep(state);
    case 'GO_TO_STEP':
      return goToStep(state, action.stepIndex);
    case 'RESET_SCENARIO':
      return resetScenario(state);
    case 'SET_SCENARIO':
      return setScenario(state, action.scenarioId);
    case 'SET_TRANSPORT':
      return setTransport(state, action.transport);
    case 'SET_PARAMS':
      return setParams(state, action.params);
    case 'SELECT_PRIMITIVE':
      return selectPrimitive(state, action.primitive);
    case 'TOGGLE_MXN_HOST':
      return toggleMxNHost(state, action.hostId);
    case 'TOGGLE_MXN_SOURCE':
      return toggleMxNSource(state, action.sourceId);
    case 'SET_PLAYING':
      return setPlaying(state, action.isPlaying);
    case 'TOGGLE_PLAYING':
      return togglePlaying(state);
  }
}
