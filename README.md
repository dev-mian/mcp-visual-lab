# MCP Visual Lab

[![Deploy to GitHub Pages](https://github.com/dev-mian/mcp-visual-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/dev-mian/mcp-visual-lab/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Interactive web application and hands-on lab to understand the **Model Context Protocol (MCP)** at a technical level in under 10 minutes: from the $M \times N$ integration problem to real JSON-RPC 2.0 message exchanges, its three primitives, and the `stdio` and `Streamable HTTP` transports.

**[Open Live Demo (GitHub Pages)](https://dev-mian.github.io/mcp-visual-lab/)**

<!-- Replace the line below with a screenshot or GIF of the app -->
<!-- ![MCP Visual Lab Demo](docs/preview.gif) -->

---

## What's Included

### Phase 1 — Interactive Simulator (`/src`)
A 3-zone synchronized interface (controls + animated 4-node diagram + JSON-RPC 2.0 inspector with tooltips) walking through 5 scenarios:

1. **The $M \times N$ vs. $M + N$ Problem:** Interactive matrix showing how MCP acts as a standard layer between hosts and data sources.
2. **Handshake & Capability Negotiation:** Full `initialize` → `capabilities` → `notifications/initialized` lifecycle.
3. **Full Tool Lifecycle:** Invoking `get_order_status` with real-time editing of `orderId` and `includeItems`.
4. **The 3 Primitives Side by Side:** Interactive comparator between **Tools** (LLM-controlled), **Resources** (Application-controlled), and **Prompts** (User-controlled).
5. **Error Handling & Transports:** Model self-correction on `isError: true` and a technical comparison between `stdio` (local) and `Streamable HTTP` (remote).

### Phase 2 — Real MCP Server (`/mcp-server-example`)
A working TypeScript MCP server built with `@modelcontextprotocol/sdk` implementing the exact same primitives as the simulator (`get_order_status`, `docs://architecture`, and `code-review-security`), supporting both **`stdio`** (for local integration with VS Code / Kilo Code) and **`Streamable HTTP`** (port `3001`).

---

## Architecture

The project enforces a strict separation between domain logic and presentation/transport layers:

```text
mcp-visual-lab/
├── src/
│   ├── core/                # Pure TypeScript (no React or DOM): JSON-RPC 2.0 types, scenarios, and state machine
│   └── ui/                  # React + Tailwind: animated diagram, JSON-RPC inspector, and interactive widgets
├── mcp-server-example/
│   ├── src/domain/          # Business rules and order validation (decoupled from the MCP SDK)
│   └── src/mcp/             # Tools, Resources, Prompts registration and transports (stdio / HTTP)
├── SPEC.md                  # Technical specification and JSON-RPC 2.0 contracts
├── AGENTS.md                # Architecture rules, strict TypeScript conventions, and testing requirements
└── docker-compose.yml       # Combined startup for frontend (Nginx) + MCP server (HTTP)
```

---

## Quick Start

### Option 1: Docker Compose (everything in one command)
```bash
docker compose up --build
```
- **Web Simulator:** `http://localhost:8080`
- **MCP Server (`Streamable HTTP`):** `http://localhost:3001`

### Option 2: Local Development (Frontend)
```bash
npm install
npm run dev
```

### Option 3: Test the real MCP Server over `stdio`
See detailed instructions and the JSON configuration for **VS Code / Kilo Code** in [`mcp-server-example/README.md`](./mcp-server-example/README.md).

---

## Quality & Verification

```bash
# Frontend (/src/core + /src/ui)
npm run typecheck
npm run lint
npm run test
npm run build

# MCP Server (/mcp-server-example)
cd mcp-server-example
npm run typecheck
npm run test
npm run build
```
