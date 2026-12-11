import { MCP_PROTOCOL_VERSION, type TransportType } from '../types/mcp';
import type { ScenarioDefinition, SimulationParams } from '../types/simulation';

export const scenario2Handshake: ScenarioDefinition = {
  id: 'handshake',
  number: 2,
  shortTitle: 'Handshake',
  title: 'Handshake y Negociación de Capacidades',
  objective:
    'Mostrar el ciclo de inicialización obligatorio en 3 mensajes antes de invocar cualquier Tool, Resource o Prompt.',
  buildSteps(_params: SimulationParams, _transport: TransportType) {
    return [
      {
        id: 'handshake-initialize-request',
        title: '1. Petición initialize (Client → Server)',
        summary:
          'El MCP Client abre la sesión anunciando la versión del protocolo que soporta (2025-03-26), sus capacidades (roots) y su identidad (clientInfo).',
        technicalDetail:
          'Ninguna operación de negocio (como tools/list o tools/call) está permitida antes de completar este handshake.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'initialize (id: 1)',
        packetKind: 'request',
        controlActor: 'app',
        controlReason:
          'La aplicación (Host) inicia automáticamente la conexión al arrancar o activar un servidor MCP.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'El Host lanza el proceso hijo y escribe esta línea JSON-RPC terminada en \\n por su stdin.',
          'streamable-http':
            'Se envía mediante HTTP POST /mcp con Accept: application/json, text/event-stream (aún sin Mcp-Session-Id).',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request',
          message: {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
              protocolVersion: MCP_PROTOCOL_VERSION,
              capabilities: {
                roots: { listChanged: true },
              },
              clientInfo: {
                name: 'mcp-visual-lab-client',
                version: '1.0.0',
              },
            },
          },
        },
      },
      {
        id: 'handshake-initialize-response',
        title: '2. Respuesta con capabilities (Server → Client)',
        summary:
          'El MCP Server confirma la versión negociada (2025-03-26) y declara explícitamente qué primitivas ofrece: tools, resources y prompts.',
        technicalDetail:
          'El campo id: 1 correlaciona esta respuesta con el initialize original. El cliente solo habilitará funciones que el servidor haya declarado en capabilities.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: capabilities (id: 1)',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server responde anunciando su contrato de capacidades soportadas e identidad (serverInfo).',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'El servidor emite la respuesta JSON-RPC por stdout en una sola línea (los logs van siempre a stderr).',
          'streamable-http':
            'El servidor devuelve HTTP 200 OK e incluye la cabecera Mcp-Session-Id para identificar la sesión en futuras peticiones.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response',
          message: {
            jsonrpc: '2.0',
            id: 1,
            result: {
              protocolVersion: MCP_PROTOCOL_VERSION,
              capabilities: {
                tools: { listChanged: true },
                resources: { subscribe: false, listChanged: true },
                prompts: { listChanged: false },
              },
              serverInfo: {
                name: 'orders-mcp-server',
                version: '1.2.0',
              },
            },
          },
        },
      },
      {
        id: 'handshake-initialized-notification',
        title: '3. Notificación notifications/initialized',
        summary:
          'El MCP Client confirma que ha procesado las capacidades y que la sesión queda oficialmente lista para operar.',
        technicalDetail:
          'Observa la ausencia deliberada del campo "id": en JSON-RPC 2.0, una Notification es unidireccional y el servidor NO debe devolver ninguna respuesta.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'notifications/initialized (sin id)',
        packetKind: 'notification',
        controlActor: 'app',
        controlReason:
          'El MCP Client cierra el handshake en 3 pasos antes de permitir el descubrimiento de herramientas.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Se escribe la notificación por stdin sin esperar respuesta en stdout.',
          'streamable-http':
            'Se envía por POST /mcp con Mcp-Session-Id; el servidor confirma recepción con HTTP 202 Accepted sin cuerpo JSON-RPC.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Notification',
          message: {
            jsonrpc: '2.0',
            method: 'notifications/initialized',
          },
        },
      },
    ];
  },
};
