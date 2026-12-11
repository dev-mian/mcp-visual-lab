import type {
  ControlActor,
  McpPrimitiveType,
  TransportType,
} from '../types/mcp';
import type { ScenarioDefinition, SimulationParams } from '../types/simulation';

export interface PrimitiveComparisonItem {
  readonly id: McpPrimitiveType;
  readonly name: string;
  readonly controlActor: ControlActor;
  readonly controlledByLabel: string;
  readonly methods: readonly string[];
  readonly restAnalogy: string;
  readonly example: string;
  readonly summary: string;
  readonly startStepIndex: number;
}

export const PRIMITIVE_COMPARISON: readonly PrimitiveComparisonItem[] = [
  {
    id: 'tools',
    name: 'Tools',
    controlActor: 'llm',
    controlledByLabel: 'LLM (Modelo)',
    methods: ['tools/list', 'tools/call'],
    restAnalogy: 'POST (acciones / efectos)',
    example: 'create_support_ticket',
    summary:
      'Funciones ejecutables con posibles efectos secundarios. El LLM decide invocarlas cuando detecta que las necesita.',
    startStepIndex: 0,
  },
  {
    id: 'resources',
    name: 'Resources',
    controlActor: 'app',
    controlledByLabel: 'Aplicación (Host)',
    methods: ['resources/list', 'resources/read'],
    restAnalogy: 'GET (contexto solo lectura)',
    example: 'file:///docs/architecture.md',
    summary:
      'Fuentes de datos de solo lectura identificadas por URI. La aplicación decide cuándo cargarlas en el contexto.',
    startStepIndex: 2,
  },
  {
    id: 'prompts',
    name: 'Prompts',
    controlActor: 'user',
    controlledByLabel: 'Usuario',
    methods: ['prompts/list', 'prompts/get'],
    restAnalogy: 'Plantillas / Slash commands',
    example: '/code-review-security',
    summary:
      'Flujos y plantillas parametrizadas que el usuario dispara explícitamente desde la interfaz (ej. barra /).',
    startStepIndex: 4,
  },
] as const;

export function getStepIndexForPrimitive(primitive: McpPrimitiveType): number {
  const item = PRIMITIVE_COMPARISON.find((entry) => entry.id === primitive);
  return item ? item.startStepIndex : 0;
}

export function getPrimitiveForStepIndex(stepIndex: number): McpPrimitiveType {
  if (stepIndex >= 4) {
    return 'prompts';
  }
  if (stepIndex >= 2) {
    return 'resources';
  }
  return 'tools';
}

export const scenario4Primitives: ScenarioDefinition = {
  id: 'primitives',
  number: 4,
  shortTitle: '3 Primitivas',
  title: 'Las 3 Primitivas Cara a Cara',
  objective:
    'Clarificar la diferencia fundamental entre Tools, Resources y Prompts, sus métodos JSON-RPC y quién tiene el control en cada caso.',
  buildSteps(_params: SimulationParams, _transport: TransportType) {
    return [
      {
        id: 'primitive-tools-request',
        title: 'Tools — Invocación autónoma (tools/call)',
        summary:
          'El modelo detecta una incidencia de cliente y decide invocar create_support_ticket para ejecutar una acción con efecto en el sistema.',
        technicalDetail:
          'Analogía REST: POST. Las Tools son model-controlled (el LLM elige cuándo llamarlas), aunque el Host puede pedir confirmación humana antes de ejecutarlas.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'tools/call: create_support_ticket',
        packetKind: 'request',
        controlActor: 'llm',
        controlReason:
          'Tools están controladas por el LLM (Modelo): él decide la invocación y sus argumentos según el inputSchema.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Enviado al servidor local por stdin como petición JSON-RPC con id: 9.',
          'streamable-http':
            'POST /mcp con autorización del usuario para permitir operaciones de escritura (POST equivalente).',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request — Tool',
          message: {
            jsonrpc: '2.0',
            id: 9,
            method: 'tools/call',
            params: {
              name: 'create_support_ticket',
              arguments: {
                orderId: 'ORD-2026-4821',
                priority: 'high',
                summary: 'Retraso en entrega de teclado mecánico',
              },
            },
          },
        },
      },
      {
        id: 'primitive-tools-response',
        title: 'Tools — Confirmación de acción (result.content)',
        summary:
          'El MCP Server crea el ticket en el sistema de soporte y devuelve el identificador generado en result.content para que el LLM informe al usuario.',
        technicalDetail:
          'La respuesta siempre incluye content (bloques tipados) e isError para indicar si la acción se ejecutó correctamente.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: ticket SUP-4091 (id: 9)',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server ejecuta el efecto secundario en el sistema externo y devuelve el resultado al cliente.',
        usesMcpTransport: true,
        transportNotes: {
          stdio: 'El servidor devuelve el resultado estructurado por stdout.',
          'streamable-http':
            'El servidor devuelve HTTP 200 OK con el JSON-RPC Response.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response — Tool',
          message: {
            jsonrpc: '2.0',
            id: 9,
            result: {
              content: [
                {
                  type: 'text',
                  text: '{"ticketId":"SUP-4091","status":"OPEN","priority":"high"}',
                },
              ],
              isError: false,
            },
          },
        },
      },
      {
        id: 'primitive-resources-request',
        title: 'Resources — Lectura de contexto (resources/read)',
        summary:
          'La aplicación (Host) solicita leer el documento file:///docs/architecture.md mediante su URI para adjuntarlo al contexto sin efectos secundarios.',
        technicalDetail:
          'Analogía REST: GET. Los Resources son application-controlled: el Host decide cómo mostrarlos, indexarlos o adjuntarlos en la ventana de contexto.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'resources/read (id: 10)',
        packetKind: 'request',
        controlActor: 'app',
        controlReason:
          'Resources están controlados por la Aplicación (Host): el cliente decide qué URIs leer y cuándo adjuntarlas.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'El Host lee documentación o archivos locales expuestos por el servidor stdio de forma segura.',
          'streamable-http':
            'POST /mcp solicitando un recurso remoto (ej. wiki interna, esquema SQL o documento corporativo).',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request — Resource',
          message: {
            jsonrpc: '2.0',
            id: 10,
            method: 'resources/read',
            params: {
              uri: 'file:///docs/architecture.md',
            },
          },
        },
      },
      {
        id: 'primitive-resources-response',
        title: 'Resources — Contenido solo lectura (result.contents)',
        summary:
          'El MCP Server devuelve el contenido del recurso junto con su uri y mimeType (text/markdown) listo para inyectarse como contexto.',
        technicalDetail:
          'A diferencia de tools/call (que usa "content"), resources/read devuelve "contents" con metadatos URI y MIME.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: architecture.md (id: 10)',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server sirve el contenido actualizado en modo solo lectura sin mutar estado.',
        usesMcpTransport: true,
        transportNotes: {
          stdio: 'El archivo leído se serializa en stdout sin abrir sockets.',
          'streamable-http':
            'El recurso remoto viaja cifrado sobre TLS en la respuesta de POST /mcp.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response — Resource',
          message: {
            jsonrpc: '2.0',
            id: 10,
            result: {
              contents: [
                {
                  uri: 'file:///docs/architecture.md',
                  mimeType: 'text/markdown',
                  text: '# Arquitectura\n- Capa core aislada en TypeScript puro\n- Comunicación JSON-RPC 2.0',
                },
              ],
            },
          },
        },
      },
      {
        id: 'primitive-prompts-request',
        title: 'Prompts — Plantilla explícita (prompts/get)',
        summary:
          'El usuario selecciona el comando /code-review-security en la UI del Host y pasa language: "typescript". El cliente pide la plantilla al servidor.',
        technicalDetail:
          'Analogía: Slash commands / plantillas reutilizables. Los Prompts son user-controlled para estandarizar buenas prácticas de equipo.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'prompts/get: code-review-security',
        packetKind: 'request',
        controlActor: 'user',
        controlReason:
          'Prompts están controlados por el Usuario: él los selecciona intencionadamente desde el menú o barra de comandos.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'El IDE pide al servidor MCP local la plantilla de revisión compartida en el repositorio.',
          'streamable-http':
            'El equipo centraliza prompts corporativos en un servidor MCP remoto accesible vía POST /mcp.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request — Prompt',
          message: {
            jsonrpc: '2.0',
            id: 11,
            method: 'prompts/get',
            params: {
              name: 'code-review-security',
              arguments: {
                language: 'typescript',
              },
            },
          },
        },
      },
      {
        id: 'primitive-prompts-response',
        title: 'Prompts — Mensajes expandidos (result.messages)',
        summary:
          'El MCP Server expande la plantilla con el argumento "typescript" y devuelve el array de mensajes estructurados listos para enviar al LLM.',
        technicalDetail:
          'Devolver mensajes tipados permite combinar instrucciones consistentes con recursos embebidos sin que el usuario tenga que copiar y pegar prompts.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: plantilla de auditoría (id: 11)',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server renderiza la plantilla parametrizada y devuelve los mensajes listos para la conversación.',
        usesMcpTransport: true,
        transportNotes: {
          stdio: 'Respuesta rápida por stdout para rellenar el compositor del Host.',
          'streamable-http':
            'Plantilla servida centralmente por HTTP sin necesidad de actualizar cada IDE manualmente.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response — Prompt',
          message: {
            jsonrpc: '2.0',
            id: 11,
            result: {
              description: 'Auditoría de seguridad para código TypeScript',
              messages: [
                {
                  role: 'user',
                  content: {
                    type: 'text',
                    text: 'Revisa el código TypeScript adjunto buscando inyección, validación insuficiente y fugas de secretos.',
                  },
                },
              ],
            },
          },
        },
      },
    ];
  },
};
