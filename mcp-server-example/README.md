# orders-mcp-server — Real MCP Server (Phase 2)

Minimal, production-style **strict TypeScript** MCP server built with `@modelcontextprotocol/sdk` implementing the exact same primitives demonstrated in Phase 1 of **MCP Visual Lab**:

- **Tool `get_order_status`** (`orderId: string`, `includeItems?: boolean`): validates the `ORD-YYYY-NNNN` format and returns sample orders (`ORD-2026-4821`, `ORD-2026-9910`, `ORD-2026-7304`). When given an invalid format, it returns a tool result with `isError: true` and an actionable `ValidationError` message so the LLM can self-correct and retry.
- **Resource `docs://architecture`**: read-only resource (`text/markdown`) returning a technical summary of MCP Visual Lab's architecture.
- **Prompt `code-review-security`**: parameterized template (`language`) returning a structured AppSec code review prompt.

---

## Architecture

```text
mcp-server-example/
├── src/
│   ├── domain/                  # 100% decoupled from @modelcontextprotocol/sdk and HTTP
│   │   ├── orders.ts            # In-memory repository + ORD-YYYY-NNNN validation
│   │   ├── architectureDoc.ts   # Content for docs://architecture
│   │   ├── securityPrompt.ts    # Template builder for code-review-security
│   │   └── domain.test.ts       # Domain unit tests
│   ├── mcp/                     # MCP adapter & transports
│   │   ├── server.ts            # Tools, Resources, and Prompts registration
│   │   ├── transports.ts        # stdio and Streamable HTTP (/mcp + /health) transports
│   │   └── server.integration.test.ts
│   └── index.ts                 # Entry point (MCP_TRANSPORT=stdio | http)
├── Dockerfile                   # Multi-stage node:22-alpine build (port 3001)
└── package.json
```

---

## Local Development & Tests

```bash
cd mcp-server-example
npm install
npm run typecheck
npm run test
npm run build
```

Manual startup:

```bash
# stdio mode (default, for local MCP clients)
npm run start

# Streamable HTTP mode at http://localhost:3001/mcp
npm run start:http
```

---

## Test Locally with VS Code (`stdio` transport)

1. Build the server first:
   ```bash
   cd mcp-server-example && npm install && npm run build
   ```
2. Create or update `.vscode/mcp.json` in your workspace root (replacing the placeholder with the absolute path to this repository):

```json
{
  "servers": {
    "orders-mcp-server": {
      "type": "stdio",
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/mcp-visual-lab/mcp-server-example/dist/index.js"]
    }
  }
}
```

3. Restart MCP servers from the VS Code Command Palette (`MCP: List Servers`) and try:
   - Asking chat: *"What is the status of order `ORD-2026-4821`?"* (or trigger self-correction by passing `"4821"`).
   - Attaching the `docs://architecture` resource.
   - Invoking the `/code-review-security` prompt with `typescript`.

---

## Test Locally with Kilo Code (`stdio` transport)

Add the server to your Kilo Code MCP configuration (`mcp_settings.json` or `.kilocode/mcp.json`):

```json
{
  "mcpServers": {
    "orders-mcp-server": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/mcp-visual-lab/mcp-server-example/dist/index.js"],
      "env": {
        "MCP_TRANSPORT": "stdio"
      }
    }
  }
}
```

> All startup and diagnostic logs are written strictly to `stderr` so the JSON-RPC stream on `stdout` is never corrupted.

---

## Test with Docker (`Streamable HTTP` transport)

From the root of the `mcp-visual-lab` repository:

```bash
docker compose up --build
```

This starts both services:
- **Web Simulator (Phase 1):** `http://localhost:8080`
- **Real MCP Server (Phase 2):** `http://localhost:3001/mcp` (health check at `http://localhost:3001/health`)

Quick health check:

```bash
curl http://localhost:3001/health
```

Configuration for MCP clients supporting **Streamable HTTP** (e.g. `.vscode/mcp.json`):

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

> For security, the HTTP transport validates the `Origin` header (DNS rebinding protection), allowing requests without an `Origin` header (CLI/IDE clients) or from `localhost` / `127.0.0.1`.
