import type { TransportType } from '../types/mcp';
import type { ScenarioDefinition, SimulationParams } from '../types/simulation';

export const scenario5ErrorAndTransport: ScenarioDefinition = {
  id: 'error-transport',
  number: 5,
  shortTitle: 'Errores y Transporte',
  title: 'Manejo de Errores (isError: true) y Transportes',
  objective:
    'Distinguir un error de protocolo JSON-RPC de un fallo de herramienta (isError: true) que permite al LLM autocorregirse, y comparar stdio frente a Streamable HTTP.',
  buildSteps(_params: SimulationParams, _transport: TransportType) {
    return [
      {
        id: 'error-malformed-call',
        title: '1. Llamada con argumento mal formado (id: 20)',
        summary:
          'El LLM intenta consultar el pedido enviando "orderId": "4821", omitiendo el prefijo obligatorio "ORD-YYYY-".',
        technicalDetail:
          'El mensaje JSON-RPC es sintácticamente válido y el método tools/call existe; el problema está en la regla de negocio del parámetro.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'tools/call (orderId: "4821")',
        packetKind: 'request',
        controlActor: 'llm',
        controlReason:
          'El LLM construyó un argumento incompleto al interpretar la petición del usuario.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Petición enviada por stdin al subproceso local; el canal sigue íntegro porque el JSON-RPC es válido.',
          'streamable-http':
            'Petición enviada por POST /mcp con Mcp-Session-Id y Bearer token válidos.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request',
          message: {
            jsonrpc: '2.0',
            id: 20,
            method: 'tools/call',
            params: {
              name: 'get_order_status',
              arguments: {
                orderId: '4821',
              },
            },
          },
        },
      },
      {
        id: 'error-tool-is-error-true',
        title: '2. Fallo controlado con isError: true (Server → Client)',
        summary:
          'El MCP Server responde con un bloque "result" que incluye isError: true y un mensaje de validación accionable explicando el formato esperado.',
        technicalDetail:
          '¿Por qué usar result + isError: true en lugar de JSON-RPC error (-32602)? Porque un error de protocolo suele abortar la operación en el Host, mientras que isError: true devuelve el diagnóstico al contexto del LLM para que pueda razonar y reintentar.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: isError: true (id: 20)',
        packetKind: 'error',
        controlActor: 'server',
        controlReason:
          'El MCP Server valida la entrada y redacta un error semántico útil para que el modelo se recupere.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'El servidor devuelve la respuesta JSON-RPC por stdout sin cerrar el proceso; los detalles técnicos de depuración irían a stderr.',
          'streamable-http':
            'El servidor devuelve HTTP 200 OK con el JSON-RPC result (el transporte HTTP tuvo éxito; el fallo es de negocio de la tool).',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response (isError: true)',
          message: {
            jsonrpc: '2.0',
            id: 20,
            result: {
              content: [
                {
                  type: 'text',
                  text: "ValidationError: orderId '4821' does not match required format 'ORD-YYYY-NNNN'.",
                },
              ],
              isError: true,
            },
          },
        },
      },
      {
        id: 'error-llm-self-correction',
        title: '3. Autocorrección y reintento del LLM (id: 21)',
        summary:
          'El LLM lee el ValidationError devuelto en el paso anterior, corrige el identificador a "ORD-2026-4821" y emite automáticamente una nueva llamada con id: 21.',
        technicalDetail:
          'Esta recuperación autónoma funciona sin intervención del usuario gracias a que el error llegó en result.content con formato legible para el modelo.',
        fromNode: 'client',
        toNode: 'server',
        packetLabel: 'Reintento tools/call (id: 21)',
        packetKind: 'request',
        controlActor: 'llm',
        controlReason:
          'El LLM razona sobre el mensaje de error recibido y genera una nueva llamada corregida.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Se reutiliza el mismo subproceso y tuberías stdin/stdout con el siguiente id secuencial (21).',
          'streamable-http':
            'Se reutiliza la misma sesión enviando la cabecera Mcp-Session-Id en un nuevo POST /mcp.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Request (Retry)',
          message: {
            jsonrpc: '2.0',
            id: 21,
            method: 'tools/call',
            params: {
              name: 'get_order_status',
              arguments: {
                orderId: 'ORD-2026-4821',
              },
            },
          },
        },
      },
      {
        id: 'error-recovery-success',
        title: '4. Recuperación exitosa (isError: false)',
        summary:
          'Con el formato correcto, el MCP Server consulta el pedido y devuelve los datos válidos con isError: false, completando el flujo con éxito.',
        technicalDetail:
          'El protocolo MCP se mantiene idéntico tanto en stdio como en Streamable HTTP: cambia el transporte subyacente, nunca el contrato JSON-RPC.',
        fromNode: 'server',
        toNode: 'client',
        packetLabel: 'result: isError: false (id: 21)',
        packetKind: 'response',
        controlActor: 'server',
        controlReason:
          'El MCP Server confirma la recuperación devolviendo el estado real del pedido con isError: false.',
        usesMcpTransport: true,
        transportNotes: {
          stdio:
            'Respuesta entregada por stdout al Host local sin puertos de red abiertos.',
          'streamable-http':
            'Respuesta entregada sobre HTTPS tras validar Origin y token OAuth 2.1.',
        },
        payload: {
          kind: 'jsonrpc',
          badgeLabel: 'JSON-RPC 2.0 Response (Recovered)',
          message: {
            jsonrpc: '2.0',
            id: 21,
            result: {
              content: [
                {
                  type: 'text',
                  text: '{"orderId":"ORD-2026-4821","status":"SHIPPED","eta":"2026-12-14"}',
                },
              ],
              isError: false,
            },
          },
        },
      },
    ];
  },
};
