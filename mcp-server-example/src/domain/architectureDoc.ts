export const ARCHITECTURE_RESOURCE_URI = 'docs://architecture' as const;
export const ARCHITECTURE_RESOURCE_MIME_TYPE = 'text/markdown' as const;

export function getArchitectureDocument(): string {
  return `# MCP Visual Lab — Arquitectura Técnica

## Visión general
MCP Visual Lab demuestra el Model Context Protocol (revisión 2025-03-26) en dos fases complementarias:

## Fase 1: Simulador Interactivo Frontend
- **\`src/core/\` (Dominio puro):** 100% TypeScript estricto sin dependencias de React ni del DOM. Contiene tipos discriminados JSON-RPC 2.0, los 5 escenarios didácticos, el glosario de tooltips y la máquina de estados inmutable \`simulationEngine.ts\`.
- **\`src/ui/\` (Presentación):** React 19 + Tailwind CSS conectado a \`src/core/\` únicamente a través del hook adaptador \`useSimulation.ts\`.
- **CI/CD:** Despliegue automatizado a GitHub Pages con \`typecheck\`, \`lint\`, \`test\` y \`build\`.

## Fase 2: Servidor MCP Real (\`/mcp-server-example\`)
- **\`src/domain/\`:** Repositorio de pedidos en memoria y validación de formato \`ORD-YYYY-NNNN\`, completamente desacoplados del SDK de MCP.
- **\`src/mcp/\`:** Registro de las 3 primitivas del protocolo mediante \`@modelcontextprotocol/sdk\`:
  - **Tool** \`get_order_status\` (controlada por el LLM, con errores recuperables \`isError: true\`).
  - **Resource** \`docs://architecture\` (solo lectura, controlada por la aplicación Host).
  - **Prompt** \`code-review-security\` (plantilla parametrizada, controlada por el usuario).
- **Transportes soportados:** \`stdio\` por defecto (subproceso local, logs solo por \`stderr\`) y \`Streamable HTTP\` en \`POST /mcp\` (puerto \`3001\`) cuando \`MCP_TRANSPORT=http\`.
`;
}
