import { CheckSquare, Layers, Network, Square } from 'lucide-react';
import {
  MXN_HOSTS,
  MXN_SOURCES,
  calculateMxNMetrics,
  type MxNMode,
} from '../../../core';

interface MxNMatrixWidgetProps {
  readonly mode: MxNMode;
  readonly activeHostIds: readonly string[];
  readonly activeSourceIds: readonly string[];
  readonly onChangeMode: (mode: MxNMode) => void;
  readonly onToggleHost: (id: string) => void;
  readonly onToggleSource: (id: string) => void;
}

const ROW_Y_COORDS = [38, 92, 146, 200] as const;

export function MxNMatrixWidget({
  mode,
  activeHostIds,
  activeSourceIds,
  onChangeMode,
  onToggleHost,
  onToggleSource,
}: MxNMatrixWidgetProps) {
  const metrics = calculateMxNMetrics(
    activeHostIds.length,
    activeSourceIds.length,
  );
  const isWithMcp = mode === 'with-mcp';

  const activeHostIndices = MXN_HOSTS.map((h, idx) =>
    activeHostIds.includes(h.id) ? idx : -1,
  ).filter((idx) => idx >= 0);

  const activeSourceIndices = MXN_SOURCES.map((s, idx) =>
    activeSourceIds.includes(s.id) ? idx : -1,
  ).filter((idx) => idx >= 0);

  return (
    <section
      aria-label="Simulador interactivo M×N frente a M+N"
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
    >
      {/* Cabecera y conmutador Sin MCP vs Con MCP */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Simulador de Integraciones: M×N vs. M+N
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Activa o desactiva clientes y fuentes de datos para comprobar cómo escala la complejidad.
          </p>
        </div>

        <div
          role="group"
          aria-label="Modo de arquitectura"
          className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1"
        >
          <button
            type="button"
            onClick={() => onChangeMode('without-mcp')}
            aria-pressed={!isWithMcp}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              !isWithMcp
                ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sin MCP (M × N)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('with-mcp')}
            aria-pressed={isWithMcp}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              isWithMcp
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Con MCP (M + N)</span>
          </button>
        </div>
      </div>

      {/* Cuerpo interactivo: Hosts | Grafo SVG | Fuentes */}
      <div className="mt-4 grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
        {/* Columna izquierda: 4 Clientes/Hosts */}
        <div className="space-y-2 lg:col-span-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Clientes / Hosts (M = {metrics.hostCount})
          </p>
          {MXN_HOSTS.map((host) => {
            const active = activeHostIds.includes(host.id);
            return (
              <button
                key={host.id}
                type="button"
                onClick={() => onToggleHost(host.id)}
                aria-pressed={active}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? 'border-sky-500/40 bg-sky-500/10 text-slate-100'
                    : 'border-slate-800 bg-slate-950/60 text-slate-500 hover:border-slate-700'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold">{host.name}</p>
                  <p className="text-[11px] text-slate-400">{host.detail}</p>
                </div>
                {active ? (
                  <CheckSquare
                    className="h-4 w-4 shrink-0 text-sky-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="h-4 w-4 shrink-0 text-slate-600"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Columna central: Grafo SVG dinámico + contador */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90 p-2">
            <svg
              viewBox="0 0 420 238"
              role="img"
              aria-label={
                isWithMcp
                  ? `Grafo con MCP: ${metrics.hostCount} más ${metrics.sourceCount} igual a ${metrics.withMcpConnections} conectores`
                  : `Grafo sin MCP: ${metrics.hostCount} por ${metrics.sourceCount} igual a ${metrics.withoutMcpConnections} integraciones`
              }
              className="h-52 w-full"
            >
              {/* Líneas de conexión */}
              {!isWithMcp
                ? activeHostIndices.flatMap((hIdx) =>
                    activeSourceIndices.map((sIdx) => {
                      const y1 = ROW_Y_COORDS[hIdx] ?? 38;
                      const y2 = ROW_Y_COORDS[sIdx] ?? 38;
                      return (
                        <line
                          key={`mesh-${hIdx}-${sIdx}`}
                          x1={56}
                          y1={y1}
                          x2={364}
                          y2={y2}
                          stroke="#fb7185"
                          strokeOpacity={0.55}
                          strokeWidth={1.6}
                        />
                      );
                    }),
                  )
                : (
                    <>
                      {activeHostIndices.map((hIdx) => {
                        const y1 = ROW_Y_COORDS[hIdx] ?? 38;
                        return (
                          <line
                            key={`mcp-host-${hIdx}`}
                            x1={56}
                            y1={y1}
                            x2={176}
                            y2={119}
                            stroke="#22d3ee"
                            strokeOpacity={0.85}
                            strokeWidth={2}
                            strokeDasharray="6 4"
                            className="animate-dash-flow"
                          />
                        );
                      })}
                      {activeSourceIndices.map((sIdx) => {
                        const y2 = ROW_Y_COORDS[sIdx] ?? 38;
                        return (
                          <line
                            key={`mcp-source-${sIdx}`}
                            x1={244}
                            y1={119}
                            x2={364}
                            y2={y2}
                            stroke="#34d399"
                            strokeOpacity={0.85}
                            strokeWidth={2}
                            strokeDasharray="6 4"
                            className="animate-dash-flow"
                          />
                        );
                      })}
                    </>
                  )}

              {/* Nodos de Hosts en el SVG */}
              {MXN_HOSTS.map((host, idx) => {
                const y = ROW_Y_COORDS[idx] ?? 38;
                const active = activeHostIds.includes(host.id);
                return (
                  <g key={host.id}>
                    <circle
                      cx={44}
                      cy={y}
                      r={12}
                      fill={active ? '#0c4a6e' : '#0f172a'}
                      stroke={active ? '#38bdf8' : '#334155'}
                      strokeWidth={2}
                    />
                    <text
                      x={44}
                      y={y + 4}
                      textAnchor="middle"
                      fill={active ? '#e0f2fe' : '#64748b'}
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      H{idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Capa MCP central (solo visible en modo Con MCP) */}
              {isWithMcp && (
                <g>
                  <rect
                    x={168}
                    y={82}
                    width={84}
                    height={74}
                    rx={14}
                    fill="#083344"
                    stroke="#22d3ee"
                    strokeWidth={2}
                  />
                  <text
                    x={210}
                    y={114}
                    textAnchor="middle"
                    fill="#cffafe"
                    fontSize="13"
                    fontWeight="700"
                  >
                    MCP
                  </text>
                  <text
                    x={210}
                    y={132}
                    textAnchor="middle"
                    fill="#67e8f9"
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    JSON-RPC 2.0
                  </text>
                </g>
              )}

              {/* Nodos de Fuentes en el SVG */}
              {MXN_SOURCES.map((source, idx) => {
                const y = ROW_Y_COORDS[idx] ?? 38;
                const active = activeSourceIds.includes(source.id);
                return (
                  <g key={source.id}>
                    <circle
                      cx={376}
                      cy={y}
                      r={12}
                      fill={active ? '#064e3b' : '#0f172a'}
                      stroke={active ? '#34d399' : '#334155'}
                      strokeWidth={2}
                    />
                    <text
                      x={376}
                      y={y + 4}
                      textAnchor="middle"
                      fill={active ? '#d1fae5' : '#64748b'}
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="700"
                    >
                      S{idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Contador en vivo */}
          <div
            data-testid="mxn-counter"
            className={`mt-3 flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs ${
              isWithMcp
                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
            }`}
          >
            <span className="font-mono text-sm font-bold">
              {isWithMcp
                ? `${metrics.hostCount} + ${metrics.sourceCount} = ${metrics.withMcpConnections} conectores estándar`
                : `${metrics.hostCount} × ${metrics.sourceCount} = ${metrics.withoutMcpConnections} integraciones a medida`}
            </span>
            <span className="text-[11px] opacity-90">
              {metrics.savedConnections > 0
                ? `Ahorro con MCP: −${metrics.savedConnections} integraciones`
                : 'Activa más nodos para ver el ahorro cuadrático'}
            </span>
          </div>
        </div>

        {/* Columna derecha: 4 Fuentes de datos */}
        <div className="space-y-2 lg:col-span-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Fuentes / Sistemas (N = {metrics.sourceCount})
          </p>
          {MXN_SOURCES.map((source) => {
            const active = activeSourceIds.includes(source.id);
            return (
              <button
                key={source.id}
                type="button"
                onClick={() => onToggleSource(source.id)}
                aria-pressed={active}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-slate-100'
                    : 'border-slate-800 bg-slate-950/60 text-slate-500 hover:border-slate-700'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold">{source.name}</p>
                  <p className="text-[11px] text-slate-400">{source.detail}</p>
                </div>
                {active ? (
                  <CheckSquare
                    className="h-4 w-4 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="h-4 w-4 shrink-0 text-slate-600"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
