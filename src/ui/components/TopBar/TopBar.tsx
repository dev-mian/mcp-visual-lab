import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Pause,
  Play,
  RotateCcw,
  Terminal,
  Workflow,
} from 'lucide-react';
import {
  MCP_PROTOCOL_VERSION,
  TRANSPORT_METADATA,
  type ScenarioDefinition,
  type ScenarioId,
  type TransportType,
} from '../../../core';

interface TopBarProps {
  readonly scenarios: readonly ScenarioDefinition[];
  readonly activeScenarioId: ScenarioId;
  readonly transport: TransportType;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly isPlaying: boolean;
  readonly canGoPrev: boolean;
  readonly canGoNext: boolean;
  readonly onSelectScenario: (id: ScenarioId) => void;
  readonly onSelectTransport: (transport: TransportType) => void;
  readonly onPrevStep: () => void;
  readonly onNextStep: () => void;
  readonly onTogglePlaying: () => void;
  readonly onReset: () => void;
}

export function TopBar({
  scenarios,
  activeScenarioId,
  transport,
  stepIndex,
  totalSteps,
  isPlaying,
  canGoPrev,
  canGoNext,
  onSelectScenario,
  onSelectTransport,
  onPrevStep,
  onNextStep,
  onTogglePlaying,
  onReset,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6">
        {/* Fila 1: Marca, Toggle de Transporte y Controles de Reproducción */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Identidad */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Workflow className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-slate-50">
                  MCP Visual Lab
                </h1>
                <span className="rounded-md border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-cyan-300">
                  rev {MCP_PROTOCOL_VERSION}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Simulador interactivo del Model Context Protocol
              </p>
            </div>
          </div>

          {/* Toggle de Transporte */}
          <div
            role="group"
            aria-label="Selector de transporte MCP"
            className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900 p-1"
          >
            <button
              type="button"
              onClick={() => onSelectTransport('stdio')}
              aria-pressed={transport === 'stdio'}
              aria-label="Seleccionar transporte stdio local"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                transport === 'stdio'
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{TRANSPORT_METADATA.stdio.shortLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTransport('streamable-http')}
              aria-pressed={transport === 'streamable-http'}
              aria-label="Seleccionar transporte Streamable HTTP remoto"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                transport === 'streamable-http'
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{TRANSPORT_METADATA['streamable-http'].shortLabel}</span>
            </button>
          </div>

          {/* Controles de reproducción */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="mr-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-300"
              aria-live="polite"
            >
              Paso <strong className="text-slate-50">{stepIndex + 1}</strong> /{' '}
              {totalSteps}
            </span>

            <button
              type="button"
              onClick={onPrevStep}
              disabled={!canGoPrev}
              aria-label="Paso anterior"
              title="Paso anterior (←)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Anterior</span>
            </button>

            <button
              type="button"
              onClick={onTogglePlaying}
              aria-label={isPlaying ? 'Pausar auto-play' : 'Iniciar auto-play'}
              title="Auto-play / Pausa (Espacio)"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isPlaying
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                  : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pausa</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto-play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onNextStep}
              disabled={!canGoNext}
              aria-label="Paso siguiente"
              title="Paso siguiente (→)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="hidden sm:inline">Siguiente</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label="Reiniciar escenario"
              title="Reiniciar escenario al paso 1"
              className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-700 hover:bg-slate-800 hover:text-slate-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Fila 2: Selector de los 5 escenarios */}
        <nav
          aria-label="Selector de escenarios"
          className="grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {scenarios.map((scenario) => {
            const isActive = scenario.id === activeScenarioId;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario.id)}
                aria-current={isActive ? 'step' : undefined}
                aria-label={`Escenario ${scenario.number}: ${scenario.title}`}
                className={`group flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition ${
                  isActive
                    ? 'border-cyan-500/60 bg-cyan-500/10 text-slate-50 shadow-[0_0_20px_-6px_rgba(34,211,238,0.35)]'
                    : 'border-slate-800/90 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${
                    isActive
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                  }`}
                >
                  {scenario.number}
                </span>
                <span className="truncate text-xs font-medium">
                  {scenario.shortTitle}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
