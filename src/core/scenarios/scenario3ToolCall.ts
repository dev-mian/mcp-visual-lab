import type { TransportType } from '../types/mcp';
import type { ScenarioDefinition, SimulationParams } from '../types/simulation';

export interface OrderRecord {
  readonly orderId: string;
  readonly status: 'SHIPPED' | 'PROCESSING' | 'DELIVERED';
  readonly eta: string;
  readonly items: readonly string[];
  readonly customerNote: string;
}

export const ORDER_PRESETS: readonly OrderRecord[] = [
  {
    orderId: 'ORD-2026-4821',
    status: 'SHIPPED',
    eta: '2026-12-14',
    items: ['Teclado Mecánico 75%'],
    customerNote: 'En tránsito hacia centro de distribución Madrid.',
  },
  {
    orderId: 'ORD-2026-9910',
    status: 'PROCESSING',
    eta: '2026-12-18',
    items: ['Monitor 4K 27"', 'Brazo Articulado VESA'],
    customerNote: 'Preparando embalaje en almacén central.',
  },
  {
    orderId: 'ORD-2026-7304',
    status: 'DELIVERED',
    eta: '2026-12-09',
    items: ['Hub USB-C 10Gbps', 'Cable Trenzado 2m'],
    customerNote: 'Entregado y firmado en recepción.',
  },
] as const;

export function resolveOrderRecord(orderId: string): OrderRecord {
  const normalized = orderId.trim() || 'ORD-2026-4821';
  const preset = ORDER_PRESETS.find((order) => order.orderId === normalized);
  if (preset) {
    return preset;
  }
  return {
    orderId: normalized,
    status: 'SHIPPED',
    eta: '2026-12-16',
    items: ['Artículo estándar del pedido'],
    customerNote: 'Pedido localizado en el sistema de logística.',
  };
}

function buildSerializedOrderPayload(
  order: OrderRecord,
  includeItems: boolean,
): string {
  if (includeItems) {
    return JSON.stringify({
      orderId: order.orderId,
      status: order.status,
      eta: order.eta,
      items: order.items,
    });
  }
  return JSON.stringify({
    orderId: order.orderId,
    status: order.status,
    eta: order.eta,
  });
}

function buildSpanishStatusLabel(status: OrderRecord['status']): string {
  switch (status) {
    case 'SHIPPED':
      return 'enviado (SHIPPED)';
    case 'PROCESSING':
      return 'en preparación (PROCESSING)';
    case 'DELIVERED':
      return 'entregado (DELIVERED)';
  }
}

export const scenario3ToolCall: ScenarioDefinition = {
  id: 'tool-call',
  number: 3,
  shortTitle: 'Ciclo de Tool',
  title: 'Ciclo Completo de una Tool (Interactivo)',
  objective:
    'Trazar de extremo a extremo cómo el LLM descubre, decide y ejecuta la tool get_order_status con parámetros dinámicos en vivo.',
  buildSteps(params: SimulationParams, _transport: TransportType) {
    const order = resolveOrderRecord(params.orderId);
    const includeItems = params.includeItems;
    const serializedResult = buildSerializedOrderPayload(order, includeItems);

    const sqlQuery = includeItems
      ? `SELECT o.order_id, o.status, o.eta, array_agg(i.name) AS items\nFROM orders o\nLEFT JOIN order_items i ON i.order_id = o.order_id\nWHERE o.order_id = '${order.orderId}'\nGROUP BY o.order_id;`
      : `SELECT order_id, status, eta\nFROM orders\nWHERE order_id = '${order.orderId}';`;

    const itemsSentence = includeItems
      ? ` Incluye: ${order.items.join(', ')}.`
      : ' (Detalle de artículos omitido porque includeItems es false).';

    return [
      {
        id: 'tool-user-prompt',
        title: '1. Pregunta en lenguaje natural (Usuario → Host)',
        summary: `El usuario pregunta por el pedido ${order.orderId}. El Host recibe el mensaje, pero todavía no tiene los datos actualizados en memoria.`,
        technicalDetail:
          'Este evento ocurre dentro de la aplicación Host antes de enviar ningún mensaje JSON-RPC al servidor MCP.',
        fromNode: 'host',
        toNode: 'host',
        packetLabel: `Prompt: estado de ${order.orderId}`,
        packetKind: 'internal',
        controlActor: 'user',
        controlReason:
          'El usuario expresa su intención en lenguaje natural sin conocer el nombre ni el esquema de la herramienta.',
        usesMcpTransport: false,
        transportNotes: {
          stdio:
            'Aún no hay tráfico en stdin/stdout; el Host procesa la entrada del usuario en su interfaz.',
          'streamable-http':
            'Aún no se realiza ninguna petición HTTP al endpoint /mcp.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'Internal Host Event',
          subtitle: 'Entrada del usuario en el Host (fuera de JSON-RPC)',
          data: {
            event: 'user_message_received',
            prompt: `¿Cuál es el estado del pedido ${order.orderId}?`,
            configuredArgumentsPreview: {
              orderId: order.orderId,
              includeItems,
            },
          },
        },
      },
      {
        id: 'tool-discovery-list',
        title: '2. Descubrimiento de herramientas (tools/list)',
        summary:
          'El MCP Client consulta tools/list al servidor para obtener el catálogo de herramientas disponibles junto con su JSON Schema (inputSchema).',
        technicalDetail:
          'El servidor devuelve la definición de get_order_status (orderId: string, includeItems: boolean). El Host inyecta este esquema en el prompt del sistema del LLM.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'tools/list (id: 2)',
        packetKind: 'request',
        controlActor: 'app',
        controlReason:
          'La aplicación (Host) descubre y cachea las herramientas disponibles para exponerlas al modelo.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'El cliente escribe tools/list en stdin y recibe la lista completa de schemas por stdout.',
          'streamable-http':
            'POST /mcp con cabecera Mcp-Session-Id; el servidor devuelve el catálogo JSON en la respuesta HTTP.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request',
          message: {
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/list',
          },
        },
      },
      {
        id: 'tool-llm-decision',
        title: '3. Decisión de invocación (Host / LLM)',
        summary:
          'El LLM analiza la pregunta del usuario y el inputSchema de get_order_status, decidiendo emitir una llamada estructurada en lugar de alucinar una respuesta.',
        technicalDetail:
          'El modelo nunca ejecuta código directamente: solo propone el nombre de la tool y los argumentos estructurados al Host.',
        fromNode: 'host',
        toNode: 'client',
        packetLabel: `LLM elige get_order_status(${order.orderId})`,
        packetKind: 'internal',
        controlActor: 'llm',
        controlReason:
          'Las Tools son controladas por el modelo: el LLM decide cuándo invocarlas y con qué argumentos.',
        usesMcpTransport: false,
        transportNotes: {
          stdio:
            'Razonamiento interno del LLM dentro del Host; el Host puede solicitar confirmación al usuario antes de reenviar al cliente MCP.',
          'streamable-http':
            'Razonamiento interno del LLM; el Host valida permisos locales antes de emitir el POST /mcp.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'Internal Host Event',
          subtitle: 'Tool use estructurado generado por el LLM (previo a JSON-RPC)',
          data: {
            event: 'llm_tool_call_selected',
            selectedTool: 'get_order_status',
            matchedSchemaFields: ['orderId', 'includeItems'],
            proposedArguments: {
              orderId: order.orderId,
              includeItems,
            },
            hostPolicyCheck: 'approved',
          },
        },
      },
      {
        id: 'tool-call-request',
        title: '4. Invocación tools/call (Client → Server)',
        summary:
          'El MCP Client empaqueta la decisión del LLM en una petición estándar JSON-RPC 2.0 tools/call con id: 3 y los argumentos actuales.',
        technicalDetail:
          'Modifica orderId o includeItems en el panel interactivo para ver cómo cambia este payload JSON-RPC en tiempo real.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: `tools/call: get_order_status (id: 3)`,
        packetKind: 'request',
        controlActor: 'llm',
        controlSecondaryActor: 'app',
        controlReason:
          'El LLM decidió la invocación y sus argumentos; la Aplicación (Host/Client) aprueba y ejecuta el envío sobre el protocolo.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Mensaje serializado en una línea JSON hacia el proceso hijo orders-mcp-server por stdin.',
          'streamable-http':
            'POST /mcp autenticado con Bearer token y Mcp-Session-Id; puede recibir progreso vía SSE si la tool tarda.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request',
          message: {
            jsonrpc: '2.0',
            id: 3,
            method: 'tools/call',
            params: {
              name: 'get_order_status',
              arguments: {
                orderId: order.orderId,
                includeItems,
              },
            },
          },
        },
      },
      {
        id: 'tool-external-query',
        title: '5. Consulta real al sistema externo (Server → BD)',
        summary: `El MCP Server valida los parámetros y ejecuta la consulta SQL parametrizada en PostgreSQL para el pedido ${order.orderId}.`,
        technicalDetail:
          'Esta comunicación ocurre con el protocolo nativo del sistema externo (SQL/REST), completamente oculto para el LLM y el Host.',
        fromNode: 'server',
        toNode: 'external',
        packetLabel: includeItems ? 'SQL SELECT + JOIN items' : 'SQL SELECT orders',
        packetKind: 'external',
        controlActor: 'server',
        controlReason:
          'El MCP Server gestiona credenciales, timeouts y consultas contra la base de datos o API externa.',
        usesMcpTransport: false,
        transportNotes: {
          stdio:
            'El subproceso local usa sus credenciales de entorno para conectar con la BD o API configurada.',
          'streamable-http':
            'El servidor remoto consulta la BD privada dentro de su VPC sin exponer credenciales al cliente.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'External System Query',
          subtitle: 'Consulta nativa a PostgreSQL ejecutada por el MCP Server',
          data: {
            system: 'PostgreSQL (orders_db)',
            query: sqlQuery,
            bindParams: [order.orderId],
            includeItemsJoin: includeItems,
            rowsReturned: 1,
            latencyMs: 18,
          },
        },
      },
      {
        id: 'tool-call-response',
        title: '6. Resultado estructurado de la Tool (Server → Client)',
        summary:
          'El MCP Server envuelve el registro obtenido en result.content como un bloque de texto y marca isError: false.',
        technicalDetail:
          'Al cambiar el checkbox includeItems, observa cómo el campo "items" aparece o desaparece dentro de result.content[0].text.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: isError: false (id: 3)',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server devuelve un resultado tipado correlacionado con id: 3 para que el Host lo entregue al LLM.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Respuesta JSON-RPC emitida por stdout y parseada por el MCP Client del Host.',
          'streamable-http':
            'Devuelta como JSON en HTTP 200 OK (o evento final del stream SSE de la petición POST /mcp).',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response',
          message: {
            jsonrpc: '2.0',
            id: 3,
            result: {
              content: [
                {
                  type: 'text',
                  text: serializedResult,
                },
              ],
              isError: false,
            },
          },
        },
      },
      {
        id: 'tool-llm-final-answer',
        title: '7. Respuesta final al usuario (Host / LLM)',
        summary:
          'El Host añade el resultado de la tool al contexto de la conversación y el LLM redacta una respuesta clara y verificada para el usuario.',
        technicalDetail:
          'El usuario recibe datos reales del sistema externo sin haber tenido que consultar la base de datos manualmente.',
        fromNode: 'client',
        toNode: 'host',
        packetLabel: 'Síntesis en lenguaje natural',
        packetKind: 'internal',
        controlActor: 'llm',
        controlReason:
          'El LLM interpreta el bloque content recibido del servidor y genera la respuesta final.',
        usesMcpTransport: false,
        transportNotes: {
          stdio:
            'El ciclo MCP ha concluido; el proceso hijo queda en espera de nuevas peticiones por stdin.',
          'streamable-http':
            'El ciclo MCP ha concluido; la sesión Mcp-Session-Id permanece activa para llamadas posteriores.',
        },
        payload: {
          kind: 'non-protocol',
          badgeLabel: 'Internal Host Event',
          subtitle: 'Respuesta generada por el LLM para el usuario',
          data: {
            event: 'assistant_response_rendered',
            orderId: order.orderId,
            message: `Tu pedido ${order.orderId} está ${buildSpanishStatusLabel(order.status)} con fecha estimada ${order.eta}.${itemsSentence}`,
            groundedByTool: 'get_order_status',
          },
        },
      },
    ];
  },
};
