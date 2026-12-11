import { useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  SCENARIOS,
  createInitialState,
  getSimulationSnapshot,
  simulationReducer,
  type McpPrimitiveType,
  type ScenarioId,
  type SimulationParams,
  type TransportType,
} from '../../core';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    target.isContentEditable
  );
}

export function useSimulation() {
  const [state, dispatch] = useReducer(
    simulationReducer,
    undefined,
    () => createInitialState(),
  );

  const snapshot = useMemo(() => getSimulationSnapshot(state), [state]);

  useEffect(() => {
    if (!state.isPlaying) {
      return undefined;
    }

    const timerId = window.setInterval(() => {
      dispatch({ type: 'NEXT_STEP' });
    }, state.playIntervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [state.isPlaying, state.playIntervalMs]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        dispatch({ type: 'NEXT_STEP' });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        dispatch({ type: 'PREV_STEP' });
      } else if (event.code === 'Space') {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_PLAYING' });
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const nextStep = useCallback(() => dispatch({ type: 'NEXT_STEP' }), []);
  const prevStep = useCallback(() => dispatch({ type: 'PREV_STEP' }), []);
  const goToStep = useCallback(
    (stepIndex: number) => dispatch({ type: 'GO_TO_STEP', stepIndex }),
    [],
  );
  const resetScenario = useCallback(
    () => dispatch({ type: 'RESET_SCENARIO' }),
    [],
  );
  const setScenario = useCallback(
    (scenarioId: ScenarioId) =>
      dispatch({ type: 'SET_SCENARIO', scenarioId }),
    [],
  );
  const setTransport = useCallback(
    (transport: TransportType) =>
      dispatch({ type: 'SET_TRANSPORT', transport }),
    [],
  );
  const setParams = useCallback(
    (params: Partial<SimulationParams>) =>
      dispatch({ type: 'SET_PARAMS', params }),
    [],
  );
  const selectPrimitive = useCallback(
    (primitive: McpPrimitiveType) =>
      dispatch({ type: 'SELECT_PRIMITIVE', primitive }),
    [],
  );
  const toggleMxNHost = useCallback(
    (hostId: string) => dispatch({ type: 'TOGGLE_MXN_HOST', hostId }),
    [],
  );
  const toggleMxNSource = useCallback(
    (sourceId: string) => dispatch({ type: 'TOGGLE_MXN_SOURCE', sourceId }),
    [],
  );
  const togglePlaying = useCallback(
    () => dispatch({ type: 'TOGGLE_PLAYING' }),
    [],
  );

  return {
    snapshot,
    scenarios: SCENARIOS,
    nextStep,
    prevStep,
    goToStep,
    resetScenario,
    setScenario,
    setTransport,
    setParams,
    selectPrimitive,
    toggleMxNHost,
    toggleMxNSource,
    togglePlaying,
  };
}
