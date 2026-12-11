export interface GlossaryEntry {
  readonly key: string;
  readonly category: 'JSON-RPC 2.0' | 'MCP Protocol' | 'MCP Payload';
  readonly title: string;
  readonly description: string;
  readonly exampleHint?: string;
}

export const JSON_RPC_GLOSSARY: Readonly<Record<string, GlossaryEntry>> = {
  jsonrpc: {
    key: 'jsonrpc',
    category: 'JSON-RPC 2.0',
    title: 'Versión del protocolo base',
    description:
      'Obligatorio en todo mensaje MCP. Siempre debe ser exactamente "2.0" para cumplir la especificación JSON-RPC 2.0.',
  },
  id: {
    key: 'id',
    category: 'JSON-RPC 2.0',
    title: 'Identificador de correlación',
    description:
      'Asocia cada Request con su Response correspondiente, permitiendo múltiples peticiones concurrentes. Ausente siempre en notificaciones.',
    exampleHint: 'Si falta "id", el receptor no debe enviar respuesta.',
  },
  method: {
    key: 'method',
    category: 'JSON-RPC 2.0',
    title: 'Operación invocada',
    description:
      'Nombre de la operación MCP o notificación (por ejemplo, initialize, tools/call, resources/read, prompts/get o notifications/initialized).',
  },
  params: {
    key: 'params',
    category: 'JSON-RPC 2.0',
    title: 'Parámetros de entrada',
    description:
      'Objeto estructurado que transporta los argumentos del método invocado. Su esquema depende del método MCP.',
  },
  result: {
    key: 'result',
    category: 'JSON-RPC 2.0',
    title: 'Resultado exitoso a nivel transporte',
    description:
      'Presente cuando la petición JSON-RPC se procesó correctamente (excluyente con "error"). En tools/call puede incluir isError: true para errores de negocio.',
  },
  error: {
    key: 'error',
    category: 'JSON-RPC 2.0',
    title: 'Error de protocolo JSON-RPC',
    description:
      'Indica un fallo a nivel de protocolo o transporte (ej. -32601 método no encontrado, -32602 parámetros inválidos). No se inyecta como respuesta natural al LLM.',
  },
  isError: {
    key: 'isError',
    category: 'MCP Protocol',
    title: 'Indicador de error de ejecución de Tool',
    description:
      'Cuando es true dentro de result, comunica un fallo de negocio o validación al contexto del LLM para que pueda razonar, autocorregirse y reintentar.',
    exampleHint: 'Clave para distinguir errores recuperables por el LLM de fallos fatales de protocolo.',
  },
  protocolVersion: {
    key: 'protocolVersion',
    category: 'MCP Protocol',
    title: 'Revisión del protocolo MCP',
    description:
      'Fecha de revisión negociada durante initialize (ej. "2025-03-26"). Cliente y servidor confirman compatibilidad antes de operar.',
  },
  capabilities: {
    key: 'capabilities',
    category: 'MCP Protocol',
    title: 'Capacidades declaradas',
    description:
      'Contrato explícito de qué primitivas y funciones opcionales soporta cada extremo (tools, resources, prompts, roots, notificaciones listChanged).',
  },
  content: {
    key: 'content',
    category: 'MCP Payload',
    title: 'Bloques de contenido devueltos',
    description:
      'Array de bloques tipados (text, image, audio o resource) que el servidor devuelve como salida de una tool para que el Host los entregue al LLM.',
  },
  clientInfo: {
    key: 'clientInfo',
    category: 'MCP Protocol',
    title: 'Identidad del MCP Client',
    description:
      'Nombre y versión de la aplicación cliente que inicia la sesión, útil para auditoría, telemetría y compatibilidad.',
  },
  serverInfo: {
    key: 'serverInfo',
    category: 'MCP Protocol',
    title: 'Identidad del MCP Server',
    description:
      'Nombre y versión del servidor MCP que responde al handshake.',
  },
  roots: {
    key: 'roots',
    category: 'MCP Protocol',
    title: 'Raíces expuestas por el cliente',
    description:
      'Permite al cliente informar al servidor qué directorios o URIs del workspace están autorizados como ámbito de trabajo.',
  },
  tools: {
    key: 'tools',
    category: 'MCP Protocol',
    title: 'Capacidad de Tools',
    description:
      'Declara que el servidor expone funciones ejecutables controladas por el modelo (LLM) mediante tools/list y tools/call.',
  },
  resources: {
    key: 'resources',
    category: 'MCP Protocol',
    title: 'Capacidad de Resources',
    description:
      'Declara que el servidor ofrece datos de solo lectura direccionables por URI, controlados por la aplicación (Host).',
  },
  prompts: {
    key: 'prompts',
    category: 'MCP Protocol',
    title: 'Capacidad de Prompts',
    description:
      'Declara que el servidor ofrece plantillas reutilizables invocables explícitamente por el usuario (ej. slash commands).',
  },
  listChanged: {
    key: 'listChanged',
    category: 'MCP Protocol',
    title: 'Notificaciones de catálogo dinámico',
    description:
      'Si es true, el extremo puede emitir una notificación cuando cambia la lista de tools, resources, prompts o roots sin reiniciar la sesión.',
  },
  subscribe: {
    key: 'subscribe',
    category: 'MCP Protocol',
    title: 'Suscripción a cambios de recursos',
    description:
      'Indica si el cliente puede suscribirse a actualizaciones en tiempo real de un recurso específico mediante resources/subscribe.',
  },
  name: {
    key: 'name',
    category: 'MCP Payload',
    title: 'Identificador de Tool o Prompt',
    description:
      'Nombre único de la herramienta o plantilla que se desea ejecutar o recuperar dentro del servidor MCP.',
  },
  arguments: {
    key: 'arguments',
    category: 'MCP Payload',
    title: 'Argumentos estructurados',
    description:
      'Objeto clave-valor que debe ajustarse al JSON Schema (inputSchema) anunciado por la tool o a los parámetros esperados por el prompt.',
  },
  uri: {
    key: 'uri',
    category: 'MCP Payload',
    title: 'Identificador de Resource (URI)',
    description:
      'Dirección única del recurso de solo lectura (ej. file://, postgres://, https://) que la aplicación solicita leer con resources/read.',
  },
  contents: {
    key: 'contents',
    category: 'MCP Payload',
    title: 'Contenido del Resource',
    description:
      'Lista de fragmentos devueltos por resources/read con su uri, mimeType y texto o blob codificado.',
  },
  messages: {
    key: 'messages',
    category: 'MCP Payload',
    title: 'Mensajes generados por el Prompt',
    description:
      'Secuencia de mensajes con rol (user/assistant) que el servidor devuelve en prompts/get para inyectar en la conversación.',
  },
  type: {
    key: 'type',
    category: 'MCP Payload',
    title: 'Tipo de bloque de contenido',
    description:
      'Discriminador que indica cómo interpretar el bloque (ej. "text", "image" o "resource").',
  },
  text: {
    key: 'text',
    category: 'MCP Payload',
    title: 'Carga útil textual',
    description:
      'Contenido en texto plano o JSON serializado que será entregado al contexto del LLM o mostrado por la aplicación.',
  },
  mimeType: {
    key: 'mimeType',
    category: 'MCP Payload',
    title: 'Tipo MIME del recurso',
    description:
      'Especifica el formato del recurso leído (ej. text/markdown, application/json) para que el Host lo procese adecuadamente.',
  },
  orderId: {
    key: 'orderId',
    category: 'MCP Payload',
    title: 'Argumento de dominio: ID de pedido',
    description:
      'Parámetro dinámico definido en el inputSchema de get_order_status. Debe respetar el patrón ORD-YYYY-NNNN.',
  },
  includeItems: {
    key: 'includeItems',
    category: 'MCP Payload',
    title: 'Argumento de dominio: Incluir artículos',
    description:
      'Bandera booleana opcional que controla si la consulta al sistema externo incluye el detalle de artículos del pedido.',
  },
};

export function getGlossaryEntry(key: string): GlossaryEntry | undefined {
  return JSON_RPC_GLOSSARY[key];
}
