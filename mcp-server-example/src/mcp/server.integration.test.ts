import { afterEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createMcpServer } from './server.js';
import { startHttpServer, type RunningHttpServer } from './transports.js';
import { ARCHITECTURE_RESOURCE_URI } from '../domain/index.js';

function getFirstTextBlock(content: unknown): string {
  if (!Array.isArray(content) || content.length === 0) {
    throw new Error('La respuesta de la tool no contiene bloques de contenido');
  }
  const first = content[0] as { type?: string; text?: string };
  if (first.type !== 'text' || typeof first.text !== 'string') {
    throw new Error('El primer bloque de contenido no es de tipo text');
  }
  return first.text;
}

describe('Integración MCP Server (InMemoryTransport)', () => {
  it('soporta tools/list, tools/call (válido e isError: true), resources/read y prompts/get', async () => {
    const server = createMcpServer();
    const client = new Client({
      name: 'mcp-visual-lab-test-client',
      version: '1.0.0',
    });

    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    try {
      // 1. tools/list
      const toolsResult = await client.listTools();
      const toolNames = toolsResult.tools.map((t) => t.name);
      expect(toolNames).toContain('get_order_status');

      // 2. tools/call válido (includeItems: true)
      const validCall = await client.callTool({
        name: 'get_order_status',
        arguments: { orderId: 'ORD-2026-4821', includeItems: true },
      });
      expect(validCall.isError).toBe(false);
      const validPayload = JSON.parse(
        getFirstTextBlock(validCall.content),
      ) as Record<string, unknown>;
      expect(validPayload).toEqual({
        orderId: 'ORD-2026-4821',
        status: 'SHIPPED',
        eta: '2026-12-14',
        items: ['Teclado Mecánico 75%'],
      });

      // 3. tools/call válido (includeItems: false)
      const compactCall = await client.callTool({
        name: 'get_order_status',
        arguments: { orderId: 'ORD-2026-9910', includeItems: false },
      });
      expect(compactCall.isError).toBe(false);
      const compactPayload = JSON.parse(
        getFirstTextBlock(compactCall.content),
      ) as Record<string, unknown>;
      expect(compactPayload['orderId']).toBe('ORD-2026-9910');
      expect(compactPayload['items']).toBeUndefined();

      // 4. tools/call con orderId inválido -> isError: true para autocorrección del LLM
      const errorCall = await client.callTool({
        name: 'get_order_status',
        arguments: { orderId: '4821' },
      });
      expect(errorCall.isError).toBe(true);
      const errorText = getFirstTextBlock(errorCall.content);
      expect(errorText).toContain('ValidationError');
      expect(errorText).toContain('ORD-YYYY-NNNN');

      // 5. resources/list & resources/read (docs://architecture)
      const resourcesList = await client.listResources();
      expect(
        resourcesList.resources.some(
          (r) => r.uri === ARCHITECTURE_RESOURCE_URI,
        ),
      ).toBe(true);

      const resourceRead = await client.readResource({
        uri: ARCHITECTURE_RESOURCE_URI,
      });
      const firstResource = resourceRead.contents[0];
      expect(firstResource).toBeDefined();
      expect(firstResource?.uri).toBe(ARCHITECTURE_RESOURCE_URI);
      if (firstResource && 'text' in firstResource) {
        expect(firstResource.text).toContain('MCP Visual Lab');
        expect(firstResource.text).toContain('src/core/');
      } else {
        throw new Error('El recurso docs://architecture debe devolver texto');
      }

      // 6. prompts/list & prompts/get (code-review-security)
      const promptsList = await client.listPrompts();
      expect(
        promptsList.prompts.some((p) => p.name === 'code-review-security'),
      ).toBe(true);

      const promptResult = await client.getPrompt({
        name: 'code-review-security',
        arguments: { language: 'typescript' },
      });
      expect(promptResult.messages.length).toBeGreaterThanOrEqual(1);
      const firstMessage = promptResult.messages[0];
      expect(firstMessage?.role).toBe('user');
      if (firstMessage?.content.type === 'text') {
        expect(firstMessage.content.text).toContain('typescript');
        expect(firstMessage.content.text).toContain('DNS rebinding');
      } else {
        throw new Error('El prompt debe devolver contenido de tipo text');
      }
    } finally {
      await client.close();
      await server.close();
    }
  });
});

describe('Integración MCP Server (Streamable HTTP)', () => {
  let runningHttp: RunningHttpServer | null = null;

  afterEach(async () => {
    if (runningHttp) {
      await runningHttp.close();
      runningHttp = null;
    }
  });

  it('expone /health, protege contra Origin no autorizado y atiende todas las primitivas en /mcp', async () => {
    runningHttp = await startHttpServer({ port: 0, host: '127.0.0.1' });

    // 1. Health check
    const healthRes = await fetch(`http://127.0.0.1:${runningHttp.port}/health`);
    expect(healthRes.status).toBe(200);
    const healthJson = (await healthRes.json()) as Record<string, unknown>;
    expect(healthJson['status']).toBe('ok');
    expect(healthJson['transport']).toBe('streamable-http');

    // 2. Protección contra DNS rebinding (Origin externo rechazado)
    const blockedRes = await fetch(runningHttp.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://malicious.example',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
    });
    expect(blockedRes.status).toBe(403);

    // 3. Cliente real MCP sobre Streamable HTTP
    const client = new Client({
      name: 'mcp-visual-lab-http-test-client',
      version: '1.0.0',
    });
    const transport = new StreamableHTTPClientTransport(
      new URL(runningHttp.url),
    );
    await client.connect(transport);

    try {
      const tools = await client.listTools();
      expect(tools.tools.map((t) => t.name)).toContain('get_order_status');

      const validOrder = await client.callTool({
        name: 'get_order_status',
        arguments: { orderId: 'ORD-2026-4821', includeItems: true },
      });
      expect(validOrder.isError).toBe(false);

      const invalidOrder = await client.callTool({
        name: 'get_order_status',
        arguments: { orderId: '4821' },
      });
      expect(invalidOrder.isError).toBe(true);

      const resource = await client.readResource({
        uri: ARCHITECTURE_RESOURCE_URI,
      });
      expect(resource.contents[0]?.uri).toBe(ARCHITECTURE_RESOURCE_URI);

      const prompt = await client.getPrompt({
        name: 'code-review-security',
        arguments: { language: 'go' },
      });
      const firstMsg = prompt.messages[0];
      if (firstMsg?.content.type === 'text') {
        expect(firstMsg.content.text).toContain('go');
      }
    } finally {
      await client.close();
    }
  });
});
