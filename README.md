# MCP Visual Lab

Simulador web interactivo para comprender el **Model Context Protocol (MCP)** paso a paso: arquitectura de 4 nodos, ciclo JSON-RPC 2.0 (revisión `2025-03-26`), primitivas (`Tools`, `Resources`, `Prompts`), manejo de errores (`isError: true`) y transportes (`stdio` vs. `Streamable HTTP`).

## Escenarios incluidos

1. **El problema $M \times N$ vs. $M + N$:** Matriz interactiva para comparar integraciones punto a punto frente a la capa estándar MCP.
2. **Handshake y Negociación de Capacidades:** Ciclo `initialize` → `capabilities` → `notifications/initialized` (sin `id`).
3. **Ciclo Completo de una Tool (Interactivo):** Edición en vivo de `orderId` e `includeItems` con recálculo inmediato de payloads JSON-RPC 2.0.
4. **Las 3 Primitivas Cara a Cara:** Comparador interactivo entre `Tools` (LLM), `Resources` (Aplicación) y `Prompts` (Usuario).
5. **Manejo de Errores (`isError: true`) y Transportes:** Autocorrección del LLM tras validación fallida y comparativa reactiva `stdio` vs. `Streamable HTTP`.

---

## Arranque rápido

### Opción 1: Desarrollo local con Node.js (`npm run dev`)

Requiere Node.js 20+ (recomendado Node 22).

```bash
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

### Opción 2: Con Docker (`docker compose up --build`)

Permite levantar la versión de producción servida por Nginx en un solo comando sin instalar Node.js en el host:

```bash
docker compose up --build
```

La aplicación estará disponible en `http://localhost:8080`.

Para detener el contenedor:

```bash
docker compose down
```

---

## Scripts disponibles

```bash
npm run dev        # Servidor local de desarrollo (Vite)
npm run typecheck  # Verificación estricta de TypeScript (tsc --noEmit)
npm run lint       # Análisis estático con ESLint
npm run test       # Tests unitarios y smoke tests con Vitest
npm run build      # Build de producción (compatible con GitHub Pages y Docker)
```

---

## Arquitectura y despliegue

- **`src/core/`**: Dominio 100% TypeScript puro (tipos estrictos JSON-RPC 2.0 y MCP, máquina de estados inmutable, escenarios y glosario de tooltips). Cero dependencias de React ni del DOM.
- **`src/ui/`**: Capa de presentación en React + Tailwind CSS conectada a `src/core/` mediante `src/ui/hooks/useSimulation.ts`.
- **GitHub Pages:** El workflow `.github/workflows/deploy.yml` ejecuta `typecheck`, `lint`, `test` y `build` (con base `/mcp-visual-lab/`) y despliega automáticamente al hacer push a `main`. En Docker se fuerza `VITE_BASE_PATH=/` para servir desde la raíz en local.
