# AGENTS.md — Reglas de Arquitectura y Flujo de Trabajo

Este archivo define las normas obligatorias para cualquier desarrollador o agente de IA que trabaje en **MCP Visual Lab**. Antes de escribir código, lee `SPEC.md` por completo.

---

## 1. Principios de Arquitectura (Regla de Oro)

### Separación estricta `/src/core` vs `/src/ui`
- **`src/core/` es el núcleo del dominio y del protocolo.**
  - Debe ser **100% TypeScript puro**.
  - **PROHIBIDO** importar `react`, `react-dom`, hooks, librerías de UI o APIs del navegador (`window`, `document`) dentro de `src/core/`.
  - Todas las transiciones de estado deben implementarse como funciones puras e inmutables (sin mutar argumentos ni depender de estado global oculto).
- **`src/ui/` es la capa de presentación.**
  - Consume `src/core/` exclusivamente a través de sus exports públicos y el hook adaptador `src/ui/hooks/useSimulation.ts`.
  - No debe contener lógica de negocio del protocolo ni payloads JSON-RPC hardcodeados dentro de componentes JSX.
  - Si un componente necesita datos de un escenario o tooltip, deben provenir de `src/core/`.

---

## 2. Convenciones de TypeScript
- Configuración obligatoria en `tsconfig.json`:
  - `"strict": true`
  - `"noUncheckedIndexedAccess": true`
  - `"noImplicitReturns": true`
  - `"noUnusedLocals": true`
  - `"noUnusedParameters": true`
- **PROHIBIDO usar `any`.** Usa `unknown` con type guards o tipos discriminados (discriminated unions).
- Modela los mensajes JSON-RPC 2.0 como **uniones discriminadas estrictas** (`JsonRpcRequest | JsonRpcSuccessResponse | JsonRpcErrorResponse | JsonRpcNotification`) para garantizar en tiempo de compilación que una notificación nunca tenga `id` y que una respuesta tenga `result` o `error`, nunca ambos.
- Usa `as const` y tipos literales para identificadores de nodos (`'host' | 'client' | 'server' | 'external'`), actores de control (`'user' | 'app' | 'llm' | 'server'`) y transportes (`'stdio' | 'streamable-http'`).

---

## 3. Estándares de UI y Experiencia Didáctica
- **Idioma de la interfaz:** Español técnico claro, manteniendo los términos propios del protocolo y campos JSON en inglés (`initialize`, `tools/call`, `Streamable HTTP`, `isError`, etc.).
- **Estética:** Diseño limpio, moderno, de alto contraste (tema oscuro por defecto tipo IDE/DevTools, con jerarquía visual clara y sin ruido decorativo).
- **Accesibilidad básica:** Botones con `aria-label`, navegación por teclado (`ArrowLeft`, `ArrowRight`, `Space` para play/pause) sin interferir cuando el foco está en un `<input>` o `<select>`.
- **Responsividad:** Optimizado para escritorio (presentaciones y demos en directo), pero legible y sin desbordamientos horizontales en pantallas de 1024px o menores.

---

## 4. Requisitos de Testing (Vitest)
Todo cambio en `src/core/` debe ir acompañado de tests unitarios:
1. **Motor de simulación (`simulationEngine.test.ts`):**
   - Navegación `nextStep` / `prevStep` respetando límites (no desbordar ni quedar en índices negativos).
   - Cambio de escenario reinicia el paso a `0`.
   - Cambio de transporte (`stdio` ↔ `streamable-http`) preserva el escenario y paso actuales.
   - Actualización de parámetros interactivos (Escenario 3) regenera los payloads manteniendo el paso actual.
2. **Integridad de escenarios (`scenarios.test.ts`):**
   - Existen exactamente 5 escenarios registrados.
   - Cada escenario tiene al menos 1 paso válido con `fromNode` y `toNode` válidos.
   - Todos los mensajes marcados como JSON-RPC cumplen el contrato (`jsonrpc === "2.0"`, notificaciones sin `id`, requests con `id` y `method`).
   - En Escenario 5, el paso de error contiene `result.isError === true` y el paso de recuperación contiene `result.isError === false`.

---

## 5. Scripts y CI/CD
El `package.json` debe exponer siempre estos scripts y todos deben pasar antes de dar una tarea por terminada:
- `npm run dev` — Servidor local de Vite
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint sin warnings críticos
- `npm run test` — `vitest run`
- `npm run build` — Build de producción listo para GitHub Pages

En `vite.config.ts`, configurar `base` de forma compatible con GitHub Pages (usando `process.env.GITHUB_ACTIONS ? '/mcp-visual-lab/' : '/'` o variable de entorno `VITE_BASE_PATH`).

---

## 6. Flujo de Trabajo para Agentes de IA
1. **Planifica antes de codificar:** Al iniciar una fase o bloque grande, resume brevemente los archivos a crear/modificar.
2. **Core primero, UI después:** Implementa y testea `src/core/` antes de conectar los componentes de `src/ui/`.
3. **Verificación obligatoria:** Tras cada bloque implementado, ejecuta `npm run typecheck`, `npm run test` y `npm run build`. Si tienes acceso a navegador integrado, verifica visualmente los 5 escenarios, las animaciones, los tooltips y que no existan errores en consola.
4. **Commits/cambios atómicos:** No mezcles refactorizaciones masivas no solicitadas con nuevas funcionalidades. Mantén cada archivo enfocado y fácil de leer.
