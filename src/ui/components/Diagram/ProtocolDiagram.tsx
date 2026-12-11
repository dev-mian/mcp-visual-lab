import type { CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Cpu,
  Database,
  Globe,
  Plug,
  Radio,
  Server,
  Terminal,
} from 'lucide-react';
import {
  DIAGRAM_NODES,
  TRANSPORT_METADATA,
  type DiagramNodeId,
  type PacketKind,
  type SimulationStep,
  type TransportType,
} from '../../../core';

interface ProtocolDiagramProps {
  readonly step: SimulationStep;
  readonly stepKey: string;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly transport: TransportType;
  readonly onGoToStep: (index: number) => void;
}

const NODE_POSITIONS: Readonly<Record<DiagramNodeId, number>> = {
  host: 12.5,
  client: 37.5,
  server: 62.5,
  external: 87.5,
};

function getNodeIcon(id: DiagramNodeId) {
  switch (id) {
    case 'host':
      return Cpu;
    case 'client':
      return Plug;
    case 'server':
      return Server;
    case 'external':
      return Database;
  }
}

function getPacketStyle(kind: PacketKind): {
  readonly container: string;
  readonly pulseClass: string;
} {
  switch (kind) {
    case 'error':
      return {
        container:
          'border-rose-400/80 bg-rose-950/95 text-rose-100 shadow-lg shadow-rose-950/60',
        pulseClass: 'animate-packet-error-pulse',
      };
    case 'notification':
      return {
        container:
          'border-amber-400/80 bg-amber-950/95 text-amber-100 shadow-lg shadow-amber-950/60',
        pulseClass: 'animate-packet-pulse',
      };
    case 'response':
      return {
        container:
          'border-emerald-400/80 bg-emerald-950/95 text-emerald-100 shadow-lg shadow-emerald-950/60',
        pulseClass: 'animate-packet-pulse',
      };
    case 'external':
      return {
        container:
          'border-indigo-400/80 bg-indigo-950/95 text-indigo-100 shadow-lg shadow-indigo-950/60',
        pulseClass: 'animate-packet-pulse',
      };
    case 'internal':
      return {
        container:
          'border-violet-400/80 bg-violet-950/95 text-violet-100 shadow-lg shadow-violet-950/60',
        pulseClass: 'animate-packet-pulse',
      };
    case 'request':
      return {
        container:
          'border-cyan-400/80 bg-cyan-950/95 text-cyan-100 shadow-lg shadow-cyan-950/60',
        pulseClass: 'animate-packet-pulse',
      };
  }
}

export function ProtocolDiagram({
  step,
  stepKey,
  stepIndex,
  totalSteps,
  transport,
  onGoToStep,
}: ProtocolDiagramProps) {
  const fromPos = NODE_POSITIONS[step.fromNode];
  const toPos = NODE_POSITIONS[step.toNode];
  const isSelfLoop = step.fromNode === step.toNode;
  const isForward = toPos >= fromPos;
  const packetStyle = getPacketStyle(step.packetKind);
  const transportMeta = TRANSPORT_METADATA[transport];

  const minPos = Math.min(fromPos, toPos);
  const maxPos = Math.max(fromPos, toPos);

  const packetCssVars = {
    '--packet-from': `${fromPos}%`,
    '--packet-to': `${toPos}%`,
  } as CSSProperties;

  return (
    <section
      aria-label="Diagrama de arquitectura MCP"
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
    >
      {/* Cabecera del diagrama + barra de progreso de pasos */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Flujo de Protocolo en Vivo
          </h2>
        </div>

        {/* Stepper interactivo de puntos */}
        <div
          className="flex items-center gap-1.5"
          role="tablist"
          aria-label="Pasos del escenario actual"
        >
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const isCurrent = idx === stepIndex;
            const isPast = idx < stepIndex;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Ir al paso ${idx + 1} de ${totalSteps}`}
                onClick={() => onGoToStep(idx)}
                className={`h-2 rounded-full transition-all ${
                  isCurrent
                    ? 'w-7 bg-cyan-400'
                    : isPast
                      ? 'w-2.5 bg-cyan-500/45 hover:bg-cyan-400/70'
                      : 'w-2.5 bg-slate-700 hover:bg-slate-600'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Los 4 nodos fijos */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {DIAGRAM_NODES.map((node) => {
          const Icon = getNodeIcon(node.id);
          const isOrigin = step.fromNode === node.id;
          const isTarget = step.toNode === node.id;
          const isBoth = isOrigin && isTarget;
          const isErrorTarget = isTarget && step.packetKind === 'error';

          let borderClass = 'border-slate-800 bg-slate-950/70 opacity-75';
          if (isErrorTarget) {
            borderClass =
              'border-rose-500/80 bg-rose-950/20 shadow-[0_0_24px_-6px_rgba(244,63,94,0.45)] opacity-100';
          } else if (isBoth || isTarget) {
            borderClass =
              'border-cyan-400/80 bg-cyan-950/20 shadow-[0_0_24px_-6px_rgba(34,211,238,0.45)] opacity-100';
          } else if (isOrigin) {
            borderClass =
              'border-sky-500/60 bg-slate-900 shadow-[0_0_18px_-6px_rgba(56,189,248,0.3)] opacity-100';
          }

          return (
            <div
              key={node.id}
              data-node-id={node.id}
              className={`relative flex flex-col justify-between rounded-xl border p-3.5 transition-all duration-300 ${borderClass}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    isErrorTarget
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : isTarget || isOrigin
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </div>

                {/* Badge de rol en el paso actual */}
                <div className="flex flex-wrap justify-end gap-1">
                  {isBoth ? (
                    <span className="rounded-full border border-violet-400/50 bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
                      Activo
                    </span>
                  ) : (
                    <>
                      {isOrigin && (
                        <span className="rounded-full border border-sky-400/50 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-200">
                          Origen
                        </span>
                      )}
                      {isTarget && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            isErrorTarget
                              ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                              : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                          }`}
                        >
                          Destino
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <h3 className="text-sm font-semibold text-slate-100">
                  {node.label}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">{node.subtitle}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pista de enlaces horizontales + paquete animado (escritorio y tablet >= md) */}
      <div className="relative mt-4 hidden h-24 select-none md:block">
        {/* Línea base de conexión entre los 4 centros */}
        <div
          className="absolute top-[56%] right-[12.5%] left-[12.5%] h-0.5 -translate-y-1/2 bg-slate-800"
          aria-hidden="true"
        />

        {/* Tramo destacado del transporte MCP entre Client (37.5%) y Server (62.5%) */}
        <div
          className={`absolute top-[56%] left-[37.5%] h-1 w-[25%] -translate-y-1/2 rounded-full transition-colors ${
            transport === 'stdio'
              ? 'bg-emerald-500/35'
              : 'bg-cyan-500/35'
          }`}
          aria-hidden="true"
        />

        {/* Tramo activo del paso actual */}
        {!isSelfLoop && (
          <div
            className={`absolute top-[56%] h-1 -translate-y-1/2 rounded-full transition-all duration-500 ${
              step.packetKind === 'error'
                ? 'bg-gradient-to-r from-rose-500/80 to-rose-400'
                : 'bg-gradient-to-r from-sky-400/80 via-cyan-400 to-emerald-400/80'
            }`}
            style={{
              left: `${minPos}%`,
              width: `${maxPos - minPos}%`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Puntos de anclaje bajo cada nodo */}
        {DIAGRAM_NODES.map((node) => {
          const x = NODE_POSITIONS[node.id];
          const isActive = step.fromNode === node.id || step.toNode === node.id;
          return (
            <div
              key={node.id}
              className={`absolute top-[56%] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors ${
                isActive
                  ? step.packetKind === 'error' && step.toNode === node.id
                    ? 'border-rose-400 bg-rose-500'
                    : 'border-cyan-300 bg-cyan-400'
                  : 'border-slate-700 bg-slate-900'
              }`}
              style={{ left: `${x}%` }}
              aria-hidden="true"
            />
          );
        })}

        {/* Etiqueta persistente del transporte en el enlace Client <-> Server (50%) */}
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2"
          data-testid="transport-channel-badge"
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
              transport === 'stdio'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-300'
                : 'border-cyan-500/40 bg-cyan-950/90 text-cyan-300'
            }`}
          >
            {transport === 'stdio' ? (
              <Terminal className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Globe className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{transportMeta.channelBadge}</span>
          </span>
        </div>

        {/* Paquete animado que recorre de fromNode a toNode */}
        <div
          key={stepKey}
          data-testid="animated-packet"
          style={{ ...packetCssVars, left: `${toPos}%` }}
          className="animate-packet-travel absolute top-[22%] z-10"
        >
          <div
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 font-mono text-xs font-semibold ${packetStyle.container} ${packetStyle.pulseClass}`}
          >
            {isSelfLoop ? (
              <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : isForward ? (
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{step.packetLabel}</span>
          </div>
        </div>
      </div>

      {/* Vista compacta de paquete y transporte para pantallas < md */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 md:hidden">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-medium ${packetStyle.container}`}
        >
          {isForward ? (
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{step.packetLabel}</span>
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          Canal MCP: <strong className="text-cyan-300">{transportMeta.channelBadge}</strong>
        </span>
      </div>
    </section>
  );
}
