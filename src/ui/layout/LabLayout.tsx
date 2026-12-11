import type { ReactNode } from 'react';
import { Keyboard } from 'lucide-react';

interface LabLayoutProps {
  readonly topBar: ReactNode;
  readonly headerBanner: ReactNode;
  readonly diagram: ReactNode;
  readonly interactiveWidget?: ReactNode;
  readonly didacticPanel: ReactNode;
  readonly jsonInspector: ReactNode;
  readonly footerWidget?: ReactNode;
}

export function LabLayout({
  topBar,
  headerBanner,
  diagram,
  interactiveWidget,
  didacticPanel,
  jsonInspector,
  footerWidget,
}: LabLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      {/* Zona 1: Barra Superior */}
      {topBar}

      {/* Contenido Principal */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5">
        {/* Objetivo del escenario */}
        {headerBanner}

        {/* Zona 2: Diagrama Animado */}
        {diagram}

        {/* Widget interactivo contextual (Escenarios 1, 3, 4) */}
        {interactiveWidget}

        {/* Zona 3: Panel Técnico-Didáctico (Doble Vista) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">{didacticPanel}</div>
          <div className="lg:col-span-7">{jsonInspector}</div>
        </div>

        {/* Widget inferior contextual (Escenario 5: Comparativa de transportes) */}
        {footerWidget}
      </main>

      {/* Pie compacto con atajos de teclado */}
      <footer className="border-t border-slate-900 bg-slate-950/90 py-3">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6">
          <span>
            MCP Visual Lab · Arquitectura limpia{' '}
            <code className="font-mono text-slate-400">src/core</code> ↔{' '}
            <code className="font-mono text-slate-400">src/ui</code>
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atajos:</span>
            </span>
            <span>
              <kbd className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                ←
              </kbd>{' '}
              <kbd className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                →
              </kbd>{' '}
              navegar
            </span>
            <span>
              <kbd className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                Espacio
              </kbd>{' '}
              auto-play
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
