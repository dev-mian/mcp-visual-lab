# MCP Visual Lab

[![Deploy to GitHub Pages](https://github.com/dev-mian/mcp-visual-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/dev-mian/mcp-visual-lab/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Aplicación web interactiva y laboratorio práctico para entender **Model Context Protocol (MCP)** a nivel técnico en menos de 10 minutos: desde el problema $M \times N$ hasta el intercambio real de mensajes JSON-RPC 2.0, sus tres primitivas y los transportes `stdio` y `Streamable HTTP`.

**[Abrir demo en vivo (GitHub Pages)](https://dev-mian.github.io/mcp-visual-lab/)**

<!-- Sustituye la línea siguiente por una captura o GIF real de la app -->
<!-- ![MCP Visual Lab Demo](docs/preview.gif) -->

---

## Qué incluye el proyecto

### Fase 1 — Simulador Interactivo (`/src`)
Interfaz de 3 zonas sincronizadas (controles + diagrama animado de 4 nodos + inspector JSON-RPC 2.0 con tooltips) que recorre 5 escenarios:

1. **El problema $M \times N$ vs. $M + N$:** Matriz interactiva para visualizar cómo MCP actúa como capa estándar entre hosts y fuentes de datos.
2. **Handshake y negociación:** Flujo completo `initialize` → `capabilities` → `notifications/initialized`.
3. **Ciclo completo de una Tool:** Invocación de `get_order_status` con edición en tiempo real de `orderId` e `includeItems`.
4. **Las 3 primitivas cara a cara:** Comparador interactivo entre **Tools** (LLM), **Resources** (Aplicación) y **Prompts** (Usuario).
5. **Manejo de errores y transporte:** Autocorrección del modelo ante `isError: true` y comparativa técnica entre `stdio` (local) y `Streamable HTTP` (remoto).

### Fase 2 — Servidor MCP Real (`/mcp-server-example`)
Servidor MCP funcional en TypeScript con `@modelcontextprotocol/sdk` que implementa las mismas primitivas del simulador (`get_order_status`, `docs://architecture` y `code-review-security`), con soporte para **`stdio`** (para conectar en local con VS Code / Kilo Code) y **`Streamable HTTP`** (puerto `3001`).

---

## Arquitectura

El proyecto sigue una separación estricta entre lógica de dominio y capa de presentación/transporte:

```text
mcp-visual-lab/
├── src/
│   ├── core/                # TypeScript puro (sin React ni DOM): tipos JSON-RPC 2.0, escenarios y máquina de estados
│   └── ui/                  # React + Tailwind: diagrama animado, inspector JSON-RPC y widgets interactivos
├── mcp-server-example/
│   ├── src/domain/          # Reglas de negocio y validación de pedidos (desacoplado del SDK MCP)
│   └── src/mcp/             # Registro de Tools, Resources, Prompts y transportes (stdio / HTTP)
├── SPEC.md                  # Especificación técnica y contratos JSON-RPC 2.0
├── AGENTS.md                # Reglas de arquitectura, TypeScript estricto y testing
└── docker-compose.yml       # Arranque conjunto de frontend (Nginx) + servidor MCP (HTTP)
```

---

## Arranque rápido

### Opción 1: Docker Compose (todo en un comando)
```bash
docker compose up --build
```
- **Simulador web:** `http://localhost:8080`
- **Servidor MCP (`Streamable HTTP`):** `http://localhost:3001`

### Opción 2: Desarrollo local (Frontend)
```bash
npm install
npm run dev
```

### Opción 3: Probar el servidor MCP real por `stdio`
Consulta las instrucciones detalladas y el JSON de configuración para **VS Code / Kilo Code** en [`mcp-server-example/README.md`](./mcp-server-example/README.md).

---

## Calidad y verificación

```bash
# Frontend (/src/core + /src/ui)
npm run typecheck
npm run lint
npm run test
npm run build

# Servidor MCP (/mcp-server-example)
cd mcp-server-example
npm run typecheck
npm run test
npm run build
```
