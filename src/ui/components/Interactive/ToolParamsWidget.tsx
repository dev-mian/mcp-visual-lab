import { SlidersHorizontal } from 'lucide-react';
import { ORDER_PRESETS } from '../../../core';

interface ToolParamsWidgetProps {
  readonly orderId: string;
  readonly includeItems: boolean;
  readonly onChangeOrderId: (orderId: string) => void;
  readonly onChangeIncludeItems: (includeItems: boolean) => void;
}

export function ToolParamsWidget({
  orderId,
  includeItems,
  onChangeOrderId,
  onChangeIncludeItems,
}: ToolParamsWidgetProps) {
  return (
    <section
      aria-label="Parámetros interactivos de la tool get_order_status"
      className="rounded-xl border border-cyan-500/30 bg-slate-900/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-cyan-400"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-200">
              Argumentos en vivo — <code className="font-mono">get_order_status</code>
            </h3>
            <p className="text-xs text-slate-400">
              Cambia los valores para recalcular los payloads de los pasos 1, 3, 4, 5, 6 y 7 sin perder el paso actual.
            </p>
          </div>
        </div>

        <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
          JSON sincronizado en tiempo real
        </span>
      </div>

      <div className="mt-3.5 flex flex-wrap items-end gap-4">
        {/* Input + presets de orderId */}
        <div className="min-w-[220px] flex-1">
          <label
            htmlFor="tool-order-id"
            className="block font-mono text-xs font-medium text-slate-300"
          >
            orderId
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input
              id="tool-order-id"
              type="text"
              value={orderId}
              onChange={(e) => onChangeOrderId(e.target.value)}
              placeholder="ORD-2026-4821"
              className="w-44 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />
            <div className="flex flex-wrap gap-1.5">
              {ORDER_PRESETS.map((preset) => {
                const isSelected = orderId === preset.orderId;
                return (
                  <button
                    key={preset.orderId}
                    type="button"
                    onClick={() => onChangeOrderId(preset.orderId)}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                      isSelected
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {preset.orderId}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Checkbox includeItems */}
        <div className="flex items-center">
          <label
            htmlFor="tool-include-items"
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 transition hover:border-slate-700"
          >
            <input
              id="tool-include-items"
              type="checkbox"
              checked={includeItems}
              onChange={(e) => onChangeIncludeItems(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-cyan-400"
            />
            <span className="font-mono text-xs font-medium text-slate-200">
              includeItems:{' '}
              <strong
                className={
                  includeItems ? 'text-emerald-300' : 'text-amber-300'
                }
              >
                {String(includeItems)}
              </strong>
            </span>
          </label>
        </div>
      </div>
    </section>
  );
}
