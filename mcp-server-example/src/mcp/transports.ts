import { randomUUID } from 'node:crypto';
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { InMemoryOrderRepository } from '../domain/index.js';
import { SERVER_INFO, createMcpServer } from './server.js';

export interface HttpServerOptions {
  readonly port?: number;
  readonly host?: string;
  readonly allowedOrigins?: readonly string[];
  readonly repository?: InMemoryOrderRepository;
}

export interface RunningHttpServer {
  readonly server: Server;
  readonly port: number;
  readonly url: string;
  readonly close: () => Promise<void>;
}

interface HttpSessionEntry {
  readonly server: McpServer;
  readonly transport: StreamableHTTPServerTransport;
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1' ||
      parsed.hostname === '[::1]'
    );
  } catch {
    return false;
  }
}

function isOriginAllowed(
  originHeader: string | undefined,
  allowedOrigins?: readonly string[],
): boolean {
  if (!originHeader) {
    return true;
  }
  if (allowedOrigins && allowedOrigins.includes(originHeader)) {
    return true;
  }
  return isLocalhostOrigin(originHeader);
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length === 0) {
    return undefined;
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (raw.length === 0) {
    return undefined;
  }
  return JSON.parse(raw) as unknown;
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: Readonly<Record<string, unknown>>,
): void {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

export async function startStdioServer(
  repository: InMemoryOrderRepository = new InMemoryOrderRepository(),
): Promise<McpServer> {
  const mcpServer = createMcpServer(repository);
  const transport = new StdioServerTransport();
  await mcpServer.connect(transport);
  console.error(
    `[${SERVER_INFO.name}] v${SERVER_INFO.version} listo en transporte stdio (logs en stderr)`,
  );
  return mcpServer;
}

export async function startHttpServer(
  options: HttpServerOptions = {},
): Promise<RunningHttpServer> {
  const port = options.port ?? 3001;
  const host = options.host ?? '0.0.0.0';
  const repository = options.repository ?? new InMemoryOrderRepository();
  const sessions = new Map<string, HttpSessionEntry>();

  const handleRequest = async (
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> => {
    const requestUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    // Validación de Origin (protección contra DNS rebinding)
    const originHeader = req.headers.origin;
    if (!isOriginAllowed(originHeader, options.allowedOrigins)) {
      sendJson(res, 403, {
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: `Forbidden origin: ${originHeader ?? 'unknown'}`,
        },
        id: null,
      });
      return;
    }

    if (requestUrl.pathname === '/health' && req.method === 'GET') {
      sendJson(res, 200, {
        status: 'ok',
        server: SERVER_INFO.name,
        version: SERVER_INFO.version,
        transport: 'streamable-http',
        activeSessions: sessions.size,
      });
      return;
    }

    if (requestUrl.pathname !== '/mcp') {
      sendJson(res, 404, {
        error: 'Not Found. Use /mcp for MCP Streamable HTTP or /health for status.',
      });
      return;
    }

    const sessionIdHeader = req.headers['mcp-session-id'];
    const sessionId = Array.isArray(sessionIdHeader)
      ? sessionIdHeader[0]
      : sessionIdHeader;

    if (req.method === 'POST') {
      let parsedBody: unknown;
      try {
        parsedBody = await readJsonBody(req);
      } catch {
        sendJson(res, 400, {
          jsonrpc: '2.0',
          error: { code: -32700, message: 'Parse error: invalid JSON body' },
          id: null,
        });
        return;
      }

      if (sessionId) {
        const existing = sessions.get(sessionId);
        if (!existing) {
          sendJson(res, 404, {
            jsonrpc: '2.0',
            error: { code: -32001, message: 'Unknown or expired Mcp-Session-Id' },
            id: null,
          });
          return;
        }
        await existing.transport.handleRequest(req, res, parsedBody);
        return;
      }

      if (!isInitializeRequest(parsedBody)) {
        sendJson(res, 400, {
          jsonrpc: '2.0',
          error: {
            code: -32000,
            message: 'Bad Request: Mcp-Session-Id header required for non-initialize requests',
          },
          id: null,
        });
        return;
      }

      const mcpServer = createMcpServer(repository);
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (newSessionId) => {
          sessions.set(newSessionId, { server: mcpServer, transport });
        },
      });

      transport.onclose = () => {
        if (transport.sessionId) {
          sessions.delete(transport.sessionId);
        }
      };

      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, parsedBody);
      return;
    }

    if (req.method === 'GET' || req.method === 'DELETE') {
      if (!sessionId) {
        sendJson(res, 400, {
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Missing Mcp-Session-Id header' },
          id: null,
        });
        return;
      }
      const existing = sessions.get(sessionId);
      if (!existing) {
        sendJson(res, 404, {
          jsonrpc: '2.0',
          error: { code: -32001, message: 'Unknown or expired Mcp-Session-Id' },
          id: null,
        });
        return;
      }
      await existing.transport.handleRequest(req, res);
      return;
    }

    res.writeHead(405, { Allow: 'GET, POST, DELETE' });
    res.end();
  };

  const httpServer = createServer((req, res) => {
    void handleRequest(req, res).catch((err: unknown) => {
      console.error(`[${SERVER_INFO.name}] Error procesando petición HTTP:`, err);
      if (!res.headersSent) {
        sendJson(res, 500, {
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null,
        });
      }
    });
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, () => {
      httpServer.off('error', reject);
      resolve();
    });
  });

  const address = httpServer.address() as AddressInfo;
  const boundPort = address.port;
  const displayHost = host === '0.0.0.0' ? 'localhost' : host;
  const url = `http://${displayHost}:${boundPort}/mcp`;

  console.error(
    `[${SERVER_INFO.name}] v${SERVER_INFO.version} listo en Streamable HTTP: ${url}`,
  );

  const close = async (): Promise<void> => {
    const activeEntries = Array.from(sessions.values());
    sessions.clear();
    await Promise.all(
      activeEntries.map(async (entry) => {
        await entry.transport.close();
        await entry.server.close();
      }),
    );
    await new Promise<void>((resolve, reject) => {
      httpServer.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  };

  return {
    server: httpServer,
    port: boundPort,
    url,
    close,
  };
}
