import { useSimulation } from './ui/hooks/useSimulation';
import { LabLayout } from './ui/layout/LabLayout';
import { TopBar } from './ui/components/TopBar/TopBar';
import { ProtocolDiagram } from './ui/components/Diagram/ProtocolDiagram';
import { DidacticPanel } from './ui/components/Inspector/DidacticPanel';
import { JsonRpcInspector } from './ui/components/Inspector/JsonRpcInspector';
import { MxNMatrixWidget } from './ui/components/Interactive/MxNMatrixWidget';
import { ToolParamsWidget } from './ui/components/Interactive/ToolParamsWidget';
import { PrimitivesComparatorWidget } from './ui/components/Interactive/PrimitivesComparatorWidget';
import { TransportComparisonWidget } from './ui/components/Interactive/TransportComparisonWidget';

export function App() {
  const {
    snapshot,
    scenarios,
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
  } = useSimulation();

  const { state, scenario, currentStep, totalSteps, canGoPrev, canGoNext } =
    snapshot;

  const stepKey = `${state.scenarioId}-${state.stepIndex}-${currentStep.id}`;

  const interactiveWidget = (() => {
    switch (state.scenarioId) {
      case 'mxn':
        return (
          <MxNMatrixWidget
            mode={state.params.mxnMode}
            activeHostIds={state.params.activeHostIds}
            activeSourceIds={state.params.activeSourceIds}
            onChangeMode={(mxnMode) => setParams({ mxnMode })}
            onToggleHost={toggleMxNHost}
            onToggleSource={toggleMxNSource}
          />
        );
      case 'tool-call':
        return (
          <ToolParamsWidget
            orderId={state.params.orderId}
            includeItems={state.params.includeItems}
            onChangeOrderId={(orderId) => setParams({ orderId })}
            onChangeIncludeItems={(includeItems) => setParams({ includeItems })}
          />
        );
      case 'primitives':
        return (
          <PrimitivesComparatorWidget
            activePrimitive={state.params.selectedPrimitive}
            onSelectPrimitive={selectPrimitive}
          />
        );
      default:
        return undefined;
    }
  })();

  const footerWidget =
    state.scenarioId === 'error-transport' ? (
      <TransportComparisonWidget
        activeTransport={state.transport}
        onSelectTransport={setTransport}
      />
    ) : undefined;

  return (
    <LabLayout
      topBar={
        <TopBar
          scenarios={scenarios}
          activeScenarioId={state.scenarioId}
          transport={state.transport}
          stepIndex={state.stepIndex}
          totalSteps={totalSteps}
          isPlaying={state.isPlaying}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
          onSelectScenario={setScenario}
          onSelectTransport={setTransport}
          onPrevStep={prevStep}
          onNextStep={nextStep}
          onTogglePlaying={togglePlaying}
          onReset={resetScenario}
        />
      }
      headerBanner={
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/40 px-4 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-xs font-semibold text-cyan-400">
              ESCENARIO {scenario.number}
            </span>
            <h2 className="text-base font-semibold text-slate-50">
              {scenario.title}
            </h2>
          </div>
          <p className="text-xs text-slate-400">{scenario.objective}</p>
        </div>
      }
      diagram={
        <ProtocolDiagram
          step={currentStep}
          stepKey={stepKey}
          stepIndex={state.stepIndex}
          totalSteps={totalSteps}
          transport={state.transport}
          onGoToStep={goToStep}
        />
      }
      interactiveWidget={interactiveWidget}
      didacticPanel={
        <DidacticPanel
          scenario={scenario}
          step={currentStep}
          stepIndex={state.stepIndex}
          totalSteps={totalSteps}
          transport={state.transport}
        />
      }
      jsonInspector={<JsonRpcInspector payload={currentStep.payload} />}
      footerWidget={footerWidget}
    />
  );
}
