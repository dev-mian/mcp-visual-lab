# orders-mcp-server — Servidor MCP Real (Fase 2)

Implementación mínima y real en **TypeScript estricto** con `@modelcontextprotocol/sdk` que materializa las mismas primitivas demostradas en el simulador de Fase 1 de **MCP Visual Lab**:

- **Tool `get_order_status`** (`orderId: string`, `includeItems?: boolean`): valida el formato `ORD-YYYY-NNNN` y devuelve pedidos de ejemplo (`ORD-2026-4821`, `ORD-2026-9910`, `ORD-2026-7304`). Ante un formato inválido devuelve un resultado con `isError: true` y un mensaje claro (`ValidationError`) para que el LLM se autocorrija.
- **Resource `docs://architecture`**: recurso de solo lectura (`text/markdown`) con el resumen técnico de MCP Visual Lab.
- **Prompt `code-review-security`**: plantilla parametrizada (`language`) para auditoría de seguridad AppSec.

---

## Arquitectura

```text
mcp-server-example/
├── src/
│   ├── domain/                  # 100% desacoplado de @modelcontextprotocol/sdk y HTTP
│   │   ├── orders.ts            # Repositorio en memoria + validación ORD-YYYY-NNNN
│   │   ├── architectureDoc.ts   # Contenido de docs://architecture
│   │   ├── securityPrompt.ts    # Generador de plantilla code-review-security
│   │   └── domain.test.ts       # Tests unitarios de dominio
│   ├── mcp/                     # Adaptador MCP y transportes
│   │   ├── server.ts            # Registro de Tools, Resources y Prompts
│   │   ├── transports.ts        # Transporte stdio y Streamable HTTP (/mcp + /health)
│   │   └── server.integration.test.ts
│   └── index.ts                 # Punto de entrada (MCP_TRANSPORT=stdio | http)
├── Dockerfile                   # Build multi-stage node:22-alpine (puerto 3001)
└── package.json
```

---

## Desarrollo y tests locales

```bash
cd mcp-server-example
npm install
npm run typecheck
npm run test
npm run build
```

Arranque manual:

```bash
# Modo stdio (por defecto, pensado para clientes MCP locales)
npm run start

# Modo Streamable HTTP en http://localhost:3001/mcp
npm run start:http
```

---

## Probar en local con VS Code (transporte `stdio`)

1. Compila el servidor primero:
   ```bash
   cd mcp-server-example && npm install && npm run build
   ```
2. Crea o añade lo siguiente en `.vscode/mcp.json` en la raíz de tu workspace (ajustando la ruta absoluta a tu repositorio):

```json
{
  "servers": {
    "orders-mcp-server": {
      "type": "stdio",
      "command": "node",
      "args": ["/RUTA/ABSOLUTA/A/mcp-visual-lab/mcp-server-example/dist/index.js"]
    }
  }
}
```

3. Reinicia los servidores MCP desde la paleta de comandos de VS Code (`MCP: List Servers`) y prueba:
   - Preguntar al chat: *"¿Cuál es el estado del pedido `ORD-2026-4821`?"* (o provoca la autocorrección pasando `"4821"`).
   - Adjuntar el recurso `docs://architecture`.
   - Invocar el prompt `/code-review-security` indicando `typescript`.

---

## Probar en local con Kilo Code (transporte `stdio`)

Añade el servidor en tu configuración de MCP de Kilo Code (`mcp_settings.json` o `.kilocode/mcp.json`):

```json
{
  "mcpServers": {
    "orders-mcp-server": {
      "command": "node",
      "args": ["/RUTA/ABSOLUTA/A/mcp-visual-lab/mcp-server-example/dist/index.js"],
      "env": {
        "MCP_TRANSPORT": "stdio"
      }
    }
  }
}
```

> Todos los logs de arranque y diagnóstico del servidor se escriben exclusivamente por `stderr` para no contaminar el flujo JSON-RPC de `stdout`.

---

## Probar con Docker (transporte `Streamable HTTP`)

Desde la raíz del repositorio `mcp-visual-lab`:

```bash
docker compose up --build
```

Esto levanta ambos servicios:
- **Simulador Web (Fase 1):** `http://localhost:8080`
- **Servidor MCP real (Fase 2):** `http://localhost:3001/mcp` (health check en `http://localhost:3001/health`)

Verificación rápida del endpoint de salud:

```bash
curl http://localhost:3001/health
```

Configuración para clientes MCP compatibles con **Streamable HTTP** (ej. `.vscode/mcp.json`):

```json
{
  "servers": {
    "orders-mcp-server-http": {
      "type": "http",
      "url": "http://localhost:3001/mcp"
    }
  }
}
```

> Por seguridad, el transporte HTTP valida la cabecera `Origin` (protección contra DNS rebinding), aceptando peticiones sin `Origin` (clientes CLI/IDE) u orígenes `localhost` / `127.0.0.1`.
