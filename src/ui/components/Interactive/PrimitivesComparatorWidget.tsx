import { Bot, FileText, Layers, MessageSquareCode, User, Wrench } from 'lucide-react';
import {
  PRIMITIVE_COMPARISON,
  type ControlActor,
  type McpPrimitiveType,
} from '../../../core';

interface PrimitivesComparatorWidgetProps {
  readonly activePrimitive: McpPrimitiveType;
  readonly onSelectPrimitive: (primitive: McpPrimitiveType) => void;
}

function getPrimitiveIcon(primitive: McpPrimitiveType) {
  switch (primitive) {
    case 'tools':
      return Wrench;
    case 'resources':
      return FileText;
    case 'prompts':
      return MessageSquareCode;
  }
}

function getControlChip(actor: ControlActor): {
  readonly className: string;
  readonly Icon: typeof Bot;
} {
  switch (actor) {
    case 'llm':
      return {
        className: 'border-violet-500/40 bg-violet-500/15 text-violet-200',
        Icon: Bot,
      };
    case 'app':
      return {
        className: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
        Icon: Layers,
      };
    case 'user':
    case 'server':
      return {
        className: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
        Icon: User,
      };
  }
}

export function PrimitivesComparatorWidget({
  activePrimitive,
  onSelectPrimitive,
}: PrimitivesComparatorWidgetProps) {
  return (
    <section
      aria-label="Comparador interactivo de Tools, Resources y Prompts"
      className="grid grid-cols-1 gap-3 md:grid-cols-3"
    >
      {PRIMITIVE_COMPARISON.map((item) => {
        const isSelected = activePrimitive === item.id;
        const PrimIcon = getPrimitiveIcon(item.id);
        const { className: actorClass, Icon: ActorIcon } = getControlChip(
          item.controlActor,
        );

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPrimitive(item.id)}
            aria-pressed={isSelected}
            className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
              isSelected
                ? 'border-cyan-400/70 bg-cyan-950/25 shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)]'
                : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 hover:bg-slate-900'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                      isSelected
                        ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    <PrimIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-semibold text-slate-100">
                    {item.name}
                  </h3>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${actorClass}`}
                >
                  <ActorIcon className="h-3 w-3" aria-hidden="true" />
                  <span>{item.controlledByLabel}</span>
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                {item.summary}
              </p>
            </div>

            <dl className="mt-3.5 space-y-1.5 border-t border-slate-800/90 pt-3 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Métodos MCP:</dt>
                <dd className="font-mono text-cyan-300">
                  {item.methods.join(', ')}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Analogía:</dt>
                <dd className="font-medium text-slate-200">
                  {item.restAnalogy}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Ejemplo:</dt>
                <dd className="truncate font-mono text-emerald-300">
                  {item.example}
                </dd>
              </div>
            </dl>
          </button>
        );
      })}
    </section>
  );
}
