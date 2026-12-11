# MCP Visual Lab — Especificación Técnica (`SPEC.md`)

## 1. Visión y Propósito
**MCP Visual Lab** es una aplicación web interactiva diseñada para explicar el funcionamiento técnico del **Model Context Protocol (MCP)** de forma visual, rigurosa y paso a paso.

- **Objetivo didáctico:** Permitir a cualquier desarrollador comprender la arquitectura, el ciclo JSON-RPC 2.0, las primitivas y los transportes de MCP en menos de 10 minutos.
- **Objetivo técnico:** Servir como referencia de arquitectura limpia en frontend (separación estricta dominio/UI, TypeScript estricto, máquina de estados determinista, tests unitarios y CI/CD a GitHub Pages).

---

## 2. Alcance por Fases

### Fase 1: Simulador Interactivo Frontend (Alcance actual)
- Aplicación estática 100% cliente desplegable en **GitHub Pages**.
- Motor de simulación de protocolo MCP (revisión `2025-03-26`, con soporte conceptual para `stdio` y `Streamable HTTP`) aislado en `/src/core`.
- 5 escenarios interactivos con payloads JSON-RPC 2.0 reales, animación de paquetes entre nodos e inspector interactivo con tooltips.
- Sin dependencias de backend ni claves API externas.

### Fase 2: Servidor MCP Real (Futuro / Opcional)
- Directorio `/mcp-server-example` con un servidor MCP mínimo en TypeScript o Go, contenedorizado con Docker y tests de integración, ejecutable en local con VS Code / Kilo Code.

---

## 3. Stack Tecnológico (Fase 1)
- **Framework:** React 19 + Vite
- **Lenguaje:** TypeScript (modo estricto)
- **Estilos:** Tailwind CSS
- **Iconografía:** `lucide-react`
- **Animaciones:** CSS Transitions / SVG animado (sin dependencias pesadas innecesarias)
- **Testing:** Vitest (unit tests sobre `/src/core`) + Testing Library (smoke tests críticos de UI)
- **Calidad y CI/CD:** ESLint, Prettier, GitHub Actions → GitHub Pages

---

## 4. Estructura del Repositorio

```text
mcp-visual-lab/
├── .github/
│   └── workflows/
│       └── deploy.yml             # Lint + Typecheck + Tests + Build + Deploy GH Pages
├── public/
├── src/
│   ├── core/                      # 100% TypeScript puro (CERO imports de React/DOM)
│   │   ├── types/
│   │   │   ├── jsonrpc.ts         # Tipos estrictos JSON-RPC 2.0 (Request, Response, Notification, Error)
│   │   │   ├── mcp.ts             # Tipos MCP (Capabilities, Tool, Resource, Prompt, Transport)
│   │   │   └── simulation.ts      # Tipos de nodos, paquetes, pasos, escenarios y estado
│   │   ├── engine/
│   │   │   ├── simulationEngine.ts # Máquina de estados pura (next, prev, reset, setScenario, setTransport, setParams)
│   │   │   └── simulationEngine.test.ts
│   │   ├── scenarios/
│   │   │   ├── index.ts           # Registro ordenado de los 5 escenarios
│   │   │   ├── scenario1MxN.ts    # M×N vs M+N
│   │   │   ├── scenario2Handshake.ts
│   │   │   ├── scenario3ToolCall.ts
│   │   │   ├── scenario4Primitives.ts
│   │   │   ├── scenario5ErrorAndTransport.ts
│   │   │   └── scenarios.test.ts  # Validación de integridad y contratos JSON-RPC de todos los escenarios
│   │   └── tooltips/
│   │       └── jsonRpcGlossary.ts # Diccionario de tooltips para campos JSON-RPC y MCP
│   ├── ui/                        # Capa de presentación (React + Tailwind)
│   │   ├── hooks/
│   │   │   └── useSimulation.ts   # Adaptador fino entre React y SimulationEngine
│   │   ├── components/
│   │   │   ├── TopBar/            # Selector de escenario, toggle de transporte, controles de reproducción
│   │   │   ├── Diagram/           # 4 nodos fijos, conectores y paquete animado
│   │   │   ├── Inspector/         # Panel didáctico (izq) + Inspector JSON-RPC con tooltips (der)
│   │   │   └── Interactive/       # Widgets específicos (matriz M×N, form de parámetros, comparador primitivas)
│   │   └── layout/
│   │       └── LabLayout.tsx      # Grid principal de 3 zonas sincronizadas
│   ├── App.tsx
│   └── main.tsx
├── AGENTS.md
├── SPEC.md
├── package.json
├── tsconfig.json
└── vite.config.ts                 # Configurado con base dinámica para GitHub Pages
```

---

## 5. Diseño Funcional de la Interfaz (3 Zonas Sincronizadas)

### Zona 1: Barra Superior (Controles)
- **Selector de escenario (1 al 5):** Pestañas o stepper compacto con título corto e indicador de progreso.
- **Selector de transporte:** Toggle `stdio (Local)` vs. `Streamable HTTP (Remoto)`. Al cambiarlo, se actualiza visualmente el canal entre *MCP Client* y *MCP Server* (ej. tuberías `stdin/stdout` vs. `POST /mcp` + cabeceras HTTP) y se refleja en las notas técnicas del paso.
- **Controles de reproducción:** `Anterior`, `Siguiente`, `Auto-play / Pausa` (intervalo configurable, ej. 3.5s por paso), `Reiniciar` e indicador `Paso X / N`.

### Zona 2: Panel Principal (Diagrama Animado)
4 nodos fijos dispuestos horizontalmente (adaptables en pantallas pequeñas):
1. **Host (App / IDE + LLM):** Contiene la interfaz de usuario, el modelo y la lógica de orquestación.
2. **MCP Client:** Componente embebido en el Host que mantiene una conexión 1:1 con un servidor MCP.
3. **MCP Server:** Proceso ligero que expone Tools, Resources y Prompts estandarizados.
4. **Sistema Externo:** Base de datos, API REST/GraphQL o Filesystem local.

**Comportamiento visual en cada paso:**
- El nodo origen y el nodo activo se resaltan con estado visual claro (borde brillante + badge de rol).
- Un paquete animado recorre el enlace exacto entre origen y destino mostrando una etiqueta con el método o acción (ej. `tools/call`, `initialize`, `SQL SELECT`).
- En el enlace **MCP Client ↔ MCP Server**, una etiqueta persistente indica el transporte activo (`stdio: JSON-ND` o `HTTP: POST /mcp + SSE`).

### Zona 3: Panel Técnico-Didáctico (Doble Vista)
- **Izquierda (Explicación y Control):**
  - Título del paso y descripción concisa (2-3 frases técnicas claras).
  - **Badge de Control ("¿Quién decide aquí?"):** `Usuario`, `Aplicación (Host)` o `LLM (Modelo)` con código de color diferenciado.
  - Nota contextual de transporte cuando aplica (qué ocurre en `stdio` vs `Streamable HTTP`).
- **Derecha (Inspector JSON-RPC 2.0 en vivo):**
  - Visualizador de código con resaltado de sintaxis (claves, strings, números, booleanos).
  - **Tooltips interactivos** al pasar el ratón o hacer clic sobre claves estándar: `jsonrpc`, `id`, `method`, `params`, `result`, `error`, `isError`, `protocolVersion`, `capabilities`, `content`.
  - En pasos que no son JSON-RPC (ej. consulta interna a BD o razonamiento del LLM), mostrar la vista equivalente etiquetada claramente (ej. `Internal Host Event` o `External System Query`) para no confundir qué parte pertenece al protocolo MCP y cuál no.
  - Botón rápido para copiar el payload JSON.

---

## 6. Detalle de los 5 Escenarios y Payloads JSON-RPC 2.0

### Escenario 1: El problema $M \times N$ vs. $M + N$
**Objetivo:** Demostrar por qué MCP actúa como el "USB-C de la IA" eliminando integraciones punto a punto.
- **Interactividad específica:** Widget interactivo en el panel principal/superior donde el usuario puede activar o desactivar hasta 4 Clientes/Hosts (ej. Claude Desktop, IDE/Kilo Code, Chat Interno, Agente CI) y 4 Fuentes de Datos (PostgreSQL, GitHub, Slack, Filesystem), alternando entre:
  - **Modo Sin MCP ($M \times N$):** Muestra el grafo en malla y el contador en vivo (`4 × 4 = 16 integraciones a medida`).
  - **Modo Con MCP ($M + N$):** Introduce la capa estándar MCP en el centro y reduce las conexiones (`4 + 4 = 8 conectores estándar`).
- **Pasos guiados (3 pasos):**
  1. Caos $M \times N$: cada combinación cliente-herramienta requiere su propio adaptador y mantenimiento.
  2. Introducción de MCP: los clientes implementan el protocolo una vez; las fuentes exponen un MCP Server una vez.
  3. Desacoplamiento: añadir un nuevo servidor o cambiar de modelo no rompe las integraciones existentes.

---

### Escenario 2: Handshake y Negociación de Capacidades
**Objetivo:** Mostrar el ciclo de inicialización obligatorio antes de intercambiar cualquier operación.

- **Paso 1 — `MCP Client → MCP Server`: `initialize` (Request)** — Control: *Aplicación (Host)*
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-03-26",
    "capabilities": {
      "roots": { "listChanged": true }
    },
    "clientInfo": {
      "name": "mcp-visual-lab-client",
      "version": "1.0.0"
    }
  }
}
```

- **Paso 2 — `MCP Server → MCP Client`: Respuesta con `capabilities` (Response)** — Control: *Aplicación (Server)*
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-03-26",
    "capabilities": {
      "tools": { "listChanged": true },
      "resources": { "subscribe": false, "listChanged": true },
      "prompts": { "listChanged": false }
    },
    "serverInfo": {
      "name": "orders-mcp-server",
      "version": "1.2.0"
    }
  }
}
```

- **Paso 3 — `MCP Client → MCP Server`: `notifications/initialized` (Notification)** — Control: *Aplicación (Host)*
```json
{
  "jsonrpc": "2.0",
  "method": "notifications/initialized"
}
```
*(Destacar en el panel didáctico la ausencia de `id`: en JSON-RPC 2.0, una notificación no espera respuesta).*

---

### Escenario 3: Ciclo Completo de una Tool (Interactivo)
**Objetivo:** Trazar de extremo a extremo cómo el LLM descubre y ejecuta una herramienta con parámetros dinámicos.
- **Interactividad específica:** Controles en vivo para modificar los argumentos de la tool `get_order_status`:
  - `orderId`: selector o input (ej. `"ORD-2026-4821"`, `"ORD-2026-9910"`).
  - `includeItems`: checkbox (`true` / `false`).
  - Al cambiar cualquiera de los dos, los payloads de los pasos 4, 5 y 6 se recalculan en tiempo real sin perder el paso actual.

- **Paso 1 — `Usuario → Host`: Pregunta en lenguaje natural** — Control: *Usuario*
  - Input: *"¿Cuál es el estado del pedido `ORD-2026-4821`?"* (se actualiza con `orderId`).
- **Paso 2 — `MCP Client → MCP Server` y vuelta: `tools/list`** — Control: *Aplicación (Host)*
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list"
}
```
  *(El servidor devuelve la definición de `get_order_status` con su `inputSchema` en JSON Schema, que el Host inyecta en el contexto del LLM).*
- **Paso 3 — `Host (LLM)`: Decisión de invocación** — Control: *LLM (Modelo)*
  - El modelo analiza la pregunta + el `inputSchema` y decide generar una llamada estructurada a `get_order_status` en lugar de responder de memoria.
- **Paso 4 — `MCP Client → MCP Server`: `tools/call`** — Control: *LLM (decisión) / Aplicación (ejecución)*
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "get_order_status",
    "arguments": {
      "orderId": "ORD-2026-4821",
      "includeItems": true
    }
  }
}
```
- **Paso 5 — `MCP Server → Sistema Externo` y vuelta: Consulta real** — Control: *MCP Server*
  - Consulta simulada a PostgreSQL / API interna (fuera de JSON-RPC) que devuelve el registro del pedido.
- **Paso 6 — `MCP Server → MCP Client`: Resultado de la Tool** — Control: *MCP Server*
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"orderId\":\"ORD-2026-4821\",\"status\":\"SHIPPED\",\"eta\":\"2026-12-14\",\"items\":[\"Teclado Mecánico 75%\"]}"
      }
    ],
    "isError": false
  }
}
```
- **Paso 7 — `Host (LLM) → Usuario`: Respuesta final** — Control: *LLM (Modelo)*
  - El LLM sintetiza el JSON recibido en una respuesta clara para el usuario.

---

### Escenario 4: Las 3 Primitivas Cara a Cara
**Objetivo:** Clarificar la diferencia fundamental entre **Tools**, **Resources** y **Prompts**, y quién tiene el control en cada una.
- **Interactividad específica:** Selector de 3 pestañas/tarjetas interactivas que actualizan el diagrama y el inspector JSON-RPC al vuelo:

| Primitiva | Controlada por | Métodos MCP | Analogía REST | Ejemplo en el simulador |
| :--- | :--- | :--- | :--- | :--- |
| **Tools** | **LLM (Modelo)** | `tools/list`, `tools/call` | `POST` (acciones / efectos) | `create_support_ticket` |
| **Resources** | **Aplicación (Host)** | `resources/list`, `resources/read` | `GET` (contexto solo lectura) | `file:///docs/architecture.md` |
| **Prompts** | **Usuario** | `prompts/list`, `prompts/get` | Plantillas / Slash commands | `/code-review-security` |

- **Payloads de ejemplo incluidos:**
  - `resources/read`:
```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "method": "resources/read",
  "params": {
    "uri": "file:///docs/architecture.md"
  }
}
```
  - `prompts/get`:
```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "method": "prompts/get",
  "params": {
    "name": "code-review-security",
    "arguments": {
      "language": "typescript"
    }
  }
}
```

---

### Escenario 5: Manejo de Errores (`isError: true`) y Comparativa de Transportes
**Objetivo:** Mostrar la diferencia entre un error de protocolo JSON-RPC y un error de ejecución de herramienta que permite al LLM autocorregirse, además de contrastar `stdio` frente a `Streamable HTTP`.

- **Paso 1 — `MCP Client → MCP Server`: Llamada con argumento mal formado** — Control: *LLM (Modelo)*
```json
{
  "jsonrpc": "2.0",
  "id": 20,
  "method": "tools/call",
  "params": {
    "name": "get_order_status",
    "arguments": {
      "orderId": "4821"
    }
  }
}
```
- **Paso 2 — `MCP Server → MCP Client`: Fallo controlado con `isError: true`** — Control: *MCP Server*
```json
{
  "jsonrpc": "2.0",
  "id": 20,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "ValidationError: orderId '4821' does not match required format 'ORD-YYYY-NNNN'."
      }
    ],
    "isError": true
  }
}
```
  *(Explicar en el panel didáctico por qué se usa `result` con `isError: true` en lugar de `error` de JSON-RPC `-32602`: así el error vuelve al contexto del LLM como resultado de la herramienta y el modelo puede razonar y reintentar).*
- **Paso 3 — `Host (LLM)`: Autocorrección y reintento** — Control: *LLM (Modelo)*
  - El LLM lee el mensaje de validación y genera una nueva llamada (`id: 21`) con `"orderId": "ORD-2026-4821"`.
- **Paso 4 — `MCP Server → MCP Client`: Recuperación exitosa** — Control: *MCP Server*
  - Respuesta con `"isError": false` y los datos del pedido.
- **Vista comparativa de transporte (siempre accesible en este escenario y reactiva al toggle superior):**
  - **`stdio` (Local):** Subproceso hijo lanzado por el Host, mensajes delimitados por salto de línea en `stdin/stdout`, logs en `stderr`, sin puertos abiertos, hereda permisos del usuario local.
  - **`Streamable HTTP` (Remoto):** Endpoint único (`POST /mcp` + stream SSE opcional), cabecera `Mcp-Session-Id`, autenticación OAuth 2.1 / Bearer token, validación obligatoria de `Origin` (protección contra DNS rebinding) y TLS.

---

## 7. Criterios de Aceptación (Definition of Done — Fase 1)
1. **Aislamiento de capas:** `src/core` compila y pasa el 100% de sus tests en Vitest sin importar `react`, `react-dom` ni APIs del DOM.
2. **Navegación completa:** Los 5 escenarios son navegables paso a paso (`Anterior`, `Siguiente`, `Auto-play`, `Reiniciar`) y mediante atajos de teclado (`←`, `→`, `Space`).
3. **Interactividad real:**
   - Escenario 1 calcula y dibuja dinámicamente $M \times N$ vs $M + N$.
   - Escenario 3 actualiza payloads JSON-RPC en vivo al editar parámetros.
   - Escenario 4 alterna limpiamente entre Tools, Resources y Prompts.
   - El toggle `stdio` vs `Streamable HTTP` actualiza visualmente el diagrama y las notas técnicas en todos los escenarios.
4. **Rigor del inspector:** Todos los payloads JSON-RPC 2.0 son válidos sintácticamente, muestran resaltado de sintaxis y ofrecen tooltips claros en los campos clave.
5. **Calidad y despliegue:** `npm run typecheck`, `npm run lint`, `npm run test` y `npm run build` pasan sin errores, y el workflow de GitHub Actions despliega correctamente en GitHub Pages.
