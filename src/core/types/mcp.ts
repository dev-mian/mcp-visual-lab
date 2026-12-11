export const MCP_PROTOCOL_VERSION = '2025-03-26' as const;

export const TRANSPORT_TYPES = ['stdio', 'streamable-http'] as const;
export type TransportType = (typeof TRANSPORT_TYPES)[number];

export const DIAGRAM_NODE_IDS = ['host', 'client', 'server', 'external'] as const;
export type DiagramNodeId = (typeof DIAGRAM_NODE_IDS)[number];

export const CONTROL_ACTORS = ['user', 'app', 'llm', 'server'] as const;
export type ControlActor = (typeof CONTROL_ACTORS)[number];

export const MCP_PRIMITIVES = ['tools', 'resources', 'prompts'] as const;
export type McpPrimitiveType = (typeof MCP_PRIMITIVES)[number];

export interface McpImplementationInfo {
  readonly name: string;
  readonly version: string;
}

export interface McpClientCapabilities {
  readonly roots?: {
    readonly listChanged?: boolean;
  };
  readonly sampling?: Readonly<Record<string, never>>;
}

export interface McpServerCapabilities {
  readonly tools?: {
    readonly listChanged?: boolean;
  };
  readonly resources?: {
    readonly subscribe?: boolean;
    readonly listChanged?: boolean;
  };
  readonly prompts?: {
    readonly listChanged?: boolean;
  };
}

export interface McpTextContent {
  readonly type: 'text';
  readonly text: string;
}

export interface McpToolCallResult {
  readonly content: readonly McpTextContent[];
  readonly isError: boolean;
}

export interface McpToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
}

export interface DiagramNodeMeta {
  readonly id: DiagramNodeId;
  readonly label: string;
  readonly subtitle: string;
  readonly roleSummary: string;
}

export const DIAGRAM_NODES: readonly DiagramNodeMeta[] = [
  {
    id: 'host',
    label: 'Host (App / IDE + LLM)',
    subtitle: 'Interfaz, contexto y modelo',
    roleSummary: 'Orquesta la conversación, gestiona permisos y consulta al LLM.',
  },
  {
    id: 'client',
    label: 'MCP Client',
    subtitle: 'Conexión 1:1 con servidor',
    roleSummary: 'Traduce peticiones del Host a mensajes JSON-RPC 2.0 sobre el transporte.',
  },
  {
    id: 'server',
    label: 'MCP Server',
    subtitle: 'Tools, Resources y Prompts',
    roleSummary: 'Expone capacidades estandarizadas y encapsula la lógica de integración.',
  },
  {
    id: 'external',
    label: 'Sistema Externo',
    subtitle: 'BD, API REST o Filesystem',
    roleSummary: 'Fuente real de datos o servicio donde se ejecutan consultas y acciones.',
  },
] as const;

export interface TransportChannelMeta {
  readonly id: TransportType;
  readonly shortLabel: string;
  readonly fullLabel: string;
  readonly channelBadge: string;
  readonly scopeLabel: string;
  readonly summary: string;
  readonly features: readonly string[];
  readonly securityNotes: readonly string[];
  readonly wireExample: string;
}

export const TRANSPORT_METADATA: Readonly<Record<TransportType, TransportChannelMeta>> = {
  stdio: {
    id: 'stdio',
    shortLabel: 'stdio (Local)',
    fullLabel: 'stdio — Subproceso Local',
    channelBadge: 'stdio: JSON-ND',
    scopeLabel: 'Proceso local (1:1)',
    summary:
      'El Host lanza el MCP Server como subproceso hijo y se comunica mediante flujos estándar stdin/stdout con JSON delimitado por salto de línea.',
    features: [
      'Subproceso hijo lanzado y supervisado directamente por el Host.',
      'Mensajes JSON-RPC 2.0 delimitados por salto de línea (\\n) en stdin/stdout.',
      'Logs de diagnóstico escritos exclusivamente en stderr para no corromper el protocolo.',
      'Latencia mínima y cero puertos de red abiertos.',
    ],
    securityNotes: [
      'Hereda los permisos y variables de entorno del usuario local.',
      'Ideal para herramientas de escritorio, IDEs y acceso al filesystem local.',
    ],
    wireExample: 'stdin  → {"jsonrpc":"2.0","id":1,"method":"initialize",...}\\n\nstdout ← {"jsonrpc":"2.0","id":1,"result":{...}}\\n\nstderr ← [info] orders-mcp-server ready',
  },
  'streamable-http': {
    id: 'streamable-http',
    shortLabel: 'Streamable HTTP (Remoto)',
    fullLabel: 'Streamable HTTP — Servidor Remoto',
    channelBadge: 'HTTP: POST /mcp + SSE',
    scopeLabel: 'Servicio remoto multi-cliente',
    summary:
      'El cliente envía peticiones por HTTP POST a un único endpoint /mcp y puede abrir streams SSE opcionales para recibir notificaciones o respuestas progresivas.',
    features: [
      'Endpoint único POST /mcp con respuesta JSON directa o stream SSE opcional.',
      'Estado de sesión trazado mediante la cabecera Mcp-Session-Id.',
      'Compatible con balanceadores de carga, despliegues serverless y múltiples clientes.',
      'Permite reconexión y reanudación de streams con Last-Event-ID.',
    ],
    securityNotes: [
      'Autenticación mediante OAuth 2.1 / Bearer token sobre TLS obligatorio.',
      'Validación estricta de la cabecera Origin en el servidor (protección contra DNS rebinding).',
    ],
    wireExample: 'POST /mcp HTTP/1.1\nAuthorization: Bearer <oauth2-token>\nMcp-Session-Id: sess_9f2c8a10\nAccept: application/json, text/event-stream',
  },
};

export interface ControlActorMeta {
  readonly id: ControlActor;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
}

export const CONTROL_ACTOR_METADATA: Readonly<Record<ControlActor, ControlActorMeta>> = {
  user: {
    id: 'user',
    label: 'Usuario',
    shortLabel: 'Usuario',
    description: 'Inicia la intención, selecciona plantillas (Prompts) o aprueba acciones.',
  },
  app: {
    id: 'app',
    label: 'Aplicación (Host)',
    shortLabel: 'App (Host)',
    description: 'Gestiona el ciclo de vida, negocia capacidades y adjunta contexto (Resources).',
  },
  llm: {
    id: 'llm',
    label: 'LLM (Modelo)',
    shortLabel: 'LLM (Modelo)',
    description: 'Razona sobre la tarea, elige Tools con argumentos y se autocorrige ante errores.',
  },
  server: {
    id: 'server',
    label: 'MCP Server',
    shortLabel: 'MCP Server',
    description: 'Valida parámetros, consulta sistemas externos y devuelve resultados estandarizados.',
  },
};
