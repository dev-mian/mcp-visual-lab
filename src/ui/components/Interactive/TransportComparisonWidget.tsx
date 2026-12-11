import { CheckCircle2, Globe, ShieldCheck, Terminal } from 'lucide-react';
import {
  TRANSPORT_METADATA,
  TRANSPORT_TYPES,
  type TransportType,
} from '../../../core';

interface TransportComparisonWidgetProps {
  readonly activeTransport: TransportType;
  readonly onSelectTransport: (transport: TransportType) => void;
}

export function TransportComparisonWidget({
  activeTransport,
  onSelectTransport,
}: TransportComparisonWidgetProps) {
  return (
    <section
      aria-label="Comparativa técnica stdio frente a Streamable HTTP"
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Comparativa de Transportes MCP (reactiva al selector superior)
          </h3>
          <p className="text-xs text-slate-400">
            El contrato JSON-RPC 2.0 no cambia: solo cambia cómo viajan los mensajes entre MCP Client y MCP Server.
          </p>
        </div>
        <span className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-[11px] text-cyan-300">
          Activo: {TRANSPORT_METADATA[activeTransport].shortLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {TRANSPORT_TYPES.map((transportId) => {
          const meta = TRANSPORT_METADATA[transportId];
          const isActive = activeTransport === transportId;
          const isStdio = transportId === 'stdio';

          return (
            <div
              key={transportId}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                isActive
                  ? isStdio
                    ? 'border-emerald-500/60 bg-emerald-950/20 shadow-[0_0_24px_-10px_rgba(16,185,129,0.45)]'
                    : 'border-cyan-500/60 bg-cyan-950/20 shadow-[0_0_24px_-10px_rgba(34,211,238,0.45)]'
                  : 'border-slate-800 bg-slate-950/70 opacity-85 hover:opacity-100'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                        isStdio
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      {isStdio ? (
                        <Terminal className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Globe className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-100">
                        {meta.fullLabel}
                      </h4>
                      <p className="font-mono text-[11px] text-slate-400">
                        {meta.scopeLabel}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTransport(transportId)}
                    aria-pressed={isActive}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                      isActive
                        ? isStdio
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {isActive ? 'Activo' : 'Activar'}
                  </button>
                </div>

                <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                  {meta.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          isStdio ? 'text-emerald-400' : 'text-cyan-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-amber-400"
                      aria-hidden="true"
                    />
                    <span>Seguridad</span>
                  </div>
                  <ul className="mt-1 space-y-1 text-[11px] text-slate-400">
                    {meta.securityNotes.map((note) => (
                      <li key={note}>• {note}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] leading-5 text-slate-300">
                <code>{meta.wireExample}</code>
              </pre>
            </div>
          );
        })}
      </div>
    </section>
  );
}
