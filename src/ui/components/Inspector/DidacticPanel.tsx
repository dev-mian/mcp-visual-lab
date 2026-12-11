import {
  AlertTriangle,
  Bot,
  Globe,
  Info,
  Layers,
  Server,
  Terminal,
  User,
} from 'lucide-react';
import {
  CONTROL_ACTOR_METADATA,
  TRANSPORT_METADATA,
  type ControlActor,
  type ScenarioDefinition,
  type SimulationStep,
  type TransportType,
} from '../../../core';

interface DidacticPanelProps {
  readonly scenario: ScenarioDefinition;
  readonly step: SimulationStep;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly transport: TransportType;
}

function getActorBadgeStyles(actor: ControlActor): string {
  switch (actor) {
    case 'user':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-200';
    case 'app':
      return 'border-sky-500/40 bg-sky-500/15 text-sky-200';
    case 'llm':
      return 'border-violet-500/40 bg-violet-500/15 text-violet-200';
    case 'server':
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';
  }
}

function getActorIcon(actor: ControlActor) {
  switch (actor) {
    case 'user':
      return User;
    case 'app':
      return Layers;
    case 'llm':
      return Bot;
    case 'server':
      return Server;
  }
}

export function DidacticPanel({
  scenario,
  step,
  stepIndex,
  totalSteps,
  transport,
}: DidacticPanelProps) {
  const primaryActor = CONTROL_ACTOR_METADATA[step.controlActor];
  const PrimaryIcon = getActorIcon(step.controlActor);
  const secondaryActor = step.controlSecondaryActor
    ? CONTROL_ACTOR_METADATA[step.controlSecondaryActor]
    : null;
  const SecondaryIcon = step.controlSecondaryActor
    ? getActorIcon(step.controlSecondaryActor)
    : null;

  const transportMeta = TRANSPORT_METADATA[transport];
  const transportNote = step.transportNotes[transport];
  const isErrorStep = step.packetKind === 'error';

  return (
    <article
      aria-label="Explicación didáctica del paso"
      className="flex h-full flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5"
    >
      <div className="space-y-4">
        {/* Contexto de escenario + paso */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md border border-slate-700/80 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-300">
            Escenario {scenario.number} · Paso {stepIndex + 1} de {totalSteps}
          </span>
          {step.usesMcpTransport ? (
            <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
              Mensaje sobre canal MCP
            </span>
          ) : (
            <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[11px] text-slate-300">
              Evento fuera de JSON-RPC
            </span>
          )}
        </div>

        {/* Título y explicación concisa */}
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-50">
            {step.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {step.summary}
          </p>
        </div>

        {/* Detalle técnico destacado */}
        {step.technicalDetail && (
          <div
            className={`flex gap-2.5 rounded-lg border p-3 text-xs leading-relaxed ${
              isErrorStep
                ? 'border-rose-500/35 bg-rose-950/30 text-rose-100'
                : 'border-cyan-500/25 bg-cyan-950/20 text-slate-200'
            }`}
          >
            {isErrorStep ? (
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
                aria-hidden="true"
              />
            ) : (
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
                aria-hidden="true"
              />
            )}
            <p>{step.technicalDetail}</p>
          </div>
        )}

        {/* Badge de Control ("¿Quién decide aquí?") */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            ¿Quién decide aquí?
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getActorBadgeStyles(step.controlActor)}`}
            >
              <PrimaryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{primaryActor.label}</span>
            </span>

            {secondaryActor && SecondaryIcon && step.controlSecondaryActor && (
              <>
                <span className="text-xs text-slate-500">+</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getActorBadgeStyles(step.controlSecondaryActor)}`}
                >
                  <SecondaryIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{secondaryActor.label}</span>
                </span>
              </>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {step.controlReason}
          </p>
        </div>
      </div>

      {/* Nota contextual de transporte */}
      <div
        className={`rounded-lg border p-3.5 transition-colors ${
          transport === 'stdio'
            ? 'border-emerald-500/30 bg-emerald-950/20'
            : 'border-cyan-500/30 bg-cyan-950/20'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {transport === 'stdio' ? (
              <Terminal
                className="h-3.5 w-3.5 text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <Globe
                className="h-3.5 w-3.5 text-cyan-400"
                aria-hidden="true"
              />
            )}
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
              Nota de transporte: {transportMeta.shortLabel}
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            {transportMeta.channelBadge}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {transportNote}
        </p>
      </div>
    </article>
  );
}
