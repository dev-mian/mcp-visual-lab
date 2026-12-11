import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  ARCHITECTURE_RESOURCE_MIME_TYPE,
  ARCHITECTURE_RESOURCE_URI,
  InMemoryOrderRepository,
  buildSecurityReviewPrompt,
  getArchitectureDocument,
} from '../domain/index.js';

export const SERVER_INFO = {
  name: 'orders-mcp-server',
  version: '1.2.0',
} as const;

export function createMcpServer(
  repository: InMemoryOrderRepository = new InMemoryOrderRepository(),
): McpServer {
  const server = new McpServer(SERVER_INFO);

  // 1. Tool: get_order_status (controlada por el LLM)
  server.registerTool(
    'get_order_status',
    {
      title: 'Consultar estado de pedido',
      description:
        'Obtiene el estado actual y la fecha estimada de entrega de un pedido. Requiere formato ORD-YYYY-NNNN.',
      inputSchema: {
        orderId: z
          .string()
          .describe('Identificador del pedido en formato ORD-YYYY-NNNN (ej. ORD-2026-4821).'),
        includeItems: z
          .boolean()
          .optional()
          .default(true)
          .describe('Si es true, incluye la lista de artículos del pedido.'),
      },
    },
    async ({ orderId, includeItems }) => {
      const lookup = repository.getOrderStatus(orderId, includeItems);

      if (!lookup.ok) {
        return {
          content: [
            {
              type: 'text',
              text: lookup.message,
            },
          ],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(lookup.data),
          },
        ],
        isError: false,
      };
    },
  );

  // 2. Resource: docs://architecture (solo lectura, controlado por la aplicación Host)
  server.registerResource(
    'architecture',
    ARCHITECTURE_RESOURCE_URI,
    {
      title: 'Arquitectura de MCP Visual Lab',
      description:
        'Resumen técnico de solo lectura de la arquitectura limpia de MCP Visual Lab (Fase 1 y Fase 2).',
      mimeType: ARCHITECTURE_RESOURCE_MIME_TYPE,
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: ARCHITECTURE_RESOURCE_MIME_TYPE,
          text: getArchitectureDocument(),
        },
      ],
    }),
  );

  // 3. Prompt: code-review-security (plantilla parametrizada, controlada por el usuario)
  server.registerPrompt(
    'code-review-security',
    {
      title: 'Auditoría de seguridad de código',
      description:
        'Plantilla estructurada de revisión AppSec para el lenguaje indicado.',
      argsSchema: {
        language: z
          .string()
          .optional()
          .describe('Lenguaje de programación a revisar (por defecto: typescript).'),
      },
    },
    async ({ language }) => {
      const review = buildSecurityReviewPrompt(language);
      return {
        description: review.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: review.promptText,
            },
          },
        ],
      };
    },
  );

  return server;
}
