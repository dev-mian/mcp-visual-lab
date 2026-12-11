import { useMemo, useState, type ReactNode } from 'react';
import { BookOpen, Check, Copy, Sparkles, X } from 'lucide-react';
import {
  getGlossaryEntry,
  type GlossaryEntry,
  type PayloadView,
} from '../../../core';

interface JsonRpcInspectorProps {
  readonly payload: PayloadView;
}

function collectGlossaryKeys(value: unknown, found: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectGlossaryKeys(item, found);
    }
    return;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      if (getGlossaryEntry(key)) {
        found.add(key);
      }
      collectGlossaryKeys(nested, found);
    }
  }
}

interface JsonNodeProps {
  readonly value: unknown;
  readonly depth: number;
  readonly activeKey: string | null;
  readonly onHoverKey: (key: string | null) => void;
  readonly onSelectKey: (key: string) => void;
}

function renderPrimitive(value: unknown): ReactNode {
  if (typeof value === 'string') {
    return (
      <span className="break-all text-emerald-300">
        &quot;{value}&quot;
      </span>
    );
  }
  if (typeof value === 'number') {
    return <span className="text-amber-300">{value}</span>;
  }
  if (typeof value === 'boolean') {
    return (
      <span
        className={
          value ? 'font-semibold text-rose-300' : 'font-semibold text-sky-300'
        }
      >
        {String(value)}
      </span>
    );
  }
  if (value === null) {
    return <span className="text-slate-500">null</span>;
  }
  return <span className="text-slate-300">{String(value)}</span>;
}

function JsonNode({
  value,
  depth,
  activeKey,
  onHoverKey,
  onSelectKey,
}: JsonNodeProps) {
  const indent = '  '.repeat(depth);
  const childIndent = '  '.repeat(depth + 1);

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-slate-400">[]</span>;
    }
    return (
      <>
        <span className="text-slate-400">[</span>
        {'\n'}
        {value.map((item, idx) => (
          <span key={idx}>
            {childIndent}
            <JsonNode
              value={item}
              depth={depth + 1}
              activeKey={activeKey}
              onHoverKey={onHoverKey}
              onSelectKey={onSelectKey}
            />
            {idx < value.length - 1 && (
              <span className="text-slate-500">,</span>
            )}
            {'\n'}
          </span>
        ))}
        {indent}
        <span className="text-slate-400">]</span>
      </>
    );
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return <span className="text-slate-400">{'{}'}</span>;
    }
    return (
      <>
        <span className="text-slate-400">{'{'}</span>
        {'\n'}
        {entries.map(([key, nested], idx) => {
          const glossary = getGlossaryEntry(key);
          const isSelected = activeKey === key;

          return (
            <span key={key}>
              {childIndent}
              {glossary ? (
                <button
                  type="button"
                  onMouseEnter={() => onHoverKey(key)}
                  onMouseLeave={() => onHoverKey(null)}
                  onFocus={() => onHoverKey(key)}
                  onClick={() => onSelectKey(key)}
                  aria-label={`Ver explicación del campo ${key}`}
                  className={`cursor-help rounded px-0.5 text-left font-mono transition-colors ${
                    isSelected
                      ? 'bg-cyan-500/25 text-cyan-200 underline decoration-cyan-400 decoration-solid underline-offset-4'
                      : 'text-cyan-300 underline decoration-cyan-500/50 decoration-dotted underline-offset-4 hover:bg-cyan-500/15 hover:text-cyan-200'
                  }`}
                >
                  &quot;{key}&quot;
                </button>
              ) : (
                <span className="text-sky-300">&quot;{key}&quot;</span>
              )}
              <span className="text-slate-500">: </span>
              {key === 'isError' && typeof nested === 'boolean' ? (
                <span
                  className={
                    nested
                      ? 'rounded bg-rose-500/20 px-1 font-semibold text-rose-300'
                      : 'rounded bg-emerald-500/20 px-1 font-semibold text-emerald-300'
                  }
                >
                  {String(nested)}
                </span>
              ) : (
                <JsonNode
                  value={nested}
                  depth={depth + 1}
                  activeKey={activeKey}
                  onHoverKey={onHoverKey}
                  onSelectKey={onSelectKey}
                />
              )}
              {idx < entries.length - 1 && (
                <span className="text-slate-500">,</span>
              )}
              {'\n'}
            </span>
          );
        })}
        {indent}
        <span className="text-slate-400">{'}'}</span>
      </>
    );
  }

  return renderPrimitive(value);
}

export function JsonRpcInspector({ payload }: JsonRpcInspectorProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const rawObject =
    payload.kind === 'jsonrpc' ? payload.message : payload.data;

  const formattedJson = useMemo(
    () => JSON.stringify(rawObject, null, 2),
    [rawObject],
  );

  const availableGlossaryKeys = useMemo(() => {
    const keys = new Set<string>();
    collectGlossaryKeys(rawObject, keys);
    return Array.from(keys);
  }, [rawObject]);

  const effectivePinnedKey =
    pinnedKey && availableGlossaryKeys.includes(pinnedKey) ? pinnedKey : null;
  const activeKey = hoveredKey ?? effectivePinnedKey;
  const activeEntry: GlossaryEntry | undefined = activeKey
    ? getGlossaryEntry(activeKey)
    : undefined;

  const handleSelectKey = (key: string) => {
    setPinnedKey((prev) => (prev === key ? null : key));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const isJsonRpc = payload.kind === 'jsonrpc';

  return (
    <section
      aria-label="Inspector JSON-RPC 2.0 en vivo"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
    >
      {/* Cabecera del inspector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              isJsonRpc
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-violet-500/40 bg-violet-500/15 text-violet-200'
            }`}
          >
            {payload.badgeLabel}
          </span>
          {!isJsonRpc && (
            <span className="text-xs text-slate-400">{payload.subtitle}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copiar payload JSON al portapapeles"
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-slate-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-300">Copiado</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copiar JSON</span>
            </>
          )}
        </button>
      </div>

      {/* Bloque JSON con resaltado de sintaxis y claves interactivas */}
      <div className="flex-1 overflow-x-auto p-4">
        <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-slate-200 sm:text-[13px]">
          <code>
            <JsonNode
              value={rawObject}
              depth={0}
              activeKey={activeKey}
              onHoverKey={setHoveredKey}
              onSelectKey={handleSelectKey}
            />
          </code>
        </pre>
      </div>

      {/* Zona de tooltip interactivo / glosario */}
      <div className="border-t border-slate-800 bg-slate-900/70 px-4 py-3">
        {activeEntry ? (
          <div
            role="status"
            data-testid="glossary-tooltip"
            className="rounded-lg border border-cyan-500/40 bg-cyan-950/35 p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-cyan-200">
                  &quot;{activeEntry.key}&quot;
                </span>
                <span className="text-xs font-semibold text-slate-100">
                  {activeEntry.title}
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                  {activeEntry.category}
                </span>
              </div>
              {pinnedKey && (
                <button
                  type="button"
                  onClick={() => setPinnedKey(null)}
                  aria-label="Cerrar explicación fijada"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {activeEntry.description}
            </p>
            {activeEntry.exampleHint && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-cyan-300">
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{activeEntry.exampleHint}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span>
                {availableGlossaryKeys.length > 0
                  ? 'Pasa el ratón o haz clic sobre una clave subrayada para ver su tooltip:'
                  : 'Vista equivalente fuera del protocolo JSON-RPC 2.0.'}
              </span>
            </div>
            {availableGlossaryKeys.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {availableGlossaryKeys.slice(0, 8).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onMouseEnter={() => setHoveredKey(key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() => handleSelectKey(key)}
                    className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-cyan-300 transition hover:border-cyan-500/50 hover:bg-cyan-500/15"
                  >
                    {key}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
