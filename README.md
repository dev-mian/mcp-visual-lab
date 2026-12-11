# MCP Visual Lab

[![CI & Deploy to GitHub Pages](https://github.com/dev-mian/mcp-visual-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/dev-mian/mcp-visual-lab/actions/workflows/deploy.yml)
[![Live Demo](https://img.shields.io/badge/demo-GitHub%20Pages-06b6d4?logo=githubpages&logoColor=white)](https://dev-mian.github.io/mcp-visual-lab/)
[![MCP Spec](https://img.shields.io/badge/MCP-rev%202025--03--26-10b981)](https://modelcontextprotocol.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white)](./Dockerfile)

Simulador web interactivo para comprender el **Model Context Protocol (MCP)** paso a paso: arquitectura de 4 nodos, ciclo JSON-RPC 2.0 (revisión `2025-03-26`), primitivas (`Tools`, `Resources`, `Prompts`), manejo de errores (`isError: true`) y transportes (`stdio` vs. `Streamable HTTP`).

**[Abrir demo en vivo en GitHub Pages →](https://dev-mian.github.io/mcp-visual-lab/)**

![Vista previa de MCP Visual Lab — Diagrama animado de protocolo e inspector JSON-RPC 2.0 en vivo](./docs/preview.png)

---

## Escenarios interactivos

| # | Escenario | Qué demuestra | Interactividad clave |
| :---: | :--- | :--- | :--- |
| **1** | **El problema $M \times N$ vs. $M + N$** | Por qué MCP actúa como el "USB-C de la IA" eliminando integraciones punto a punto. | Matriz interactiva con 4 Hosts y 4 Fuentes, grafo SVG en vivo y conmutador Sin MCP / Con MCP. |
| **2** | **Handshake y Negociación** | Ciclo obligatorio `initialize` → `capabilities` → `notifications/initialized`. | Inspección de `protocolVersion`, `capabilities` y ausencia de `id` en notificaciones JSON-RPC 2.0. |
| **3** | **Ciclo Completo de una Tool** | Flujo extremo a extremo desde el prompt del usuario hasta la consulta SQL y la síntesis del LLM. | Edición en vivo de `orderId` e `includeItems` recalculando los payloads JSON-RPC sin perder el paso. |
| **4** | **Las 3 Primitivas Cara a Cara** | Diferencia de control entre `Tools` (LLM), `Resources` (Aplicación) y `Prompts` (Usuario). | Comparador interactivo de tarjetas sincronizado con `tools/call`, `resources/read` y `prompts/get`. |
| **5** | **Errores (`isError: true`) y Transportes** | Autocorrección del LLM tras error de validación y contraste `stdio` vs. `Streamable HTTP`. | Toggle global de transporte que actualiza diagrama, notas didácticas y tabla comparativa. |

> Navegación completa por botones y teclado (`←`, `→` para cambiar de paso y `Espacio` para `Auto-play / Pausa`), además de tooltips interactivos en las claves JSON-RPC 2.0 y MCP.

---

## Arquitectura (`/src/core` vs `/src/ui`)

El proyecto aplica una separación estricta entre **dominio del protocolo** y **capa de presentación**, reforzada en tiempo de compilación (`tsc --noEmit` con flags estrictas y cero `any`) y en análisis estático (reglas ESLint que bloquean imports de React o APIs del DOM dentro de `src/core/`):

```mermaid
flowchart LR
  subgraph UI["src/ui — Capa de Presentación (React 19 + Tailwind)"]
    direction TB
    HOOK["useSimulation.ts (Hook adaptador + teclado + auto-play)"]
    TOP["TopBar (Escenarios, Transporte, Controles)"]
    DIAG["ProtocolDiagram (4 nodos fijos + paquete animado)"]
    INSP["Inspector (Panel didáctico + JSON-RPC + Tooltips)"]
    WID["Interactive Widgets (M×N, Tool Params, Primitivas, Transportes)"]
    HOOK --> TOP
    HOOK --> DIAG
    HOOK --> INSP
    HOOK --> WID
  end

  subgraph CORE["src/core — Dominio 100% TypeScript Puro (Cero React / DOM)"]
    direction TB
    ENG["simulationEngine.ts (Máquina de estados pura e inmutable)"]
    SCEN["scenarios/ (5 escenarios MCP rev. 2025-03-26)"]
    TYPES["types/ (JSON-RPC 2.0 + MCP uniones discriminadas)"]
    GLOSS["tooltips/jsonRpcGlossary.ts (Glosario didáctico)"]
    ENG --> SCEN
    SCEN --> TYPES
    ENG --> TYPES
  end

  HOOK -- "Dispatch acciones inmutables" --> ENG
  ENG -- "SimulationSnapshot derivado" --> HOOK
  INSP -- "Lookup de tooltips" --> GLOSS
```

- **`src/core/`**: 100% TypeScript puro, testeado de forma aislada con Vitest en entorno `node` (`simulationEngine.test.ts` y `scenarios.test.ts`).
- **`src/ui/`**: Componentes React desacoplados que consumen `src/core/` exclusivamente a través de sus exports públicos y `useSimulation.ts`.

---

## Arranque rápido

### Opción 1: Desarrollo local con Node.js (`npm run dev`)

Requiere Node.js 20+ (recomendado Node 22).

```bash
npm install
npm run dev
```

Disponible en `http://localhost:5173`.

### Opción 2: Con Docker (`docker compose up --build`)

Levanta la build de producción servida por Nginx en un solo comando sin instalar Node.js en el host:

```bash
docker compose up --build
```

Disponible en `http://localhost:8080`. Para detener el contenedor:

```bash
docker compose down
```

---

## Scripts disponibles

```bash
npm run dev        # Servidor local de desarrollo (Vite)
npm run typecheck  # Verificación estricta de TypeScript (tsc --noEmit)
npm run lint       # Análisis estático con ESLint (incluye aislamiento de src/core)
npm run test       # Tests unitarios de dominio + smoke tests de UI (Vitest)
npm run build      # Build de producción (compatible con GitHub Pages y Docker)
```

---

## CI/CD y Despliegue

- **GitHub Pages:** El workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) ejecuta `typecheck`, `lint`, `test` y `build` (con base `/mcp-visual-lab/`) y despliega automáticamente en cada push a `main`.
- **Docker local:** El [`Dockerfile`](./Dockerfile) multi-stage (`node:22-alpine` → `nginx:alpine`) fuerza `VITE_BASE_PATH=/` para servir la SPA desde la raíz en `http://localhost:8080` sin afectar al despliegue en GitHub Pages.
- **Documentación técnica:** Consulta [`SPEC.md`](./SPEC.md) y [`AGENTS.md`](./AGENTS.md) para los detalles completos de diseño y arquitectura.
